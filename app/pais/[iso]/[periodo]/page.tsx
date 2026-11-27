import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura, Prosa } from "@/components/conteudo/Prosa";
import { SeletorDeTema } from "@/components/conteudo/SeletorDeTema";
import { AbrirEventoDoHash } from "@/components/conteudo/AbrirEventoDoHash";
import type { Evento } from "@/lib/conteudo/evento";
import { FotoHistorica } from "@/components/conteudo/FotoHistorica";
import { anteriorAFotografia } from "@/lib/conteudo/imagem";
import { eventosDoPeriodo, eventosPorParagrafo } from "@/lib/conteudo/evento";
import { conexoesDoEvento } from "@/lib/conteudo/conexao";
import { ConexoesDoEvento } from "@/components/conteudo/ConexoesDoEvento";
import { obrasDoPeriodo, ROTULO_GENERO } from "@/lib/conteudo/obra";
import { episodiosDoPeriodo, imagensDe } from "@/lib/conteudo/episodio";
import { nacoesDoPeriodo } from "@/lib/conteudo/nacao";
import { figurasDoPeriodo } from "@/lib/conteudo/figura";
import { vizinhosDe } from "@/lib/conteudo/pais";
import { notasDoAlvo } from "@/lib/conteudo/nota";
import { anoFracionarioDe, rotuloDeData } from "@/lib/conteudo/tempo";

const RAIZ = path.join(process.cwd(), "conteudo");

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.paises.flatMap((p) =>
    p.periodos.map((per) => ({ iso: p.iso, periodo: per.id }))
  );
}

/**
 * O período por dentro, na forma do memorial da Segunda Guerra.
 *
 * A régua vertical em degradê amber, o ponto por acontecimento, a data numa
 * coluna própria em mono e o título em serifa de display — é o mesmo objeto que
 * a central do país usa para listar os períodos, e é de propósito: descer do
 * país para o período não troca de linguagem, só de escala. Lá cada ponto é um
 * regime; aqui cada ponto é um dia.
 *
 * A foto entra onde o template original põe a dele, com uma diferença que o
 * original não tem: crédito e licença embaixo, exigidos pelo schema.
 */
