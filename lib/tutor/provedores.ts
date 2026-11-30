/**
 * As duas maneiras de falar com um modelo: a API da Anthropic, pelo SDK oficial,
 * e qualquer API no formato da OpenAI (`/chat/completions`), por `fetch`.
 *
 * As duas viram o mesmo fluxo de eventos, e a interface não sabe com quem fala.
 * O SDK é importado sob demanda: quem nunca abre o tutor não baixa nada dele.
 */
import { INSTRUCOES, blocoDoPeriodo, type ContextoDoPeriodo } from "./contexto";
import { normalizarBaseUrl, type ConfigDoTutor } from "./chave";
import { criarLeitorSSE, interpretarDado } from "./sse";
import { traduzir } from "../i18n/textos";
import type { Idioma } from "../i18n/idioma";
import { TEXTOS_CHAVE } from "./textos";

type ChaveDoTexto = keyof typeof TEXTOS_CHAVE.pt;

export interface MensagemDoTutor {
  papel: "user" | "assistant";
  texto: string;
  /**
   * O conteúdo cru que a Anthropic devolveu (texto e blocos de raciocínio). Vai
   * de volta sem mudança no turno seguinte: a API pede os blocos de raciocínio
   * intactos, e descarta sozinha os que outro modelo não sabe ler.
   */
  bruto?: unknown;
}

export type EventoDoTutor =
  | { tipo: "raciocinio"; delta: string }
  | { tipo: "texto"; delta: string }
  | { tipo: "recusa" }
  | { tipo: "fim"; bruto?: unknown };

const MAX_TOKENS = 64000;

export async function* responder(
  c: ConfigDoTutor,
  contexto: ContextoDoPeriodo,
  mensagens: readonly MensagemDoTutor[],
  signal: AbortSignal,
  idioma: Idioma = "pt"
): AsyncGenerator<EventoDoTutor> {
  if (c.provedor === "anthropic") yield* viaAnthropic(c, contexto, mensagens, signal, idioma);
  else yield* viaOpenAI(c, contexto, mensagens, signal, idioma);
}

async function clienteAnthropic(chave: string) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  /*
   * `dangerouslyAllowBrowser` é o nome que o SDK dá a "a chave está no
   * navegador". Aqui isso é o desenho, não um descuido: a chave é do próprio
   * leitor e vai direto para a Anthropic, sem passar por servidor nosso.
   */
  return { Anthropic, client: new Anthropic({ apiKey: chave.trim(), dangerouslyAllowBrowser: true }) };
}

