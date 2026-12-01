import { StatusBadge } from "./StatusBadge";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";
import { PorIdioma } from "@/components/i18n/PorIdioma";
import type { Variantes } from "@/lib/conteudo/traducoes";
import type { Alegacao } from "@/lib/conteudo/alegacao";
import type { Fonte } from "@/lib/conteudo/fonte";

/**
 * Uma alegação e o que a sustenta.
 *
 * A lista de fontes NUNCA fica vazia: o schema exige ao menos uma e a
 * integridade referencial garante que os ids existem. É a promessa editorial
 * do projeto tornada mecânica.
 */
export function AlegacaoCard({
  alegacao,
  fontes,
  variantes,
}: {
  alegacao: Alegacao;
  fontes: Fonte[];
  /** A alegação nos três idiomas (`variantes()`); sem ela, o português. O status e as fontes não mudam. */
  variantes?: Variantes<Alegacao>;
}) {
  const v = variantes ?? { pt: alegacao, en: alegacao, es: alegacao };
  const citadas = fontes.filter((f) => alegacao.fontes.includes(f.id));

  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <header className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-xl leading-snug text-zinc-50 [text-wrap:balance]">
          <PorIdioma pt={v.pt.enunciado} en={v.en.enunciado} es={v.es.enunciado} />
        </h3>
        <StatusBadge status={alegacao.status} />
      </header>

      {alegacao.data && (
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          <Data v={alegacao.data} />
        </p>
      )}

      {alegacao.nota && (
        <p className="mt-2 border-l-2 border-zinc-700 pl-3 text-xs leading-relaxed text-zinc-400">
          <PorIdioma pt={v.pt.nota} en={v.en.nota} es={v.es.nota} />
        </p>
      )}

      <footer className="mt-3 border-t border-zinc-800 pt-2">
        <p className="mb-1 text-[10px] uppercase tracking-wide text-zinc-600">
          {citadas.length === 1 ? <L pt="Fonte" en="Source" es="Fuente" /> : <L pt="Fontes" en="Sources" es="Fuentes" />}
        </p>
        <ul className="space-y-1">
          {citadas.map((f) => (
            <li key={f.id} className="text-xs text-zinc-400">
              {f.url ? (
                <a
                  href={f.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-zinc-200 underline decoration-amber-500/40 underline-offset-4 hover:text-amber-500"
                >
                  {f.titulo}
                </a>
              ) : (
                f.titulo
              )}
              {f.autor && <span className="text-zinc-600"> · {f.autor}</span>}
              {f.publicacao && <span className="text-zinc-600"> · {f.publicacao}</span>}
              {f.data && (
                <span className="text-zinc-600"> · <Data v={f.data} /></span>
              )}
            </li>
          ))}
        </ul>
      </footer>
    </article>
  );
}
