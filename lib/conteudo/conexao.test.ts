import { describe, it, expect } from "vitest";
import { Conexao, conexoesDoEvento, verificarConexoes } from "./conexao";
import type { Acervo } from "./integridade";
import type { Evento } from "./evento";

const evento = (id: string, data: string): Evento => ({
  id,
  data,
  titulo: id,
  ponto: [0, 0],
  paises: ["ITA"],
  fontes: [],
});

function acervo(conexoes: Conexao[]): Acervo {
  return {
    fontes: [{ id: "duggan", tipo: "livro", titulo: "A Concise History of Italy" }],
    paises: [],
    figuras: [],
    viagens: [],
    indicadores: [],
    eventos: [
      evento("solferino", "1859-06-24"),
      evento("villafranca", "1859-07-11"),
      evento("taborda", "1654-01-26"),
    ],
    episodios: [
      {
        id: "brasil-holandes",
        titulo: "O Brasil holandês",
        inicio: "1624",
        fim: "1654",
        paises: ["BRA"],
        periodos: [],
        abertura: "…",
        blocos: [],
        fontes: ["duggan"],
      } as unknown as Acervo["episodios"][number],
    ],
    eleicoes: [],
    notas: [],
    ilhas: [],
    nacoes: [],
    conexoes,
  };
}

const c = (de: string, para: string, tipo: Conexao["tipo"] = "levou-a"): Conexao => ({
  de,
  para,
  tipo,
  nota: "…",
  fontes: ["duggan"],
});

describe("Conexao", () => {
  it("exige fonte e nota", () => {
    expect(Conexao.safeParse({ ...c("a", "b"), fontes: [] }).success).toBe(false);
    expect(Conexao.safeParse({ ...c("a", "b"), nota: "" }).success).toBe(false);
  });

  it("recusa tipo fora da lista e conexão consigo mesmo", () => {
    expect(Conexao.safeParse({ ...c("a", "b"), tipo: "relacionado" }).success).toBe(false);
    expect(Conexao.safeParse(c("a", "a")).success).toBe(false);
  });
});

describe("verificarConexoes", () => {
  it("aceita causa que anda para a frente", () => {
    expect(verificarConexoes(acervo([c("solferino", "villafranca")]))).toEqual([]);
  });

  it("recusa causa que anda para trás", () => {
    const erros = verificarConexoes(acervo([c("villafranca", "solferino")]));
    expect(erros[0]).toContain("não anda para trás");
  });

  it("recusa alvo que não existe e fonte inventada", () => {
    const erros = verificarConexoes(
      acervo([{ ...c("solferino", "zurique"), fontes: ["inventada"] }])
    );
    expect(erros).toHaveLength(2);
  });

  it("parte-de aponta para episódio, e o fim do episódio vale o ano inteiro", () => {
    expect(
      verificarConexoes(acervo([c("taborda", "brasil-holandes", "parte-de")]))
    ).toEqual([]);
    const erros = verificarConexoes(acervo([c("solferino", "brasil-holandes", "parte-de")]));
    expect(erros[0]).toContain("fora do episódio");
    expect(verificarConexoes(acervo([c("taborda", "villafranca", "parte-de")]))[0]).toContain(
      "tem de ser episódio"
    );
  });

  it("acusa a mesma conexão escrita duas vezes", () => {
    const erros = verificarConexoes(
      acervo([c("solferino", "villafranca"), c("solferino", "villafranca")])
    );
    expect(erros[0]).toContain("duas vezes");
  });
});

describe("conexoesDoEvento", () => {
  it("parte em antes e depois, com link para a âncora do período ou para o episódio", () => {
    const a = {
      ...acervo([c("solferino", "villafranca"), c("taborda", "brasil-holandes", "parte-de")]),
      paises: [{ iso: "ITA", periodos: [{ id: "ita-unificacao", inicio: "1848", fim: "1871" }] }],
    } as unknown as Acervo;

    const vf = conexoesDoEvento(a, "villafranca");
    expect(vf.depois).toEqual([]);
    expect(vf.antes.map((p) => [p.titulo, p.href])).toEqual([["solferino", "/pais/ITA/ita-unificacao#solferino"]]);

    const tb = conexoesDoEvento(a, "taborda");
    expect(tb.depois.map((p) => [p.alvo, p.href])).toEqual([["episodio", "/episodio/brasil-holandes"]]);
  });
});
