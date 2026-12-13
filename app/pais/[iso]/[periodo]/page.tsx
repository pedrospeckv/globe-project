import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura, Prosa } from "@/components/conteudo/Prosa";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { AbrirEventoDoHash } from "@/components/conteudo/AbrirEventoDoHash";
import { IndiceDeEventos } from "@/components/conteudo/IndiceDeEventos";
import type { Evento } from "@/lib/conteudo/evento";
import { FotoHistorica } from "@/components/conteudo/FotoHistorica";
import { anteriorAFotografia } from "@/lib/conteudo/imagem";
import { eventosDoPeriodo, eventosPorParagrafo } from "@/lib/conteudo/evento";
import { conexoesDoEvento } from "@/lib/conteudo/conexao";
import { acervoNoIdioma } from "@/lib/conteudo/acervo-idioma";
import { ConexoesDoEvento } from "@/components/conteudo/ConexoesDoEvento";
import { obrasDoPeriodo, ROTULO_GENERO, ROTULO_GENERO_POR_IDIOMA } from "@/lib/conteudo/obra";
import { episodiosDoPeriodo, imagensDe } from "@/lib/conteudo/episodio";
import { nacoesDoPeriodo } from "@/lib/conteudo/nacao";
import { figurasDoPeriodo } from "@/lib/conteudo/figura";
import { vizinhosDe } from "@/lib/conteudo/pais";
import { notasDoAlvo } from "@/lib/conteudo/nota";
import { anoFracionarioDe, rotuloDeAnoHistorico, rotuloDeData } from "@/lib/conteudo/tempo";
import { Tutor } from "@/components/tutor/Tutor";
import { carregarTraducoes, rotulosDoPeriodo, variantes, type Variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";
import { NomeDoPais } from "@/components/i18n/NomeDoPais";
import { FaixaDePeriodos } from "@/components/conteudo/FaixaDePeriodos";
import { CapaDaObra } from "@/components/conteudo/CapaDaObra";
import { limparLigacoes, rotuloDeFonte, type ContextoDoPeriodo } from "@/lib/tutor/contexto";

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
  const traducoes = await carregarTraducoes(RAIZ);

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
  /*
   * O texto nos três idiomas. A margem de eventos é por ÍNDICE de parágrafo, então
   * uma tradução com outro número de parágrafos não serve: cai no português.
   */
  const vp = variantes(traducoes, `p:${periodo.id}`, periodo);
  const dividir = (v: typeof periodo): string[] => {
    const ps = v.textoMdx ? v.textoMdx.split(/\n\n+/) : [""];
    return ps.length === paragrafos.length ? ps : paragrafos;
  };
  const paragrafosEm: Variantes<string[]> = { pt: paragrafos, en: dividir(vp.en), es: dividir(vp.es) };
  const porParagrafo = eventosPorParagrafo(paragrafos, eventos);

  /* Faixa dos períodos do país, proporcional ao tempo de cada um. */
  const agora = String(new Date().getFullYear());
  const faixa = pais.periodos.map((p) => ({
    p,
    anos: Math.max(1, anoFracionarioDe(p.fim ?? agora) - anoFracionarioDe(p.inicio)),
  }));

  const nota = (e: Evento) => (
    <li key={e.id} id={e.id} className="scroll-mt-24">
      {em3(variantes(traducoes, `e:${e.id}`, e), (ev, lg) => (
        <details className="group/nota rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:rounded-none lg:border-0 lg:border-l-2 lg:border-amber-500 lg:bg-transparent lg:px-0 lg:py-0.5 lg:pl-3">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <time className="font-mono text-[11px] text-amber-500"><Data v={ev.data} /></time>
            <h3 className="font-serif text-lg leading-snug text-zinc-100 transition-colors [text-wrap:balance] group-hover/nota:text-amber-500 lg:text-base">
              {ev.titulo}
            </h3>
          </summary>
          <div className="mt-2 space-y-3 text-zinc-400">
            {ev.paises.length > 1 && (
              <p className="font-mono text-[10px] tracking-wide text-zinc-600">
                <L pt="também:" en="also:" es="también:" /> {ev.paises.filter((x) => x !== iso).join(", ")}
              </p>
            )}
            <Prosa texto={ev.textoMdx} alvos={alvos} />
            {ev.imagem && (
              <FotoHistorica imagem={ev.imagem} anteriorAFotografia={anteriorAFotografia(ev.data)} />
            )}
            <ConexoesDoEvento {...conexoesDoEvento(acervoNoIdioma(acervo, traducoes, lg), e.id)} fontes={fontesPorId} />
          </div>
        </details>
      ))}
    </li>
  );

  /*
   * O que o tutor recebe: só o que esta página já mostra, reduzido no servidor.
   * A ordem das fontes é a da lista do fim da página, e é ela que numera [n].
   */
  const contextoDoTutor: ContextoDoPeriodo = {
    pais: pais.nome,
    iso: pais.iso,
    rotulo: periodo.rotulo,
    regime: periodo.regime,
    intervalo,
    texto: limparLigacoes(periodo.textoMdx ?? ""),
    fontes: fontes.map((f, i) => ({
      n: i + 1,
      rotulo: rotuloDeFonte({ ...f, ano: f.data ? rotuloDeData(f.data) : undefined }),
      ...(f.url ? { url: f.url } : {}),
    })),
    eventos: eventos.map((e) => ({ data: rotuloDeData(e.data), titulo: e.titulo })),
    vizinhos: pais.periodos
      .filter((p) => p.id !== periodo.id)
      .map((p) => `${p.rotulo} (${rotuloDeData(p.inicio)}–${p.fim ? rotuloDeData(p.fim) : ""})`),
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <AbrirEventoDoHash />
      <Tutor contexto={contextoDoTutor} />
      <BarraDoTopo voltar={{ href: `/pais/${pais.iso}`, rotulo: pais.nome }} />

      <div className="mx-auto max-w-6xl px-6">
        {/* Onde este período cai na história do país; cada trecho leva ao seu período. */}
        <FaixaDePeriodos
          pais={pais.nome}
          atual={periodo.id}
          trechos={faixa.map(({ p, anos }) => ({
            id: p.id,
            href: `/pais/${pais.iso}/${p.id}`,
            anos,
            inicio: p.inicio,
            fim: p.fim,
            rotulo: rotulosDoPeriodo(traducoes, p),
          }))}
          className="mt-8 flex h-2 gap-0.5 overflow-hidden rounded-full"
          classeDoTrecho="basis-0 transition-colors bg-zinc-800 hover:bg-zinc-600"
          classeDoAtual="basis-0 transition-colors bg-amber-500"
        />

        <header className="mt-12 grid items-end gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <p className="font-mono text-sm tracking-wider text-amber-500">
              <NomeDoPais pt={pais.nome} caixaAlta /> · <Data v={periodo.inicio} />–{periodo.fim ? <Data v={periodo.fim} /> : ""}
            </p>
            {em3(vp, (per) => (
              <>
                <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
                  {per.rotulo}
                </h1>
                <p className="mt-5 max-w-[32ch] font-serif text-2xl italic leading-snug text-zinc-400 [text-wrap:balance]">
                  {per.regime}
                </p>
              </>
            ))}
            {eventos.length + obras.length > 0 && (
              <dl className="mt-8 flex gap-8 text-xs text-zinc-500">
                {(
                  [
                    [eventos.length, "acontecimentos", <L key="e" pt="acontecimentos" en="events" es="acontecimientos" />],
                    [obras.length, "obras", <L key="o" pt="obras escritas" en="written works" es="obras escritas" />],
                    [
                      fontes.length,
                      "fontes",
                      fontes.length === 1 ? (
                        <L pt="fonte" en="source" es="fuente" />
                      ) : (
                        <L pt="fontes" en="sources" es="fuentes" />
                      ),
                    ],
                  ] as const
                ).map(([n, k, rotulo]) => (
                  <div key={k} className="flex flex-col-reverse">
                    <dt>{rotulo}</dt>
                    <dd className="font-serif text-3xl text-zinc-100">{n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {periodo.imagem &&
            /*
              A imagem abre o período, ao lado do título: é ela que dá lugar e
              época ao que vem a seguir. Feita durante o período, não sobre ele.
            */
            em3(vp, (per) =>
              per.imagem ? (
                <FotoHistorica
                  imagem={per.imagem}
                  anteriorAFotografia={anteriorAFotografia(per.fim)}
                />
              ) : null
            )}
        </header>

        {/*
          A leitura. Cada parágrafo leva na margem os acontecimentos de que fala
          (`eventosPorParagrafo`), e à esquerda fica o índice de todos. No celular
          a margem desce para baixo do parágrafo, em cartões. Antes os eventos
          vinham numa lista longa depois do texto, longe do parágrafo que os conta.
        */}
        <div className="mt-20 grid gap-x-12 lg:grid-cols-[12.5rem_minmax(0,1fr)]">
          {eventos.length > 0 ? (
            <aside className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] self-start lg:flex lg:flex-col">
              <p className="mb-3 flex items-baseline justify-between font-mono text-[11px] tracking-widest text-zinc-500">
                <L pt="ACONTECIMENTOS" en="EVENTS" es="ACONTECIMIENTOS" /> <span className="text-zinc-600">{eventos.length}</span>
              </p>
              <div className="rolagem-fina min-h-0 overflow-y-auto pb-6">
                <IndiceDeEventos
                  itens={eventos.map((e) => {
                    const v = variantes(traducoes, `e:${e.id}`, e);
                    return { id: e.id, ano: rotuloDeData(e.data).slice(0, 4), titulo: e.titulo, en: v.en.titulo, es: v.es.titulo };
                  })}
                />
              </div>
            </aside>
          ) : (
            <div className="hidden lg:block" />
          )}
          <article>
            {paragrafos.map((texto, i) => {
              const deste = porParagrafo[i];
              return (
                <div key={i} className="grid gap-x-10 lg:grid-cols-[minmax(0,40rem)_1fr]">
                  {texto ? (
                    em3(paragrafosEm, (ps) => (
                      <ParagrafoDeLeitura texto={ps[i]} alvos={alvos} capitular={i === 0} />
                    ))
                  ) : (
                    <div />
                  )}
                  {deste.length > 0 && (
                    <div className="mb-8 lg:mb-5 lg:pt-1.5">
                      <ol className="space-y-3 lg:space-y-4">{deste.slice(0, 3).map(nota)}</ol>
                      {deste.length > 3 && (
                        <details className="mt-3 lg:mt-4">
                          <summary className="inline-block cursor-pointer list-none rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-500 [&::-webkit-details-marker]:hidden">
                            + {deste.length - 3} <L pt="acontecimentos" en="events" es="acontecimientos" />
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
          <section id="literatura" className="mb-16 scroll-mt-20 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                <L pt="Literatura" en="Literature" es="Literatura" />
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                <L pt="ESCRITA NESTE PERÍODO" en="WRITTEN IN THIS PERIOD" es="ESCRITA EN ESTE PERÍODO" />
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {obras.map((o) => (
                <li
                  key={o.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
                >
                  {em3(variantes(traducoes, `o:${o.id}`, o), (ob, lg) => (
                    <div className="flex gap-4">
                      {ob.imagem && <CapaDaObra imagem={ob.imagem} />}
                      <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-serif text-xl text-zinc-50 [text-wrap:balance]">
                          {ob.titulo}
                          {ob.tituloOriginal && ob.tituloOriginal !== ob.titulo && (
                            <span className="ml-2 text-base italic text-zinc-500">
                              {ob.tituloOriginal}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] tracking-wider text-amber-500/70">
                          {rotuloDeAnoHistorico(parseInt(ob.data, 10))} · {ROTULO_GENERO_POR_IDIOMA[lg][ob.genero].toUpperCase()}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs tracking-wide text-zinc-500">
                        {ob.autor}
                      </p>
                      <div className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 [text-wrap:balance]">
                        <Prosa texto={ob.textoMdx} alvos={alvos} />
                      </div>
                      </div>
                    </div>
                  ))}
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
                <L pt="Nações neste Estado" en="Nations in this State" es="Naciones en este Estado" />
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                <L pt="SEM SOBERANIA PRÓPRIA, COM IDENTIDADE RECONHECIDA" en="WITHOUT OWN SOVEREIGNTY, WITH RECOGNIZED IDENTITY" es="SIN SOBERANÍA PROPIA, CON IDENTIDAD RECONOCIDA" />
              </p>
            </div>
            <ul className="space-y-3">
              {nacoes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/nacao/${n.id}`}
                    className="group block rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-serif text-xl text-zinc-50 group-hover:text-amber-500">
                        {em3(variantes(traducoes, `n:${n.id}`, n), (nn) => nn.nome)}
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
                <L pt="Episódios" en="Episodes" es="Episodios" />
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                <L pt="DENTRO DESTE PERÍODO" en="WITHIN THIS PERIOD" es="DENTRO DE ESTE PERÍODO" />
              </p>
            </div>
            <ul className="space-y-3">
              {episodios.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/episodio/${e.id}`}
                    className="group block rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-serif text-xl text-zinc-50 group-hover:text-amber-500">
                        {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.titulo)}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                        <Data v={e.inicio} />–
                        {e.fim ? <Data v={e.fim} /> : ""} ·{" "}
                        {imagensDe(e)} <L pt="IMAGENS" en="IMAGES" es="IMÁGENES" />
                      </span>
                    </div>
                    {e.subtitulo && (
                      <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                        {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.subtitulo)}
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
                <L pt="Estados neste território" en="States in this territory" es="Estados en este territorio" />
              </h2>
              <p className="mt-1 font-mono text-xs tracking-widest text-amber-500/80">
                {periodo.entidades.length} <L pt="AO MESMO TEMPO" en="AT THE SAME TIME" es="AL MISMO TIEMPO" />
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {periodo.entidades.map((e, i) => (
                <div
                  key={e.nome}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                >
                  {em3(vp, (per) => {
                    const x = per.entidades[i] ?? e;
                    return (
                      <>
                        <h3 className="font-serif text-lg text-zinc-50">{x.nome}</h3>
                        <p className="mt-0.5 font-mono text-[11px] tracking-wide text-zinc-500">
                          {x.regime}
                        </p>
                        <div className="text-zinc-400">
                          <Prosa texto={x.textoMdx} alvos={alvos} />
                        </div>
                      </>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              <L
                pt="O mapa desenha este território como uma forma só. A fronteira entre estes Estados exigiria geometria histórica, que o atlas ainda não tem — por isso o país aparece hachurado no globo neste período."
                en="The map draws this territory as a single shape. The border between these States would require historical geometry, which the atlas does not yet have, so the country appears hatched on the globe in this period."
                es="El mapa dibuja este territorio como una sola forma. La frontera entre estos Estados requeriría geometría histórica, que el atlas todavía no tiene; por eso el país aparece rayado en el globo en este período."
              />
            </p>
          </section>
        )}

        {figuras.length > 0 && (
          <section className="mb-16 md:mb-20">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="font-serif text-3xl tracking-tight text-zinc-50 md:text-4xl">
                <L pt="Figuras com cargo no período" en="Office holders in this period" es="Figuras con cargo en este período" />
              </h2>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {figuras.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/figura/${f.id}`}
                    className="group block rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-amber-500/40"
                  >
                    <span className="font-serif text-lg text-zinc-50 group-hover:text-amber-500">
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
                <L pt="Anotações" en="Notes" es="Anotaciones" />
              </h2>
            </div>
            <ul className="space-y-2">
              {notas.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/nota/${n.id}`}
                    className="group flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-amber-500/40"
                  >
                    <span className="font-serif text-lg text-zinc-50 group-hover:text-amber-500">
                      {em3(variantes(traducoes, `no:${n.id}`, n), (nn) => nn.titulo)}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                      {n.fontes.length > 0 ? (
                        <>
                          <L pt="REVISADA" en="REVIEWED" es="REVISADA" /> · {n.fontes.length} <L pt="FONTE(S)" en="SOURCE(S)" es="FUENTE(S)" />
                        </>
                      ) : (
                        <L pt="RASCUNHO DO COFRE" en="VAULT DRAFT" es="BORRADOR DEL COFRE" />
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              <L
                pt="Caderno de leitura. As marcadas como revisadas foram conferidas e têm fonte; as outras seguem como vieram do cofre, sem revisão."
                en="Reading notebook. Entries marked as reviewed have been checked and have a source; the others remain as they came from the vault, unreviewed."
                es="Cuaderno de lectura. Las marcadas como revisadas han sido verificadas y tienen fuente; las demás siguen tal como llegaron del cofre, sin revisión."
              />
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
          <ListaDeFontes fontes={fontes} />
        )}

        {/*
          Atravessar o país lendo. Sem isto, ler a China inteira exigiria
          voltar ao índice dezesseis vezes.
        */}
        <nav className="mt-24 grid gap-4 sm:grid-cols-2">
          {anterior ? (
            <Link
              href={`/pais/${pais.iso}/${anterior.id}`}
              className="group rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-left transition-colors hover:border-amber-500/50"
            >
              <span className="block font-mono text-[10px] tracking-widest text-zinc-600">
                <L pt="← ANTERIOR" en="← PREVIOUS" es="← ANTERIOR" />
              </span>
              <span className="mt-1 block font-serif text-2xl text-zinc-100 group-hover:text-amber-500">
                {em3(variantes(traducoes, `p:${anterior.id}`, anterior), (x) => x.rotulo)}
              </span>
            </Link>
          ) : null}

          {proximo && (
            <Link
              href={`/pais/${pais.iso}/${proximo.id}`}
              className="group rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-right transition-colors hover:border-amber-500/50 sm:col-start-2"
            >
              <span className="block font-mono text-[10px] tracking-widest text-zinc-600">
                <L pt="SEGUINTE →" en="NEXT →" es="SIGUIENTE →" />
              </span>
              <span className="mt-1 block font-serif text-2xl text-zinc-100 group-hover:text-amber-500">
                {em3(variantes(traducoes, `p:${proximo.id}`, proximo), (x) => x.rotulo)}
              </span>
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}
