"use client";

import { IDIOMAS, useIdioma } from "@/lib/i18n/idioma";

/**
 * PT · EN · ES na barra do topo, ao lado do tema. Três botões e não um menu:
 * com três idiomas, a escolha inteira cabe à vista e custa um toque.
 */
export function SeletorDeIdioma() {
  const [idioma, escolher] = useIdioma();
  return (
    <div
      role="group"
      aria-label="Idioma · Language · Idioma"
      className="flex shrink-0 items-center rounded-full border border-zinc-800 p-0.5"
    >
      {IDIOMAS.map((i) => (
        <button
          key={i.id}
          type="button"
          lang={i.bcp47}
          aria-pressed={idioma === i.id}
          aria-label={i.nome}
          title={i.nome}
          onClick={() => escolher(i.id)}
          className={`rounded-full px-2 py-1 font-mono text-[11px] tracking-wide transition-colors ${
            idioma === i.id ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"
          }`}
        >
          {i.curto}
        </button>
      ))}
    </div>
  );
}
