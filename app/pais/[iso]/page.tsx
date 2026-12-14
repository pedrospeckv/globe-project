import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { Prosa } from "@/components/conteudo/Prosa";
import { IndicadorChart } from "@/components/conteudo/IndicadorChart";
import { Estante } from "@/components/conteudo/Estante";
import {
  IconeEleicoes,
  IconeEpisodios,
  IconeFiguras,
  IconeLivros,
  IconeNacoes,
  IconePeriodos,
} from "@/components/conteudo/IconesAla";
import { eventosDoPais } from "@/lib/conteudo/evento";
import { episodiosDoPais, imagensDe } from "@/lib/conteudo/episodio";
import { nacoesDoPais, ROTULO_COMPETENCIA } from "@/lib/conteudo/nacao";
import { eleicoesDoPais } from "@/lib/conteudo/eleicao";
import { obrasDoPeriodo, ROTULO_GENERO, ROTULO_GENERO_POR_IDIOMA } from "@/lib/conteudo/obra";
import { CabecalhoDeSecao } from "@/components/design/CabecalhoDeSecao";
import {
  GradeDeFiguras,
  type FiguraNaGrade,
} from "@/components/conteudo/GradeDeFiguras";
import { cargoMaisRecente, type Figura } from "@/lib/conteudo/figura";
import { anoFracionarioDe, periodoVigente, rotuloDeAnoHistorico } from "@/lib/conteudo/tempo";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { FotoHistorica } from "@/components/conteudo/FotoHistorica";
import { anteriorAFotografia } from "@/lib/conteudo/imagem";
import { livros } from "@/lib/conteudo/nota";
import { resumoDe } from "@/lib/conteudo/pais";
import { carregarTraducoes, rotulosDoPeriodo, variantes, type Traducoes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";
import { NomeDoPais } from "@/components/i18n/NomeDoPais";
import { FaixaDePeriodos } from "@/components/conteudo/FaixaDePeriodos";
import { DISPUTAS, paisesDaDisputa } from "@/lib/geo/disputas";

const RAIZ = path.join(process.cwd(), "conteudo");

/**
 * A figura reduzida ao que a grade mostra.
 *
 * Vive aqui, e não no componente, porque é exatamente a fronteira
 * servidor-cliente: é este mapeamento que garante que o enunciado das
 * alegações — o texto mais pesado e mais sensível do acervo — não atravesse
 * para o navegador só para a lista poder contá-las.
 */
function paraGrade(figura: Figura, traducoes: Traducoes): FiguraNaGrade {
  const v = variantes(traducoes, `f:${figura.id}`, figura);
  return {
    id: figura.id,
    nome: figura.nome,
    cargo: cargoMaisRecente(figura)?.titulo,
    cargoEn: cargoMaisRecente(v.en)?.titulo,
    cargoEs: cargoMaisRecente(v.es)?.titulo,
    alegacoes: figura.alegacoes.length,
  };
}

const COMPETENCIA_EM = {
  primaria: { en: "with primary legislative competence", es: "con competencia legislativa primaria" },
  delegada: { en: "with delegated powers only", es: "con poderes solo delegados" },
  nenhuma: { en: "with no legislative competence of its own", es: "sin competencia legislativa propia" },
} as const;

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.paises.map((p) => ({ iso: p.iso }));
}

/**
 * A central do país.
 *
 * A forma vem do arquivo histórico de Bangladesh: capa larga com o nome e o
 * período coberto, três alas em cartão com ícone, e o índice cronológico num
 * trilho vertical. A paleta é a do memorial da Segunda Guerra — fundo zinc,
 * serifa de display, mono para metadado, amber como único acento —, que é para
 * onde o leitor vai ao abrir um período.
 *
 * Os dois templates se encaixam porque o trilho é o mesmo objeto: aqui ele
 * lista os períodos do país, lá ele conta o período por dentro.
 */
