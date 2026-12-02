"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { marcarCitacoes, fontesCitadas } from "@/lib/tutor/citacoes";
import type { FonteDoTutor } from "@/lib/tutor/contexto";
import { useTextos } from "@/lib/i18n/textos";
import { TEXTOS_TUTOR } from "./textos";

export interface TurnoDoTutor {
  id: string;
  papel: "user" | "assistant";
  texto: string;
  raciocinio?: string;
  /** Segundos pensando, medidos do primeiro delta de raciocínio ao primeiro de texto. */
  pensou?: number;
  estado: "transmitindo" | "ok" | "erro" | "recusa" | "interrompido";
  erro?: string;
  bruto?: unknown;
  modelo?: string;
}

/**
 * Uma resposta do tutor: raciocínio que dobra, texto com citações numeradas e,
 * embaixo, as fontes do dossiê que ela de fato citou.
 *
 * A linguagem é a do dossiê: a citação é o mesmo número sobrescrito âmbar da
 * página, e a fonte citada aparece com o mesmo rótulo da lista de fontes.
 */
export function Resposta({
  turno,
  fontes,
  onRefazer,
}: {
  turno: TurnoDoTutor;
  fontes: readonly FonteDoTutor[];
  onRefazer?: () => void;
}) {
  const t = useTextos(TEXTOS_TUTOR);
  const [abrirRaciocinio, setAbrirRaciocinio] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const pensando = turno.estado === "transmitindo" && !turno.texto;
  const citadas = fontesCitadas(turno.texto, fontes.length);
  const porN = new Map(fontes.map((f) => [f.n, f]));

  async function copiar() {
    try {
      await navigator.clipboard.writeText(turno.texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* sem permissão de área de transferência: o botão só não confirma */
    }
  }

  return (
    <article className="group/resp" aria-busy={turno.estado === "transmitindo"}>
      {(turno.raciocinio || pensando) && (
        <div className="mb-2">
          <button
            type="button"
            onClick={() => setAbrirRaciocinio((x) => !x)}
            aria-expanded={abrirRaciocinio}
            disabled={!turno.raciocinio}
            className="font-mono text-[11px] tracking-wide text-zinc-500 hover:text-zinc-300 disabled:hover:text-zinc-500"
          >
            {pensando ? (
              <span className="tutor-brilho">{t("pensando")}</span>
            ) : (
              <>
                {abrirRaciocinio ? "▾" : "▸"}{" "}
                {turno.pensou ? t("pensouPor", { segundos: turno.pensou }) : t("pensou")}
              </>
            )}
          </button>
          {abrirRaciocinio && turno.raciocinio && (
            <p className="mt-1.5 whitespace-pre-wrap border-l border-zinc-800 pl-3 text-sm text-zinc-500">
              {turno.raciocinio}
            </p>
          )}
        </div>
      )}

      {turno.texto && (
        <div className="tutor-md text-[15px] leading-relaxed text-zinc-200">
          <ReactMarkdown
            components={{
              a: ({ href, children }) => {
                const m = href?.match(/^#fonte-(\d+)$/);
                if (m) {
                  const f = porN.get(Number(m[1]));
                  return (
                    <sup>
                      <a
                        href={f?.url ?? `#fontes`}
                        target={f?.url ? "_blank" : undefined}
                        rel="noreferrer"
                        title={f?.rotulo}
                        className="px-0.5 font-mono text-[11px] text-amber-500 no-underline hover:text-amber-300"
                      >
                        {children}
                      </a>
                    </sup>
                  );
                }
                if (href === "#sem-fonte")
                  return (
                    <sup
                      title={t("numeroSemFonte")}
                      className="px-0.5 font-mono text-[11px] text-rose-400 line-through"
                    >
                      {children}
                    </sup>
                  );
                return (
                  <a href={href} target="_blank" rel="noreferrer" className="text-amber-400 underline">
                    {children}
                  </a>
                );
              },
            }}
          >
            {marcarCitacoes(turno.texto, fontes.length)}
          </ReactMarkdown>
          {turno.estado === "transmitindo" && <span className="tutor-cursor" aria-hidden />}
        </div>
      )}

      {turno.estado === "recusa" && (
        <p className="mt-2 text-sm text-zinc-400">
          {t("recusaModelo")}
        </p>
      )}
      {turno.estado === "erro" && (
        <p role="alert" className="mt-2 text-sm text-rose-400">
          {t("naoRespondeu", { erro: turno.erro ?? "" })}
        </p>
      )}
      {turno.estado === "interrompido" && <p className="mt-2 text-sm text-zinc-500">{t("interrompido")}</p>}

      {citadas.length > 0 && turno.estado !== "transmitindo" && (
        <ol className="mt-3 space-y-1 border-t border-zinc-800 pt-2">
          {citadas.map((n) => (
            <li key={n} className="flex gap-2 text-xs text-zinc-500">
              <span className="font-mono text-amber-500">{n}</span>
              {porN.get(n)?.url ? (
                <a href={porN.get(n)!.url} target="_blank" rel="noreferrer" className="hover:text-zinc-300">
                  {porN.get(n)!.rotulo}
                </a>
              ) : (
                <span>{porN.get(n)?.rotulo}</span>
              )}
            </li>
          ))}
        </ol>
      )}

      {turno.estado !== "transmitindo" && (
        <div className="mt-2 flex gap-3 font-mono text-[11px] text-zinc-600 opacity-100 transition-opacity sm:opacity-0 sm:group-hover/resp:opacity-100 sm:focus-within:opacity-100">
          {turno.texto && (
            <button type="button" onClick={copiar} className="hover:text-zinc-300">
              {copiado ? t("copiado") : t("copiar")}
            </button>
          )}
          {onRefazer && (
            <button type="button" onClick={onRefazer} className="hover:text-zinc-300">
              {t("refazer")}
            </button>
          )}
          {turno.modelo && <span className="ml-auto">{turno.modelo}</span>}
        </div>
      )}
    </article>
  );
}
