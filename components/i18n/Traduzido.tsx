"use client";

import { definirTextos, useTextos } from "@/lib/i18n/textos";

/**
 * Rótulos fixos que páginas do servidor passam como texto (a barra do topo).
 * A página continua escrevendo em português; aqui ele vira o idioma do leitor.
 * Texto que não está na lista passa como veio — é o caso do nome de um país
 * vindo do acervo, que ainda só existe em português.
 */
const TEXTOS = definirTextos({
  pt: { Biblioteca: "Biblioteca", Sobre: "Sobre", globo: "globo", "anotações": "anotações" },
  en: { Biblioteca: "Library", Sobre: "About", globo: "globe", "anotações": "notes" },
  es: { Biblioteca: "Biblioteca", Sobre: "Acerca de", globo: "globo", "anotações": "notas" },
});

type Chave = keyof (typeof TEXTOS)["pt"];

export function Traduzido({ pt }: { pt: string }) {
  const t = useTextos(TEXTOS);
  return <>{pt in TEXTOS.pt ? t(pt as Chave) : pt}</>;
}
