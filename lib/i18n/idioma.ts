"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Os idiomas do atlas.
 *
 * O idioma é do LEITOR, não da URL: o atlas é estático e as páginas são
 * geradas uma vez, então a escolha vive no navegador, como o tema. O servidor
 * renderiza em português (o idioma em que o conteúdo foi escrito) e o cliente
 * troca na hidratação.
 *
 * Para acrescentar um idioma: o código aqui, o nome em `IDIOMAS`, uma coluna em
 * cada módulo de textos (`definirTextos` acusa no tipo a que faltar) e um
 * arquivo em `lib/i18n/nomes/`.
 */
export type Idioma = "pt" | "en" | "es";

export const IDIOMAS: readonly { id: Idioma; nome: string; curto: string; bcp47: string }[] = [
  { id: "pt", nome: "Português", curto: "PT", bcp47: "pt-BR" },
  { id: "en", nome: "English", curto: "EN", bcp47: "en" },
  { id: "es", nome: "Español", curto: "ES", bcp47: "es" },
];

export const IDIOMA_PADRAO: Idioma = "pt";
const CHAVE = "atlas-idioma";
const EVENTO = "atlas-idioma";

export const ehIdioma = (v: unknown): v is Idioma => IDIOMAS.some((i) => i.id === v);

export const bcp47 = (i: Idioma) => IDIOMAS.find((x) => x.id === i)?.bcp47 ?? "pt-BR";

/** Escolha guardada; sem ela, o primeiro idioma do navegador que o atlas tem. */
function ler(): Idioma {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (ehIdioma(salvo)) return salvo;
  } catch {
    /* armazenamento bloqueado: cai no navegador */
  }
  const pedidos = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const p of pedidos) {
    const base = p?.toLowerCase().split("-")[0];
    if (ehIdioma(base)) return base;
  }
  return IDIOMA_PADRAO;
}

function assinar(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  window.addEventListener("languagechange", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
    window.removeEventListener("languagechange", avisar);
  };
}

export function escolherIdioma(i: Idioma) {
  try {
    localStorage.setItem(CHAVE, i);
  } catch {
    /* sem armazenamento a escolha vale só nesta página */
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function useIdioma(): [Idioma, (i: Idioma) => void] {
  const idioma = useSyncExternalStore(assinar, ler, () => IDIOMA_PADRAO);
  /* `lang` no <html>: leitor de tela pronuncia certo e o navegador hifeniza certo. */
  useEffect(() => {
    document.documentElement.lang = bcp47(idioma);
  }, [idioma]);
  const escolher = useCallback((i: Idioma) => escolherIdioma(i), []);
  return [idioma, escolher];
}
