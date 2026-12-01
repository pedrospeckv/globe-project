import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Nota } from "./nota";
import { carregarAcervo } from "./carregar";
import { indexarAlvos } from "./ligacoes";

/**
 * `docs/exemplos/livros/` guarda notas de livro de exemplo (ver o LEIA-ME de lá). Não fazem
 * parte do acervo, então nada as carrega por acaso; este teste impede que apodreçam: continuam
 * válidas pelo mesmo schema da `Nota`, e o que apontam existe.
 */
const DIR = path.join(process.cwd(), "docs", "exemplos", "livros");
const arquivos = fs.readdirSync(DIR).filter((f) => f.endsWith(".json"));
const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));
const alvos = indexarAlvos(acervo);
const fontes = new Set(acervo.fontes.map((f) => f.id));

describe("exemplos de nota de livro", () => {
  it("há exemplos", () => {
    expect(arquivos.length).toBeGreaterThan(0);
  });

  for (const arq of arquivos) {
    const bruto = JSON.parse(fs.readFileSync(path.join(DIR, arq), "utf8"));

    it(`${arq}: passa no schema da Nota e é de livro`, () => {
      const r = Nota.safeParse(bruto);
      expect(r.success, r.success ? "" : JSON.stringify(r.error.issues)).toBe(true);
      expect(bruto.livro, "exemplo de livro precisa da ficha").toBeDefined();
      expect(`${bruto.id}.json`).toBe(arq);
    });

    it(`${arq}: os países e as fontes a que se liga existem`, () => {
      for (const a of bruto.alvos ?? []) expect(alvos[a], `alvo ${a}`).toBeDefined();
      for (const f of bruto.fontes ?? []) expect(fontes.has(f), `fonte ${f}`).toBe(true);
    });
  }

  it("o exemplo principal liga o livro ao assunto (os países nórdicos), não ao autor", () => {
    const v = JSON.parse(fs.readFileSync(path.join(DIR, "vikings.json"), "utf8"));
    for (const iso of ["NOR", "SWE", "DNK", "ISL"]) expect(v.alvos).toContain(iso);
  });
});
