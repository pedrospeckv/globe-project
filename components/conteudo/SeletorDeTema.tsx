"use client";

import { useTema } from "@/components/atlas/useTema";
import { useTextos } from "@/lib/i18n/textos";
import { TEXTOS_SELETOR_DE_TEMA } from "./SeletorDeTema.textos";

/* Traço 1.5 e `currentColor`, como os ícones das alas (`IconesAla`). */
const svg = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
  className: "size-[18px]",
};

/**
 * Dia/Noite como ícone, na barra do topo de toda página. O ícone mostra para
 * onde o clique leva — a lua no Dia, o sol na Noite —, que é o que o rótulo
 * acessível também diz.
 */
export function SeletorDeTema() {
  const [tema, escolher] = useTema();
  const claro = tema === "claro";
  const t = useTextos(TEXTOS_SELETOR_DE_TEMA);
  const rotulo = claro ? t("mudarParaNoite") : t("mudarParaDia");
  return (
    <button
      type="button"
      onClick={() => escolher(claro ? "escuro" : "claro")}
      aria-label={rotulo}
      title={rotulo}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-zinc-800 text-zinc-400 transition hover:border-amber-500/50 hover:text-amber-500 active:scale-95"
    >
      {claro ? (
        <svg {...svg}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
        </svg>
      ) : (
        <svg {...svg}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
    </button>
  );
}
