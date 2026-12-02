/**
 * Leitura do stream das APIs no formato da OpenAI (`/chat/completions` com
 * `stream: true`): linhas `data: {json}` separadas por linha em branco, e
 * `data: [DONE]` no fim.
 *
 * Fica separado e puro para ser testado sem rede: o pedaço que chega da rede
 * pode cortar uma linha no meio, e é exatamente aí que um leitor ingênuo perde
 * texto em silêncio.
 */

export type DeltaOpenAI = { texto?: string; raciocinio?: string; fim?: string };

/** Acumula pedaços e devolve as linhas `data:` completas, guardando o resto. */
export function criarLeitorSSE() {
  let resto = "";
  return (pedaco: string): string[] => {
    resto += pedaco;
    const linhas = resto.split(/\r?\n/);
    resto = linhas.pop() ?? "";
    return linhas
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim())
      .filter(Boolean);
  };
}

/**
 * Um evento do stream em texto e raciocínio. Provedores diferentes põem o
 * raciocínio em lugares diferentes (`reasoning_content` no DeepSeek e no
 * OpenRouter antigo, `reasoning` no OpenRouter e no Ollama); os dois são aceitos.
 */
export function interpretarDado(dado: string): DeltaOpenAI | null {
  if (dado === "[DONE]") return { fim: "stop" };
  let j: unknown;
  try {
    j = JSON.parse(dado);
  } catch {
    return null;
  }
  const escolha = (j as { choices?: { delta?: Record<string, unknown>; finish_reason?: string | null }[] })
    .choices?.[0];
  if (!escolha) {
    const erro = (j as { error?: { message?: string } }).error;
    if (erro?.message) throw new Error(erro.message);
    return null;
  }
  const d = escolha.delta ?? {};
  const texto = typeof d.content === "string" ? d.content : undefined;
  const rac =
    typeof d.reasoning_content === "string"
      ? d.reasoning_content
      : typeof d.reasoning === "string"
        ? d.reasoning
        : undefined;
  const out: DeltaOpenAI = {};
  if (texto) out.texto = texto;
  if (rac) out.raciocinio = rac;
  if (escolha.finish_reason) out.fim = escolha.finish_reason;
  return out.texto || out.raciocinio || out.fim ? out : null;
}
