/**
 * A chave do leitor (BYOK): quem a guarda, onde, e para onde ela vai.
 *
 * O atlas é estático e não tem servidor. A chave sai do navegador direto para o
 * provedor escolhido e nunca passa por nós — é por isso que este arquivo não tem
 * nenhum `fetch` para domínio do atlas, e não deve ganhar.
 *
 * Por padrão ela fica no `sessionStorage`: some quando a aba fecha. Guardar no
 * `localStorage` é escolha marcada pela pessoa, com o aviso de que qualquer script
 * rodando neste domínio poderia lê-la.
 */

import { traduzir } from "../i18n/textos";
import type { Idioma } from "../i18n/idioma";
import { TEXTOS_CHAVE } from "./textos";

export type Provedor = "anthropic" | "openai";

export interface ConfigDoTutor {
  provedor: Provedor;
  chave: string;
  modelo: string;
  /** Só no compatível com OpenAI: a raiz da API, terminando antes de `/chat/completions`. */
  baseUrl: string;
  lembrar: boolean;
}

export interface Modelo {
  id: string;
  nome: string;
  nota: string;
}

/** IDs exatos, sem sufixo de data. A chave é do leitor, então a escolha também. */
export const MODELOS_ANTHROPIC: readonly Modelo[] = [
  { id: "claude-opus-5-5", nome: "Claude Opus 5.5", nota: "~US$ 0,04" },
  { id: "claude-sonnet-5-5", nome: "Claude Sonnet 5.5", nota: "~US$ 0,02" },
  { id: "claude-haiku-5-5", nome: "Claude Haiku 5.5", nota: "~US$ 0,001" },
];

/** Atalhos para APIs no formato da OpenAI. O leitor pode digitar qualquer outra. */
export const PREDEFINIDOS_OPENAI: readonly { nome: string; baseUrl: string; modelo: string }[] = [
  { nome: "OpenAI", baseUrl: "https://api.openai.com/v1", modelo: "" },
  { nome: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", modelo: "" },
  { nome: "Ollama (local)", baseUrl: "http://localhost:11434/v1", modelo: "" },
];

export const CONFIG_INICIAL: ConfigDoTutor = {
  provedor: "anthropic",
  chave: "",
  modelo: MODELOS_ANTHROPIC[0].id,
  baseUrl: PREDEFINIDOS_OPENAI[0].baseUrl,
  lembrar: false,
};

const CHAVE_STORAGE = "atlas-tutor";

/** `localStorage` pode lançar (aba privada, cookies bloqueados): nunca deixa o tutor quebrar. */
function guardar(): { sessao: Storage | null; local: Storage | null } {
  const tentar = (f: () => Storage) => {
    try {
      return f();
    } catch {
      return null;
    }
  };
  return { sessao: tentar(() => window.sessionStorage), local: tentar(() => window.localStorage) };
}

export function lerConfig(): ConfigDoTutor | null {
  const { sessao, local } = guardar();
  for (const s of [sessao, local]) {
    try {
      const bruto = s?.getItem(CHAVE_STORAGE);
      if (!bruto) continue;
      const c = { ...CONFIG_INICIAL, ...JSON.parse(bruto) } as ConfigDoTutor;
      if (problemaNaConfig(c) === null) return c;
    } catch {
      /* conteúdo corrompido: ignora e segue */
    }
  }
  return null;
}

export function gravarConfig(c: ConfigDoTutor): void {
  const { sessao, local } = guardar();
  const bruto = JSON.stringify(c);
  try {
    sessao?.setItem(CHAVE_STORAGE, bruto);
    if (c.lembrar) local?.setItem(CHAVE_STORAGE, bruto);
    else local?.removeItem(CHAVE_STORAGE);
  } catch {
    /* sem armazenamento: a chave vive só na memória desta página */
  }
}

export function apagarConfig(): void {
  const { sessao, local } = guardar();
  try {
    sessao?.removeItem(CHAVE_STORAGE);
    local?.removeItem(CHAVE_STORAGE);
  } catch {
    /* nada a apagar */
  }
}

/**
 * A raiz da API precisa ser HTTPS — a chave viaja no cabeçalho. A única exceção é
 * a própria máquina (Ollama, LM Studio), onde não há rede no meio.
 */
export function problemaNaBaseUrl(base: string, idioma: Idioma = "pt"): string | null {
  const t = (chave: keyof typeof TEXTOS_CHAVE.pt) => traduzir(TEXTOS_CHAVE, idioma, chave);
  let u: URL;
  try {
    u = new URL(base.trim());
  } catch {
    return t("enderecoInvalido");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) {
    return t("httpsSoLocalhost");
  }
  if (u.search || u.hash) return t("semQueryNemHash");
  return null;
}

export function normalizarBaseUrl(base: string): string {
  return base.trim().replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
}

/** O que falta para a configuração funcionar, em uma frase; `null` se está pronta. */
export function problemaNaConfig(c: ConfigDoTutor, idioma: Idioma = "pt"): string | null {
  const t = (chave: keyof typeof TEXTOS_CHAVE.pt) => traduzir(TEXTOS_CHAVE, idioma, chave);
  const chave = c.chave.trim();
  if (c.provedor === "anthropic") {
    if (!chave) return t("coleChaveAnthropic");
    if (!chave.startsWith("sk-ant-")) return t("chaveAnthropicPrefixo");
    if (!MODELOS_ANTHROPIC.some((m) => m.id === c.modelo)) return t("escolhaModelo");
    return null;
  }
  const base = problemaNaBaseUrl(c.baseUrl, idioma);
  if (base) return base;
  if (!c.modelo.trim()) return t("nomeDoModelo");
  /* Servidor local costuma não pedir chave; os remotos pedem. */
  const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(c.baseUrl.trim());
  if (!chave && !local) return t("coleChave");
  return null;
}

/** "sk-ant-…a9F2": o bastante para reconhecer, nunca o bastante para usar. */
export function mascarar(chave: string): string {
  const k = chave.trim();
  if (k.length <= 10) return k ? "••••" : "";
  return `${k.slice(0, 7)}…${k.slice(-4)}`;
}

export function hostDe(c: ConfigDoTutor): string {
  if (c.provedor === "anthropic") return "api.anthropic.com";
  try {
    return new URL(c.baseUrl).host;
  } catch {
    return c.baseUrl;
  }
}
