import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura, Prosa } from "@/components/conteudo/Prosa";
import { CabecalhoDeSecao } from "@/components/design/CabecalhoDeSecao";
import { ROTULO_DA_SITUACAO, type SituacaoDaCandidatura } from "@/lib/conteudo/eleicao";
import { Data } from "@/components/i18n/Data";
import { L } from "@/components/i18n/L";
import { em3 } from "@/components/i18n/em3";
import { RetratoDeChapa } from "@/components/conteudo/RetratoDeChapa";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";

const RAIZ = path.join(process.cwd(), "conteudo");

/**
 * Os rótulos de situação em inglês e espanhol.
 *
 * Só os dois idiomas de fora ficam aqui: o português continua vindo de
 * `ROTULO_DA_SITUACAO`, no módulo da entidade, para a tela e o validador nunca
 * discordarem sobre o que cada estado quer dizer. A distinção que importa —
 * protocolado ≠ deferido, deferido ≠ elegível — está na escolha das palavras e
 * não pode se perder na tradução.
 */
const SITUACAO_EN: Record<SituacaoDaCandidatura, string> = {
  "registro-protocolado": "registration filed",
  "registro-deferido": "registration granted",
  "registro-indeferido": "registration denied",
  "registro-impugnado": "registration challenged",
  renuncia: "withdrawal",
};

const SITUACAO_ES: Record<SituacaoDaCandidatura, string> = {
  "registro-protocolado": "registro presentado",
  "registro-deferido": "registro admitido",
  "registro-indeferido": "registro rechazado",
  "registro-impugnado": "registro impugnado",
  renuncia: "renuncia",
};

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.eleicoes.map((e) => ({ id: e.id }));
}

/**
 * Uma eleição, e as chapas que pediram registro.
 *
 * É a página do atlas com o maior risco de dizer mais do que sabe, e a forma
 * dela é toda feita de recusas:
 *
 * - **Ordem alfabética, dita em voz alta.** Qualquer outra ordenação insinua
 *   ranking. Por pesquisa seria ranking declarado; por tamanho de partido ou
 *   tempo de televisão, ranking disfarçado de critério técnico. O alfabeto é o
 *   único critério que não afirma nada sobre a disputa — e a página explica
 *   que é esse o critério, porque um leitor que não sabe qual é a regra supõe
 *   uma.
 * - **Cartão do mesmo tamanho para todos.** Sem destaque para quem lidera,
 *   sem recolhimento para quem tem 0%. Dar mais pixels a uns é editorializar
 *   com layout.
 * - **Nenhuma pesquisa, nenhum rótulo ideológico.** Ambos envelhecem em dias e
 *   os dois são exatamente o que faz leitor de esquerda e de direita verem
 *   telas diferentes.
 * - **A data da conferência no alto.** É o que separa "está errado" de "mudou
 *   depois". Sem ela o leitor não sabe se olha um retrato ou um erro.
 */
