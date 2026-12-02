import type { ReactNode } from "react";
import type { Fonte } from "@/lib/conteudo/fonte";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";

/**
 * O bloco que fecha as páginas de leitura: as fontes, separadas do resto por
 * uma régua e com o título em cinza, porque é o que sustenta tudo acima e não
 * mais uma seção do assunto.
 *
 * Estava copiado em seis páginas (período, figura, episódio, nação, eleição,
 * nota), cada cópia já com uma diferença de classe.
 */
export function ListaDeFontes({ fontes, titulo }: { fontes: Fonte[]; titulo?: ReactNode }) {
  if (fontes.length === 0) return null;
  return (
    <section className="mt-24 border-t border-zinc-800 pt-10 md:mt-32">
      <h2 className="font-serif text-3xl leading-tight tracking-tight text-zinc-400 md:text-4xl">
        {titulo ??
          (fontes.length === 1 ? <L pt="Fonte" en="Source" es="Fuente" /> : <L pt="Fontes" en="Sources" es="Fuentes" />)}
      </h2>
      <ul className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
        {fontes.map((f) => (
          <li key={f.id} className="border-l border-zinc-800 pl-5">
            <p className="text-sm leading-relaxed [text-wrap:pretty]">
              {f.url ? (
                <a
                  href={f.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-200 underline decoration-amber-500/40 underline-offset-4 transition-colors hover:text-amber-500 hover:decoration-amber-500"
                >
                  {f.titulo}
                </a>
              ) : (
                <span className="text-zinc-300">{f.titulo}</span>
              )}
            </p>
            <p className="mt-1 font-mono text-[10px] tracking-wide text-zinc-500">
              {[f.autor, f.publicacao, f.data && <Data key="d" v={f.data} />]
                .filter(Boolean)
                .flatMap((x, i) => (i === 0 ? [x] : [" · ", x]))}
            </p>
            {f.citacao && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-500 [text-wrap:pretty]">{f.citacao}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
