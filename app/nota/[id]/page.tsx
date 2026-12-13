import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura } from "@/components/conteudo/Prosa";
import { carregarTraducoes, variantes } from "@/lib/conteudo/traducoes";
import { em3 } from "@/components/i18n/em3";
import { RotuloDoAlvo } from "@/components/i18n/RotuloDoAlvo";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";

const RAIZ = path.join(process.cwd(), "conteudo");

export async function generateStaticParams() {
  const acervo = await carregarAcervo(RAIZ);
  return acervo.notas.map((n) => ({ id: n.id }));
}

// Next 16: params é Promise e precisa de await.
export default async function NotaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const acervo = await carregarAcervo(RAIZ);
  const alvos = indexarAlvos(acervo);

  const nota = acervo.notas.find((n) => n.id === id);
  if (!nota) notFound();
  /* A anotação nos três idiomas: título, subpasta e texto. */
  const traducoes = await carregarTraducoes(RAIZ);
  const vn = variantes(traducoes, `no:${nota.id}`, nota);

  const ligados = nota.alvos.map((a) => alvos[a]).filter(Boolean);
  const fontes = acervo.fontes.filter((f) => nota.fontes.includes(f.id));
  const revisada = fontes.length > 0;

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/notas", rotulo: "anotações" }} />
      <div className="mx-auto max-w-2xl space-y-10 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            {em3(vn, (n) => n.pasta.toUpperCase())}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">{em3(vn, (n) => n.titulo)}</h1>
          <p className="mt-4 font-mono text-[11px] text-zinc-500">
            <L pt="última edição em" en="last edited on" es="última edición el" /> <Data v={nota.atualizadaEm} />
          </p>
        </header>

        {/*
          O aviso é a peça central desta página, não enfeite — e agora existe
          em duas versões porque o acervo está no meio de uma migração.

          As notas nasceram como rascunho do cofre e a página dizia isso: "sem
          revisão e sem fonte". A decisão foi revisá-las e dar lastro, uma a
          uma. Enquanto isso não termina, as duas espécies convivem, e um
          aviso único mentiria sobre metade delas em qualquer das redações.
          Quem decide qual aparece é o próprio dado: nota com fonte foi
          revisada, nota sem fonte ainda é o que veio do cofre.

          `coberturaDeNotas` conta as que faltam a cada `pnpm validar`.
        */}
        <aside className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-5">
          {revisada ? (
            <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
              <strong className="font-semibold text-zinc-200">
                <L
                  pt="Isto nasceu como anotação de leitura e passou por revisão."
                  en="This began as a reading note and has been through review."
                  es="Esto nació como anotación de lectura y pasó por revisión."
                />
              </strong>{" "}
              <L
                pt="O texto foi conferido e as afirmações têm fonte declarada no fim da página. Continua sendo uma leitura sobre um assunto, e não a unidade do atlas, que é país × período — por isso mora aqui e não num dossiê."
                en="The text was checked and its claims have a source declared at the end of the page. It is still a reading on a subject, not the atlas's unit, which is country × period — so it lives here and not in a dossier."
                es="El texto fue verificado y sus afirmaciones tienen fuente declarada al final de la página. Sigue siendo una lectura sobre un tema, y no la unidad del atlas, que es país × período — por eso vive aquí y no en un dossier."
              />
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
              <strong className="font-semibold text-zinc-200">
                <L
                  pt="Isto é anotação pessoal de estudo, ainda sem revisão."
                  en="This is a personal study note, not yet reviewed."
                  es="Esto es una anotación personal de estudio, aún sin revisión."
                />
              </strong>{" "}
              <L
                pt="Foi escrita para uso próprio, sem fonte, e pode conter erro ou simplificação. Está na fila para ser conferida e ganhar lastro, como as demais desta seção. O conteúdo do atlas — os períodos, as figuras e as alegações — nunca dependeu disso: lá, afirmação contestada só existe com fonte e status processual declarados."
                en="It was written for personal use, without sources, and may contain errors or simplifications. It is queued to be checked and given backing, like the others in this section. The atlas's content — the periods, the figures and the allegations — never depended on this: there, a contested claim only exists with its source and procedural status declared."
                es="Fue escrita para uso propio, sin fuente, y puede contener errores o simplificaciones. Está en cola para ser verificada y ganar respaldo, como las demás de esta sección. El contenido del atlas — los períodos, las figuras y las alegaciones — nunca dependió de esto: allí, una afirmación disputada solo existe con su fuente y su estado procesal declarados."
              />
            </p>
          )}
        </aside>

        {ligados.length > 0 && (
          <nav className="flex flex-wrap items-center gap-2 text-xs">
            <span className="mr-1 font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              <L pt="no atlas" en="in the atlas" es="en el atlas" />
            </span>
            {ligados.map((a) => (
              <Link
                key={a.id}
                href={a.href}
                className="rounded-full border border-zinc-800 px-3 py-1 text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-500"
              >
                <RotuloDoAlvo alvo={a} traducoes={traducoes} />
              </Link>
            ))}
          </nav>
        )}

        <article className="border-t border-zinc-800 pt-8">
          {em3(vn, (n) => (
            <ParagrafoDeLeitura texto={n.corpo} alvos={alvos} />
          ))}
        </article>

        <ListaDeFontes fontes={fontes} />
      </div>
    </main>
  );
}
