import path from "node:path";
import Link from "next/link";
import { Atlas } from "@/components/atlas/Atlas";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { carregarMundo } from "@/lib/geo/mundo";

export default async function Home() {
  const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
  const mundo = await carregarMundo();

  return (
    <main className="atlas-tema min-h-[100dvh] bg-slate-950 py-8 text-slate-100 transition-colors">
      {/*
        Largo o bastante para o mapa crescer: é o tamanho do mapa que decide
        quantos nomes de país cabem escritos nele. A prosa não estica junto —
        cada bloco de texto do Atlas carrega o seu próprio `max-w`.
      */}
      <div className="mx-auto flex max-w-[1700px] flex-col items-center gap-6 overflow-x-clip px-4">
        <header className="flex w-full items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl leading-none tracking-tight sm:text-5xl">Atlas</h1>
            {/*
              Sem contagem de acervo no subtítulo: "9 PAÍSES" media o que falta,
              não o que existe. O que o atlas cobre com dossiê se vê ao clicar.
            */}
            <p className="mt-2 font-mono text-[10px] tracking-widest text-amber-500/80 sm:text-xs">
              HISTÓRIA E GEOGRAFIA, POR PAÍS E POR PERÍODO
            </p>
          </div>
          <Link href="/sobre" className="shrink-0 text-sm text-slate-400 hover:text-slate-100">
            Sobre
          </Link>
        </header>

        <Atlas
          mundo={mundo}
          paises={acervo.paises}
          viagens={acervo.viagens}
          eventos={acervo.eventos}
          ilhas={acervo.ilhas}
          nacoes={acervo.nacoes}
          fontes={acervo.fontes}
          conexoes={acervo.conexoes}
        />
      </div>
    </main>
  );
}
