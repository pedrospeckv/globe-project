import path from "node:path";
import Link from "next/link";
import { ListaDeFontes } from "@/components/design/ListaDeFontes";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { notFound } from "next/navigation";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { indexarAlvos } from "@/lib/conteudo/ligacoes";
import { ParagrafoDeLeitura } from "@/components/conteudo/Prosa";
import { rotuloDeData } from "@/lib/conteudo/tempo";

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

  const ligados = nota.alvos.map((a) => alvos[a]).filter(Boolean);
  const fontes = acervo.fontes.filter((f) => nota.fontes.includes(f.id));
  const revisada = fontes.length > 0;

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BarraDoTopo largura="max-w-2xl" voltar={{ href: "/notas", rotulo: "anotações" }} />
      <div className="mx-auto max-w-2xl space-y-10 px-6 py-12 md:py-20">
        <header>
          <p className="font-mono text-sm tracking-wider text-amber-500">
            {nota.pasta.toUpperCase()}
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.95] tracking-tight text-zinc-50 [text-wrap:balance] md:text-7xl">{nota.titulo}</h1>
          <p className="mt-4 font-mono text-[11px] text-zinc-500">
            última edição em {rotuloDeData(nota.atualizadaEm)}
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
                Isto nasceu como anotação de leitura e passou por revisão.
              </strong>{" "}
              O texto foi conferido e as afirmações têm fonte declarada no fim da
              página. Continua sendo uma leitura sobre um assunto, e não a
              unidade do atlas, que é país × período — por isso mora aqui e não
              num dossiê.
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-zinc-400 [text-wrap:pretty]">
              <strong className="font-semibold text-zinc-200">
                Isto é anotação pessoal de estudo, ainda sem revisão.
              </strong>{" "}
              Foi escrita para uso próprio, sem fonte, e pode conter erro ou
              simplificação. Está na fila para ser conferida e ganhar lastro,
              como as demais desta seção. O conteúdo do atlas — os períodos, as
              figuras e as alegações — nunca dependeu disso: lá, afirmação
              contestada só existe com fonte e status processual declarados.
            </p>
          )}
        </aside>

        {ligados.length > 0 && (
          <nav className="flex flex-wrap items-center gap-2 text-xs">
            <span className="mr-1 font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              no atlas
            </span>
            {ligados.map((a) => (
              <Link
                key={a.id}
                href={a.href}
                className="rounded-full border border-zinc-800 px-3 py-1 text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-500"
              >
                {a.rotulo}
              </Link>
            ))}
          </nav>
        )}

        <article className="border-t border-zinc-800 pt-8">
          <ParagrafoDeLeitura texto={nota.corpo} alvos={alvos} />
        </article>

        <ListaDeFontes fontes={fontes} />
      </div>
    </main>
  );
}
