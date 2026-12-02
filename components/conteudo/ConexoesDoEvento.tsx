import Link from "next/link";
import type { Ponta } from "@/lib/conteudo/conexao";
import type { Fonte } from "@/lib/conteudo/fonte";
import { L } from "@/components/i18n/L";
import { Data } from "@/components/i18n/Data";

/** O verbo lido do lado de quem está na tela: o que chega e o que sai. */
type Verbo = readonly [pt: string, en: string, es: string];
const VERBO_ANTES: Record<Ponta["conexao"]["tipo"], Verbo> = {
  "levou-a": ["veio de", "came from", "vino de"],
  "parte-de": ["", "", ""],
  "deslocou-para": ["chegou de", "arrived from", "llegó de"],
  inspirou: ["inspirado por", "inspired by", "inspirado por"],
};
const VERBO_DEPOIS: Record<Ponta["conexao"]["tipo"], Verbo> = {
  "levou-a": ["levou a", "led to", "llevó a"],
  "parte-de": ["parte de", "part of", "parte de"],
  "deslocou-para": ["deslocou para", "moved to", "desplazó a"],
  inspirou: ["inspirou", "inspired", "inspiró"],
};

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

  const linha = (p: Ponta, verbo: Verbo) => (
    <li key={`${p.conexao.de}|${p.conexao.para}|${p.conexao.tipo}`} className="space-y-1">
      <Link href={p.href} className="group/c block">
        <span className="mr-3 font-mono text-[10px] uppercase tracking-widest text-amber-500/70"><L pt={verbo[0]} en={verbo[1]} es={verbo[2]} /></span>
        <span className="mr-2 font-mono text-xs text-zinc-500"><Data v={p.data} /></span>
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
          <p className="mb-3 font-mono text-[10px] tracking-widest text-zinc-600"><L pt="ANTES" en="BEFORE" es="ANTES" /></p>
          <ul className="space-y-5">{antes.map((p) => linha(p, VERBO_ANTES[p.conexao.tipo]))}</ul>
        </div>
      )}
      {depois.length > 0 && (
        <div>
          <p className="mb-3 font-mono text-[10px] tracking-widest text-zinc-600"><L pt="DEPOIS" en="AFTER" es="DESPUÉS" /></p>
          <ul className="space-y-5">{depois.map((p) => linha(p, VERBO_DEPOIS[p.conexao.tipo]))}</ul>
        </div>
      )}
    </div>
  );
}
