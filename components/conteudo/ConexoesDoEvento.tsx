import Link from "next/link";
import type { Ponta } from "@/lib/conteudo/conexao";
import type { Fonte } from "@/lib/conteudo/fonte";
import { rotuloDeData } from "@/lib/conteudo/tempo";

/** O verbo lido do lado de quem está na tela: o que chega e o que sai. */
const VERBO_ANTES = { "levou-a": "veio de", "parte-de": "", "deslocou-para": "chegou de", inspirou: "inspirado por" } as const;
const VERBO_DEPOIS = { "levou-a": "levou a", "parte-de": "parte de", "deslocou-para": "deslocou para", inspirou: "inspirou" } as const;

/**
 * Antes e depois de um acontecimento, embaixo do texto dele.
 *
 * Fica na régua do memorial, sem cartão: uma linha fina à esquerda, o verbo em
 * mono âmbar, a data em mono e o outro evento em serifa, como os da própria
 * lista. A nota (o mecanismo) e a fonte vêm sempre junto, porque a conexão é
 * interpretação, e interpretação sem fonte à vista não se distingue de palpite.
 */
export function ConexoesDoEvento({
  antes,
  depois,
  fontes,
}: {
  antes: Ponta[];
  depois: Ponta[];
  fontes: Map<string, Fonte>;
}) {
  if (antes.length + depois.length === 0) return null;

  const linha = (p: Ponta, verbo: string) => (
    <li key={`${p.conexao.de}|${p.conexao.para}|${p.conexao.tipo}`} className="space-y-1">
      <Link href={p.href} className="group/c block">
        <span className="mr-3 font-mono text-[10px] uppercase tracking-widest text-amber-500/70">{verbo}</span>
        <span className="mr-2 font-mono text-xs text-zinc-500">{rotuloDeData(p.data)}</span>
        <span className="font-serif text-lg leading-snug text-zinc-200 transition-colors group-hover/c:text-amber-500">
          {p.titulo}
        </span>
      </Link>
      <p className="max-w-[62ch] text-sm leading-relaxed text-zinc-500 [text-wrap:balance]">{p.conexao.nota}</p>
      <p className="font-mono text-[10px] tracking-wide text-zinc-600">
        {p.conexao.fontes.map((f) => fontes.get(f)?.titulo ?? f).join(" · ")}
      </p>
    </li>
  );

  return (
    <div className="space-y-6 border-l border-zinc-800 pl-5">
      {antes.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[10px] tracking-widest text-zinc-600">ANTES</p>
          <ul className="space-y-5">{antes.map((p) => linha(p, VERBO_ANTES[p.conexao.tipo]))}</ul>
        </div>
      )}
      {depois.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[10px] tracking-widest text-zinc-600">DEPOIS</p>
          <ul className="space-y-5">{depois.map((p) => linha(p, VERBO_DEPOIS[p.conexao.tipo]))}</ul>
        </div>
      )}
    </div>
  );
}
