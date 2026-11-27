#!/usr/bin/env tsx
/**
 * Aplica a resposta de um lote de eventos (fase 1) aos arquivos dos países.
 *
 *   pnpm tsx scripts/aplicar-lote-eventos.ts lotes/resposta-eventos-01.json --ensaio
 *   pnpm tsx scripts/aplicar-lote-eventos.ts lotes/resposta-eventos-01.json
 *
 * Recusa o lote INTEIRO antes de escrever qualquer coisa, como o
 * `aplicar-lote.ts`: aplicar metade deixaria país em estado que ninguém pediu.
 *
 * Recusa quando:
 *   - o evento não passa no schema;
 *   - o id não começa pelo iso do país, ou já existe no acervo;
 *   - `paises[0]` não é o país da chave, ou não é o país mais próximo do ponto;
 *   - falta fonte, ou a fonte citada não existe nem veio em `fontesNovas`;
 *   - o texto está fora de 250 a 500 caracteres.
 *
 * Quantidade e cobertura de períodos são IMPRESSAS, não recusadas: são meta
 * editorial. O que nenhuma máquina confere continua o mesmo do resto do
 * projeto — se a fonte sustenta a frase. Por isso o relatório não aprova nada.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import { Evento } from "../lib/conteudo/evento";
import { Fonte } from "../lib/conteudo/fonte";
import { coberturaDeEventos, type Acervo } from "../lib/conteudo/integridade";
import { carregarMundo } from "../lib/geo/mundo";
import { candidatosDoMundo, conferirDonos, type Candidato } from "../lib/geo/dono";
import { extrairJson } from "./aplicar-lote";

const RAIZ = path.join(process.cwd(), "conteudo");

/** Hoje a mediana é 319 e o máximo 507: a faixa é a do que já existe. */
export const TEXTO = { minimo: 250, maximo: 500 } as const;

export interface LoteConferido {
  erros: string[];
  /** Feição sem ISO ou disputada: não reprova, vai para o relatório. */
  aDecidir: string[];
  eventos: Map<string, Evento[]>;
  fontesNovas: Fonte[];
  /** Conexões que o subagente sabe e não pode gravar — matéria da fase 2. */
  candidatas: unknown[];
  fora: unknown[];
}

/** Todo id que já tem dono no acervo, de qualquer tipo: o Record de alvos é plano. */
function idsOcupados(a: Acervo): Set<string> {
  return new Set([
    ...a.paises.flatMap((p) => [p.iso, ...p.periodos.map((x) => x.id)]),
    ...a.eventos.map((e) => e.id),
    ...a.episodios.map((e) => e.id),
    ...a.figuras.map((f) => f.id),
    ...a.nacoes.map((n) => n.id),
    ...a.eleicoes.map((e) => e.id),
    ...a.viagens.map((v) => v.id),
  ]);
}

export function conferirLoteDeEventos(
  bruto: unknown,
  acervo: Acervo,
  candidatos: readonly Candidato[]
): LoteConferido {
  const erros: string[] = [];
  const r = (bruto ?? {}) as Record<string, unknown>;
  const saida: LoteConferido = {
    erros,
    aDecidir: [],
    eventos: new Map(),
    fontesNovas: [],
    candidatas: Array.isArray(r.candidatas) ? r.candidatas : [],
    fora: Array.isArray(r.fora) ? r.fora : [],
  };

  if (!r.eventos || typeof r.eventos !== "object") {
    erros.push('o JSON não tem "eventos"');
    return saida;
  }

  const fontes = new Set(acervo.fontes.map((f) => f.id));
  for (const [i, cru] of ((r.fontesNovas as unknown[]) ?? []).entries()) {
    const f = Fonte.safeParse(cru);
    if (!f.success) {
      erros.push(`fontesNovas[${i}]: ${f.error.issues[0].path.join(".")} — ${f.error.issues[0].message}`);
    } else if (fontes.has(f.data.id)) {
      erros.push(`fonte nova "${f.data.id}" já existe no acervo — cite a existente`);
    } else {
      fontes.add(f.data.id);
      saida.fontesNovas.push(f.data);
    }
  }

  const isos = new Set(acervo.paises.map((p) => p.iso));
  const ocupados = idsOcupados(acervo);
  const novos: Evento[] = [];

  for (const [iso, lista] of Object.entries(r.eventos as Record<string, unknown[]>)) {
    if (!isos.has(iso)) {
      erros.push(`${iso}: não é país do atlas`);
      continue;
    }
    const prefixo = `${iso.toLowerCase()}-`;
    const doPais: Evento[] = [];

    for (const [i, cru] of (Array.isArray(lista) ? lista : []).entries()) {
      const p = Evento.safeParse(cru);
      if (!p.success) {
        const { path: campo, message } = p.error.issues[0];
        erros.push(`${iso}[${i}]: ${campo.join(".") || "evento"} — ${message}`);
        continue;
      }
      const e = p.data;
      if (!e.id.startsWith(prefixo)) erros.push(`${e.id}: id tem de começar com "${prefixo}"`);
      if (ocupados.has(e.id)) erros.push(`${e.id}: id já existe`);
      ocupados.add(e.id);
      if (e.paises[0] !== iso) erros.push(`${e.id}: paises[0] é ${e.paises[0]}, e o arquivo é de ${iso}`);
      for (const outro of e.paises) {
        if (!isos.has(outro)) erros.push(`${e.id}: ${outro} não é país do atlas`);
      }
      if (e.fontes.length === 0) erros.push(`${e.id}: sem fonte — no lote, todo evento tem`);
      for (const f of e.fontes) if (!fontes.has(f)) erros.push(`${e.id}: fonte inexistente "${f}"`);
      const n = e.textoMdx?.length ?? 0;
      if (n < TEXTO.minimo || n > TEXTO.maximo) {
        erros.push(`${e.id}: texto com ${n} caracteres, fora de ${TEXTO.minimo} a ${TEXTO.maximo}`);
      }
      doPais.push(e);
      novos.push(e);
    }
    saida.eventos.set(iso, doPais);
  }

  const donos = conferirDonos(candidatos, novos);
  erros.push(...donos.problemas);
  saida.aDecidir = donos.aDecidir;
  return saida;
}

