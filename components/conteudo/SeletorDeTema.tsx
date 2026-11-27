"use client";

import { useTema } from "@/components/atlas/useTema";

/** Dia/Noite nas páginas de leitura, o mesmo tema guardado da página do mapa. */
export function SeletorDeTema() {
  const [tema, escolher] = useTema();
  return (
    <div role="group" aria-label="Tema" className="flex rounded-lg border border-zinc-800 p-0.5 text-xs">
      {(["claro", "escuro"] as const).map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => escolher(t)}
          aria-pressed={tema === t}
          className={`rounded-md px-2.5 py-1 transition-colors ${
            tema === t ? "bg-amber-500/15 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"
          }`}
        >
          {t === "claro" ? "Dia" : "Noite"}
        </button>
      ))}
    </div>
  );
}
