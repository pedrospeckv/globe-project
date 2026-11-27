import { describe, it, expect } from "vitest";
import path from "node:path";
import { carregarAcervo } from "../lib/conteudo/carregar";
import { carregarMundo } from "../lib/geo/mundo";
import { candidatosDoMundo } from "../lib/geo/dono";
import { conferirLoteDeEventos } from "./aplicar-lote-eventos";
import { filaDeEventos } from "./preparar-lote-eventos";

const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
const candidatos = candidatosDoMundo(await carregarMundo(), acervo.paises);

const texto = "x".repeat(300);
const solferino = {
  id: "ita-1859-teste-solferino",
  data: "1859-06-24",
  titulo: "Batalha de Solferino",
  ponto: [10.57, 45.37],
  paises: ["ITA", "FRA", "AUT"],
  textoMdx: texto,
  fontes: ["duggan-historia-italia"],
};
const conferir = (eventos: unknown[], extra: object = {}) =>
  conferirLoteDeEventos({ eventos: { ITA: eventos }, ...extra }, acervo, candidatos);

describe("conferirLoteDeEventos", () => {
  it("aceita evento dentro das regras", () => {
    expect(conferir([solferino]).erros).toEqual([]);
  });

  it("recusa prefixo, dono e texto fora da regra", () => {
    const { erros } = conferir([
      { ...solferino, id: "solferino" },
      { ...solferino, id: "ita-1859-b", paises: ["FRA", "ITA"] },
      { ...solferino, id: "ita-1859-c", textoMdx: "curto" },
    ]);
    expect(erros.some((e) => e.includes('começar com "ita-"'))).toBe(true);
    expect(erros.some((e) => e.includes("paises[0] é FRA"))).toBe(true);
    expect(erros.some((e) => e.includes("fora de 250 a 500"))).toBe(true);
  });

  it("recusa ponto longe do dono declarado", () => {
    const { erros } = conferir([{ ...solferino, ponto: [2.35, 48.86] }]); // Paris
    expect(erros.some((e) => e.includes("declara ITA como dono"))).toBe(true);
  });

  it("aceita fonte nova que vem junto, e recusa fonte inventada", () => {
    const nova = { id: "riall-risorgimento-teste", tipo: "livro", titulo: "Risorgimento" };
    expect(conferir([{ ...solferino, fontes: [nova.id] }], { fontesNovas: [nova] }).erros).toEqual([]);
    expect(conferir([{ ...solferino, fontes: ["inventada"] }]).erros[0]).toContain("inventada");
  });

  it("recusa id repetido, no acervo ou dentro da própria resposta", () => {
    expect(conferir([solferino, solferino]).erros).toEqual([
      "ita-1859-teste-solferino: id já existe",
    ]);
  });
});

describe("filaDeEventos", () => {
  it("põe primeiro quem tem menos eventos", () => {
    // A fila do acervo real zerou em 2026-11-26; o teste tira eventos para ter fila.
    let mwi = 0;
    const eventos = acervo.eventos.filter(
      (e) => e.paises[0] !== "ITA" && !(e.paises[0] === "MWI" && mwi++ % 2 === 0)
    );
    const fila = filaDeEventos({ ...acervo, eventos });
    expect(fila.map((p) => p.iso).slice(0, 2)).toEqual(["ITA", "MWI"]);
    expect(fila.length).toBeGreaterThan(0);
    expect(fila[0].eventos).toBeLessThanOrEqual(fila[fila.length - 1].eventos);
  });
});
