import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { AlegacaoCard } from "@/components/conteudo/AlegacaoCard";
import { BlocoNarrado } from "@/components/conteudo/BlocoNarrado";
import { CabecalhoDeSecao } from "@/components/design/CabecalhoDeSecao";
import { Prosa } from "@/components/conteudo/Prosa";
import { imagensDaTrajetoria } from "@/lib/conteudo/figura";
import { rotuloDeData } from "@/lib/conteudo/tempo";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";
import { notasDoAlvo } from "@/lib/conteudo/nota";

const RAIZ = path.join(process.cwd(), "conteudo");

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.figuras.map((f) => ({ id: f.id }));
}

/**
 * A pessoa por dentro, na linguagem do resto do atlas.
 *
 * Era a última tela na paleta antiga — fundo slate, links em sky, títulos do
 * tamanho do corpo —, e destoava justamente onde mais importa parecer o mesmo
 * lugar: quem chega aqui vem da central do país ou de um período.
 *
 * A ordem da página é uma decisão editorial, não de layout. **A trajetória vem
 * antes das alegações**, porque ler a acusação antes da vida transforma a
 * página em dossiê de acusação; e as alegações vêm antes das anotações, porque
 * são o que tem lastro obrigatório. O que é contestado nunca aparece dentro da
 * prosa: mora no cartão de alegação, com status processual e fonte.
 */
