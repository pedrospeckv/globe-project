import { describe, it, expect } from "vitest";
import path from "node:path";
import { Nota, notasDoAlvo } from "./nota";
import { temFrontmatter } from "./frontmatter";
import { carregarAcervo } from "./carregar";
import { coberturaDeNotas } from "./integridade";
import { indexarAlvos } from "./ligacoes";

const acervo = await carregarAcervo(path.join(process.cwd(), "conteudo"));

/*
 * As anotações pessoais moram em conteudo/privado/ (fora do git): numa cópia limpa do
 * repositório o acervo não tem nota nenhuma, e é assim que o site público é. Os testes
 * abaixo que olham notas REAIS só rodam onde elas existem (a máquina de quem as tem);
 * o comportamento em si é coberto com notas de mentira.
 */
const TEM_NOTAS = acervo.notas.length > 0;

const nota = (id: string, titulo: string, alvos: string[]) =>
  Nota.parse({ id, titulo, pasta: "P", corpo: "texto", atualizadaEm: "2025-01-01", alvos });

describe("Nota", () => {
  it("recusa nota vazia — rascunho não vira publicação", () => {
    const r = Nota.safeParse({
      id: "x",
      titulo: "T",
      pasta: "P",
      corpo: "",
      atualizadaEm: "2025-01-01",
    });
    expect(r.success).toBe(false);
  });

  it("alvos é opcional — a maioria das notas não tem correspondente", () => {
    const r = Nota.safeParse({
      id: "x",
      titulo: "T",
      pasta: "P",
      corpo: "conteúdo",
      atualizadaEm: "2025-01-01",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.alvos).toEqual([]);
  });
});

describe("notasDoAlvo", () => {
  const notas = [nota("b", "Zebra", ["RUS", "FRA"]), nota("a", "Ábaco", ["RUS"]), nota("c", "Outra", ["FRA"])];

  it("devolve em ordem alfabética e só as do alvo", () => {
    const titulos = notasDoAlvo(notas, "RUS").map((n) => n.titulo);
    expect(titulos).toEqual(["Ábaco", "Zebra"]);
  });

  it("alvo sem nota devolve lista vazia, não erro", () => {
    expect(notasDoAlvo(notas, "alvo-inexistente")).toEqual([]);
  });
});

describe.skipIf(!TEM_NOTAS)("anotações locais (conteudo/privado)", () => {
  it("o acervo tem notas, e nenhuma vazia", () => {
    expect(acervo.notas.length).toBeGreaterThan(0);
    for (const n of acervo.notas) expect(n.corpo.length).toBeGreaterThan(0);
  });

  it("todo alvo de nota existe no atlas", () => {
    // Mesma regra das ligações: apontar para o que não existe é erro.
    const alvos = indexarAlvos(acervo);
    for (const n of acervo.notas) {
      for (const a of n.alvos) expect(alvos[a]).toBeDefined();
    }
  });

  it("nenhuma nota publicada veio de fora da triagem", async () => {
    const fsx = await import("node:fs");
    if (!fsx.existsSync(path.join(process.cwd(), "conteudo", "privado", "selecao-obsidian.json"))) return;
    /*
     * Leitura e Podcast misturam estudo histórico com saúde, negócios, fé
     * pessoal e anotações sobre conversas de terceiros nomeados. Só entra o
     * que está na seleção versionada — e este teste é o que impede uma
     * reimportação distraída de publicar o resto.
     */
    const fs = await import("node:fs/promises");
    const { titulos } = JSON.parse(
      await fs.readFile(
        path.join(process.cwd(), "conteudo", "privado", "selecao-obsidian.json"),
        "utf8"
      )
    );

    const daTriagem = acervo.notas.filter((n) => n.pasta === "Leitura");
    expect(daTriagem.length).toBeGreaterThan(0);
    for (const n of daTriagem) expect(titulos).toContain(n.titulo);
  });

  it("nenhuma nota é só esqueleto de capítulos", () => {
    /*
     * O modelo de nota de livro do cofre nasce com "### Insights" e
     * "Capítulo 1" a "Capítulo 5" e nada mais. Três dessas foram publicadas
     * porque o filtro de tamanho media o arquivo bruto, e o cabeçalho YAML
     * sozinho passava dos 400 bytes — a página abria com uma lista de
     * capítulos vazios sob o aviso de "anotação pessoal de estudo".
     *
     * Livro lido e resumo não escrito é estado normal e volta quando o texto
     * existir; o que não pode é o esqueleto virar página. O vínculo com o
     * atlas fica guardado em conteudo/privado/selecao-obsidian.json enquanto isso.
     */
    for (const n of acervo.notas) {
      const util = n.corpo
        .split("\n")
        .map((l) => l.trim().replace(/^[-*+]\s*/, ""))
        .filter((l) => l && !/^#{1,6}\s/.test(l) && !/^Cap[íi]tulo\s*\d+$/i.test(l));
      expect(util.join(" ").length, `${n.id} não tem texto além dos cabeçalhos`)
        .toBeGreaterThan(200);
    }
  });

  it("nenhuma nota carrega o cabeçalho YAML do cofre", () => {
    for (const n of acervo.notas) expect(temFrontmatter(n.corpo)).toBe(false);
  });

  it("toda fonte citada por nota existe", () => {
    // Mesma regra do período: id inventado contornaria a exigência de lastro.
    const ids = new Set(acervo.fontes.map((f) => f.id));
    for (const n of acervo.notas) {
      for (const f of n.fontes) expect(ids.has(f), `${n.id} cita ${f}`).toBe(true);
    }
  });

  it("nota revisada não usa construção que a Prosa não estiliza", () => {
    /*
     * `Prosa` monta o markdown sem remark-gfm e sob o preflight do Tailwind:
     * só `a`, `em` e `strong` recebem estilo. Cabeçalho vira texto corrido do
     * mesmo tamanho, marcador de lista some, e tabela nem chega a virar
     * tabela — sai como linha de pipes. As notas cruas ainda têm isso e é
     * parte do que a revisão conserta; as revisadas não podem reintroduzir.
     */
    for (const n of acervo.notas.filter((x) => x.fontes.length > 0)) {
      const linhas = n.corpo.split("\n").map((l) => l.trim());
      expect(linhas.filter((l) => /^#{1,6}\s/.test(l)), `${n.id} usa cabeçalho`)
        .toEqual([]);
      expect(linhas.filter((l) => l.startsWith("|")), `${n.id} usa tabela`)
        .toEqual([]);
    }
  });

  it("coberturaDeNotas conta quais ainda estão cruas", () => {
    const cob = coberturaDeNotas(acervo);
    expect(cob.comTexto).toBe(acervo.notas.length);
    expect(cob.comFonte + cob.semFonte.length).toBe(cob.comTexto);
    for (const id of cob.semFonte) {
      expect(acervo.notas.find((n) => n.id === id)?.fontes).toEqual([]);
    }
  });
});
