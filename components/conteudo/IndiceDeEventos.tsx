"use client";

import { useEffect, useRef, useState } from "react";
import { useIdioma } from "@/lib/i18n/idioma";

interface Item {
  id: string;
  ano: string;
  titulo: string;
  /** O título nos outros idiomas; sem ele, o português. */
  en?: string;
  es?: string;
}

/**
 * O índice lateral do período: um trilho com os acontecimentos, que acende o
 * que está na leitura agora e rola sozinho para mantê-lo à vista. Antes era
 * uma lista com a barra de rolagem padrão do sistema, grossa e com setas.
 */
export function IndiceDeEventos({ itens }: { itens: Item[] }) {
  const [idioma] = useIdioma();
  const [ativo, setAtivo] = useState<string | null>(null);
  const lista = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const alvos = itens.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (alvos.length === 0 || !("IntersectionObserver" in window)) return;
    /* A faixa de leitura é o terço de cima da tela, abaixo da barra do topo. */
    const obs = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visivel) setAtivo(visivel.target.id);
      },
      { rootMargin: "-56px 0px -66% 0px" }
    );
    alvos.forEach((a) => obs.observe(a));
    return () => obs.disconnect();
  }, [itens]);

  useEffect(() => {
    /*
     * Rola só a caixa do índice, deixando o item a um terço do alto. Com
     * `scrollIntoView` o navegador podia rolar a página junto.
     */
    const caixa = lista.current?.parentElement;
    const item = ativo && lista.current?.querySelector(`[data-id="${CSS.escape(ativo)}"]`);
    if (!caixa || !item) return;
    const d = item.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
    caixa.scrollTo({ top: caixa.scrollTop + d - caixa.clientHeight / 3, behavior: "smooth" });
  }, [ativo]);

  return (
    <ol ref={lista} className="border-l border-zinc-800">
      {itens.map((i) => {
        const aceso = i.id === ativo;
        return (
          <li key={i.id} data-id={i.id}>
            <a
              href={`#${i.id}`}
              aria-current={aceso ? "location" : undefined}
              className={`-ml-px grid grid-cols-[2.5rem_1fr] gap-2 border-l py-1.5 pl-3 pr-1 text-xs leading-snug transition-colors [text-wrap:pretty] ${
                aceso
                  ? "border-amber-500 text-zinc-100"
                  : "border-transparent text-zinc-500 hover:border-zinc-600 hover:text-zinc-200"
              }`}
            >
              <span className={`font-mono text-[10px] ${aceso ? "text-amber-500" : "text-zinc-600"}`}>{i.ano}</span>
              <span>{(idioma === "en" ? i.en : idioma === "es" ? i.es : undefined) ?? i.titulo}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
