import fs from "node:fs/promises";
import path from "node:path";

/**
 * Traduções do conteúdo (dossiês, obras e eventos), em `conteudo/traducoes/<idioma>/`.
 *
 * O português é o original e mora onde sempre morou. As traduções são uma
 * CAMADA POR CIMA: um arquivo por país (`paises/<slug>.json`, períodos), por
 * literatura (`obras/<slug>.json`) e por país de eventos (`eventos/<slug>.json`),
 * com o mesmo nome do original, mapeando o id
 * da unidade para os campos traduzidos. Campo ausente cai no português — uma
 * tradução pela metade nunca deixa buraco na tela.
 *
 * O que NÃO se traduz aqui, de propósito: `id`s, datas, ligações `[[id]]` (o
 * validador de `scripts/traducao/validar.py` confere que o id é o mesmo) e
 * `tituloOriginal`.
 */
export type IdiomaTraduzido = "en" | "es";
export const IDIOMAS_TRADUZIDOS: readonly IdiomaTraduzido[] = ["en", "es"];

export interface TraducaoDeImagem {
  alt?: string;
  legenda?: string;
}

/**
 * O que uma unidade traduzida pode trazer. A forma é a do original, só com os
 * campos de texto: o que não está aqui (ids, datas, fontes, enums, nomes de
 * pessoas) nunca se traduz. Listas e objetos aninhados são mesclados POR POSIÇÃO
 * sobre o original (`mesclar`), então `blocos[2].titulo` traduzido só troca esse
 * campo.
 */
export interface Traducao {
  rotulo?: string;
  regime?: string;
  textoMdx?: string;
  titulo?: string;
  autor?: string;
  nome?: string;
  subtitulo?: string;
  abertura?: string;
  fecho?: string;
  /** Anotação: o texto e a subpasta. */
  corpo?: string;
  pasta?: string;
  /** Anotação de livro: o título da edição que o idioma conhece. */
  livro?: { titulo?: string };
  /** Conexão: o mecanismo, numa frase. */
  nota?: string;
  entidades?: { nome?: string; regime?: string; textoMdx?: string }[];
  imagem?: TraducaoDeImagem;
  reconhecimento?: { textoMdx?: string };
  legislatura?: { nome?: string; nota?: string };
  blocos?: unknown[];
  trajetoria?: unknown[];
  cargos?: { titulo?: string }[];
  alegacoes?: { enunciado?: string; nota?: string }[];
  /** Eleição: o cargo e, por posição, a nota e a foto de cada chapa. */
  cargo?: string;
  chapas?: { nota?: string; foto?: TraducaoDeImagem }[];
}

/** id da unidade (`p:` período, `o:` obra, `e:` evento, `n:` nação, `ep:` episódio, `f:` figura, `no:` anotação, `cx:de|para|tipo` conexão, `el:` eleição) → campos traduzidos. */
export type TabelaDeTraducoes = Record<string, Traducao>;
export type Traducoes = Record<IdiomaTraduzido, TabelaDeTraducoes>;

const memoria = new Map<string, Promise<Traducoes>>();

async function lerPasta(pasta: string): Promise<TabelaDeTraducoes> {
  let nomes: string[];
  try {
    nomes = (await fs.readdir(pasta)).filter((n) => n.endsWith(".json"));
  } catch {
    return {};
  }
  const tabela: TabelaDeTraducoes = {};
  for (const n of nomes) {
    Object.assign(tabela, JSON.parse(await fs.readFile(path.join(pasta, n), "utf8")));
  }
  return tabela;
}

/** Lê as traduções uma vez por processo; pasta ausente é tradução nenhuma. */
export function carregarTraducoes(raiz: string): Promise<Traducoes> {
  let p = memoria.get(raiz);
  if (!p) {
    p = (async () => {
      const out = {} as Traducoes;
      for (const l of IDIOMAS_TRADUZIDOS) {
        const base = path.join(raiz, "traducoes", l);
        out[l] = {
          ...(await lerPasta(path.join(base, "paises"))),
          ...(await lerPasta(path.join(base, "obras"))),
          ...(await lerPasta(path.join(base, "eventos"))),
          ...(await lerPasta(path.join(base, "nacoes"))),
          ...(await lerPasta(path.join(base, "episodios"))),
          ...(await lerPasta(path.join(base, "figuras"))),
          ...(await lerPasta(path.join(base, "notas"))),
          // as traduções das anotações privadas moram junto delas (conteudo/privado/, fora do git)
          ...(await lerPasta(path.join(raiz, "privado", "traducoes", l, "notas"))),
          ...(await lerPasta(path.join(base, "conexoes"))),
          ...(await lerPasta(path.join(base, "eleicoes"))),
        };
      }
      return out;
    })();
    memoria.set(raiz, p);
  }
  return p;
}

/**
 * O original com a tradução por cima, em qualquer profundidade.
 *
 * - texto: a tradução vale se não for vazia;
 * - lista: item a item, por posição (item sem tradução fica como está);
 * - objeto: campo a campo, e só onde o original TEM o campo — uma tradução de
 *   `imagem` não inventa imagem em quem não tem;
 * - tudo que a tradução não diz fica como o original.
 */
export function mesclar<T>(base: T, t: unknown): T {
  if (t === undefined || t === null) return base;
  if (typeof t === "string") return (t === "" ? base : (t as unknown as T));
  if (Array.isArray(t)) {
    return Array.isArray(base) ? (base.map((b, i) => (i < t.length ? mesclar(b, t[i]) : b)) as unknown as T) : base;
  }
  if (typeof t === "object" && base && typeof base === "object" && !Array.isArray(base)) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(t as Record<string, unknown>)) {
      if (k in out) out[k] = mesclar(out[k], v);
      else if (typeof v === "string" && v !== "") out[k] = v;
    }
    return out as T;
  }
  return base;
}

export interface Variantes<T> {
  pt: T;
  en: T;
  es: T;
}

/** A mesma unidade nos três idiomas, para a página montar as três e o cliente escolher. */
export function variantes<T extends object>(traducoes: Traducoes, chave: string, base: T): Variantes<T> {
  const em = (l: IdiomaTraduzido): T => {
    const t = traducoes[l][chave];
    return t ? mesclar(base, t) : base;
  };
  return { pt: base, en: em("en"), es: em("es") };
}

/** O rótulo de um período nos três idiomas, para o que não pode usar `em3` (atributos). */
export function rotulosDoPeriodo(traducoes: Traducoes, p: { id: string; rotulo: string }): { pt: string; en: string; es: string } {
  const v = variantes(traducoes, `p:${p.id}`, p);
  return { pt: v.pt.rotulo, en: v.en.rotulo, es: v.es.rotulo };
}
