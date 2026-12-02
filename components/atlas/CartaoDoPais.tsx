"use client";

import Link from "next/link";
import { resumoDe, type Pais, type Periodo } from "@/lib/conteudo/pais";
import { rotuloDeData } from "@/lib/conteudo/tempo";
import { nomeDoPais } from "@/lib/i18n/paises";
import { useTextos } from "@/lib/i18n/textos";
import { TEXTOS_CARTAO_DO_PAIS } from "./textos/CartaoDoPais.textos";

interface Props {
  /** País do acervo, ou `null` quando o ponto clicado ainda não tem dossiê. */
  pais: Pais | null;
  /** Nome do território sem dossiê, como a geometria o traz. */
  nomeSemDossie?: string | null;
  periodo: Periodo | null;
  /** A entidade da base no ponto clicado: "Holy Roman Empire" em 1337, onde hoje é a Alemanha. */
  entidade?: string | null;
  ano?: string;
  onFechar: () => void;
}

/** Tira a marcação do Markdown para o resumo caber num cartão. */
function semMarcacao(t: string): string {
  return t.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_#>`]/g, "").trim();
}

/**
 * O que o clique num país abre: o período em vigor na data da barra, com a
 * imagem, um resumo e a porta para o dossiê. Antes o clique só selecionava e
 * escrevia uma linha embaixo do mapa, e quem esperava entrar no país não entrava.
 */
export function CartaoDoPais({ pais, nomeSemDossie, periodo, entidade, ano, onFechar }: Props) {
  const t = useTextos(TEXTOS_CARTAO_DO_PAIS);
  const nome = pais ? nomeDoPais(pais.nome, t.idioma) : (nomeSemDossie ?? "");
  return (
    <section
      aria-label={t("paisSelecionado")}
      className="fixed inset-x-3 bottom-3 z-30 max-h-[70dvh] overflow-auto rounded-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-3 sm:max-h-none sm:w-80 sm:max-w-[calc(100%-1.5rem)] sm:overflow-hidden border border-zinc-700/60 bg-zinc-950/80 shadow-2xl shadow-black/30 backdrop-blur-xl"
    >
      {periodo?.imagem && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem do Commons, já hospedada lá
        <img src={periodo.imagem.url} alt={periodo.imagem.alt} className="aspect-video w-full object-cover" />
      )}
      <div className="space-y-2 p-4">
        {entidade && (
          <p className="text-xs text-zinc-400 [text-wrap:balance]">
            {t("pontoEm", { ano: ano ?? "" })}<span className="text-zinc-200">{entidade}</span>
          </p>
        )}
        <h2 className="font-serif text-3xl leading-none tracking-tight text-zinc-100 [text-wrap:balance]">{nome}</h2>
        {!pais ? (
          <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
            {t("semDossie")}
          </p>
        ) : periodo ? (
          <>
            <p className="text-[15px] font-medium leading-snug text-zinc-200 [text-wrap:balance]">{periodo.rotulo}</p>
            <p className="text-xs text-zinc-400 [text-wrap:balance]">
              {periodo.regime} · {t("intervalo", {
                inicio: rotuloDeData(periodo.inicio, t.idioma),
                fim: periodo.fim ? rotuloDeData(periodo.fim, t.idioma) : t("hoje"),
              })}
            </p>
            {resumoDe(periodo) && (
              <p className="line-clamp-4 text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
                {semMarcacao(resumoDe(periodo)!)}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm leading-relaxed text-zinc-400">{t("naoExistia", { nome })}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {pais ? (
            <Link
              href={periodo ? `/pais/${pais.iso}/${periodo.id}` : `/pais/${pais.iso}`}
              className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:brightness-110 active:scale-[0.98]"
            >
              {t("abrirDossie")}
            </Link>
          ) : (
            <a
              href="https://github.com/pedrospeckv/globe-project/blob/master/CONTRIBUTING.md"
              className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              {t("comoContribuir")}
            </a>
          )}
          {pais && periodo && (
            /* `#tutor` abre o painel do tutor já na chegada: ver `Tutor`. */
            <Link
              href={`/pais/${pais.iso}/${periodo.id}#tutor`}
              className="rounded-xl border border-amber-500/50 px-4 py-2 text-sm text-amber-300 transition-colors hover:border-amber-400 hover:bg-amber-500/10"
            >
              {t("perguntar")}
            </Link>
          )}
          <button
            type="button"
            onClick={onFechar}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-400 hover:bg-zinc-800"
          >
            {t("fechar")}
          </button>
        </div>
      </div>
    </section>
  );
}
