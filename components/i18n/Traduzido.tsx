"use client";

import { definirTextos, useTextos } from "@/lib/i18n/textos";
import { useIdioma } from "@/lib/i18n/idioma";
import { nomeDoPais } from "@/lib/i18n/paises";

/**
 * Rótulos fixos que páginas do servidor passam como texto (a barra do topo).
 * A página continua escrevendo em português; aqui ele vira o idioma do leitor.
 * O nome de um país do acervo (em português) sai no idioma do leitor; o que não
 * está em nenhuma lista passa como veio.
 */
const TEXTOS = definirTextos({
  pt: { Biblioteca: "Biblioteca", Sobre: "Sobre", globo: "globo", "anotações": "anotações" },
  en: { Biblioteca: "Library", Sobre: "About", globo: "globe", "anotações": "notes" },
  es: { Biblioteca: "Biblioteca", Sobre: "Acerca de", globo: "globo", "anotações": "notas" },
});

type Chave = keyof (typeof TEXTOS)["pt"];

export function Traduzido({ pt }: { pt: string }) {
  const t = useTextos(TEXTOS);
  const [idioma] = useIdioma();
  return <>{pt in TEXTOS.pt ? t(pt as Chave) : nomeDoPais(pt, idioma)}</>;
}
