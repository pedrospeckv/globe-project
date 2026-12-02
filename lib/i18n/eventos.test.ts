// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";

vi.mock("./eventos/en.json", () => ({ default: { "a-1": "First event" } }));
vi.mock("./eventos/es.json", () => ({ default: { "a-1": "Primer evento" } }));
vi.mock("./conexoes/en.json", () => ({ default: { "a|b|levou-a": "A led to B" } }));
vi.mock("./conexoes/es.json", () => ({ default: {} }));

import { useConexoesNoIdioma, useEventosNoIdioma } from "./eventos";

const eventos = [
  { id: "a-1", titulo: "Primeiro evento" },
  { id: "a-2", titulo: "Segundo evento" },
];

describe("useEventosNoIdioma", () => {
  it("em português devolve a própria lista", () => {
    const { result } = renderHook(() => useEventosNoIdioma(eventos, "pt"));
    expect(result.current).toBe(eventos);
  });

  it("troca o título pelo do idioma quando o arquivo chega", async () => {
    const { result } = renderHook(() => useEventosNoIdioma(eventos, "en"));
    await waitFor(() => expect(result.current[0]!.titulo).toBe("First event"));
  });

  it("evento sem tradução fica em português", async () => {
    const { result } = renderHook(() => useEventosNoIdioma(eventos, "es"));
    await waitFor(() => expect(result.current[0]!.titulo).toBe("Primer evento"));
    expect(result.current[1]!.titulo).toBe("Segundo evento");
  });
});

describe("useConexoesNoIdioma", () => {
  const conexoes = [
    { de: "a", para: "b", tipo: "levou-a", nota: "A levou a B" },
    { de: "b", para: "c", tipo: "levou-a", nota: "B levou a C" },
  ];

  it("em português devolve a própria lista", () => {
    const { result } = renderHook(() => useConexoesNoIdioma(conexoes, "pt"));
    expect(result.current).toBe(conexoes);
  });

  it("troca a nota pela do idioma e deixa em português a que não tem tradução", async () => {
    const { result } = renderHook(() => useConexoesNoIdioma(conexoes, "en"));
    await waitFor(() => expect(result.current[0]!.nota).toBe("A led to B"));
    expect(result.current[1]!.nota).toBe("B levou a C");
  });
});

/**
 * Os arquivos de `lib/i18n/eventos/` são derivados de `conteudo/traducoes`; se alguém
 * traduz um evento e esquece de rodar o gerador, o mapa mostra o título em português
 * enquanto a página mostra o inglês. Este teste é o que acusa a diferença.
 */
describe("títulos de eventos do mapa", () => {
  const raiz = path.resolve(__dirname, "../..");
  for (const lang of ["en", "es"] as const) {
    it(`${lang}: o arquivo está em dia com conteudo/traducoes/${lang}/eventos`, () => {
      const pasta = path.join(raiz, "conteudo", "traducoes", lang, "eventos");
      const esperado: Record<string, string> = {};
      if (fs.existsSync(pasta)) {
        for (const f of fs.readdirSync(pasta).filter((n) => n.endsWith(".json")).sort()) {
          const t = JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")) as Record<string, { titulo?: string }>;
          for (const [id, c] of Object.entries(t)) if (c.titulo) esperado[id.slice(2)] = c.titulo;
        }
      }
      const atual = JSON.parse(fs.readFileSync(path.join(raiz, "lib", "i18n", "eventos", `${lang}.json`), "utf8"));
      expect(atual).toEqual(esperado);
    });

    it(`${lang}: as notas de conexão do mapa estão em dia com conteudo/traducoes/${lang}/conexoes`, () => {
      const pasta = path.join(raiz, "conteudo", "traducoes", lang, "conexoes");
      const esperado: Record<string, string> = {};
      if (fs.existsSync(pasta)) {
        for (const f of fs.readdirSync(pasta).filter((n) => n.endsWith(".json")).sort()) {
          const t = JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")) as Record<string, { nota?: string }>;
          for (const [id, c] of Object.entries(t)) if (c.nota) esperado[id.slice(3)] = c.nota;
        }
      }
      const atual = JSON.parse(fs.readFileSync(path.join(raiz, "lib", "i18n", "conexoes", `${lang}.json`), "utf8"));
      expect(atual).toEqual(esperado);
    });
    it(`${lang}: os períodos do mapa estão em dia com conteudo/traducoes/${lang}/paises`, () => {
      const pasta = path.join(raiz, "conteudo", "traducoes", lang, "paises");
      const esperado: Record<string, { rotulo?: string; regime?: string; alt?: string }> = {};
      for (const f of fs.readdirSync(pasta).filter((n) => n.endsWith(".json")).sort()) {
        const t = JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")) as Record<
          string,
          { rotulo?: string; regime?: string; imagem?: { alt?: string } }
        >;
        for (const [id, c] of Object.entries(t)) {
          if (!id.startsWith("p:")) continue;
          esperado[id.slice(2)] = { rotulo: c.rotulo, regime: c.regime, alt: c.imagem?.alt };
        }
      }
      const atual = JSON.parse(fs.readFileSync(path.join(raiz, "lib", "i18n", "periodos", `${lang}.json`), "utf8")) as Record<
        string,
        { rotulo?: string; regime?: string; alt?: string; resumo?: string }
      >;
      const comConteudo = Object.keys(esperado).filter((k) => esperado[k].rotulo || esperado[k].regime || esperado[k].alt);
      expect(Object.keys(atual).sort()).toEqual(comConteudo.sort());
      for (const [id, p] of Object.entries(atual)) {
        expect(p.rotulo, id).toBe(esperado[id].rotulo);
        expect(p.regime, id).toBe(esperado[id].regime);
        expect(p.alt, id).toBe(esperado[id].alt);
      }
    });
  }
});
