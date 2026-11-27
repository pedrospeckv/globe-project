#!/usr/bin/env tsx
/**
 * Aplica um lote de conexões (fase 2) ao acervo.
 *
 *   pnpm tsx scripts/aplicar-lote-conexoes.ts lotes/conexoes/resultado-x-01.txt --ensaio
 *   pnpm tsx scripts/aplicar-lote-conexoes.ts lotes/conexoes/resultado-x-01.txt
 *
 * Formato: { "conexoes": [Conexao, …], "fontesNovas": [Fonte, …] }
 *
 * Recusa o lote INTEIRO antes de escrever quando a conexão não passa no
 * schema, a fonte não existe nem veio no lote, o trio (de, para, tipo) já
 * existe, ou o acervo como ficaria não passa em `verificarConexoes` (evento
 * inexistente, causa andando para trás, episódio fora da data).
 *
 * O que a máquina não confere — se a fonte sustenta o "por quê" — é a revisão
 * do Opus, antes de rodar sem --ensaio.
 *
 * Grava em `conteudo/conexoes/lote-NN.json`, NN tirado do nome da entrada.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import { Conexao, verificarConexoes } from "../lib/conteudo/conexao";
import { Fonte } from "../lib/conteudo/fonte";
import { extrairJson } from "./aplicar-lote";

const RAIZ = path.join(process.cwd(), "conteudo");
const gravar = (p: string, d: unknown) => fs.writeFile(p, `${JSON.stringify(d, null, 2)}\n`, "utf8");

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const ensaio = args.includes("--ensaio");
  const entrada = args.find((a) => !a.startsWith("--"));
  const num = entrada?.match(/(\d+)\D*$/)?.[1];
  if (!entrada || !num) {
    console.error("\nuso: pnpm tsx scripts/aplicar-lote-conexoes.ts <resultado-x-NN> [--ensaio]\n");
    process.exit(1);
  }
  const r = extrairJson(await fs.readFile(entrada, "utf8")) as { conexoes?: unknown[]; fontesNovas?: unknown[] };
  const acervo = await carregarAcervo(RAIZ);
  const erros: string[] = [];

  const idsFonte = new Set(acervo.fontes.map((f) => f.id));
  const fontesNovas: Fonte[] = [];
  for (const [i, cru] of (r.fontesNovas ?? []).entries()) {
    const p = Fonte.safeParse(cru);
    if (!p.success) erros.push(`fontesNovas[${i}]: ${p.error.issues[0].path.join(".")} — ${p.error.issues[0].message}`);
    else if (idsFonte.has(p.data.id)) erros.push(`fontesNovas: "${p.data.id}" já existe no acervo`);
    else {
      idsFonte.add(p.data.id);
      fontesNovas.push(p.data);
    }
  }

  const novas: Conexao[] = [];
  for (const [i, cru] of (r.conexoes ?? []).entries()) {
    const p = Conexao.safeParse(cru);
    if (p.success) novas.push(p.data);
    else erros.push(`conexoes[${i}]: ${p.error.issues[0].path.join(".")} — ${p.error.issues[0].message}`);
  }

  const depois = { ...acervo, fontes: [...acervo.fontes, ...fontesNovas], conexoes: [...acervo.conexoes, ...novas] };
  const desta = new Set(novas.map((c) => `conexão ${c.de} → ${c.para} (${c.tipo})`));
  erros.push(...verificarConexoes(depois).filter((e) => [...desta].some((d) => e.startsWith(d))));

  if (erros.length > 0) {
    console.error(`\n✗ ${erros.length} problema(s) — nada foi escrito\n`);
    for (const e of erros) console.error(`  • ${e}`);
    process.exit(1);
  }

  const porTipo = novas.reduce<Record<string, number>>((m, c) => ((m[c.tipo] = (m[c.tipo] ?? 0) + 1), m), {});
  const pais = (id: string) => acervo.eventos.find((e) => e.id === id)?.paises[0] ?? "episódio";
  const fora = novas.filter((c) => pais(c.de) !== pais(c.para)).length;
  console.log(
    `\n${ensaio ? "ensaio — nada escrito" : "aplicado"}: ${novas.length} conexões ` +
      `(${Object.entries(porTipo).map(([t, k]) => `${k} ${t}`).join(", ")}) · ${fora} entre países · ` +
      `${fontesNovas.length} fontes novas\n`
  );
  if (ensaio) return;

  await gravar(path.join(RAIZ, "conexoes", `lote-${num.padStart(2, "0")}.json`), novas);
  if (fontesNovas.length > 0) {
    const caminho = path.join(RAIZ, "fontes", "fontes.json");
    await gravar(caminho, [...(JSON.parse(await fs.readFile(caminho, "utf8")) as unknown[]), ...fontesNovas]);
  }
  console.log("  confira agora: pnpm validar\n");
}

if (process.argv[1]?.endsWith("aplicar-lote-conexoes.ts")) void main();
