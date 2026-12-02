"use client";

import { useEffect, useState } from "react";
import type { Idioma } from "./idioma";

/**
 * Nomes das entidades do mapa (as da base histórica) no idioma do leitor.
 *
 * A base escreve em inglês, e o nome inglês é a CHAVE: é por ele que a cor de
 * cada entidade é escolhida (`cores.ts`), então traduzir nunca pode trocar a
 * chave, só o que se escreve na tela.
 *
 * Os arquivos guardam só o que difere da chave, e são carregados sob demanda:
 * quem lê em um idioma não baixa os outros.
 *
 * Gerados por `scripts/traduzir-nomes` a partir das 56 fatias; ver o cabeçalho
 * de `lib/i18n/nomes/LEIA-ME.md` para o critério de tradução.
 */
export type Exibir = (nome: string) => string;

const carregadores: Record<Idioma, () => Promise<Record<string, string>>> = {
  pt: () => import("./nomes/pt.json").then((m) => m.default as Record<string, string>),
  en: () => import("./nomes/en.json").then((m) => m.default as Record<string, string>),
  es: () => import("./nomes/es.json").then((m) => m.default as Record<string, string>),
};

const cache = new Map<Idioma, Promise<Record<string, string>>>();
export function carregarNomes(idioma: Idioma) {
  let p = cache.get(idioma);
  if (!p) {
    p = carregadores[idioma]().catch(() => ({}));
    cache.set(idioma, p);
  }
  return p;
}

const identidade: Exibir = (n) => n;

/** Função que escreve o nome no idioma; até o arquivo chegar, o nome da base. */
export function useNomes(idioma: Idioma): Exibir {
  const [exibir, setExibir] = useState<{ idioma: Idioma; f: Exibir } | null>(null);
  useEffect(() => {
    let vivo = true;
    void carregarNomes(idioma).then((tabela) => {
      if (vivo) setExibir({ idioma, f: (n) => tabela[n] ?? n });
    });
    return () => {
      vivo = false;
    };
  }, [idioma]);
  return exibir?.idioma === idioma ? exibir.f : identidade;
}
