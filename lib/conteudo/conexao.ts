import { z } from "zod";
import { Id, comparaData, partesDe } from "./primitivos";
import { dentroDoPeriodo } from "./pais";
// Só o TIPO vem de `integridade`, então o ciclo some na compilação — o mesmo
// arranjo de `ligacoes.ts`.
import type { Acervo } from "./integridade";

/**
 * O que liga um acontecimento a outro, quase sempre de país diferente.
 *
 * Chama-se conexão, e não ligação, porque `ligacoes.ts` já é o nome do
 * mecanismo de `[[link]]` no texto. Os dois convivem: o link é citação dentro
 * da prosa, sem tipo; a conexão é afirmação com tipo, nota e fonte, e é ela que
 * o mapa sabe desenhar. Ver `docs/superpowers/specs/2026-11-25-eventos-e-ligacoes-design.md` §4.
 *
 * Lista fechada, como `vinculo` e `status`: tipo aberto vira "relacionado a",
 * que não afirma nada e não se desenha.
 */
export const TipoConexao = z.enum([
  /** Causa direta documentada. */
  "levou-a",
  /** O evento é um momento de um episódio — `para` é id de episódio. */
  "parte-de",
  /** Gente, capital ou técnica que saiu de um lugar e chegou ao outro. */
  "deslocou-para",
  /** Modelo copiado noutro lugar. A nota nomeia o vetor: pessoa, texto, documento. */
  "inspirou",
]);

/**
 * Fonte obrigatória aqui, ao contrário do evento. O evento é fato datado; a
 * conexão afirma um "por quê", e é exatamente onde o lote inventa sem que
 * ninguém note. Se a própria fonte trata a relação como tese disputada, ela
 * não entra como conexão — fica no texto, como alegação.
 */
export const Conexao = z
  .object({
    de: Id,
    para: Id,
    tipo: TipoConexao,
    nota: z.string().min(1, "conexão precisa de nota: o mecanismo, numa frase"),
    fontes: z.array(Id).min(1, "conexão precisa de fonte: é interpretação, não fato"),
  })
  .refine((c) => c.de !== c.para, {
    message: "conexão de um evento para ele mesmo",
    path: ["para"],
  });

export type Conexao = z.infer<typeof Conexao>;
export type TipoConexao = z.infer<typeof TipoConexao>;

/**
 * Compara na granularidade da data mais grossa das duas.
 *
 * `comparaData` lê "1654" como o começo de 1654, e então "1654-01-26" ficaria
 * DEPOIS de um episódio que termina em "1654" — a capitulação do Recife fora
 * do Brasil holandês. Aqui "1654" quer dizer o ano inteiro.
 */
function comparaGrosso(a: string, b: string): number {
  const [anoA, mesA, diaA] = partesDe(a);
  const [anoB, mesB, diaB] = partesDe(b);
  const mes = mesA > 0 && mesB > 0;
  const dia = mes && diaA > 0 && diaB > 0;
  return anoA - anoB || (mes ? mesA - mesB : 0) || (dia ? diaA - diaB : 0);
}

/** Checagens que cruzam arquivos: o schema olha uma conexão por vez. */
export function verificarConexoes(acervo: Acervo): string[] {
  const erros: string[] = [];
  const eventos = new Map(acervo.eventos.map((e) => [e.id, e]));
  const episodios = new Map(acervo.episodios.map((e) => [e.id, e]));
  const fontes = new Set(acervo.fontes.map((f) => f.id));
  const vistas = new Set<string>();

  for (const c of acervo.conexoes) {
    const nome = `conexão ${c.de} → ${c.para} (${c.tipo})`;

    const trio = `${c.de}|${c.para}|${c.tipo}`;
    if (vistas.has(trio)) erros.push(`${nome} aparece duas vezes`);
    vistas.add(trio);

    for (const f of c.fontes) {
      if (!fontes.has(f)) erros.push(`${nome} cita fonte inexistente: ${f}`);
    }

    const de = eventos.get(c.de);
    if (!de) {
      erros.push(`${nome}: "${c.de}" não é evento do atlas`);
      continue;
    }

    if (c.tipo === "parte-de") {
      const ep = episodios.get(c.para);
      if (!ep) {
        erros.push(`${nome}: em parte-de, "${c.para}" tem de ser episódio do atlas`);
      } else if (
        comparaGrosso(de.data, ep.inicio) < 0 ||
        (ep.fim && comparaGrosso(de.data, ep.fim) > 0)
      ) {
        erros.push(`${nome}: ${de.data} fica fora do episódio (${ep.inicio}–${ep.fim ?? ""})`);
      }
      continue;
    }

    const para = eventos.get(c.para);
    if (!para) {
      erros.push(`${nome}: "${c.para}" não é evento do atlas`);
    } else if (comparaGrosso(para.data, de.data) < 0) {
      erros.push(`${nome}: ${para.data} vem antes de ${de.data} — causa não anda para trás`);
    }
  }

  return erros;
}

/** Uma ponta da conexão, já resolvida para a tela: o que é, quando e onde mora. */
export interface Ponta {
  conexao: Conexao;
  /** "evento" quando o outro lado é acontecimento; "episodio" em parte-de. */
  alvo: "evento" | "episodio";
  data: string;
  titulo: string;
  href: string;
}

/**
 * As conexões de um evento, partidas em antes (chegam nele) e depois (saem
 * dele), cada uma com o link para o outro lado. O evento não tem página
 * própria: mora na lista do período do país dono, e o link leva à âncora lá.
 */
export function conexoesDoEvento(acervo: Acervo, id: string): { antes: Ponta[]; depois: Ponta[] } {
  const eventos = new Map(acervo.eventos.map((e) => [e.id, e]));
  const episodios = new Map(acervo.episodios.map((e) => [e.id, e]));

  const hrefDoEvento = (eid: string): string => {
    const e = eventos.get(eid)!;
    const pais = acervo.paises.find((p) => p.iso === e.paises[0]);
    const per = pais?.periodos.find((p) => dentroDoPeriodo(p, e.data));
    return per ? `/pais/${e.paises[0]}/${per.id}#${eid}` : `/pais/${e.paises[0]}`;
  };
  const ponta = (c: Conexao, outro: string): Ponta | null => {
    if (c.tipo === "parte-de") {
      const ep = episodios.get(outro);
      return ep ? { conexao: c, alvo: "episodio", data: ep.inicio, titulo: ep.titulo, href: `/episodio/${ep.id}` } : null;
    }
    const e = eventos.get(outro);
    return e ? { conexao: c, alvo: "evento", data: e.data, titulo: e.titulo, href: hrefDoEvento(outro) } : null;
  };
  const resolvidas = (lista: (Ponta | null)[]) =>
    lista.filter((p): p is Ponta => p !== null).sort((a, b) => comparaData(a.data, b.data));

  return {
    antes: resolvidas(acervo.conexoes.filter((c) => c.para === id).map((c) => ponta(c, c.de))),
    depois: resolvidas(acervo.conexoes.filter((c) => c.de === id).map((c) => ponta(c, c.para))),
  };
}
