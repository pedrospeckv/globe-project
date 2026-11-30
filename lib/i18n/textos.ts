"use client";

import { useCallback } from "react";
import { useIdioma, type Idioma } from "./idioma";

/**
 * Textos da interface, um módulo por componente.
 *
 * Um módulo por componente, e não um dicionário único, porque assim cada
 * componente carrega só o que usa e duas pessoas (ou dois agentes) traduzindo
 * componentes diferentes nunca editam o mesmo arquivo.
 *
 * O português é a referência: as chaves do inglês e do espanhol são checadas
 * contra ele no tipo, então faltar uma tradução é erro de compilação, não um
 * buraco na tela.
 *
 * Interpolação com `{nome}`: `t("ano", { ano: 1492 })`.
 */
export type Textos<K extends string> = Record<Idioma, Record<K, string>>;

export function definirTextos<const P extends Record<string, string>>(t: {
  pt: P;
  en: Record<keyof P, string>;
  es: Record<keyof P, string>;
}): Textos<Extract<keyof P, string>> {
  return t as Textos<Extract<keyof P, string>>;
}

export type Variaveis = Record<string, string | number>;

export function traduzir<K extends string>(
  textos: Textos<K>,
  idioma: Idioma,
  chave: K,
  vars?: Variaveis
): string {
  const bruto = textos[idioma]?.[chave] ?? textos.pt[chave] ?? chave;
  return vars ? bruto.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : bruto;
}

/** `const t = useTextos(TEXTOS)` e depois `t("chave")`. */
export function useTextos<K extends string>(textos: Textos<K>) {
  const [idioma] = useIdioma();
  const t = useCallback(
    (chave: K, vars?: Variaveis) => traduzir(textos, idioma, chave, vars),
    [textos, idioma]
  );
  return Object.assign(t, { idioma });
}