// Next 16: params é Promise e precisa de await.
export default async function FiguraPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);
  const figura = acervo.figuras.find((f) => f.id === id);
  if (!figura) notFound();
  /* A pessoa nos três idiomas: texto, cargos, trajetória e alegações. O nome, as datas e as fontes não mudam. */
  const traducoes = await carregarTraducoes(RAIZ);
  const vf = variantes(traducoes, `f:${figura.id}`, figura);

  const pais = acervo.paises.find((p) => p.iso === figura.paisIso);
  const notas = notasDoAlvo(acervo.notas, figura.id);
  const fontes = acervo.fontes.filter((f) => figura.fontes.includes(f.id));

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo
        largura="max-w-4xl"
        voltar={pais ? { href: `/pais/${pais.iso}`, rotulo: pais.nome } : { href: "/", rotulo: "globo" }}
      />
      <div className="mx-auto max-w-4xl px-6 py-12 md:px-10 md:py-20">
        <header className="mb-14 md:mb-20">
          <p className="font-mono text-sm tracking-wider text-amber-500">
            <L pt="FIGURA" en="FIGURE" es="FIGURA" />
            {pais && ` · ${pais.nome.toUpperCase()}`}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            {figura.nome}
          </h1>
          {figura.textoMdx && (
            <div className="mt-6 max-w-2xl text-zinc-400">
              {em3(vf, (f) => (
                <Prosa texto={f.textoMdx ?? ""} alvos={alvos} />
              ))}
            </div>
          )}
        </header>

        {figura.cargos.length > 0 && (
          /*
            O trilho de cargos é o mesmo do memorial, em escala menor: a data à
            esquerda em mono, o cargo à direita. Cargo em curso termina no traço
            e não numa data — "hoje" num site estático envelhece sozinho.
          */
          <section className="mb-16 md:mb-20">
            <CabecalhoDeSecao
              titulo={<L pt="Cargos" en="Offices" es="Cargos" />}
              contador={
                <>
                  {figura.cargos.length}{" "}
                  {figura.cargos.length === 1 ? (
                    <L pt="REGISTRADO" en="RECORDED" es="REGISTRADO" />
                  ) : (
                    <L pt="REGISTRADOS" en="RECORDED" es="REGISTRADOS" />
                  )}
                </>
              }
            />
            <div className="relative">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-zinc-800 md:left-[200px]" />
              <ol className="space-y-6">
                {figura.cargos.map((c, i) => (
                  <li key={`${c.titulo}-${c.inicio}-${i}`} className="group relative">
                    <div className="absolute left-[-3px] top-1.5 h-2 w-2 rounded-full bg-amber-500 md:left-[197px]" />
                    <div className="grid grid-cols-1 gap-1 pl-6 md:grid-cols-[200px_1fr] md:gap-10 md:pl-0">
                      <div className="md:pr-10 md:text-right">
                        <span className="font-mono text-sm text-amber-500">
                          <Data v={c.inicio} />–{c.fim ? <Data v={c.fim} /> : ""}
                        </span>
                      </div>
                      <span className="font-serif text-lg text-zinc-50">
                        {em3(vf, (f) => f.cargos[i]?.titulo ?? c.titulo)}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {figura.trajetoria.length > 0 && (
          /*
            O mesmo trilho do episódio, com a mesma paralaxe, porque é o mesmo
            objeto: uma sequência de momentos datados com imagem. Trocar de
            linguagem entre contar um território e contar uma pessoa faria a
            segunda parecer outra coisa que não o atlas.
          */
          <section className="mb-16 md:mb-24">
            <CabecalhoDeSecao
              titulo={<L pt="Trajetória" en="Life path" es="Trayectoria" />}
              contador={
                <>
                  {figura.trajetoria.length} <L pt="MOMENTOS" en="MOMENTS" es="MOMENTOS" /> · {imagensDaTrajetoria(figura)}{" "}
                  <L pt="IMAGENS" en="IMAGES" es="IMÁGENES" />
                </>
              }
              className="mb-10"
            />
            <div className="relative">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-zinc-800 md:left-[120px]" />
              <ol className="space-y-20 md:space-y-28">
                {figura.trajetoria.map((b, i) => (
                  <BlocoNarrado
                    key={b.id}
                    bloco={b}
                    alvos={alvos}
                    rotulo={b.rotulo ?? rotuloDeData(b.data)}
                    variantes={{ pt: b, en: vf.en.trajetoria[i] ?? b, es: vf.es.trajetoria[i] ?? b }}
                    rotulos={{
                      pt: b.rotulo ?? rotuloDeData(b.data),
                      en: vf.en.trajetoria[i]?.rotulo ?? rotuloDeData(b.data, "en"),
                      es: vf.es.trajetoria[i]?.rotulo ?? rotuloDeData(b.data, "es"),
                    }}
                  />
                ))}
              </ol>
            </div>
          </section>
        )}

        <section className="mb-16 md:mb-20">
          <CabecalhoDeSecao
            titulo={<L pt="Alegações" en="Allegations" es="Alegaciones" />}
            contador={
              figura.alegacoes.length > 0 ? (
                <>
                  {figura.alegacoes.length} <L pt="COM FONTE E STATUS" en="WITH SOURCE AND STATUS" es="CON FUENTE Y ESTADO" />
                </>
              ) : (
                <L pt="NENHUMA REGISTRADA" en="NONE RECORDED" es="NINGUNA REGISTRADA" />
              )
            }
          />

          {figura.alegacoes.length === 0 ? (
            /*
             * O vazio é declarado, não omitido. Uma seção ausente lê como
             * esquecimento; esta frase diz que a ausência é a regra do
             * projeto operando.
             */
            <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-sm leading-relaxed text-zinc-500">
              <L
                pt="Nenhuma alegação registrada. Alegações só entram acompanhadas de fonte verificada e de um status processual explícito — sem isso, o conteúdo não passa na validação e o site não publica. A ausência aqui não diz nada sobre a pessoa; diz que o atlas ainda não registrou nada com lastro."
                en="No allegations recorded. Allegations only enter with a verified source and an explicit procedural status — without them, the content fails validation and the site does not publish it. The absence here says nothing about the person; it says the atlas has not yet recorded anything with backing."
                es="Ninguna alegación registrada. Las alegaciones solo entran acompañadas de una fuente verificada y de un estado procesal explícito — sin eso, el contenido no pasa la validación y el sitio no lo publica. La ausencia aquí no dice nada sobre la persona; dice que el atlas aún no ha registrado nada con respaldo."
              />
            </p>
          ) : (
            <div className="space-y-3">
              {figura.alegacoes.map((a, i) => (
                <AlegacaoCard
                  key={a.id}
                  alegacao={a}
                  fontes={acervo.fontes}
                  variantes={{ pt: a, en: vf.en.alegacoes[i] ?? a, es: vf.es.alegacoes[i] ?? a }}
                />
              ))}
            </div>
          )}
        </section>

        {notas.length > 0 && (
          /*
            Aponta para a nota, nunca inclui o texto dela. Misturar as duas
            camadas apagaria a diferença entre o que tem lastro e o que é
            rascunho de estudo — que é a diferença que o atlas existe para
            manter.
          */
          <section className="mb-16 md:mb-20">
            <CabecalhoDeSecao titulo={<L pt="Anotações" en="Notes" es="Anotaciones" />} />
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
                          <L pt="REVISADA" en="REVIEWED" es="REVISADA" /> · {n.fontes.length}{" "}
                          <L pt="FONTE(S)" en="SOURCE(S)" es="FUENTE(S)" />
                        </>
                      ) : (
                        <L pt="RASCUNHO DO COFRE" en="VAULT DRAFT" es="BORRADOR DEL ARCHIVO" />
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-zinc-600">
              <L
                pt="Caderno de leitura. As marcadas como revisadas foram conferidas e têm fonte; as outras seguem como vieram do cofre, sem revisão."
                en="Reading notebook. Those marked as reviewed were checked and have a source; the others stay as they came from the vault, unreviewed."
                es="Cuaderno de lectura. Las marcadas como revisadas fueron verificadas y tienen fuente; las demás siguen tal como vinieron del archivo, sin revisión."
              />
            </p>
          </section>
        )}

        {fontes.length > 0 && (
          /*
            As fontes da TRAJETÓRIA. As das alegações aparecem dentro do cartão
            de cada uma, e é de propósito: ali a fonte sustenta uma afirmação
            específica com status processual, e afastá-la do enunciado que ela
            lastreia enfraqueceria exatamente o que o cartão existe para fazer.
          */
          <ListaDeFontes
            fontes={fontes}
            titulo={<L pt="Fontes da trajetória" en="Sources for the life path" es="Fuentes de la trayectoria" />}
          />
        )}
      </div>
    </main>
  );
}
