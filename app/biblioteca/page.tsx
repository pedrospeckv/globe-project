import path from "node:path";
import Link from "next/link";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { Estante } from "@/components/conteudo/Estante";
import { livros } from "@/lib/conteudo/nota";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { NomeDoPais } from "@/components/i18n/NomeDoPais";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";

const RAIZ = path.join(process.cwd(), "conteudo");

export const metadata = {
  title: "Biblioteca",
  description: "Os livros de história lidos, e a nota de leitura de cada um.",
};

/**
 * A estante inteira, num lugar só.
 *
 * A ala do dossiê só mostra o que o país tem, e é assim que deve ser. Mas o
 * atlas cobre nove países e os livros são sobre Grécia, Roma, Egito e Itália —
 * nenhum deles no atlas. Cinco dos sete livros não aparecem em dossiê nenhum,
 * e sem esta página seriam conteúdo publicado sem caminho até ele.
 *
 * A ordem é de leitura, do mais recente para o mais antigo, porque é a única
 * ordem que o acervo realmente conhece: `terminadoEm` vem do cofre.
 *
 * O contador de páginas é a única exceção ao texto fixo do `<L>`: o número é o
 * mesmo nos três idiomas, mas o separador de milhar não (1.234 em pt e es,
 * 1,234 em en), então cada variante leva o seu `toLocaleString`.
 */
export default async function BibliotecaPage() {
  const acervo = await carregarAcervo(RAIZ);
  const traducoes = await carregarTraducoes(RAIZ);
  const alvos = indexarAlvos(acervo);
  const estante = livros(acervo.notas);

  if (estante.length === 0) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100">
        <BarraDoTopo largura="max-w-3xl" voltar={{ href: "/", rotulo: "globo" }} />
        <div className="mx-auto max-w-3xl space-y-6 px-6 py-12 md:py-20">
          <h1 className="font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            <L pt="Biblioteca" en="Library" es="Biblioteca" />
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L
              pt="Ainda não há livros na estante. Uma nota de livro entra por contribuição, ligada aos países de que o livro trata: o molde e um exemplo completo estão em docs/exemplos/livros."
              en="There are no books on the shelf yet. A book note comes in by contribution, linked to the countries the book is about: the template and a full example are in docs/exemplos/livros."
              es="Todavía no hay libros en la estantería. Una nota de libro entra por contribución, vinculada a los países de que trata el libro: la plantilla y un ejemplo completo están en docs/exemplos/livros."
            />
          </p>
        </div>
      </main>
    );
  }

  const paginas = estante.reduce((n, x) => n + (x.livro?.paginas ?? 0), 0);
  const semDossie = estante.filter((n) => n.alvos.length === 0);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-3xl" voltar={{ href: "/", rotulo: "globo" }} />
      <div className="mx-auto max-w-3xl space-y-14 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            <L
              pt={`${estante.length} LIVROS`}
              en={`${estante.length} BOOKS`}
              es={`${estante.length} LIBROS`}
            />
            {paginas > 0 && (
              <L
                pt={` · ${paginas.toLocaleString("pt-BR")} PÁGINAS`}
                en={` · ${paginas.toLocaleString("en")} PAGES`}
                es={` · ${paginas.toLocaleString("es")} PÁGINAS`}
              />
            )}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            <L pt="Biblioteca" en="Library" es="Biblioteca" />
          </h1>
        </header>

        <Estante notas={estante} traducoes={traducoes} titulo={<L pt="Lido" en="Read" es="Leído" />} />

        {/*
          A lista repete a estante em texto, e não é redundância: a estante é
          uma fila de capas com rolagem lateral, e uma fila não diz a que país
          cada livro se liga nem quando foi lido. Quem chega procurando um
          título quer a lista; quem chega olhando quer a estante.
        */}
        <section className="space-y-2">
          <h2 className="border-b border-zinc-800 pb-2 font-mono text-[11px] uppercase tracking-widest text-zinc-500">
            <L pt="Por leitura" en="By reading order" es="Por lectura" />
          </h2>
          <ul className="space-y-2">
            {estante.map((n) => {
              const l = n.livro!;
              return (
                <li
                  key={n.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl leading-snug text-zinc-50 [text-wrap:balance]">
                      <Link href={`/nota/${n.id}`} className="transition-colors hover:text-amber-500">
                        {em3(variantes(traducoes, `no:${n.id}`, n), (x) => x.livro!.titulo)}
                      </Link>
                    </h3>
                    {l.terminadoEm && (
                      <span className="shrink-0 font-mono text-[10px] tracking-widest text-amber-500">
                        <L pt="LIDO" en="READ" es="LEÍDO" /> <Data v={l.terminadoEm} />
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {l.autor}
                    {l.editora && ` · ${l.editora}`}
                    {l.paginas && ` · ${l.paginas}p`}
                  </p>
                  {n.alvos.length > 0 && (
                    <p className="mt-3 flex flex-wrap gap-2">
                      {n.alvos.map((a) => {
                        const alvo = alvos[a];
                        if (!alvo) return null;
                        return (
                          <Link
                            key={a}
                            href={alvo.href}
                            className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-500"
                          >
                            {alvo.tipo === "pais" ? (
                              <NomeDoPais pt={alvo.rotulo} />
                            ) : alvo.tipo === "periodo" ? (
                              em3(variantes(traducoes, `p:${a}`, { rotulo: alvo.rotulo }), (x) => x.rotulo)
                            ) : (
                              alvo.rotulo
                            )}
                          </Link>
                        );
                      })}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {semDossie.length > 0 && (
          /*
            Dito na página em vez de escondido. O atlas tem nove países, e a
            maior parte da leitura é sobre lugares que ele ainda não cobre —
            Grécia, Roma, Egito, Itália. Um leitor que percebe que "Os Gregos"
            não abre de nenhum dossiê merece saber que é cobertura faltando, e
            não vínculo perdido.
          */
          <aside className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-5">
            <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
              <strong className="font-semibold text-zinc-200">
                <L
                  pt={`${semDossie.length} destes livros não abrem de nenhum dossiê.`}
                  en={`${semDossie.length} of these books open from no dossier.`}
                  es={`${semDossie.length} de estos libros no se abren desde ningún dossier.`}
                />
              </strong>{" "}
              <L
                pt="São sobre Grécia, Roma, Egito e Itália, e o atlas cobre nove países — nenhum deles entre esses. A ligação vai existir quando a cobertura chegar lá; até então a leitura mora só aqui."
                en="They are about Greece, Rome, Egypt and Italy, and the atlas covers nine countries — none of them among those. The link will exist when coverage reaches there; until then the reading lives only here."
                es="Son sobre Grecia, Roma, Egipto e Italia, y el atlas cubre nueve países — ninguno de ellos entre esos. El enlace existirá cuando la cobertura llegue allí; hasta entonces la lectura vive solo aquí."
              />
            </p>
          </aside>
        )}
      </div>
    </main>
  );
}
