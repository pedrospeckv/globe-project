import { describe, it, expect } from "vitest";
import { Obra, obrasDoPeriodo, verificarObras } from "./obra";
import type { Acervo } from "./integridade";

const TEXTO = "x".repeat(200);
const obra = (id: string, data: string, extra: Partial<Obra> = {}): Obra => ({
  id,
  titulo: id,
  autor: "anônimo",
  data,
  paises: ["BRA"],
  genero: "romance",
  textoMdx: TEXTO,
  fontes: ["bosi"],
  eventos: [],
  ...extra,
});

function acervo(obras: Obra[]): Acervo {
  return {
    fontes: [{ id: "bosi", tipo: "livro", titulo: "História concisa da literatura brasileira" }],
    paises: [
      {
        iso: "BRA",
        isoNumerico: "076",
        nome: "Brasil",
        periodos: [
          { id: "br-imperio", inicio: "1822", fim: "1889" },
          { id: "br-republica-velha", inicio: "1889", fim: "1930" },
        ],
      } as unknown as Acervo["paises"][number],
    ],
    figuras: [],
    viagens: [],
    indicadores: [],
    eventos: [],
    episodios: [],
    eleicoes: [],
    notas: [],
    ilhas: [],
    nacoes: [],
    conexoes: [],
    obras,
  };
}

describe("Obra", () => {
  it("exige fonte e texto entre 150 e 350", () => {
    expect(Obra.safeParse(obra("a", "1881")).success).toBe(true);
    expect(Obra.safeParse({ ...obra("a", "1881"), fontes: [] }).success).toBe(false);
    expect(Obra.safeParse({ ...obra("a", "1881"), textoMdx: "curto" }).success).toBe(false);
  });

  it("mora no período da publicação, do dono", () => {
    const a = acervo([obra("sertoes", "1902"), obra("memorias", "1881")]);
    const [imperio, velha] = a.paises[0].periodos;
    expect(obrasDoPeriodo(a.obras!, "BRA", imperio).map((o) => o.id)).toEqual(["memorias"]);
    expect(obrasDoPeriodo(a.obras!, "BRA", velha).map((o) => o.id)).toEqual(["sertoes"]);
  });

  it("acusa fonte, evento e país inexistentes, data fora dos períodos e teto", () => {
    const erros = verificarObras(
      acervo([
        obra("a", "1881", { fontes: ["nada"] }),
        obra("b", "1881", { eventos: ["canudos"] }),
        obra("c", "1700"),
        obra("d", "1882"),
        obra("e", "1883"),
        obra("f", "1884", { paises: ["BRA", "XYZ"] }),
      ])
    );
    expect(erros.join("\n")).toMatch(/fonte inexistente: nada/);
    expect(erros.join("\n")).toMatch(/evento inexistente: canudos/);
    expect(erros.join("\n")).toMatch(/"c" \(1700\) não cai em nenhum período/);
    expect(erros.join("\n")).toMatch(/país XYZ/);
    expect(erros.join("\n")).toMatch(/br-imperio" tem 5 obras/);
  });
});