/** iso → nome do arquivo do país, que é também o nome do arquivo de eventos. */
async function arquivosPorIso(): Promise<Map<string, string>> {
  const pasta = path.join(RAIZ, "paises");
  const mapa = new Map<string, string>();
  for (const nome of await fs.readdir(pasta)) {
    if (!nome.endsWith(".json")) continue;
    const { iso } = JSON.parse(await fs.readFile(path.join(pasta, nome), "utf8")) as { iso: string };
    mapa.set(iso, nome);
  }
  return mapa;
}

async function lerLista(caminho: string): Promise<unknown[]> {
  try {
    return JSON.parse(await fs.readFile(caminho, "utf8")) as unknown[];
  } catch {
    return []; // arquivo ainda não existe: país sem evento nenhum
  }
}

const gravar = (caminho: string, dados: unknown) =>
  fs.writeFile(caminho, `${JSON.stringify(dados, null, 2)}\n`, "utf8");

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const ensaio = args.includes("--ensaio");
  const entrada = args.find((a) => !a.startsWith("--"));
  if (!entrada) {
    console.error("\nuso: pnpm tsx scripts/aplicar-lote-eventos.ts <resposta.json> [--ensaio]\n");
    process.exit(1);
  }

  const acervo = await carregarAcervo(RAIZ);
  const candidatos = candidatosDoMundo(await carregarMundo(), acervo.paises);
  let lote: LoteConferido;
  try {
    lote = conferirLoteDeEventos(extrairJson(await fs.readFile(entrada, "utf8")), acervo, candidatos);
  } catch (e) {
    console.error(`\n✗ resposta ilegível — nada foi escrito\n  ${e instanceof Error ? e.message : e}\n`);
    process.exit(1);
  }

  if (lote.erros.length > 0) {
    console.error(`\n✗ ${lote.erros.length} problema(s) — nada foi escrito\n`);
    for (const e of lote.erros) console.error(`  • ${e}`);
    console.error("");
    process.exit(1);
  }

  // O relatório mede o acervo como ficaria, para o ensaio mostrar o mesmo número.
  const todos = [...lote.eventos.values()].flat();
  const depois = coberturaDeEventos({ ...acervo, eventos: [...acervo.eventos, ...todos] });
  console.log(`\n${ensaio ? "ensaio — nada escrito" : "aplicado"}: ${todos.length} eventos\n`);
  for (const iso of lote.eventos.keys()) {
    const p = depois.find((x) => x.iso === iso)!;
    const falta = p.periodosSemEvento.length ? ` · sem evento: ${p.periodosSemEvento.join(", ")}` : "";
    console.log(`  ${iso}  ${String(p.eventos).padStart(2)} eventos (meta 8 a ${p.teto})${falta}`);
  }
  for (const d of lote.aDecidir) console.log(`  ⚠ dono a decidir: ${d}`);
  console.log(
    `\n  ${lote.fontesNovas.length} fontes novas · ${lote.candidatas.length} conexões candidatas · ` +
      `${lote.fora.length} eventos deixados de fora`
  );

  if (ensaio) return;

  const arquivos = await arquivosPorIso();
  for (const [iso, eventos] of lote.eventos) {
    const caminho = path.join(RAIZ, "eventos", arquivos.get(iso)!);
    await gravar(caminho, [...(await lerLista(caminho)), ...eventos]);
  }
  if (lote.fontesNovas.length > 0) {
    const caminho = path.join(RAIZ, "fontes", "fontes.json");
    await gravar(caminho, [...(await lerLista(caminho)), ...lote.fontesNovas]);
  }
  if (lote.candidatas.length + lote.fora.length > 0) {
    const caminho = path.join(process.cwd(), "lotes", "fase-2-pendencias.json");
    const antes = (await lerLista(caminho)) as unknown as { candidatas?: unknown[]; fora?: unknown[] };
    await gravar(caminho, {
      candidatas: [...(antes.candidatas ?? []), ...lote.candidatas],
      fora: [...(antes.fora ?? []), ...lote.fora],
    });
  }
  console.log("\n  confira agora:\n    pnpm validar\n    pnpm conferir-links\n    git diff\n");
}

if (process.argv[1]?.endsWith("aplicar-lote-eventos.ts")) {
  void main();
}
