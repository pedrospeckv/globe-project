#!/usr/bin/env tsx
/**
 * Monta o pacote de um lote de EVENTOS — a fase 1 do padrão de 2026-11-25
 * (`docs/superpowers/specs/2026-11-25-eventos-e-ligacoes-design.md`).
 *
 *   pnpm lote-eventos            # os 10 primeiros da fila
 *   pnpm lote-eventos --todos    # a fila inteira, repartida
 *
 * As regras NÃO estão escritas aqui: o pacote embute o §9 de
 * `docs/trabalho-em-lote.md` lido na hora. Regra copiada em dois lugares
 * diverge, e o documento é o que um contribuidor humano também lê.
 *
 * Nenhum país fica em dois lotes, e cada país escreve só no próprio arquivo —
 * é o que deixa os lotes correrem em paralelo sem disputar arquivo.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import {
  coberturaDeEventos,
  EVENTOS_POR_PAIS,
  type Acervo,
  type EventosDoPais,
} from "../lib/conteudo/integridade";
import { eventosDoPais } from "../lib/conteudo/evento";
import { repartir } from "./preparar-lote";

const RAIZ = path.join(process.cwd(), "conteudo");
const DESTINO = path.join(process.cwd(), "lotes");
const TAMANHO = 10;

/**
 * Do país sem evento nenhum ao que está quase em dia.
 *
 * Só entra quem tem FALTA (abaixo do mínimo ou período sem evento). País acima
 * do teto, como a Coreia do Sul com 17, não é tarefa de lote: pedir mais
 * eventos a ele pioraria o número.
 */
export function filaDeEventos(acervo: Acervo): EventosDoPais[] {
  return coberturaDeEventos(acervo)
    .filter((p) => p.eventos < EVENTOS_POR_PAIS.minimo || p.periodosSemEvento.length > 0)
    .sort((a, b) => a.eventos - b.eventos || a.nome.localeCompare(b.nome, "pt"));
}

/** O §9 do documento de lote, que é o pedido deste pacote. */
async function lerProtocolo(): Promise<string> {
  const doc = await fs.readFile(path.join(process.cwd(), "docs", "trabalho-em-lote.md"), "utf8");
  const inicio = doc.indexOf("## 9.");
  if (inicio === -1) throw new Error("docs/trabalho-em-lote.md não tem o §9 (eventos)");
  return doc.slice(inicio).trim();
}

function secaoDoPais(acervo: Acervo, medida: EventosDoPais): string {
  const pais = acervo.paises.find((p) => p.iso === medida.iso)!;
  const existentes = eventosDoPais(acervo.eventos, pais.iso);
  const fontes = [...new Set(pais.periodos.flatMap((p) => p.fontes))]
    .map((id) => acervo.fontes.find((f) => f.id === id))
    .filter((f) => f !== undefined);

  const linhas = [
    `### ${pais.nome} (\`${pais.iso}\`) — ids começam com \`${pais.iso.toLowerCase()}-\``,
    "",
    `Hoje: ${medida.eventos} evento(s). Meta: ${EVENTOS_POR_PAIS.minimo} a ${medida.teto}, ` +
      `com ao menos um em cada período.`,
    "",
    "| período | rótulo | de | até | sem evento? |",
    "|---|---|---|---|---|",
    ...pais.periodos.map(
      (p) =>
        `| \`${p.id}\` | ${p.rotulo} | ${p.inicio} | ${p.fim ?? "hoje"} | ` +
        `${medida.periodosSemEvento.includes(p.id) ? "**sim**" : ""} |`
    ),
    "",
  ];

  if (existentes.length > 0) {
    linhas.push("Eventos que já existem — não reescreva, eles contam na meta:", "");
    for (const e of existentes) {
      linhas.push(`- \`${e.id}\` ${e.data} — ${e.titulo} (${e.paises.join(", ")})`);
    }
    linhas.push("");
  }

  linhas.push("Fontes que o dossiê já cita — reaproveite antes de criar uma nova:", "");
  for (const f of fontes) {
    linhas.push(`- \`${f.id}\` — ${f.titulo}${f.autor ? ` · ${f.autor}` : ""}`);
  }
  linhas.push("");
  return linhas.join("\n");
}

async function main(): Promise<void> {
  const todos = process.argv.includes("--todos");
  const acervo = await carregarAcervo(RAIZ);
  const fila = filaDeEventos(acervo);

  if (fila.length === 0) {
    console.log("✓ todos os países estão em dia com eventos — a fila está vazia");
    return;
  }

  const protocolo = await lerProtocolo();
  const lotes = todos ? repartir(fila, TAMANHO) : [fila.slice(0, TAMANHO)];
  await fs.mkdir(DESTINO, { recursive: true });

  const indice = [
    "# Índice dos lotes de eventos",
    "",
    `**${fila.length} países fora da meta**, repartidos em ${lotes.length} lotes.`,
    "Nenhum país está em dois lotes, e cada um escreve só no próprio arquivo.",
    "",
    "| lote | países |",
    "|---|---|",
  ];

  for (const [i, lote] of lotes.entries()) {
    const n = String(i + 1).padStart(2, "0");
    const nome = `eventos-${n}.md`;
    const corpo = [
      `# Lote de eventos ${i + 1} de ${lotes.length}`,
      "",
      `**${lote.length} países:** ` + lote.map((p) => `${p.nome} (\`${p.iso}\`)`).join(" · "),
      "",
      protocolo,
      "",
      "---",
      "",
      "## Como aplicar a resposta",
      "",
      "Salve o JSON devolvido e rode, primeiro em ensaio:",
      "",
      "```",
      `pnpm tsx scripts/aplicar-lote-eventos.ts lotes/resposta-eventos-${n}.json --ensaio`,
      `pnpm tsx scripts/aplicar-lote-eventos.ts lotes/resposta-eventos-${n}.json`,
      "pnpm validar",
      "```",
      "",
      "---",
      "",
      "## Os países deste lote",
      "",
      ...lote.map((p) => secaoDoPais(acervo, p)),
    ];
    await fs.writeFile(path.join(DESTINO, nome), `${corpo.join("\n")}\n`, "utf8");
    indice.push(`| \`${nome}\` | ${lote.map((p) => p.iso).join(" ")} |`);
    console.log(`  ${nome}  ${lote.map((p) => p.iso).join(" ")}`);
  }

  if (todos) {
    await fs.writeFile(path.join(DESTINO, "INDICE-EVENTOS.md"), `${indice.join("\n")}\n`, "utf8");
    console.log(`\n  índice em lotes/INDICE-EVENTOS.md`);
  }
}

if (process.argv[1]?.endsWith("preparar-lote-eventos.ts")) {
  void main();
}
