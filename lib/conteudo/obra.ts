import { z } from "zod";
import { DataHistorica, Id, comparaData } from "./primitivos";
import { dentroDoPeriodo, type Periodo } from "./pais";
import { Imagem } from "./imagem";
import type { Acervo } from "./integridade";

export const GeneroObra = z.enum([
  "romance",
  "conto",
  "poesia",
  "epopeia",
  "teatro",
  "ensaio",
  "cronica",
  "memorias",
  "carta",
  "sagrado",
  "oral",
]);

/** O enum fica sem acento (é id); a tela usa este rótulo. */
export const ROTULO_GENERO: Record<z.infer<typeof GeneroObra>, string> = {
  romance: "romance",
  conto: "conto",
  poesia: "poesia",
  epopeia: "epopeia",
  teatro: "teatro",
  ensaio: "ensaio",
  cronica: "crônica",
  memorias: "memórias",
  carta: "carta",
  sagrado: "texto sagrado",
  oral: "tradição oral",
};

/** O mesmo rótulo de gênero nos três idiomas da interface. */
export const ROTULO_GENERO_POR_IDIOMA: Record<"pt" | "en" | "es", Record<z.infer<typeof GeneroObra>, string>> = {
  pt: ROTULO_GENERO,
  en: {
    romance: "novel", conto: "short story", poesia: "poetry", epopeia: "epic", teatro: "drama",
    ensaio: "essay", cronica: "chronicle", memorias: "memoir", carta: "letter",
    sagrado: "sacred text", oral: "oral tradition",
  },
  es: {
    romance: "novela", conto: "cuento", poesia: "poesía", epopeia: "epopeya", teatro: "teatro",
    ensaio: "ensayo", cronica: "crónica", memorias: "memorias", carta: "carta",
    sagrado: "texto sagrado", oral: "tradición oral",
  },
};

/**
 * Uma obra literária que marcou um período de um país.
 *
 * Mora no período em que foi PUBLICADA (ou composta, para obra antiga), não no
 * período de que trata: o Memorial do Convento é de 1982, não do século XVIII.
 * Assim o dossiê mostra o que se escrevia naquele tempo, e a data decide o
 * período sozinha, como nos eventos.
 *
 * `fontes` é OBRIGATÓRIA, ao contrário do evento: "esta obra marcou o
 * período" é juízo, e juízo sem lastro não entra. Não tem `ponto`: livro não
 * tem lugar no mapa, e pino inventado engana.
 */
export const Obra = z.object({
  id: Id,
  titulo: z.string().min(1, "obra precisa de título"),
  /** Só quando a língua original não é o português. */
  tituloOriginal: z.string().optional(),
  /** Nome do autor, "anônimo" ou "tradição oral, registrada por …". */
  autor: z.string().min(1, "obra precisa de autor (ou \"anônimo\")"),
  /** Primeira publicação; para obra antiga, a composição. */
  data: DataHistorica,
  /** ISO alpha-3. `paises[0]` é a literatura a que a obra pertence. */
  paises: z.array(z.string().regex(/^[A-Z]{3}$/)).min(1, "obra precisa de ao menos um país"),
  genero: GeneroObra,
  textoMdx: z
    .string()
    .min(150, "texto da obra abaixo de 150 caracteres")
    .max(350, "texto da obra acima de 350 caracteres"),
  fontes: z.array(Id).min(1, "obra precisa de fonte: dizer que marcou o período é juízo"),
  /** Eventos do acervo a que a obra se liga (Os Sertões → Canudos). */
  eventos: z.array(Id).default([]),
  /** Capa ou manuscrito, só em domínio público. */
  imagem: Imagem.optional(),
});

export type Obra = z.infer<typeof Obra>;

/** Teto por período, decidido em 2026-11-26: de 1 a 3. */
export const OBRAS_POR_PERIODO = 3;

/** Obras de que o país é dono, dentro de um período dele, em ordem de data. */
export function obrasDoPeriodo(obras: Obra[], iso: string, periodo: Periodo): Obra[] {
  return obras
    .filter((o) => o.paises[0] === iso && dentroDoPeriodo(periodo, o.data))
    .sort((a, b) => comparaData(a.data, b.data));
}

/**
 * O que cruza arquivo: país, fonte e evento existem; a obra cai em algum
 * período do dono (senão nenhuma página a mostra); e nenhum período passa
 * do teto.
 */
export function verificarObras(acervo: Acervo): string[] {
  const obras = acervo.obras ?? [];
  const erros: string[] = [];
  const paises = new Map(acervo.paises.map((p) => [p.iso, p]));
  const fontes = new Set(acervo.fontes.map((f) => f.id));
  const eventos = new Set(acervo.eventos.map((e) => e.id));
  const vistos = new Set<string>();

  for (const o of obras) {
    if (vistos.has(o.id)) erros.push(`obra com id duplicado: ${o.id}`);
    vistos.add(o.id);
    for (const iso of o.paises) {
      if (!paises.has(iso)) erros.push(`obra "${o.id}" referencia país ${iso}, que não está no atlas`);
    }
    for (const f of o.fontes) {
      if (!fontes.has(f)) erros.push(`obra "${o.id}" cita fonte inexistente: ${f}`);
    }
    for (const e of o.eventos) {
      if (!eventos.has(e)) erros.push(`obra "${o.id}" liga evento inexistente: ${e}`);
    }
    const dono = paises.get(o.paises[0]);
    if (dono && !dono.periodos.some((p) => dentroDoPeriodo(p, o.data))) {
      erros.push(`obra "${o.id}" (${o.data}) não cai em nenhum período de ${dono.iso}`);
    }
  }

  for (const pais of acervo.paises) {
    for (const p of pais.periodos) {
      const n = obrasDoPeriodo(obras, pais.iso, p).length;
      if (n > OBRAS_POR_PERIODO) {
        erros.push(`período "${p.id}" tem ${n} obras (teto ${OBRAS_POR_PERIODO})`);
      }
    }
  }
  return erros;
}
