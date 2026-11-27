#!/usr/bin/env tsx
/**
 * Aplica o resultado de uma checagem factual de eventos.
 *
 *   pnpm tsx scripts/aplicar-checagem.ts lotes/checagem-01.json --ensaio
 *   pnpm tsx scripts/aplicar-checagem.ts lotes/checagem-01.json
 *
 * Formato:
 *   {
 *     "substituir": [ Evento completo, com o mesmo id ],
 *     "remover":    [ { "id": "...", "motivo": "..." } ],
 *     "fontes": { "substituir": [ Fonte completa, com o mesmo id ] },
 *     "notas":      [ "..." ]          // só para o relatório
 *   }
 *
 * Recusa tudo, antes de gravar, se um evento ou fonte não existir ou não
 * passar no schema. O dono não muda numa correção: trocar `paises[0]` mudaria
 * o arquivo, e isso é decisão de outra etapa.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { Evento } from "../lib/conteudo/evento";
import { Fonte } from "../lib/conteudo/fonte";
import { extrairJson } from "./aplicar-lote";

const RAIZ = path.join(process.cwd(), "conteudo");
const PASTA = path.join(RAIZ, "eventos");
const FONTES = path.join(RAIZ, "fontes", "fontes.json");

const ler = async (p: string) => JSON.parse(await fs.readFile(p, "utf8"));
const gravar = (p: string, d: unknown) => fs.writeFile(p, `${JSON.stringify(d, null, 2)}\n`, "utf8");

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const ensaio = args.includes("--ensaio");
  const entrada = args.find((a) => !a.startsWith("--"));
  if (!entrada) {
    console.error("\nuso: pnpm tsx scripts/aplicar-checagem.ts <checagem.json> [--ensaio]\n");
    process.exit(1);
  }

  const c = extrairJson(await fs.readFile(entrada, "utf8")) as {
    substituir?: unknown[];
    remover?: { id: string; motivo?: string }[];
    fontes?: { substituir?: unknown[] };
    notas?: string[];
  };

  // Onde cada evento mora.
  const arquivos = new Map<string, Evento[]>();
  const onde = new Map<string, string>();
  for (const nome of (await fs.readdir(PASTA)).filter((n) => n.endsWith(".json"))) {
    const lista = (await ler(path.join(PASTA, nome))) as Evento[];
    arquivos.set(nome, lista);
    for (const e of lista) onde.set(e.id, nome);
  }
  const fontes = (await ler(FONTES)) as Fonte[];

  const erros: string[] = [];
  const tocados = new Set<string>();

  for (const [i, cru] of (c.substituir ?? []).entries()) {
    const p = Evento.safeParse(cru);
    if (!p.success) {
      erros.push(`substituir[${i}]: ${p.error.issues[0].path.join(".")} — ${p.error.issues[0].message}`);
      continue;
    }
    const nome = onde.get(p.data.id);
    if (!nome) {
      erros.push(`substituir: "${p.data.id}" não existe`);
      continue;
    }
    const lista = arquivos.get(nome)!;
    const k = lista.findIndex((e) => e.id === p.data.id);
    if (lista[k].paises[0] !== p.data.paises[0]) {
      erros.push(`substituir: "${p.data.id}" troca o dono (${lista[k].paises[0]} → ${p.data.paises[0]})`);
      continue;
    }
    lista[k] = p.data;
    tocados.add(nome);
  }

  for (const { id } of c.remover ?? []) {
    const nome = onde.get(id);
    if (!nome) {
      erros.push(`remover: "${id}" não existe`);
      continue;
    }
    arquivos.set(nome, arquivos.get(nome)!.filter((e) => e.id !== id));
    tocados.add(nome);
  }

  let fontesTrocadas = 0;
  for (const [i, cru] of (c.fontes?.substituir ?? []).entries()) {
    const p = Fonte.safeParse(cru);
    if (!p.success) {
      erros.push(`fontes.substituir[${i}]: ${p.error.issues[0].message}`);
      continue;
    }
    const k = fontes.findIndex((f) => f.id === p.data.id);
    if (k === -1) erros.push(`fontes.substituir: "${p.data.id}" não existe`);
    else {
      fontes[k] = p.data;
      fontesTrocadas++;
    }
  }

  if (erros.length > 0) {
    console.error(`\n✗ ${erros.length} problema(s) — nada foi escrito\n`);
    for (const e of erros) console.error(`  • ${e}`);
    process.exit(1);
  }

  console.log(
    `\n${ensaio ? "ensaio — nada escrito" : "aplicado"}: ${c.substituir?.length ?? 0} eventos corrigidos, ` +
      `${c.remover?.length ?? 0} removidos, ${fontesTrocadas} fontes corrigidas`
  );
  for (const r of c.remover ?? []) console.log(`  − ${r.id}: ${r.motivo ?? ""}`);
  if (ensaio) return;

  for (const nome of tocados) await gravar(path.join(PASTA, nome), arquivos.get(nome));
  if (fontesTrocadas > 0) await gravar(FONTES, fontes);
  console.log("\n  confira agora: pnpm validar\n");
}

if (process.argv[1]?.endsWith("aplicar-checagem.ts")) {
  void main();
}