// Next 16: params é Promise e precisa de await.
export default async function PeriodoPage({
  params,
}: {
  params: Promise<{ iso: string; periodo: string }>;
}) {
  const { iso, periodo: periodoId } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);

  const pais = acervo.paises.find((p) => p.iso === iso);
  if (!pais) notFound();

  const periodo = pais.periodos.find((p) => p.id === periodoId);
  if (!periodo) notFound();

  const fontes = acervo.fontes.filter((f) => periodo.fontes.includes(f.id));
  const eventos = eventosDoPeriodo(acervo.eventos, iso, periodo);
  const fontesPorId = new Map(acervo.fontes.map((f) => [f.id, f]));
  const obras = obrasDoPeriodo(acervo.obras ?? [], iso, periodo);
  const figuras = figurasDoPeriodo(acervo.figuras, iso, periodo);
  const notas = notasDoAlvo(acervo.notas, periodo.id);
  const episodios = episodiosDoPeriodo(acervo.episodios, periodo.id);
  const nacoes = nacoesDoPeriodo(acervo.nacoes, periodo.id);
  const { anterior, proximo } = vizinhosDe(pais, periodo.id);

  /*
   * Contíguo e terminando em traço quando o período está em curso. As duas
   * coisas são regra do projeto com teste em cima: "hoje" num site estático
   * envelhece sozinho, e qualquer data no lugar do traço seria data inventada.
   */
  const intervalo = `${rotuloDeData(periodo.inicio)}–${
    periodo.fim ? rotuloDeData(periodo.fim) : ""
  }`;

  /*
   * A prosa sai em parágrafos para cada um levar, na margem, os eventos de que
   * fala. Sem texto, um parágrafo vazio segura os eventos para não sumirem.
   */
  const paragrafos = periodo.textoMdx ? periodo.textoMdx.split(/\n\n+/) : [""];
  const porParagrafo = eventosPorParagrafo(paragrafos, eventos);

  /* Faixa dos períodos do país, proporcional ao tempo de cada um. */
  const agora = String(new Date().getFullYear());
  const faixa = pais.periodos.map((p) => ({
    p,
    anos: Math.max(1, anoFracionarioDe(p.fim ?? agora) - anoFracionarioDe(p.inicio)),
  }));

  const nota = (e: Evento) => (
    <li key={e.id} id={e.id} className="scroll-mt-24">
      <details className="group/nota rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 lg:rounded-none lg:border-0 lg:border-l-2 lg:border-amber-500 lg:bg-transparent lg:px-0 lg:py-0.5 lg:pl-3">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <time className="font-mono text-[11px] text-amber-500">{rotuloDeData(e.data)}</time>
          <h3 className="font-serif text-lg leading-snug text-zinc-100 transition-colors [text-wrap:balance] group-hover/nota:text-amber-500 lg:text-base">
            {e.titulo}
          </h3>
        </summary>
        <div className="mt-2 space-y-3 text-zinc-400">
          {e.paises.length > 1 && (
            <p className="font-mono text-[10px] tracking-wide text-zinc-600">
              também: {e.paises.filter((x) => x !== iso).join(", ")}
            </p>
          )}
          <Prosa texto={e.textoMdx} alvos={alvos} />
          {e.imagem && (
            <FotoHistorica imagem={e.imagem} anteriorAFotografia={anteriorAFotografia(e.data)} />
          )}
          <ConexoesDoEvento {...conexoesDoEvento(acervo, e.id)} fontes={fontesPorId} />
        </div>
      </details>
    </li>
  );

  return (
    <main className="atlas-tema min-h-screen bg-zinc-950 text-zinc-100">
      <AbrirEventoDoHash />
      <div className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link
            href={`/pais/${pais.iso}`}
            className="text-sm text-zinc-400 transition-colors hover:text-amber-500"
          >
            ← {pais.nome}
          </Link>
          <SeletorDeTema />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6">
        {/* Onde este período cai na história do país; cada trecho leva ao seu período. */}
        <div aria-label={`Períodos de ${pais.nome}`} className="mt-8 flex h-2 gap-0.5 overflow-hidden rounded-full">
          {faixa.map(({ p, anos }) => (
            <Link
              key={p.id}
              href={`/pais/${pais.iso}/${p.id}`}
              title={`${p.rotulo} · ${rotuloDeData(p.inicio)}${p.fim ? ` a ${rotuloDeData(p.fim)}` : ""}`}
              aria-label={p.rotulo}
              style={{ flexGrow: anos }}
              className={`basis-0 transition-colors ${
                p.id === periodo.id ? "bg-amber-500" : "bg-zinc-800 hover:bg-zinc-600"
              }`}
            />
          ))}
        </div>

        <header className="mt-12 grid items-end gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <p className="font-mono text-sm tracking-wider text-amber-500">
              {pais.nome.toUpperCase()} · {intervalo}
            </p>
            <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
              {periodo.rotulo}
            </h1>
            <p className="mt-5 max-w-[32ch] font-serif text-2xl italic leading-snug text-zinc-400 [text-wrap:balance]">
              {periodo.regime}
            </p>
            {eventos.length + obras.length > 0 && (
              <dl className="mt-8 flex gap-8 text-xs text-zinc-500">
                {(
                  [
                    [eventos.length, "acontecimentos"],
                    [obras.length, "obras escritas"],
                    [fontes.length, fontes.length === 1 ? "fonte" : "fontes"],
                  ] as const
                ).map(([n, r]) => (
                  <div key={r} className="flex flex-col-reverse">
                    <dt>{r}</dt>
                    <dd className="font-serif text-3xl text-zinc-100">{n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {periodo.imagem && (
            /*
              A imagem abre o período, ao lado do título: é ela que dá lugar e
              época ao que vem a seguir. Feita durante o período, não sobre ele.
            */
            <FotoHistorica
              imagem={periodo.imagem}
              anteriorAFotografia={anteriorAFotografia(periodo.fim)}
            />
          )}
        </header>

        {/*
          A leitura. Cada parágrafo leva na margem os acontecimentos de que fala
          (`eventosPorParagrafo`), e à esquerda fica o índice de todos. No celular
          a margem desce para baixo do parágrafo, em cartões. Antes os eventos
          vinham numa lista longa depois do texto, longe do parágrafo que os conta.
        */}
        <div className="mt-20 grid gap-x-12 lg:grid-cols-[11rem_minmax(0,1fr)]">
          {eventos.length > 0 ? (
            <aside className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] self-start overflow-auto lg:block">
              <p className="mb-3 font-mono text-[11px] tracking-widest text-zinc-500">ACONTECIMENTOS</p>
              <ol className="space-y-0.5">
                {eventos.map((e) => (
                  <li key={e.id}>
                    <a
                      href={`#${e.id}`}
                      className="grid grid-cols-[2.6rem_1fr] gap-1.5 rounded-md px-1.5 py-1 text-xs leading-snug text-zinc-500 transition-colors hover:bg-amber-500/10 hover:text-zinc-100"
                    >
                      <span className="font-mono text-[10px] text-zinc-600">{rotuloDeData(e.data).slice(0, 4)}</span>
                      <span>{e.titulo}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </aside>
          ) : (
            <div className="hidden lg:block" />
          )}
          <article>
            {paragrafos.map((texto, i) => {
              const deste = porParagrafo[i];
              return (
                <div key={i} className="grid gap-x-10 lg:grid-cols-[minmax(0,40rem)_1fr]">
                  {texto ? <ParagrafoDeLeitura texto={texto} alvos={alvos} capitular={i === 0} /> : <div />}
                  {deste.length > 0 && (
                    <div className="mb-8 lg:mb-5 lg:pt-1.5">
                      <ol className="space-y-3 lg:space-y-4">{deste.slice(0, 3).map(nota)}</ol>
                      {deste.length > 3 && (
                        <details className="mt-3 lg:mt-4">
                          <summary className="inline-block cursor-pointer list-none rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-500 [&::-webkit-details-marker]:hidden">
                            + {deste.length - 3} acontecimentos
                          </summary>
                          <ol className="mt-3 space-y-3 lg:space-y-4">{deste.slice(3).map(nota)}</ol>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </article>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10 md:py-20">
        {obras.length > 0 && (
          /*
            O que se escrevia no período, não o que se escreveu depois sobre
            ele: a obra mora no ano da publicação. Cartão sem link, como o de
            episódio, porque a obra não tem página própria — ainda.
          */
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Literatura
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                ESCRITA NESTE PERÍODO
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {obras.map((o) => (
                <li
                  key={o.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-serif text-xl text-zinc-50 [text-wrap:balance]">
                      {o.titulo}
                      {o.tituloOriginal && (
                        <span className="ml-2 text-base italic text-zinc-500">
                          {o.tituloOriginal}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tracking-wider text-amber-500/70">
                      {rotuloDeData(o.data)} · {ROTULO_GENERO[o.genero].toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs tracking-wide text-zinc-500">
                    {o.autor}
                  </p>
                  <div className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 [text-wrap:balance]">
                    <Prosa texto={o.textoMdx} alvos={alvos} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {nacoes.length > 0 && (
          /*
            Distinta de "Estados neste território", logo abaixo: aquela lista
            quem tinha soberania e some quando a divisão acaba; esta lista quem
            é nação DENTRO do Estado, e por isso atravessa a União de 1707 sem
            se apagar. É a diferença entre a Escócia de 1600 e a de 1800.
          */
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Nações neste Estado
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                SEM SOBERANIA PRÓPRIA, COM IDENTIDADE RECONHECIDA
              </p>
            </div>
            <ul className="space-y-3">
              {nacoes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/nacao/${n.id}`}
                    className="group block rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 transition-colors hover:border-amber-500/30"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-serif text-xl text-zinc-50 group-hover:text-amber-500/90">
                        {n.nome}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                        {n.outrosNomes.join(" · ")}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {episodios.length > 0 && (
          /*
            Um recorte que não coube no período: curto demais para virar um,
            específico demais para diluir na prosa. Fica aqui como porta, e o
            texto do episódio mora em página própria — com as imagens, que é
            o que ele tem e o período não.
          */
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Episódios
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                DENTRO DESTE PERÍODO
              </p>
            </div>
            <ul className="space-y-3">
              {episodios.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/episodio/${e.id}`}
                    className="group block rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 transition-colors hover:border-amber-500/30"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-serif text-xl text-zinc-50 group-hover:text-amber-500/90">
                        {e.titulo}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                        {rotuloDeData(e.inicio)}–
                        {e.fim ? rotuloDeData(e.fim) : ""} ·{" "}
                        {imagensDe(e)} IMAGENS
                      </span>
                    </div>
                    {e.subtitulo && (
                      <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                        {e.subtitulo}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {periodo.entidades.length >= 2 && (
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Estados neste território
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                {periodo.entidades.length} AO MESMO TEMPO
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {periodo.entidades.map((e) => (
                <div
                  key={e.nome}
                  className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 transition-colors hover:border-amber-500/30"
                >
                  <h3 className="font-serif text-lg text-zinc-50">{e.nome}</h3>
                  <p className="mt-0.5 font-mono text-[11px] tracking-wide text-zinc-500">
                    {e.regime}
                  </p>
                  <div className="text-zinc-400">
                    <Prosa texto={e.textoMdx} alvos={alvos} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              O mapa desenha este território como uma forma só. A fronteira entre
              estes Estados exigiria geometria histórica, que o atlas ainda não tem —
              por isso o país aparece hachurado no globo neste período.
            </p>
          </section>
        )}

        {figuras.length > 0 && (
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Figuras com cargo no período
              </h2>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {figuras.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/figura/${f.id}`}
                    className="group block rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-amber-500/30"
                  >
                    <span className="font-serif text-lg text-zinc-50 group-hover:text-amber-500/90">
                      {f.nome}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {notas.length > 0 && (
          /*
            Aponta para a nota, nunca inclui o texto dela. Misturar as duas
            camadas apagaria a diferença entre o que tem lastro e o que é
            rascunho de estudo — que é a diferença que o atlas existe para
            manter.

            O rodapé mudou de redação junto com a revisão das notas: dizer "sem
            revisão e sem fonte" das que já foram conferidas seria falso, e
            dizer que todas foram seria pior. Quem decide é o dado.
          */
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                Anotações
              </h2>
            </div>
            <ul className="space-y-2">
              {notas.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/nota/${n.id}`}
                    className="group flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 transition-colors hover:border-amber-500/30"
                  >
                    <span className="font-serif text-lg text-zinc-50 group-hover:text-amber-500/90">
                      {n.titulo}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                      {n.fontes.length > 0
                        ? `REVISADA · ${n.fontes.length} FONTE(S)`
                        : "RASCUNHO DO COFRE"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              Caderno de leitura. As marcadas como revisadas foram conferidas e têm
              fonte; as outras seguem como vieram do cofre, sem revisão.
            </p>
          </section>
        )}

        {fontes.length > 0 && (
          /*
            Fecha a página como o memorial fecha a dele: régua em degradê,
            título grande em cinza e o bloco final apartado do resto. Aqui o
            lugar do "In Memoriam" é o das fontes, que é o que sustenta tudo
            acima.
          */
          <section className="mt-24 md:mt-32">
            <div className="mb-10 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
            <h2 className="font-serif text-3xl leading-tight tracking-tight text-zinc-400 md:text-4xl">
              {fontes.length === 1 ? "Fonte" : "Fontes"}
            </h2>
            <ul className="mt-8 space-y-5">
              {fontes.map((f) => (
                <li key={f.id} className="border-l-2 border-zinc-800 pl-5">
                  <p className="text-sm leading-relaxed">
                    {f.url ? (
                      <a
                        href={f.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-500/80 hover:text-amber-500 hover:underline"
                      >
                        {f.titulo}
                      </a>
                    ) : (
                      <span className="text-zinc-300">{f.titulo}</span>
                    )}
                  </p>
                  <p className="mt-1 font-mono text-[10px] tracking-wide text-zinc-600">
                    {[f.autor, f.publicacao, f.data && rotuloDeData(f.data)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {f.citacao && (
                    <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                      {f.citacao}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/*
          Atravessar o país lendo. Sem isto, ler a China inteira exigiria
          voltar ao índice dezesseis vezes.
        */}
        <nav className="mt-24 grid gap-4 sm:grid-cols-2">
          {anterior ? (
            <Link
              href={`/pais/${pais.iso}/${anterior.id}`}
              className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-left transition-colors hover:border-amber-500/50"
            >
              <span className="block font-mono text-[10px] tracking-widest text-zinc-600">
                ← ANTERIOR
              </span>
              <span className="mt-1 block font-serif text-2xl text-zinc-100 group-hover:text-amber-500">
                {anterior.rotulo}
              </span>
            </Link>
          ) : null}

          {proximo && (
            <Link
              href={`/pais/${pais.iso}/${proximo.id}`}
              className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-right transition-colors hover:border-amber-500/50 sm:col-start-2"
            >
              <span className="block font-mono text-[10px] tracking-widest text-zinc-600">
                SEGUINTE →
              </span>
              <span className="mt-1 block font-serif text-2xl text-zinc-100 group-hover:text-amber-500">
                {proximo.rotulo}
              </span>
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}
