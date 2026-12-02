"use client";

import { useEffect, useMemo, useState } from "react";
import type { Idioma } from "./idioma";

/**
 * Títulos dos eventos no idioma do leitor, para o mapa.
 *
 * O texto inteiro dos eventos mora nas páginas de dossiê, que o servidor monta
 * nos três idiomas. O mapa, que é de cliente, só mostra o TÍTULO — na barra do
 * tempo, no cartão do evento em foco e na lista da década — e recebe a lista de
 * eventos em português. Em vez de mandar 2 mil títulos em cada idioma junto com
 * a página, o idioma do leitor carrega um arquivo pequeno sob demanda, como os
 * nomes das entidades (`nomes.ts`). Sem o arquivo (ou sem a tradução de um
 * evento), vale o português.
 *
 * Os arquivos são gerados por `scripts/traducao/titulos-eventos.py` a partir de
 * `conteudo/traducoes/<idioma>/eventos/`, e um teste confere que estão em dia.
 *
 * O mesmo vale para a NOTA das conexões entre eventos (a frase que diz o mecanismo,
 * mostrada no cartão do evento em foco): `lib/i18n/conexoes/<idioma>.json`,
 * indexado por `de|para|tipo`.
 */
type Tabela = Record<string, string>;

const carregadores: Record<"en" | "es", () => Promise<Tabela>> = {
  en: () => import("./eventos/en.json").then((m) => m.default as Tabela),
  es: () => import("./eventos/es.json").then((m) => m.default as Tabela),
};

const cache = new Map<string, Promise<Tabela>>();
export function carregarTitulosDeEventos(idioma: "en" | "es") {
  let p = cache.get(idioma);
  if (!p) {
    p = carregadores[idioma]().catch(() => ({}));
    cache.set(idioma, p);
  }
  return p;
}

/** Os eventos com o título no idioma; até o arquivo chegar, os da base (português). */
export function useEventosNoIdioma<T extends { id: string; titulo: string }>(eventos: T[], idioma: Idioma): T[] {
  const [carregada, setCarregada] = useState<{ idioma: string; tabela: Tabela } | null>(null);
  useEffect(() => {
    if (idioma === "pt") return;
    let vivo = true;
    void carregarTitulosDeEventos(idioma).then((tabela) => {
      if (vivo) setCarregada({ idioma, tabela });
    });
    return () => {
      vivo = false;
    };
  }, [idioma]);
  const tabela = idioma !== "pt" && carregada?.idioma === idioma ? carregada.tabela : null;
  return useMemo(
    () => (tabela ? eventos.map((e) => (tabela[e.id] ? { ...e, titulo: tabela[e.id] } : e)) : eventos),
    [eventos, tabela]
  );
}

const carregadoresDeConexoes: Record<"en" | "es", () => Promise<Tabela>> = {
  en: () => import("./conexoes/en.json").then((m) => m.default as Tabela),
  es: () => import("./conexoes/es.json").then((m) => m.default as Tabela),
};
const cacheDeConexoes = new Map<string, Promise<Tabela>>();
function carregarNotasDeConexoes(idioma: "en" | "es") {
  let p = cacheDeConexoes.get(idioma);
  if (!p) {
    p = carregadoresDeConexoes[idioma]().catch(() => ({}));
    cacheDeConexoes.set(idioma, p);
  }
  return p;
}

/** As conexões com a nota no idioma; até o arquivo chegar, a da base (português). */
export function useConexoesNoIdioma<T extends { de: string; para: string; tipo: string; nota: string }>(
  conexoes: T[],
  idioma: Idioma
): T[] {
  const [carregada, setCarregada] = useState<{ idioma: string; tabela: Tabela } | null>(null);
  useEffect(() => {
    if (idioma === "pt") return;
    let vivo = true;
    void carregarNotasDeConexoes(idioma).then((tabela) => {
      if (vivo) setCarregada({ idioma, tabela });
    });
    return () => {
      vivo = false;
    };
  }, [idioma]);
  const tabela = idioma !== "pt" && carregada?.idioma === idioma ? carregada.tabela : null;
  return useMemo(
    () =>
      tabela
        ? conexoes.map((c) => {
            const nota = tabela[`${c.de}|${c.para}|${c.tipo}`];
            return nota ? { ...c, nota } : c;
          })
        : conexoes,
    [conexoes, tabela]
  );
}
