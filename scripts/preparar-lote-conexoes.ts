#!/usr/bin/env tsx
/**
 * Fase 2 dos eventos: monta os pacotes de conexões.
 *
 *   pnpm tsx scripts/preparar-lote-conexoes.ts
 *
 * Grava em `lotes/conexoes/`:
 *   - `indice.json`: todo evento do atlas (id, data, título, países) e os
 *     episódios, para o modelo achar o alvo do outro lado;
 *   - `x-NN.json`: dez países por pacote, com os eventos de que são donos
 *     (`paises[0]`), as candidatas da fase 1 que saem deles e as conexões que
 *     já existem.
 *
 * A partição é pelo dono do `de`: cada conexão nasce no lote do país de onde
 * sai, e nenhum lote escreve a conexão de outro.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";

export const PAISES_POR_LOTE = 10;
const SAIDA = path.join(process.cwd(), "lotes", "conexoes");

async function main(): Promise<void> {
  const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
  const pend = JSON.parse(
    await fs.readFile(path.join(process.cwd(), "lotes", "fase-2-pendencias.json"), "utf8").catch(() => "{}")
  ) as { candidatas?: { de: string }[] };
  await fs.mkdir(SAIDA, { recursive: true });

  await fs.writeFile(
    path.join(SAIDA, "indice.json"),
    JSON.stringify(
      {
        eventos: acervo.eventos.map((e) => [e.id, e.data, e.titulo, e.paises.join(" ")]),
        episodios: acervo.episodios.map((e) => [e.id, e.inicio, e.fim ?? "", e.titulo]),
      },
      null,
      0
    ) + "\n"
  );

  const isos = acervo.paises.map((p) => p.iso).sort();
  let n = 0;
  for (let i = 0; i < isos.length; i += PAISES_POR_LOTE) {
    const grupo = new Set(isos.slice(i, i + PAISES_POR_LOTE));
    const eventos = acervo.eventos.filter((e) => grupo.has(e.paises[0]));
    const ids = new Set(eventos.map((e) => e.id));
    const pacote = {
      paises: [...grupo],
      eventos: eventos.map(({ id, data, titulo, paises, textoMdx, fontes }) => ({ id, data, titulo, paises, textoMdx, fontes })),
      candidatas: (pend.candidatas ?? []).filter((c) => ids.has(c.de)),
      conexoesExistentes: acervo.conexoes.filter((c) => ids.has(c.de)),
    };
    n++;
    await fs.writeFile(path.join(SAIDA, `x-${String(n).padStart(2, "0")}.json`), JSON.stringify(pacote, null, 2) + "\n");
  }
  console.log(`\n${n} pacotes em lotes/conexoes/ · ${acervo.eventos.length} eventos no índice\n`);
}

if (process.argv[1]?.endsWith("preparar-lote-conexoes.ts")) void main();
