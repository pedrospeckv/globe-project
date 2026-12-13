import { describe, it, expect, beforeAll } from "vitest";
import { carregarMundo } from "./mundo";
import { candidatosDoMundo, conferirDonos, type Candidato } from "./dono";
import { PAISES_DO_ACERVO } from "./__fixtures__/acervo";
import type { Evento } from "@/lib/conteudo/evento";

let candidatos: Candidato[];
beforeAll(async () => {
  candidatos = candidatosDoMundo(await carregarMundo(), PAISES_DO_ACERVO);
});

const evento = (id: string, ponto: [number, number], dono: string): Evento => ({
  id,
  data: "1859",
  titulo: id,
  ponto,
  paises: [dono],
  fontes: [],
});

describe("conferirDonos", () => {
  it("aceita o país que contém o ponto", () => {
    const r = conferirDonos(candidatos, [evento("villafranca", [10.84, 45.35], "ITA")]);
    expect(r).toEqual({ problemas: [], aDecidir: [] });
  });

  it("recusa o vizinho declarado como dono", () => {
    const r = conferirDonos(candidatos, [evento("villafranca", [10.84, 45.35], "FRA")]);
    expect(r.problemas).toHaveLength(1);
    expect(r.problemas[0]).toContain("villafranca");
  });

  it("aceita cidade costeira que o contorno de 110m põe no mar", () => {
    const r = conferirDonos(candidatos, [evento("recife", [-34.88, -8.05], "BRA")]);
    expect(r.problemas).toEqual([]);
  });

  it("aceita batalha naval pelo país mais próximo", () => {
    const r = conferirDonos(candidatos, [evento("trafalgar", [-6.03, 36.18], "ESP")]);
    expect(r.problemas).toEqual([]);
  });

  it("não herda a base no Saara Ocidental, mas segue recusando fora do raio", () => {
    // El Aaiún vem dentro do polígono de Marrocos no Natural Earth 1:110m.
    const r = conferirDonos(candidatos, [
      evento("el-aaiun", [-13.2, 27.15], "ESH"),
      evento("rabat", [-6.84, 34.02], "ESH"),
    ]);
    expect(r.aDecidir).toHaveLength(1);
    expect(r.aDecidir[0]).toContain("el-aaiun");
    expect(r.problemas).toHaveLength(1);
    expect(r.problemas[0]).toContain("rabat");
  });

  it("não escolhe dono em feição sem ISO", () => {
    const r = conferirDonos(candidatos, [evento("kosovo-1389", [21.1, 42.65], "SRB")]);
    expect(r.problemas).toEqual([]);
    expect(r.aDecidir[0]).toContain("Kosovo");
  });

  it("não escolhe dono no recorte disputado", () => {
    const r = conferirDonos(candidatos, [evento("yalta", [34.16, 44.5], "UKR")]);
    expect(r.problemas).toEqual([]);
    expect(r.aDecidir).toHaveLength(1);
  });

  it("recusa evento em território sem dossiê, e diz por quê", async () => {
    // Taiwan tem dossiê desde 2026-12-13; o caso agora é montado sem ele.
    const semTaiwan = candidatosDoMundo(
      await carregarMundo(),
      PAISES_DO_ACERVO.filter((p) => p.iso !== "TWN")
    );
    const r = conferirDonos(semTaiwan, [evento("taipei", [121.56, 25.04], "CHN")]);
    expect(r.problemas[0]).toContain("não tem dossiê");
  });
});