// Next 16: params é Promise e precisa de await.
export default async function EleicaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);

  const eleicao = acervo.eleicoes.find((e) => e.id === id);
  if (!eleicao) notFound();

  const traducoes = await carregarTraducoes(RAIZ);
  const v = variantes(traducoes, `el:${eleicao.id}`, eleicao);
  const ELEICAO = { pt: "ELEIÇÃO", en: "ELECTION", es: "ELECCIÓN" } as const;

  const pais = acervo.paises.find((p) => p.iso === eleicao.paisIso);
  const fontes = acervo.fontes.filter((f) => eleicao.fontes.includes(f.id));

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-4xl" voltar={pais ? { href: `/pais/${pais.iso}`, rotulo: pais.nome } : undefined} />
      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10 md:py-20">
        <header className="mb-12 md:mb-16">
          <p className="font-mono text-sm tracking-wider text-amber-500">
            {em3(v, (x, lg) => `${ELEICAO[lg]} · ${x.cargo.toUpperCase()}`)}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            {em3(v, (x) => x.titulo)}
          </h1>

          <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-zinc-800 py-5 sm:grid-cols-4">
            {[
              {
                chave: "primeiroTurno",
                rotulo: <L pt="1º TURNO" en="1st ROUND" es="1.ª VUELTA" />,
                valor: <Data v={eleicao.primeiroTurno} />,
              },
              {
                chave: "segundoTurno",
                rotulo: <L pt="2º TURNO" en="2nd ROUND" es="2.ª VUELTA" />,
                valor: eleicao.segundoTurno && <Data v={eleicao.segundoTurno} />,
              },
              {
                chave: "prazoDeRegistro",
                rotulo: (
                  <L pt="PRAZO DE REGISTRO" en="FILING DEADLINE" es="PLAZO DE REGISTRO" />
                ),
                valor: eleicao.prazoDeRegistro && <Data v={eleicao.prazoDeRegistro} />,
              },
              {
                chave: "chapas",
                rotulo: <L pt="CHAPAS" en="TICKETS" es="FÓRMULAS" />,
                valor: String(eleicao.chapas.length),
              },
            ]
              .filter((x) => x.valor)
              .map((x) => (
                <div key={x.chave}>
                  <dt className="font-mono text-[10px] tracking-widest text-zinc-600">
                    {x.rotulo}
                  </dt>
                  <dd className="mt-1 font-serif text-2xl text-zinc-100">{x.valor}</dd>
                </div>
              ))}
          </dl>
        </header>

        <article className="mb-14 md:mb-20">
          {em3(v, (x) => (
            <ParagrafoDeLeitura texto={x.abertura} alvos={alvos} />
          ))}
        </article>

        <section className="mb-16 md:mb-20">
          <CabecalhoDeSecao
            titulo={<L pt="As chapas" en="The tickets" es="Las fórmulas" />}
            contador={
              <L
                pt={`${eleicao.chapas.length} · EM ORDEM ALFABÉTICA`}
                en={`${eleicao.chapas.length} · IN ALPHABETICAL ORDER`}
                es={`${eleicao.chapas.length} · EN ORDEN ALFABÉTICO`}
              />
            }
          />

          {/*
            A explicação da ordem vem ANTES da lista, não num rodapé. Quem lê
            uma lista de candidatos supõe um critério na primeira linha; dizer
            depois seria tarde.
          */}
          <p className="mb-4 text-sm leading-relaxed text-zinc-500">
            <L
              pt="A lista está em ordem alfabética pelo primeiro nome do candidato — não por pesquisa, tamanho de partido ou tempo de propaganda. Todos os cartões têm o mesmo tamanho pelo mesmo motivo."
              en="The list is in alphabetical order by the candidate's first name — not by polling, party size or broadcast time. Every card is the same size for the same reason."
              es="La lista está en orden alfabético por el primer nombre del candidato — no por encuestas, tamaño de partido ni tiempo de propaganda. Todas las tarjetas tienen el mismo tamaño por el mismo motivo."
            />
          </p>

          {/*
            A procedência dos retratos vem junto da explicação da ordem, e pelo
            mesmo motivo: as duas são decisões que o leitor não tem como
            verificar sozinho, e que mudam o que a página parece dizer.

            Retrato é o mais fácil de editorializar sem escrever nada — foto de
            palanque para um, foto de depoimento para outro, e a lista inteira
            muda de tom. Todos vêm do mesmo lote oficial de registro.
          */}
          {eleicao.chapas.every((c) => c.foto) && (
            <p className="mb-8 text-sm leading-relaxed text-zinc-500">
              <L
                pt="Os retratos são os que cada candidato entregou ao tribunal no registro: mesma origem, mesmo enquadramento, mesmo tamanho para todos. Não houve escolha de foto a fazer, que é a intenção."
                en="The portraits are the ones each candidate filed with the court: same origin, same framing, same size for everyone. There was no choice of photo to make, which is the point."
                es="Los retratos son los que cada candidato entregó al tribunal en el registro: mismo origen, mismo encuadre, mismo tamaño para todos. No hubo elección de foto que hacer, que es la intención."
              />
            </p>
          )}

          <ul className="space-y-3">
            {eleicao.chapas.map((c, i) => (
              <li
                key={c.id}
                className="flex gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-amber-500/40"
              >
                {c.foto && (
                  /*
                    Coluna de largura fixa e proporção fixa, idêntica nos treze
                    cartões. O arquivo do TSE é 161x225 em todos, então o
                    `object-cover` aqui não corta nada — a proporção do quadro é
                    a do arquivo. Está escrita assim mesmo assim, porque um
                    retrato futuro fora do padrão tem de ser aparado para o
                    quadro comum em vez de esticar o cartão dele.
                  */
                  <figure className="w-20 shrink-0 space-y-1.5 sm:w-24">
                    <RetratoDeChapa
                      src={c.foto.url}
                      alt={{ pt: v.pt.chapas[i].foto!.alt, en: v.en.chapas[i].foto!.alt, es: v.es.chapas[i].foto!.alt }}
                      className="aspect-[161/225] w-full rounded-2xl border border-zinc-800 bg-zinc-950 object-cover object-top"
                    />
                    <figcaption className="font-mono text-[9px] leading-tight tracking-wide text-zinc-600">
                      {c.foto.origem ? (
                        <a
                          href={c.foto.origem}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-amber-500/70"
                        >
                          {c.foto.credito}
                        </a>
                      ) : (
                        c.foto.credito
                      )}
                      {" · "}
                      {c.foto.licenca}
                    </figcaption>
                  </figure>
                )}

                <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-serif text-xl text-zinc-50">
                    {c.figura ? (
                      <Link
                        href={`/figura/${c.figura}`}
                        className="hover:text-amber-500/90"
                      >
                        {c.candidato}
                      </Link>
                    ) : (
                      c.candidato
                    )}
                  </h3>
                  <span className="shrink-0 font-mono text-xs tracking-wider text-amber-500/80">
                    {c.partido}
                  </span>
                </div>

                {c.vice && (
                  <p className="mt-1 text-sm text-zinc-400">
                    <L pt="vice" en="running mate" es="vicepresidente" />:{" "}
                    <span className="text-zinc-300">{c.vice}</span>
                  </p>
                )}

                <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  <L
                    pt={ROTULO_DA_SITUACAO[c.situacao]}
                    en={SITUACAO_EN[c.situacao]}
                    es={SITUACAO_ES[c.situacao]}
                  />
                </p>

                {c.nota && (
                  /*
                    O mesmo lugar que a `nota` da alegação ocupa: onde o rótulo
                    fechado não dá conta sozinho. É aqui que cabe "registrado E
                    inelegível ao mesmo tempo".
                  */
                  <div className="mt-2 border-l-2 border-zinc-800 pl-4">
                    {em3(v, (x) => (
                      <Prosa texto={x.chapas[i].nota ?? c.nota!} alvos={alvos} />
                    ))}
                  </div>
                )}

                {c.foto?.legenda && (
                  /*
                    Só aparece quando o retrato foge do lote — hoje, no único
                    caso em que a foto é de outro ano. É assimetria de acervo,
                    não de candidato, e dizê-la é o que a mantém inofensiva:
                    calada, viraria uma foto visivelmente mais velha que as
                    outras doze sem explicação nenhuma.
                  */
                  <p className="mt-3 font-mono text-[10px] leading-relaxed tracking-wide text-zinc-600">
                    {em3(v, (x) => x.chapas[i].foto?.legenda)}
                  </p>
                )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {eleicao.fecho && (
          <section className="mb-16 md:mb-20">
            <div className="max-w-3xl border-l-2 border-amber-500/60 pl-6 text-zinc-400">
              {em3(v, (x) => (
                <Prosa texto={x.fecho ?? eleicao.fecho!} alvos={alvos} />
              ))}
            </div>
          </section>
        )}

        <ListaDeFontes fontes={fontes} />

          {/*
            A data da conferência fecha a página, e é informação de primeira
            classe num assunto que muda por decisão judicial de um dia para o
            outro.
          */}
          <p className="mt-10 font-mono text-[10px] tracking-widest text-zinc-600">
            <L pt="LISTA CONFERIDA EM" en="LIST CHECKED ON" es="LISTA VERIFICADA EL" />{" "}
            <Data v={eleicao.conferidoEm} />
          </p>
      </div>
    </main>
  );
}
