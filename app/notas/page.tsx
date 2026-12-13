import path from "node:path";
import Link from "next/link";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { coberturaDeNotas } from "@/lib/conteudo/integridade";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { RotuloDoAlvo } from "@/components/i18n/RotuloDoAlvo";
import { L } from "@/components/i18n/L";

const RAIZ = path.join(process.cwd(), "conteudo");

export default async function NotasPage() {
  const acervo = await carregarAcervo(RAIZ);
  const traducoes = await carregarTraducoes(RAIZ);
  const alvos = indexarAlvos(acervo);
  const cobertura = coberturaDeNotas(acervo);

  if (acervo.notas.length === 0) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100">
        <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/", rotulo: "globo" }} />
        <div className="mx-auto max-w-2xl space-y-6 px-6 py-12 md:py-20">
          <h1 className="font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            <L pt="Anotações" en="Notes" es="Anotaciones" />
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L
              pt="O acervo público não tem anotações pessoais. Quem usa o atlas pode manter as suas em conteudo/privado/, uma pasta fora do git que só aparece na própria máquina: docs/notas-privadas.md explica como."
              en="The public collection has no personal notes. Anyone using the atlas can keep their own in conteudo/privado/, a folder outside git that only shows up on their own machine: docs/notas-privadas.md explains how."
              es="El acervo público no tiene anotaciones personales. Quien usa el atlas puede guardar las suyas en conteudo/privado/, una carpeta fuera de git que solo aparece en la propia máquina: docs/notas-privadas.md explica cómo."
            />
          </p>
        </div>
      </main>
    );
  }

  const porPasta = new Map<string, typeof acervo.notas>();
  for (const n of [...acervo.notas].sort((a, b) =>
    a.titulo.localeCompare(b.titulo, "pt-BR")
  )) {
    porPasta.set(n.pasta, [...(porPasta.get(n.pasta) ?? []), n]);
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/", rotulo: "globo" }} />
      <div className="mx-auto max-w-2xl space-y-10 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            <L pt="CADERNO DE LEITURA" en="READING NOTEBOOK" es="CUADERNO DE LECTURA" /> · {acervo.notas.length}{" "}
            <L pt="NOTAS" en="NOTES" es="NOTAS" />
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">
            <L pt="Anotações" en="Notes" es="Anotaciones" />
          </h1>
        </header>

        {/*
          O aviso conta a migração em vez de descrever um estado que já não é
          único. As notas nasceram cruas do cofre e este texto dizia isso; a
          revisão com fonte está em andamento, uma a uma, e enquanto não
          terminar as duas espécies convivem. Dizer "sem revisão e sem fonte"
          de todas seria falso agora, e dizer que todas foram revisadas seria
          pior. Os números vêm de `coberturaDeNotas`.
        */}
        <aside className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-5">
          <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
            <L pt="Cadernos de leitura importados do Obsidian." en="Reading notebooks imported from Obsidian." es="Cuadernos de lectura importados de Obsidian." />{" "}
            <strong className="font-semibold text-zinc-200">
              <L
                pt={`${cobertura.comFonte} de ${cobertura.comTexto} já passaram por revisão e têm fonte declarada`}
                en={`${cobertura.comFonte} of ${cobertura.comTexto} have been reviewed and have a declared source`}
                es={`${cobertura.comFonte} de ${cobertura.comTexto} ya pasaron por revisión y tienen fuente declarada`}
              />
            </strong>
            {cobertura.semFonte.length > 0 && (
              <L
                pt={`; as outras ${cobertura.semFonte.length} seguem como vieram do cofre, sem revisão e sem lastro, e cada página diz qual é qual`}
                en={`; the other ${cobertura.semFonte.length} remain as they came from the vault, unreviewed and without backing, and each page says which is which`}
                es={`; las otras ${cobertura.semFonte.length} siguen tal como vinieron del archivo, sin revisión y sin respaldo, y cada página dice cuál es cuál`}
              />
            )}
            <L
              pt=". Mesmo revisada, a nota continua sendo leitura sobre um assunto — a unidade do atlas é país × período, e mora em outro lugar."
              en=". Even when reviewed, a note is still a reading on a subject — the atlas's unit is country × period, and it lives elsewhere."
              es=". Aun revisada, la nota sigue siendo una lectura sobre un tema — la unidad del atlas es país × período, y vive en otro lugar."
            />
          </p>
        </aside>

        {[...porPasta.entries()].map(([pasta, notas]) => (
          <section key={pasta} className="space-y-1">
            <h2 className="border-b border-zinc-800 pb-2 font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              {em3(variantes(traducoes, `no:${notas[0]!.id}`, notas[0]!), (nn) => nn.pasta)}
            </h2>
            <ul>
              {notas.map((n) => (
                <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-zinc-800/60 py-3">
                  <Link
                    href={`/nota/${n.id}`}
                    className="font-serif text-xl leading-snug text-zinc-100 transition-colors [text-wrap:balance] hover:text-amber-500"
                  >
                    {em3(variantes(traducoes, `no:${n.id}`, n), (nn) => nn.titulo)}
                  </Link>
                  {n.alvos.length > 0 && (
                    <span className="font-mono text-[10px] text-zinc-500">
                      {n.alvos
                        .map((a) => alvos[a])
                        .filter((x) => x !== undefined)
                        .map((x, i) => (
                          <span key={x.id}>
                            {i > 0 && " · "}
                            <RotuloDoAlvo alvo={x} traducoes={traducoes} />
                          </span>
                        ))}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