async function* viaAnthropic(
  c: ConfigDoTutor,
  contexto: ContextoDoPeriodo,
  mensagens: readonly MensagemDoTutor[],
  signal: AbortSignal,
  idioma: Idioma = "pt"
): AsyncGenerator<EventoDoTutor> {
  const { client } = await clienteAnthropic(c.chave);
  const params = {
    model: c.modelo,
    max_tokens: MAX_TOKENS,
    thinking: { type: "adaptive" as const, display: "summarized" as const },
    output_config: { effort: "medium" as const },
    system: [
      { type: "text" as const, text: INSTRUCOES, cache_control: { type: "ephemeral" as const } },
      { type: "text" as const, text: blocoDoPeriodo(contexto, idioma), cache_control: { type: "ephemeral" as const } },
    ],
    messages: mensagens.map((m) => ({
      role: m.papel,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      content: (m.papel === "assistant" && Array.isArray(m.bruto) ? m.bruto : m.texto) as any,
    })),
  };
  /*
   * Recusa com recuperação: perguntas legítimas sobre guerra, genocídio ou armas
   * de época podem esbarrar num classificador. Com `fallbacks: "default"` a API
   * refaz a resposta em outro modelo na mesma chamada. O Haiku não tem esse
   * recurso, e para ele a recusa simplesmente aparece como recusa.
   */
  const stream = c.modelo.startsWith("claude-haiku")
    ? client.beta.messages.stream(params, { signal })
    : client.beta.messages.stream(
        { ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" },
        { signal }
      );
  for await (const ev of stream) {
    if (ev.type !== "content_block_delta") continue;
    if (ev.delta.type === "text_delta") yield { tipo: "texto", delta: ev.delta.text };
    else if (ev.delta.type === "thinking_delta") yield { tipo: "raciocinio", delta: ev.delta.thinking };
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") yield { tipo: "recusa" };
  yield { tipo: "fim", bruto: final.content };
}

async function* viaOpenAI(
  c: ConfigDoTutor,
  contexto: ContextoDoPeriodo,
  mensagens: readonly MensagemDoTutor[],
  signal: AbortSignal,
  idioma: Idioma
): AsyncGenerator<EventoDoTutor> {
  const r = await fetch(`${normalizarBaseUrl(c.baseUrl)}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(c.chave.trim() ? { Authorization: `Bearer ${c.chave.trim()}` } : {}),
    },
    body: JSON.stringify({
      model: c.modelo.trim(),
      stream: true,
      messages: [
        { role: "system", content: `${INSTRUCOES}\n\n${blocoDoPeriodo(contexto, idioma)}` },
        ...mensagens.map((m) => ({ role: m.papel, content: m.texto })),
      ],
    }),
    signal,
  });
  if (!r.ok || !r.body) throw new Error(await mensagemDeErroHttp(r, idioma));
  const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
  const linhas = criarLeitorSSE();
  let recusou = false;
  while (true) {
    const { value, done } = await leitor.read();
    if (done) break;
    for (const dado of linhas(value)) {
      const d = interpretarDado(dado);
      if (!d) continue;
      if (d.raciocinio) yield { tipo: "raciocinio", delta: d.raciocinio };
      if (d.texto) yield { tipo: "texto", delta: d.texto };
      if (d.fim === "content_filter") recusou = true;
    }
  }
  if (recusou) yield { tipo: "recusa" };
  yield { tipo: "fim" };
}

async function mensagemDeErroHttp(r: Response, idioma: Idioma = "pt"): Promise<string> {
  const t = (chave: ChaveDoTexto, vars?: Record<string, string | number>) => traduzir(TEXTOS_CHAVE, idioma, chave, vars);
  let detalhe = "";
  try {
    const j = await r.json();
    detalhe = j?.error?.message ?? j?.message ?? "";
  } catch {
    /* corpo não é JSON */
  }
  if (r.status === 401 || r.status === 403) return t("provedorRecusouChave");
  if (r.status === 404) return detalhe || t("enderecoOuModeloNao");
  if (r.status === 429) return t("limiteDoProvedor");
  return detalhe || t("provedorRespondeu", { status: r.status });
}

/**
 * Confere a chave sem gastar: lista os modelos, que não é cobrado em nenhum dos
 * dois formatos. Devolve `null` se deu certo, ou a frase do problema.
 */
export async function verificarChave(c: ConfigDoTutor, idioma: Idioma = "pt"): Promise<string | null> {
  try {
    if (c.provedor === "anthropic") {
      const { client } = await clienteAnthropic(c.chave);
      await client.models.list({ limit: 1 });
      return null;
    }
    const r = await fetch(`${normalizarBaseUrl(c.baseUrl)}/models`, {
      headers: c.chave.trim() ? { Authorization: `Bearer ${c.chave.trim()}` } : {},
    });
    return r.ok ? null : await mensagemDeErroHttp(r, idioma);
  } catch (e) {
    return descreverErroAsync(e, idioma);
  }
}

/** O erro em português, pela classe tipada do SDK quando é da Anthropic. */
export async function descreverErroAsync(e: unknown, idioma: Idioma = "pt"): Promise<string> {
  const t = (chave: ChaveDoTexto, vars?: Record<string, string | number>) => traduzir(TEXTOS_CHAVE, idioma, chave, vars);
  if (e instanceof DOMException && e.name === "AbortError") return t("interrompido");
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    if (e instanceof Anthropic.AuthenticationError) return t("anthropicRecusouChave");
    if (e instanceof Anthropic.PermissionDeniedError) return t("chaveSemAcesso");
    if (e instanceof Anthropic.NotFoundError) return t("modeloNaoEncontradoChave");
    if (e instanceof Anthropic.RateLimitError) return t("limiteAtingido");
    if (e instanceof Anthropic.APIConnectionError) return t("anthropicSemConexao");
    if (e instanceof Anthropic.APIError)
      return e.status != null ? t("anthropicRespondeu", { status: e.status }) : t("anthropicRespondeuErro");
  } catch {
    /* SDK indisponível: cai na descrição genérica */
  }
  return descreverErro(e, idioma);
}

function descreverErro(e: unknown, idioma: Idioma): string {
  const t = (chave: ChaveDoTexto) => traduzir(TEXTOS_CHAVE, idioma, chave);
  if (e instanceof TypeError) return t("semConexaoCors");
  return e instanceof Error && e.message ? e.message : t("algoDeuErrado");
}
