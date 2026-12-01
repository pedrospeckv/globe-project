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

export interface Traducao {
  rotulo?: string;
  regime?: string;
  textoMdx?: string;
  titulo?: string;
  autor?: string;
  entidades?: { nome?: string; regime?: string; textoMdx?: string }[];
  imagem?: TraducaoDeImagem;
}

/** id da unidade (`p:<período>`, `o:<obra>` ou `e:<evento>`) → campos traduzidos. */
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
        };
      }
      return out;
    })();
    memoria.set(raiz, p);
  }
  return p;
}

type ComImagem = { imagem?: { alt: string; legenda?: string } & Record<string, unknown> };

/** A unidade com os campos traduzidos por cima; o que não foi traduzido fica como está. */
function sobrepor<T extends { entidades?: { nome: string; regime: string; textoMdx?: string }[] } & ComImagem>(
  base: T,
  t: Traducao | undefined
): T {
  if (!t) return base;
  const { entidades, imagem, ...campos } = t;
  const defined = Object.fromEntries(Object.entries(campos).filter(([, v]) => v !== undefined && v !== ""));
  return {
    ...base,
    ...defined,
    ...(entidades && base.entidades
      ? { entidades: base.entidades.map((e, i) => ({ ...e, ...(entidades[i] ?? {}) })) }
      : {}),
    ...(imagem && base.imagem ? { imagem: { ...base.imagem, ...imagem } } : {}),
  };
}

export interface Variantes<T> {
  pt: T;
  en: T;
  es: T;
}

/** A mesma unidade nos três idiomas, para a página montar as três e o cliente escolher. */
export function variantes<T extends { entidades?: { nome: string; regime: string; textoMdx?: string }[] } & ComImagem>(
  traducoes: Traducoes,
  chave: string,
  base: T
): Variantes<T> {
  return {
    pt: base,
    en: sobrepor(base, traducoes.en[chave]),
    es: sobrepor(base, traducoes.es[chave]),
  };
}
