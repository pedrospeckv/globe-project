import fs from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";
import { Fonte } from "./fonte";
import { Figura } from "./figura";
import { Pais } from "./pais";
import { Viagem } from "./viagem";
import { Ilha } from "./ilha";
import { Nacao } from "./nacao";
import { Indicador } from "./indicador";
import { Evento } from "./evento";
import { Episodio } from "./episodio";
import { Eleicao } from "./eleicao";
import { Nota } from "./nota";
import { Conexao } from "./conexao";
import { Obra } from "./obra";
import type { Acervo } from "./integridade";

/**
 * As anotações: as do acervo (`notas/`) e as PRIVADAS (`privado/notas/`).
 *
 * A pasta `conteudo/privado/` é ignorada pelo git: nada do que está nela vai para o
 * repositório nem para o site publicado. Na máquina de quem a tem, as anotações
 * aparecem no atlas local como qualquer outra — é o jeito de usar o atlas com notas
 * próprias sem publicá-las. Ver `docs/notas-privadas.md`.
 */
async function lerNotas(raiz: string) {
  const publicas = await lerJsonDoDiretorio(path.join(raiz, "notas"), Nota);
  const privadas = await lerJsonDoDiretorio(path.join(raiz, "privado", "notas"), Nota);
  return [...publicas, ...privadas];
}

async function lerJsonDoDiretorio<T extends z.ZodTypeAny>(
  dir: string,
  schema: T
): Promise<z.infer<T>[]> {
  let arquivos: string[];
  try {
    arquivos = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
  } catch {
    return []; // diretório ausente é coleção vazia, não erro
  }

  const itens: z.infer<T>[] = [];

  for (const arquivo of arquivos.sort()) {
    const caminho = path.join(dir, arquivo);
    const texto = await fs.readFile(caminho, "utf8");

    let bruto: unknown;
    try {
      bruto = JSON.parse(texto);
    } catch (e) {
      const motivo = e instanceof Error ? e.message : String(e);
      throw new Error(`JSON malformado em ${arquivo}\n  ${motivo}`);
    }

    const lista = Array.isArray(bruto) ? bruto : [bruto];

    for (const item of lista) {
      const r = schema.safeParse(item);
      if (!r.success) {
        const detalhe = r.error.issues
          .map((i) => `  ${i.path.join(".") || "(raiz)"}: ${i.message}`)
          .join("\n");
        throw new Error(`conteúdo inválido em ${arquivo}\n${detalhe}`);
      }
      itens.push(r.data);
    }
  }

  return itens;
}

/**
 * Lê `conteudo/` do disco e devolve um Acervo tipado.
 * Lança com mensagem citando o arquivo e o campo culpados — é o que torna o
 * erro de build acionável em vez de críptico.
 */
export function carregarAcervo(raiz: string): Promise<Acervo> {
  /*
   * No build de produção, uma leitura por processo: são ~1.040 páginas e cada uma
   * chamava isto, ~1,4 s de disco e zod a cada vez, e o build estourava o limite de
   * 60 s por página. Em dev e nos testes segue relendo, para editar e ver na hora.
   * Guarda a promessa, não o resultado, para chamadas simultâneas lerem uma vez só.
   */
  if (process.env.NODE_ENV !== "production") return lerAcervo(raiz);
  let p = acervoPorRaiz.get(raiz);
  if (!p) acervoPorRaiz.set(raiz, (p = lerAcervo(raiz)));
  return p;
}

const acervoPorRaiz = new Map<string, Promise<Acervo>>();

async function lerAcervo(raiz: string): Promise<Acervo> {
  const [
    fontes,
    paises,
    figuras,
    viagens,
    indicadores,
    eventos,
    episodios,
    eleicoes,
    notas,
    ilhas,
    nacoes,
    conexoes,
    obras,
  ] = await Promise.all([
    lerJsonDoDiretorio(path.join(raiz, "fontes"), Fonte),
    lerJsonDoDiretorio(path.join(raiz, "paises"), Pais),
    lerJsonDoDiretorio(path.join(raiz, "figuras"), Figura),
    lerJsonDoDiretorio(path.join(raiz, "viagens"), Viagem),
    lerJsonDoDiretorio(path.join(raiz, "indicadores"), Indicador),
    lerJsonDoDiretorio(path.join(raiz, "eventos"), Evento),
    lerJsonDoDiretorio(path.join(raiz, "episodios"), Episodio),
    lerJsonDoDiretorio(path.join(raiz, "eleicoes"), Eleicao),
    lerNotas(raiz),
    lerJsonDoDiretorio(path.join(raiz, "ilhas"), Ilha),
    lerJsonDoDiretorio(path.join(raiz, "nacoes"), Nacao),
    lerJsonDoDiretorio(path.join(raiz, "conexoes"), Conexao),
    lerJsonDoDiretorio(path.join(raiz, "obras"), Obra),
  ]);
  return {
    fontes,
    paises,
    figuras,
    viagens,
    indicadores,
    eventos,
    episodios,
    eleicoes,
    notas,
    ilhas,
    nacoes,
    conexoes,
    obras,
  };
}