// Next 16: params é Promise e precisa de await.
export default async function PaisPage({
  params,
}: {
  params: Promise<{ iso: string }>;
}) {
  const { iso } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);
  const traducoes = await carregarTraducoes(RAIZ);
  const pais = acervo.paises.find((p) => p.iso === iso);
  if (!pais) notFound();

  const figuras = acervo.figuras.filter((f) => f.paisIso === iso);
  const indicadores = acervo.indicadores.filter((i) => i.paisIso === iso);
  const eventos = eventosDoPais(acervo.eventos, iso);
  const episodios = episodiosDoPais(acervo.episodios, iso);
  const nacoes = nacoesDoPais(acervo.nacoes, iso);
  const eleicoes = eleicoesDoPais(acervo.eleicoes, iso);
  /*
   * Uma disputa pode envolver mais de um país do atlas — a Caxemira aparece
   * no dossiê da Índia e no da China. Filtrar por `atribuidoNaBase` só
   * funcionava enquanto toda disputa tinha um dono único na base.
   */
  const disputas = DISPUTAS.filter((d) =>
    paisesDaDisputa(d).some((p) => p === iso)
  );
  /*
   * A estante do país: livro cuja nota aponta para este dossiê, direto pelo
   * iso ou por um período dele. Sem o segundo caso a estante da Rússia
   * ficaria vazia mesmo tendo "Vikings" apontado para `ru-imperio` — o
   * vínculo existe, só não está no nível do país.
   */
  const idsDoPais = new Set([iso, ...pais.periodos.map((p) => p.id)]);
  const estante = livros(
    acervo.notas.filter((n) => n.alvos.some((a) => idsDoPais.has(a)))
  );

  /*
   * As alas da central, dirigidas por dados em vez de escritas à mão.
   *
   * Eram três cartões fixos no JSX, e foi por isso que Episódios e Eleições
   * ficaram invisíveis: as duas alas novas existiam como seção lá embaixo,
   * sem nada no topo apontando para elas. Quem abria o dossiê do Brasil não
   * tinha como saber que havia uma eleição dentro — só descobria rolando.
   *
   * Como lista, a central mostra só o que o país tem, e a próxima ala entra
   * acrescentando uma entrada em vez de mais um bloco copiado. É a mesma
   * regra da grade de figuras: a ala vazia não vira cartão morto.
   */
  const alas = [
    {
      chave: "periodos",
      Icone: IconePeriodos,
      titulo: <L pt="Períodos" en="Periods" es="Períodos" />,
      texto: (
        <L
          pt="A linha do tempo do território, um regime por vez, com o que mudou de fronteira e de governo em cada um."
          en="The timeline of the territory, one regime at a time, with what changed in borders and government in each."
          es="La línea del tiempo del territorio, un régimen a la vez, con lo que cambió en fronteras y gobierno en cada uno."
        />
      ),
      href: "#periodos",
      contador: <>{pais.periodos.length} →</>,
    },
    {
      chave: "figuras",
      Icone: IconeFiguras,
      titulo: <L pt="Figuras" en="Figures" es="Figuras" />,
      texto: (
        <L
          pt="Quem respondeu por decisão registrada, com alegação, fonte e estado processual declarados."
          en="Those who answered by recorded decision, with declared claim, source and procedural status."
          es="Quienes respondieron por decisión registrada, con alegación, fuente y estado procesal declarados."
        />
      ),
      href: figuras.length > 0 ? "#figuras" : "#periodos",
      contador:
        figuras.length > 0 ? (
          <>{figuras.length} →</>
        ) : (
          <L pt="nenhuma ainda" en="none yet" es="ninguna todavía" />
        ),
    },
    ...(nacoes.length > 0
      ? [
          {
            chave: "nacoes",
            Icone: IconeNacoes,
            titulo: <L pt="Nações" en="Nations" es="Naciones" />,
            texto: (
              <L
                pt="Nações reconhecidas em lei pelo próprio Estado, sem código ISO nem contorno próprio no mapa."
                en="Nations recognized in law by the state itself, with no ISO code or outline of their own on the map."
                es="Naciones reconocidas en ley por el propio Estado, sin código ISO ni contorno propio en el mapa."
              />
            ),
            href: "#nacoes",
            contador: <>{nacoes.length} →</>,
          },
        ]
      : []),
    ...(episodios.length > 0
      ? [
          {
            chave: "episodios",
            Icone: IconeEpisodios,
            titulo: <L pt="Episódios" en="Episodes" es="Episodios" />,
            texto: (
              <L
                pt="Recortes que não cabem num período: narrados em blocos datados, com foto de época em cada parada."
                en="Excerpts that do not fit within a period: told in dated blocks, with a period photograph at each stop."
                es="Recortes que no caben en un período: narrados en bloques fechados, con una fotografía de época en cada parada."
              />
            ),
            href: "#episodios",
            contador: <>{episodios.length} →</>,
          },
        ]
      : []),
    ...(eleicoes.length > 0
      ? [
          {
            chave: "eleicoes",
            Icone: IconeEleicoes,
            titulo: <L key="t" pt="Eleições" en="Elections" es="Elecciones" />,
            texto: (
              <L key="x"
                pt="A disputa em curso, chapa por chapa, com a situação de cada registro e a data em que a lista foi conferida."
                en="The ongoing contest, slate by slate, with the status of each record and the date the list was verified."
                es="La contienda en curso, plancha por plancha, con la situación de cada registro y la fecha en que se verificó la lista."
              />
            ),
            /*
             * Com uma eleição só, a seção é um degrau para nada: um item, um
             * clique, a mesma página. O cartão vai direto. Com duas ou mais
             * ele volta a ser âncora, porque aí há escolha a fazer.
             */
            href:
              eleicoes.length === 1
                ? `/eleicao/${eleicoes[0].id}`
                : "#eleicoes",
            contador:
              eleicoes.length === 1 ? (
                <>
                  {eleicoes[0].chapas.length}{" "}
                  <L pt="chapas →" en="slates →" es="planchas →" />
                </>
              ) : (
                <>{eleicoes.length} →</>
              ),
          },
        ]
      : []),
    ...(livros(acervo.notas).length > 0
      ? [
      {
        chave: "livros",
        Icone: IconeLivros,
        titulo: <L pt="Livros" en="Books" es="Libros" />,
        texto: (
          <L
            pt="O que foi lido sobre este país, com a nota de leitura de cada título."
            en="What has been read about this country, with the reading note of each title."
            es="Lo que se ha leído sobre este país, con la nota de lectura de cada título."
          />
        ),
        href: estante.length > 0 ? "#livros" : "/biblioteca",
        contador:
          estante.length > 0 ? (
            <>{estante.length} →</>
          ) : (
            <L pt="a biblioteca →" en="the library →" es="la biblioteca →" />
          ),
      },
        ]
      : []),
  ];

  const primeiro = pais.periodos[0];
  const ultimo = pais.periodos[pais.periodos.length - 1];
  const cobertura = primeiro ? (
    <>
      <Data v={primeiro.inicio} /> — {ultimo?.fim ? <Data v={ultimo.fim} /> : <L pt="hoje" en="today" es="hoy" />}
    </>
  ) : null;

  /* A imagem da capa: a do período mais recente que tem uma, com crédito. */
  const capa = [...pais.periodos].reverse().find((p) => p.imagem);

  /* Faixa dos períodos, proporcional ao tempo de cada um — a mesma do dossiê de período. */
  const agora = String(new Date().getFullYear());
  const faixa = pais.periodos.map((p) => ({
    p,
    anos: Math.max(1, anoFracionarioDe(p.fim ?? agora) - anoFracionarioDe(p.inicio)),
  }));

  /* Onde cada evento é contado, para a lista levar ao parágrafo dele. */
  const periodoDoEvento = (data: string) => periodoVigente(pais, anoFracionarioDe(data));

  /*
   * A literatura do país inteiro, período por período: o que se escrevia em
   * cada regime, na ordem em que o país foi se formando. Período sem obra
   * some da linha em vez de virar degrau vazio.
   */
  const literatura = pais.periodos
    .map((p) => ({ p, obras: obrasDoPeriodo(acervo.obras ?? [], iso, p) }))
    .filter((l) => l.obras.length > 0);
  const totalDeObras = literatura.reduce((n, l) => n + l.obras.length, 0);

  const numeros = (
    [
      [
        pais.periodos.length,
        pais.periodos.length === 1 ? (
          <L pt="período" en="period" es="período" />
        ) : (
          <L pt="períodos" en="periods" es="períodos" />
        ),
      ],
      [eventos.length, <L key="a" pt="acontecimentos" en="events" es="acontecimientos" />],
      [
        totalDeObras,
        totalDeObras === 1 ? (
          <L pt="obra" en="work" es="obra" />
        ) : (
          <L pt="obras" en="works" es="obras" />
        ),
      ],
      [
        figuras.length,
        figuras.length === 1 ? (
          <L pt="figura" en="figure" es="figura" />
        ) : (
          <L pt="figuras" en="figures" es="figuras" />
        ),
      ],
      [
        estante.length,
        estante.length === 1 ? (
          <L pt="livro lido" en="book read" es="libro leído" />
        ) : (
          <L pt="livros lidos" en="books read" es="libros leídos" />
        ),
      ],
    ] as const
  ).filter(([n]) => n > 0);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo voltar={{ href: "/", rotulo: "globo" }} />

      <div className="mx-auto max-w-6xl space-y-24 px-6 pb-24">
        {/*
          A capa, na forma da do período: kicker em mono, nome em serifa grande,
          os números em serifa e a imagem ao lado. Antes era um degradê no
          lugar de uma foto que o atlas não tinha; agora tem a do período mais
          recente, com crédito e licença.
        */}
        <div>
          <header className="mt-12 grid items-end gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <div>
              {cobertura && (
                <p className="font-mono text-sm tracking-wider text-amber-500">
                  <L pt="DOSSIÊ" en="DOSSIER" es="DOSSIER" /> · {cobertura}
                </p>
              )}
              <h1 className="mt-4 font-serif text-6xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-8xl">
                <NomeDoPais pt={pais.nome} />
              </h1>
              <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4 text-xs text-zinc-500">
                {numeros.map(([n, r], i) => (
                  <div key={i} className="flex flex-col-reverse">
                    <dt>{r}</dt>
                    <dd className="font-serif text-3xl text-zinc-100">{n}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex flex-wrap gap-3">
                {primeiro && (
                  <Link
                    href={`/pais/${pais.iso}/${primeiro.id}`}
                    className="rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-zinc-950 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <L pt="Começar a leitura →" en="Start reading →" es="Empezar la lectura →" />
                  </Link>
                )}
                <a
                  href="#periodos"
                  className="rounded-full border border-zinc-800 px-5 py-2 text-sm text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
                >
                  <L pt="Ver os períodos" en="See the periods" es="Ver los períodos" />
                </a>
              </div>
            </div>
            {capa?.imagem &&
              em3(variantes(traducoes, `p:${capa.id}`, capa), (per) =>
                per.imagem ? (
                  <FotoHistorica imagem={per.imagem} anteriorAFotografia={anteriorAFotografia(per.fim)} />
                ) : null
              )}
          </header>

          {faixa.length > 1 && (
            <div className="mt-14">
              <FaixaDePeriodos
                pais={pais.nome}
                trechos={faixa.map(({ p, anos }) => ({
                  id: p.id,
                  href: `/pais/${pais.iso}/${p.id}`,
                  anos,
                  inicio: p.inicio,
                  fim: p.fim,
                  rotulo: rotulosDoPeriodo(traducoes, p),
                }))}
                className="flex h-2 gap-0.5 overflow-hidden rounded-full"
                classeDoTrecho="basis-0 bg-zinc-700 transition-colors hover:bg-amber-500"
              />
              <div className="mt-2 flex justify-between font-mono text-[11px] text-zinc-600">
                <span>{primeiro && <Data v={primeiro.inicio} />}</span>
                <span>{ultimo?.fim ? <Data v={ultimo.fim} /> : <L pt="hoje" en="today" es="hoy" />}</span>
              </div>
            </div>
          )}
        </div>

        {/*
          As alas. Dirigidas por dados (a lista `alas` acima): o país mostra só
          as que tem, e a próxima ala entra como uma entrada a mais na lista.
        */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {alas.map(({ chave, Icone, titulo, texto, href, contador }) => (
            <a
              key={chave}
              href={href}
              className="group flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
            >
              <Icone className="mt-1 size-6 shrink-0 text-amber-500" />
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-serif text-xl text-zinc-50">{titulo}</h3>
                  <span className="shrink-0 font-mono text-[11px] text-zinc-500 transition-colors group-hover:text-amber-500">
                    {contador}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">{texto}</p>
              </div>
            </a>
          ))}
        </section>

        {/*
          O índice dos períodos: a data numa coluna em mono, o título em serifa
          e o regime em itálico, como no alto do dossiê de período. É índice,
          não texto corrido — só o primeiro parágrafo de cada um.

          O intervalo vai num elemento só, contíguo e sem espaço em volta do
          traço: os testes leem `textContent` procurando "221 a.C.–202 a.C.", e
          período em curso termina no traço — data no lugar seria inventada.
        */}
        <section id="periodos" className="scroll-mt-20">
          <CabecalhoDeSecao
            titulo={<L pt="Períodos" en="Periods" es="Períodos" />}
            contador={
              <>
                {pais.periodos.length} <L pt="REGIMES" en="REGIMES" es="REGÍMENES" />
              </>
            }
          />
          <div>
            {pais.periodos.map((p) => (
              <article
                key={p.id}
                className="group grid gap-3 border-b border-zinc-800/70 py-10 first:pt-4 last:border-0 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-10"
              >
                <span className="font-mono text-sm leading-tight text-amber-500 md:pt-2 md:text-right">
                  <Data v={p.inicio} />–{p.fim ? <Data v={p.fim} /> : ""}
                </span>
                <div className="space-y-3">
                  {em3(variantes(traducoes, `p:${p.id}`, p), (per) => (
                    <>
                      <h3 className="font-serif text-3xl leading-tight tracking-tight text-zinc-50 transition-colors [text-wrap:balance] group-hover:text-amber-500 md:text-4xl">
                        <Link href={`/pais/${pais.iso}/${p.id}`}>{per.rotulo}</Link>
                      </h3>
                      <p className="font-serif text-lg italic leading-snug text-zinc-400 [text-wrap:balance]">{per.regime}</p>
                      <div className="max-w-[62ch] text-zinc-400">
                        <Prosa texto={resumoDe(per)} alvos={alvos} />
                      </div>
                    </>
                  ))}
                  <p className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/pais/${pais.iso}/${p.id}`}
                      className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-500"
                    >
                      <L pt="Ler o período →" en="Read the period →" es="Leer el período →" />
                    </Link>
                    {p.entidades.length >= 2 && (
                      <span className="font-mono text-[10px] text-zinc-600">
                        {p.entidades.length} <L pt="Estados neste território" en="States in this territory" es="Estados en este territorio" />
                      </span>
                    )}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {literatura.length > 0 && (
          /*
            Logo depois dos períodos porque é a mesma linha vista por outro
            lado: o trilho tem um ponto por período, e cada grupo leva à seção
            "Literatura" do dossiê, onde está o texto de cada obra.
          */
          <section id="literatura" className="scroll-mt-20">
            <CabecalhoDeSecao
              titulo={<L pt="Literatura" en="Literature" es="Literatura" />}
              contador={
                <>
                  {totalDeObras}{" "}
                  <L
                    pt={totalDeObras === 1 ? "OBRA" : "OBRAS"}
                    en={totalDeObras === 1 ? "WORK" : "WORKS"}
                    es={totalDeObras === 1 ? "OBRA" : "OBRAS"}
                  />{" "}
                  · {literatura.length}{" "}
                  <L
                    pt={literatura.length === 1 ? "PERÍODO" : "PERÍODOS"}
                    en={literatura.length === 1 ? "PERIOD" : "PERIODS"}
                    es={literatura.length === 1 ? "PERÍODO" : "PERÍODOS"}
                  />
                </>
              }
            />
            <ol className="border-l border-zinc-800">
              {literatura.map(({ p, obras }) => (
                <li key={p.id} className="relative pb-12 pl-6 last:pb-0 md:pl-8">
                  <span aria-hidden className="absolute -left-[4.5px] top-2.5 size-2 rounded-full bg-amber-500" />
                  <Link
                    href={`/pais/${pais.iso}/${p.id}#literatura`}
                    className="group inline-flex flex-wrap items-baseline gap-x-3 gap-y-1"
                  >
                    <span className="font-mono text-xs text-amber-500">
                      <Data v={p.inicio} />–{p.fim ? <Data v={p.fim} /> : ""}
                    </span>
                    <span className="font-serif text-2xl leading-tight text-zinc-50 transition-colors [text-wrap:balance] group-hover:text-amber-500">
                      {em3(variantes(traducoes, `p:${p.id}`, p), (per) => per.rotulo)} →
                    </span>
                  </Link>
                  <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                    {obras.map((o) => (
                      <li key={o.id}>
                        {em3(variantes(traducoes, `o:${o.id}`, o), (ob, lg) => (
                          <>
                            <cite className="block font-serif text-lg not-italic leading-snug text-zinc-100 [text-wrap:balance]">
                              {ob.titulo}
                            </cite>
                            <p className="mt-1 font-mono text-[11px] leading-relaxed text-zinc-500">
                              {ob.autor} · {rotuloDeAnoHistorico(parseInt(ob.data, 10))} · {ROTULO_GENERO_POR_IDIOMA[lg][ob.genero]}
                            </p>
                          </>
                        ))}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}

        {nacoes.length > 0 && (
          /*
            Vem ANTES dos episódios porque a nação é entidade e o episódio é
            recorte: quem chega ao dossiê do Reino Unido deve encontrar a
            Escócia como coisa que existe, e só depois a narrativa dela.
          */
          <section id="nacoes" className="scroll-mt-20">
            <CabecalhoDeSecao
              titulo={<L pt="Nações" en="Nations" es="Naciones" />}
              contador={
                <L
                  pt="RECONHECIDAS EM LEI, SEM CONTORNO PRÓPRIO NO MAPA"
                  en="RECOGNIZED IN LAW, WITHOUT AN OWN OUTLINE ON THE MAP"
                  es="RECONOCIDAS EN LEY, SIN CONTORNO PROPIO EN EL MAPA"
                />
              }
            />
            <ul className="grid gap-4 sm:grid-cols-2">
              {nacoes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/nacao/${n.id}`}
                    className="group flex h-full flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                  >
                    <span className="font-mono text-[10px] tracking-wider text-zinc-600">
                      {n.outrosNomes.join(" · ")}
                    </span>
                    <span className="mt-1 font-serif text-xl text-zinc-50 group-hover:text-amber-500">
                      {em3(variantes(traducoes, `n:${n.id}`, n), (nn) => nn.nome)}
                    </span>
                    {n.legislatura && (
                      <span className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {em3(variantes(traducoes, `n:${n.id}`, n), (nn) => nn.legislatura?.nome)},{" "}
                        <L pt="desde" en="since" es="desde" /> <Data v={n.legislatura.desde} />,{" "}
                        <L
                          pt={ROTULO_COMPETENCIA[n.legislatura.competencia]}
                          en={COMPETENCIA_EM[n.legislatura.competencia].en}
                          es={COMPETENCIA_EM[n.legislatura.competencia].es}
                        />
                        .
                      </span>
                    )}
                    <span className="mt-4 font-mono text-[10px] tracking-wider text-amber-500/70">
                      {n.reconhecimento.instrumento.toUpperCase()} →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {episodios.length > 0 && (
          /* Os recortes que não são regime nenhum; o período dá a moldura, então vêm depois. */
          <section id="episodios" className="scroll-mt-20">
            <CabecalhoDeSecao
              titulo={<L pt="Episódios" en="Episodes" es="Episodios" />}
              contador={
                <>
                  {episodios.length}{" "}
                  <L
                    pt="RECORTE(S) ILUSTRADO(S)"
                    en="ILLUSTRATED EXCERPT(S)"
                    es="FRAGMENTO(S) ILUSTRADO(S)"
                  />
                </>
              }
            />
            <ul className="grid gap-4 sm:grid-cols-2">
              {episodios.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/episodio/${e.id}`}
                    className="group flex h-full flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                  >
                    <span className="font-mono text-[10px] tracking-wider text-zinc-600">
                      <Data v={e.inicio} />–{e.fim ? <Data v={e.fim} /> : ""}
                    </span>
                    <span className="mt-1 font-serif text-xl text-zinc-50 group-hover:text-amber-500">
                      {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.titulo)}
                    </span>
                    {e.subtitulo && (
                      <span className="mt-2 text-sm leading-relaxed text-zinc-400">
                        {em3(variantes(traducoes, `ep:${e.id}`, e), (ep) => ep.subtitulo)}
                      </span>
                    )}
                    <span className="mt-4 font-mono text-[10px] tracking-wider text-amber-500/70">
                      {e.blocos.length} <L pt="MOMENTOS" en="MOMENTS" es="MOMENTOS" /> · {imagensDe(e)}{" "}
                      <L pt="IMAGENS →" en="IMAGES →" es="IMÁGENES →" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {eleicoes.length > 0 && (
          /* O presente em disputa, com a data da conferência visível já no cartão. */
          <section id="eleicoes" className="scroll-mt-20">
            <CabecalhoDeSecao
              titulo={<L pt="Eleições" en="Elections" es="Elecciones" />}
              contador={
                <>
                  {eleicoes.length} <L pt="COBERTA(S)" en="COVERED" es="CUBIERTA(S)" />
                </>
              }
            />
            <ul className="space-y-3">
              {eleicoes.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/eleicao/${e.id}`}
                    className="group block rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-serif text-xl text-zinc-50 group-hover:text-amber-500">{e.titulo}</span>
                      <span className="shrink-0 font-mono text-[10px] tracking-wider text-zinc-600">
                        {e.chapas.length} <L pt="CHAPAS" en="SLATES" es="PLANCHAS" /> ·{" "}
                        <L pt="CONFERIDO EM" en="VERIFIED ON" es="VERIFICADO EL" />{" "}
                        <Data v={e.conferidoEm} />
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs tracking-wide text-zinc-500">
                      {e.cargo} · <L pt="1º turno em" en="1st round on" es="1.ª vuelta el" />{" "}
                      <Data v={e.primeiroTurno} />
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div id="livros" className="scroll-mt-20">
          <Estante notas={estante} traducoes={traducoes} titulo={<L pt="Livros" en="Books" es="Libros" />} subtitulo={<><L pt="lidos sobre" en="read about" es="leídos sobre" /> <NomeDoPais pt={pais.nome} /></>} />
        </div>

        {disputas.length > 0 && (
          /*
             A nota vive em lib/geo/disputas.ts, uma fonte só: é a mesma que o
             mapa usa para hachurar. "soberania disputada" em minúscula no
             título é o que o teste procura em `textContent`.
          */
          <section>
            <CabecalhoDeSecao
              titulo={<L pt="Territórios de soberania disputada" en="Territories of disputed sovereignty" es="Territorios de soberanía disputada" />}
              contador={
                <>
                  {disputas.length} <L pt="TERRITÓRIOS" en="TERRITORIES" es="TERRITORIOS" />
                </>
              }
            />
            <div className="space-y-4">
              {disputas.map((d) => (
                <article key={d.id} className="rounded-2xl border border-amber-900/40 bg-amber-950/10 p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-serif text-xl text-amber-200">{d.nome}</h3>
                    <span className="shrink-0 font-mono text-xs tracking-wider text-amber-500">
                      <L pt="desde" en="since" es="desde" /> <Data v={d.desde} />
                    </span>
                  </div>
                  {d.recorte === "nenhum" && (
                    /* Sem polígono na base, o mapa só põe um alfinete — e o dossiê precisa dizer. */
                    <p className="mt-3 text-xs leading-relaxed text-amber-500/80">
                      <L pt="Administrado por" en="Administered by" es="Administrado por" />{" "}
                      {[...d.paises, ...(d.forasteiros ?? [])].join(", ")}.{" "}
                      <L
                        pt="A base cartográfica não separa este território em polígono próprio, então o mapa o marca com um alfinete e não com uma área."
                        en="The cartographic base does not separate this territory into its own polygon, so the map marks it with a pin rather than an area."
                        es="La base cartográfica no separa este territorio en un polígono propio, así que el mapa lo marca con un alfiler y no con un área."
                      />
                    </p>
                  )}
                  <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-zinc-400">{d.nota}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {eventos.length > 0 && (
          /*
            Os acontecimentos como na margem do período: data em mono, título em
            serifa, o texto abre no clique. Eram trinta cartões com o texto
            inteiro aberto, um paredão; agora cada um leva também ao parágrafo
            do período que o conta.
          */
          <section>
            <CabecalhoDeSecao
              titulo={<L pt="Eventos" en="Events" es="Eventos" />}
              contador={
                <>
                  {eventos.length} <L pt="REGISTRADOS" en="RECORDED" es="REGISTRADOS" />
                </>
              }
            />
            <ol className="border-l border-zinc-800">
              {eventos.map((e) => {
                const per = periodoDoEvento(e.data);
                return (
                  <li key={e.id} className="-ml-px border-l border-transparent py-3 pl-5 transition-colors hover:border-amber-500">
                    {em3(variantes(traducoes, `e:${e.id}`, e), (ev) => (
                      <details className="group/ev">
                        <summary className="grid cursor-pointer list-none gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4 [&::-webkit-details-marker]:hidden">
                          <time className="font-mono text-xs text-amber-500 sm:pt-1.5"><Data v={ev.data} /></time>
                          <h3 className="font-serif text-xl leading-snug text-zinc-100 transition-colors [text-wrap:balance] group-hover/ev:text-amber-500">
                            {ev.titulo}
                          </h3>
                        </summary>
                        <div className="mt-2 max-w-[65ch] space-y-3 text-zinc-400 sm:ml-[8rem]">
                          {ev.paises.length > 1 && (
                            <p className="font-mono text-[10px] tracking-wide text-zinc-600">
                              <L pt="também:" en="also:" es="también:" /> {ev.paises.filter((p) => p !== iso).join(", ")}
                            </p>
                          )}
                          <Prosa texto={ev.textoMdx} alvos={alvos} />
                          {per && (
                            <Link
                              href={`/pais/${pais.iso}/${per.id}#${e.id}`}
                              className="inline-block rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-500"
                            >
                              <L pt="Ler em" en="Read in" es="Leer en" /> {em3(variantes(traducoes, `p:${per.id}`, per), (pp) => pp.rotulo)} →
                            </Link>
                          )}
                        </div>
                      </details>
                    ))}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {figuras.length > 0 && (
          /*
            A grade é de cliente porque a busca acontece no navegador. Atravessa
            a fronteira só o que a tela mostra — nunca as alegações inteiras.
          */
          <GradeDeFiguras figuras={figuras.map((f) => paraGrade(f, traducoes))} />
        )}

        {indicadores.length > 0 && (
          <section>
            <CabecalhoDeSecao titulo={<L pt="Indicadores" en="Indicators" es="Indicadores" />} />
            <div className="space-y-4">
              {indicadores.map((i) => (
                <IndicadorChart
                  key={i.id}
                  indicador={i}
                  fonte={acervo.fontes.find((f) => f.id === i.fonte)}
                  periodos={pais.periodos}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
