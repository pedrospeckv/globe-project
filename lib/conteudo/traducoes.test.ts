import { describe, expect, it } from "vitest";
import path from "node:path";
import { carregarAcervo } from "./carregar";
import { carregarTraducoes, mesclar, variantes, IDIOMAS_TRADUZIDOS } from "./traducoes";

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

describe("mesclar", () => {
  it("troca só o campo traduzido, em qualquer profundidade e por posição", () => {
    const base = { titulo: "T", blocos: [{ id: "a", titulo: "A", textoMdx: "x" }, { id: "b", titulo: "B", textoMdx: "y" }], legislatura: { nome: "N", nota: "n" } };
    const t = { titulo: "Title", blocos: [{ titulo: "A!" }, { textoMdx: "y!" }], legislatura: { nota: "n!" } };
    const r = mesclar(base, t);
    expect(r.titulo).toBe("Title");
    expect(r.blocos[0]).toEqual({ id: "a", titulo: "A!", textoMdx: "x" });
    expect(r.blocos[1]).toEqual({ id: "b", titulo: "B", textoMdx: "y!" });
    expect(r.legislatura).toEqual({ nome: "N", nota: "n!" });
    expect(base.blocos[0]!.titulo).toBe("A");
  });

  it("texto vazio, lista mais curta e objeto que o original não tem não mudam nada", () => {
    const base = { a: "x", itens: [{ k: "1" }, { k: "2" }] };
    const r = mesclar(base, { a: "", itens: [{ k: "1!" }], imagem: { alt: "x" } });
    expect(r.a).toBe("x");
    expect(r.itens).toEqual([{ k: "1!" }, { k: "2" }]);
    expect(r).not.toHaveProperty("imagem");
  });
});

describe("conteúdo traduzido commitado", () => {
  it("toda unidade existe no original, com as mesmas ligações e parágrafos", async () => {
    const acervo = await carregarAcervo(RAIZ);
    const originais = new Map<string, Record<string, unknown>>();
    for (const p of acervo.paises) for (const per of p.periodos) originais.set(`p:${per.id}`, per);
    for (const o of acervo.obras ?? []) originais.set(`o:${o.id}`, o);
    for (const e of acervo.eventos) originais.set(`e:${e.id}`, e);
    for (const n of acervo.nacoes ?? []) originais.set(`n:${n.id}`, n);
    for (const e of acervo.episodios ?? []) originais.set(`ep:${e.id}`, e);
    for (const f of acervo.figuras ?? []) originais.set(`f:${f.id}`, f);
    for (const n of acervo.notas ?? []) originais.set(`no:${n.id}`, n);
    for (const e of acervo.eleicoes ?? []) originais.set(`el:${e.id}`, e);
    for (const c of acervo.conexoes ?? []) originais.set(`cx:${c.de}|${c.para}|${c.tipo}`, c);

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
        /* Em qualquer profundidade: texto com as mesmas ligações e parágrafos, lista com o mesmo tamanho. */
        const confere = (campo: string, ot: unknown, tt: unknown) => {
          if (typeof tt === "string") {
            if (typeof ot !== "string") {
              problemas.push(`${l} ${id}.${campo}: o original não tem este campo`);
              return;
            }
            if (alvosDe(ot).join() !== alvosDe(tt).join()) problemas.push(`${l} ${id}.${campo}: ligações`);
            if (paragrafos(ot) !== paragrafos(tt)) problemas.push(`${l} ${id}.${campo}: parágrafos`);
          } else if (Array.isArray(tt)) {
            if (!Array.isArray(ot) || ot.length !== tt.length) {
              problemas.push(`${l} ${id}.${campo}: nº de itens`);
              return;
            }
            tt.forEach((x, i) => confere(`${campo}[${i}]`, ot[i], x));
          } else if (tt && typeof tt === "object") {
            if (!ot || typeof ot !== "object") {
              problemas.push(`${l} ${id}.${campo}: o original não tem este campo`);
              return;
            }
            for (const [k, v] of Object.entries(tt)) confere(`${campo}.${k}`, (ot as Record<string, unknown>)[k], v);
          }
        };
        for (const [k, v] of Object.entries(t)) confere(k, o[k], v);
      }
    }
    expect(problemas).toEqual([]);
    expect(total).toBeGreaterThan(0);
  });
});
