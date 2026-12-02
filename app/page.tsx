import path from "node:path";
import { Atlas } from "@/components/atlas/Atlas";
import { L } from "@/components/i18n/L";
import { BarraDoTopo } from "@/components/design/BarraDoTopo";
import { carregarAcervo } from "@/lib/conteudo/carregar";
import { carregarMundo } from "@/lib/geo/mundo";

export default async function Home() {
  const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
  const mundo = await carregarMundo();

  return (
    <main className="min-h-[100dvh] bg-zinc-950 text-zinc-100 transition-colors">
      <BarraDoTopo
        largura="max-w-[1700px]"
        links={[
          ...(acervo.notas.some((n) => n.livro) ? [{ href: "/biblioteca", rotulo: "Biblioteca" }] : []),
          { href: "/sobre", rotulo: "Sobre" },
        ]}
      />
      {/*
        O nome está na barra; o h1 fica para leitor de tela. Sem contagem de
        acervo no subtítulo: "9 PAÍSES" media o que falta, não o que existe.
      */}
      <h1 className="sr-only">
        <L
          pt="Atlas — história e geografia, por país e por período"
          en="Atlas — history and geography, by country and by period"
          es="Atlas — historia y geografía, por país y por período"
        />
      </h1>
      {/*
        Largo o bastante para o mapa crescer: é o tamanho do mapa que decide
        quantos nomes de país cabem escritos nele. A prosa não estica junto —
        cada bloco de texto do Atlas carrega o seu próprio `max-w`.
      */}
      <div className="mx-auto flex max-w-[1700px] flex-col items-center gap-6 overflow-x-clip px-4 py-6">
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
