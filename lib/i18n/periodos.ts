"use client";

import { useEffect, useMemo, useState } from "react";
import type { Idioma } from "./idioma";

/**
 * Os períodos dos países no idioma do leitor, para o mapa.
 *
 * O mapa mostra de cada período só o RÓTULO (marcas da barra do tempo), o regime, o
 * resumo e o texto alternativo da imagem (cartão do país). O texto inteiro mora nas
 * páginas de dossiê, que o servidor monta nos três idiomas. Mandar o texto inteiro
 * dos 700 períodos em três idiomas junto com a página seria pesado; então o idioma
 * do leitor carrega sob demanda um arquivo pequeno, como em `eventos.ts`. Sem o
 * arquivo, ou sem a tradução de um período, vale o português.
 *
 * Gerado por `scripts/traducao/titulos-eventos.py`; um teste confere que está em dia.
 */
export interface PeriodoTraduzido {
  rotulo?: string;
  regime?: string;
  /** Primeiro parágrafo do texto: é o que o cartão mostra (`resumoDe`). */
  resumo?: string;
  alt?: string;
}
type Tabela = Record<string, PeriodoTraduzido>;

const carregadores: Record<"en" | "es", () => Promise<Tabela>> = {
  en: () => import("./periodos/en.json").then((m) => m.default as Tabela),
  es: () => import("./periodos/es.json").then((m) => m.default as Tabela),
};
const cache = new Map<string, Promise<Tabela>>();
function carregar(idioma: "en" | "es") {
  let p = cache.get(idioma);
  if (!p) {
    p = carregadores[idioma]().catch(() => ({}));
    cache.set(idioma, p);
  }
  return p;
}

interface ComPeriodos {
  periodos: {
    id: string;
    rotulo: string;
    regime: string;
    textoMdx?: string;
    imagem?: { alt: string };
  }[];
}

/** Os países com rótulo, regime, resumo e alt dos períodos no idioma; até o arquivo chegar, os da base. */
export function usePaisesNoIdioma<T extends ComPeriodos>(paises: T[], idioma: Idioma): T[] {
  const [carregada, setCarregada] = useState<{ idioma: string; tabela: Tabela } | null>(null);
  useEffect(() => {
    if (idioma === "pt") return;
    let vivo = true;
    void carregar(idioma).then((tabela) => {
      if (vivo) setCarregada({ idioma, tabela });
    });
    return () => {
      vivo = false;
    };
  }, [idioma]);
  const tabela = idioma !== "pt" && carregada?.idioma === idioma ? carregada.tabela : null;
  return useMemo(() => {
    if (!tabela) return paises;
    return paises.map((p) => ({
      ...p,
      periodos: p.periodos.map((per) => {
        const t = tabela[per.id];
        if (!t) return per;
        return {
          ...per,
          rotulo: t.rotulo ?? per.rotulo,
          regime: t.regime ?? per.regime,
          // o mapa só lê o primeiro parágrafo: é ele que a tradução traz
          textoMdx: t.resumo ?? per.textoMdx,
          imagem: per.imagem && t.alt ? { ...per.imagem, alt: t.alt } : per.imagem,
        };
      }),
    }));
  }, [paises, tabela]);
}
