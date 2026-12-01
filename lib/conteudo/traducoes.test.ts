import { describe, expect, it } from "vitest";
import path from "node:path";
import { carregarAcervo } from "./carregar";
import { carregarTraducoes, variantes, IDIOMAS_TRADUZIDOS } from "./traducoes";

const RAIZ = path.join(process.cwd(), "conteudo");
const LIGACAO = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
const alvosDe = (t: string) => [...t.matchAll(LIGACAO)].map((m) => m[1]);
const paragrafos = (t: string) => t.trim().split(/\n\n+/).length;

describe("variantes", () => {
  const base = {
    rotulo: "Reino",
    textoMdx: "texto",
    entidades: [{ nome: "A", regime: "r", textoMdx: "ta" }, { nome: "B", regime: "r2" }],
    imagem: { alt: "alt", legenda: "leg", url: "https://x/y.jpg", credito: "c", licenca: "l" },
  };
  const tr = {
    en: { "p:x": { rotulo: "Kingdom", entidades: [{ nome: "A!" }], imagem: { alt: "alt-en" } } },
    es: {},
  };

  it("sobrepõe o que foi traduzido e mantém o resto do original", () => {
    const v = variantes(tr, "p:x", base);
    expect(v.pt).toBe(base);
    expect(v.en.rotulo).toBe("Kingdom");
    expect(v.en.textoMdx).toBe("texto");
    expect(v.en.entidades[0]).toEqual({ nome: "A!", regime: "r", textoMdx: "ta" });
    expect(v.en.entidades[1]).toEqual(base.entidades[1]);
    expect(v.en.imagem).toMatchObject({ alt: "alt-en", legenda: "leg", url: "https://x/y.jpg" });
  });

  it("sem tradução, o idioma cai no português", () => {
    const v = variantes(tr, "p:x", base);
    expect(v.es).toBe(base);
  });
});

describe("conteúdo traduzido commitado", () => {
  it("toda unidade existe no original, com as mesmas ligações e parágrafos", async () => {
    const acervo = await carregarAcervo(RAIZ);
    const originais = new Map<string, { textoMdx?: string; entidades?: { textoMdx?: string }[] }>();
    for (const p of acervo.paises) for (const per of p.periodos) originais.set(`p:${per.id}`, per);
    for (const o of acervo.obras ?? []) originais.set(`o:${o.id}`, o);
    for (const e of acervo.eventos) originais.set(`e:${e.id}`, e);

    const traducoes = await carregarTraducoes(RAIZ);
    const problemas: string[] = [];
    let total = 0;
    for (const l of IDIOMAS_TRADUZIDOS) {
      for (const [id, t] of Object.entries(traducoes[l])) {
        total++;
        const o = originais.get(id);
        if (!o) {
          problemas.push(`${l} ${id}: não existe no original`);
          continue;
        }
        const confere = (campo: string, ot: string | undefined, tt: string | undefined) => {
          if (!tt || ot === undefined) return;
          if (alvosDe(ot).join() !== alvosDe(tt).join()) problemas.push(`${l} ${id}.${campo}: ligações`);
          if (paragrafos(ot) !== paragrafos(tt)) problemas.push(`${l} ${id}.${campo}: parágrafos`);
        };
        confere("textoMdx", o.textoMdx, t.textoMdx);
        t.entidades?.forEach((e, i) => confere(`entidades[${i}]`, o.entidades?.[i]?.textoMdx, e.textoMdx));
        if (t.entidades && t.entidades.length !== (o.entidades?.length ?? 0)) problemas.push(`${l} ${id}: nº de entidades`);
      }
    }
    expect(problemas).toEqual([]);
    expect(total).toBeGreaterThan(0);
  });
});
