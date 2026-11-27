#!/usr/bin/env tsx
/**
 * Rebalanceia o viés do século XX dos eventos: monta os pacotes de quem tem
 * período antigo magro e folga no teto.
 *
 *   pnpm tsx scripts/preparar-lote-vies.ts                  # v-NN: quem tem folga
 *   pnpm tsx scripts/preparar-lote-vies.ts --estendidos     # w-NN: só os de teto 20
 *
 * Grava `lotes/vies/v-NN.json`, dez países por pacote. "Magro" é o período que
 * termina até 1900 e tem um único evento. A resposta segue o formato do lote de
 * eventos (§9 de `docs/trabalho-em-lote.md`) e entra por
 * `aplicar-lote-eventos.ts`, que já confere dono, fonte e tamanho do texto.
 *
 * Só entra país com FOLGA: o teto continua valendo, e pedir evento a quem está
 * nele obrigaria a cortar outro. Quem está no teto é decisão à parte.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import { TETO_ESTENDIDO, coberturaDeEventos } from "../lib/conteudo/integridade";
import { eventosDoPais, eventosDoPeriodo } from "../lib/conteudo/evento";
import { anoDe } from "../lib/conteudo/primitivos";

const SAIDA = path.join(process.cwd(), "lotes", "vies");
const POR_LOTE = 10;
const ATE = 1900;

async function main(): Promise<void> {
  const estendidos = process.argv.includes("--estendidos");
  const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
  const cobertura = new Map(coberturaDeEventos(acervo).map((c) => [c.iso, c]));

  const paises = acervo.paises.flatMap((pais) => {
    const c = cobertura.get(pais.iso)!;
    const folga = c.teto - c.eventos;
    const doPais = eventosDoPais(acervo.eventos, pais.iso);
    const magros = pais.periodos
      .filter((p) => anoDe(p.fim ?? "2027") <= ATE)
      .map((p) => ({ p, ja: eventosDoPeriodo(doPais, pais.iso, p) }))
      .filter(({ ja }) => ja.length === 1);
    if (folga <= 0 || magros.length === 0) return [];
    if (estendidos && !TETO_ESTENDIDO[pais.iso]) return [];

    const fontes = [...new Set(pais.periodos.flatMap((p) => p.fontes))]
      .map((id) => acervo.fontes.find((f) => f.id === id))
      .filter((f) => f !== undefined)
      .map((f) => ({ id: f.id, titulo: f.titulo, autor: f.autor }));

    return [
      {
        iso: pais.iso,
        nome: pais.nome,
        prefixoDeId: `${pais.iso.toLowerCase()}-`,
        eventosHoje: c.eventos,
        teto: c.teto,
        /** Quantos eventos novos cabem sem passar do teto. */
        folga,
        periodosMagros: magros.map(({ p, ja }) => ({
          id: p.id,
          rotulo: p.rotulo,
          inicio: p.inicio,
          fim: p.fim ?? "",
          textoMdx: p.textoMdx,
          eventoQueJaTem: { id: ja[0].id, data: ja[0].data, titulo: ja[0].titulo },
        })),
        eventosExistentes: doPais.map((e) => ({ id: e.id, data: e.data, titulo: e.titulo })),
        fontesDoDossie: fontes,
      },
    ];
  });

  paises.sort((a, b) => a.iso.localeCompare(b.iso));
  await fs.mkdir(SAIDA, { recursive: true });
  let n = 0;
  for (let i = 0; i < paises.length; i += POR_LOTE) {
    n++;
    await fs.writeFile(
      path.join(SAIDA, `${estendidos ? "w" : "v"}-${String(n).padStart(2, "0")}.json`),
      JSON.stringify({ paises: paises.slice(i, i + POR_LOTE) }, null, 2) + "\n"
    );
  }
  const vagas = paises.reduce((s, p) => s + Math.min(p.folga, p.periodosMagros.length), 0);
  console.log(`\n${paises.length} países em ${n} pacotes · até ${vagas} eventos novos (um por período magro, dentro da folga)\n`);
}

if (process.argv[1]?.endsWith("preparar-lote-vies.ts")) void main();
