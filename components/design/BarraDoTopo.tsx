import Link from "next/link";
import { SeletorDeTema } from "@/components/conteudo/SeletorDeTema";
import { SeletorDeIdioma } from "@/components/i18n/SeletorDeIdioma";
import { Traduzido } from "@/components/i18n/Traduzido";

interface Props {
  /** Para onde a página volta. Sem ele, a barra abre com o nome do atlas. */
  voltar?: { href: string; rotulo: string };
  /** Links à direita, antes do tema. */
  links?: { href: string; rotulo: string }[];
  /** A largura do conteúdo da página, para a barra alinhar com ele. */
  largura?: string;
}

/**
 * A barra do topo de toda página: volta (ou o nome) à esquerda, o tema à
 * direita, presa no alto ao rolar. Uma só, para o tema estar sempre no mesmo
 * lugar — antes cada página tinha o seu "← globo" num canto diferente.
 */
export function BarraDoTopo({ voltar, links = [], largura = "max-w-6xl" }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
      <div className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-6 ${largura}`}>
        {voltar ? (
          <Link
            href={voltar.href}
            className="truncate text-sm text-zinc-400 transition-colors hover:text-amber-500"
          >
            ← <Traduzido pt={voltar.rotulo} />
          </Link>
        ) : (
          <Link href="/" className="font-serif text-2xl leading-none tracking-tight text-zinc-100">
            Atlas
          </Link>
        )}
        <div className="flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
            >
              <Traduzido pt={l.rotulo} />
            </Link>
          ))}
          <SeletorDeIdioma />
          <SeletorDeTema />
        </div>
      </div>
    </header>
  );
}
