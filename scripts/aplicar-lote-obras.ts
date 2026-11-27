#!/usr/bin/env tsx
/**
 * Aplica um lote de literatura (obras por país) aos arquivos do acervo.
 *
 *   pnpm tsx scripts/aplicar-lote-obras.ts lotes/obras/resposta-01.json --ensaio
 *   pnpm tsx scripts/aplicar-lote-obras.ts lotes/obras/resposta-01.json
 *
 * Formato: { "obras": { "BRA": [Obra, …] }, "fontesNovas": [Fonte, …] }
 *
 * Recusa o lote INTEIRO antes de escrever, como o de eventos, quando: a obra
 * não passa no schema; o id não começa pelo iso do país ou já existe;
 * `paises[0]` não é o país da chave; a fonte não existe nem veio no lote; ou o
 * acervo como ficaria não passa em `verificarObras` (período, teto, evento).
 *
 * O que a máquina não confere — se a obra existe, a data da primeira edição,
 * se o texto se sustenta — é a revisão do Opus, antes de rodar sem --ensaio.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import { Obra, obrasDoPeriodo, verificarObras } from "../lib/conteudo/obra";
import { Fonte } from "../lib/conteudo/fonte";
import { extrairJson } from "./aplicar-lote";

const RAIZ = path.join(process.cwd(), "conteudo");

const ler = async (p: string): Promise<unknown[]> => {
  try {
    return JSON.parse(await fs.readFile(p, "utf8")) as unknown[];
  } catch {
    return []; // país ainda sem obra
  }
};
const gravar = (p: string, d: unknown) => fs.writeFile(p, `${JSON.stringify(d, null, 2)}\n`, "utf8");

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const ensaio = args.includes("--ensaio");
  const entrada = args.find((a) => !a.startsWith("--"));
  if (!entrada) {
    console.error("\nuso: pnpm tsx scripts/aplicar-lote-obras.ts <resposta.json> [--ensaio]\n");
    process.exit(1);
  }
  const r = extrairJson(await fs.readFile(entrada, "utf8")) as {
    obras?: Record<string, unknown[]>;
    fontesNovas?: unknown[];
  };
  const acervo = await carregarAcervo(RAIZ);
  const erros: string[] = [];

  const ocupados = new Set([
    ...acervo.paises.flatMap((p) => [p.iso, ...p.periodos.map((x) => x.id)]),
    ...acervo.eventos.map((e) => e.id),
    ...acervo.episodios.map((e) => e.id),
    ...acervo.figuras.map((f) => f.id),
    ...acervo.nacoes.map((n) => n.id),
    ...(acervo.obras ?? []).map((o) => o.id),
  ]);

  const fontesNovas: Fonte[] = [];
  const idsFonte = new Set(acervo.fontes.map((f) => f.id));
  for (const [i, cru] of (r.fontesNovas ?? []).entries()) {
    const p = Fonte.safeParse(cru);
    if (!p.success) erros.push(`fontesNovas[${i}]: ${p.error.issues[0].path.join(".")} — ${p.error.issues[0].message}`);
    else if (idsFonte.has(p.data.id)) erros.push(`fontesNovas: "${p.data.id}" já existe no acervo`);
    else {
      idsFonte.add(p.data.id);
      fontesNovas.push(p.data);
    }
  }

  const porIso = new Map<string, Obra[]>();
  for (const [iso, lista] of Object.entries(r.obras ?? {})) {
    if (!acervo.paises.some((p) => p.iso === iso)) {
      erros.push(`${iso}: país fora do atlas`);
      continue;
    }
    const ok: Obra[] = [];
    for (const [i, cru] of lista.entries()) {
      const p = Obra.safeParse(cru);
      if (!p.success) {
        erros.push(`${iso}[${i}]: ${p.error.issues[0].path.join(".")} — ${p.error.issues[0].message}`);
        continue;
      }
      const o = p.data;
      if (!o.id.startsWith(`${iso.toLowerCase()}-`)) erros.push(`${o.id}: id deve começar por "${iso.toLowerCase()}-"`);
      if (ocupados.has(o.id)) erros.push(`${o.id}: id já existe no acervo`);
      ocupados.add(o.id);
      if (o.paises[0] !== iso) erros.push(`${o.id}: paises[0] é ${o.paises[0]}, a chave é ${iso}`);
      for (const f of o.fontes) if (!idsFonte.has(f)) erros.push(`${o.id}: fonte inexistente "${f}"`);
      ok.push(o);
    }
    porIso.set(iso, ok);
  }

  const novas = [...porIso.values()].flat();
  const depois = { ...acervo, fontes: [...acervo.fontes, ...fontesNovas], obras: [...(acervo.obras ?? []), ...novas] };
  erros.push(...verificarObras(depois).filter((e) => novas.some((o) => e.includes(o.id)) || /tem \d+ obras/.test(e)));

  if (erros.length > 0) {
    console.error(`\n✗ ${erros.length} problema(s) — nada foi escrito\n`);
    for (const e of erros) console.error(`  • ${e}`);
    process.exit(1);
  }

  console.log(`\n${ensaio ? "ensaio — nada escrito" : "aplicado"}: ${novas.length} obras, ${fontesNovas.length} fontes novas\n`);
  for (const iso of porIso.keys()) {
    const pais = acervo.paises.find((p) => p.iso === iso)!;
    const vazios = pais.periodos.filter((p) => obrasDoPeriodo(depois.obras, iso, p).length === 0).map((p) => p.id);
    console.log(`  ${iso}  ${porIso.get(iso)!.length} obras${vazios.length ? ` · sem obra: ${vazios.join(", ")}` : ""}`);
  }
  if (ensaio) return;

  for (const nome of await fs.readdir(path.join(RAIZ, "paises"))) {
    if (!nome.endsWith(".json")) continue;
    const { iso } = JSON.parse(await fs.readFile(path.join(RAIZ, "paises", nome), "utf8")) as { iso: string };
    const obras = porIso.get(iso);
    if (!obras?.length) continue;
    const caminho = path.join(RAIZ, "obras", nome);
    await gravar(caminho, [...(await ler(caminho)), ...obras]);
  }
  if (fontesNovas.length > 0) {
    const caminho = path.join(RAIZ, "fontes", "fontes.json");
    await gravar(caminho, [...(await ler(caminho)), ...fontesNovas]);
  }
  console.log("\n  confira agora: pnpm validar\n");
}

if (process.argv[1]?.endsWith("aplicar-lote-obras.ts")) {
  void main();
}
