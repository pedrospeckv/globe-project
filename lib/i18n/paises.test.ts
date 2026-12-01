import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { nomeDoPais, PAISES_COM_NOME } from "./paises";

const DIR = path.join(process.cwd(), "conteudo", "paises");
const nomes = readdirSync(DIR).map((f) => JSON.parse(readFileSync(path.join(DIR, f), "utf8")).nome as string);

describe("nomeDoPais", () => {
  it("cobre todo país do acervo", () => {
    expect(nomes.filter((n) => !PAISES_COM_NOME.includes(n))).toEqual([]);
  });

  it("não guarda nome de país que não existe mais no acervo", () => {
    expect(PAISES_COM_NOME.filter((n) => !nomes.includes(n))).toEqual([]);
  });

  it("escreve o nome em cada idioma", () => {
    expect(nomeDoPais("Alemanha", "pt")).toBe("Alemanha");
    expect(nomeDoPais("Alemanha", "en")).toBe("Germany");
    expect(nomeDoPais("Alemanha", "es")).toBe("Alemania");
  });

  it("deixa passar o que não é país da tabela", () => {
    expect(nomeDoPais("Atlântida", "en")).toBe("Atlântida");
  });

  it("não deixa nenhuma tradução vazia nem igual a um símbolo do CLDR", () => {
    for (const n of nomes) for (const i of ["en", "es"] as const) {
      const t = nomeDoPais(n, i);
      expect(t.trim(), `${n} ${i}`).not.toBe("");
      expect(t, `${n} ${i}`).not.toMatch(/[&(]| - /);
    }
  });
});
