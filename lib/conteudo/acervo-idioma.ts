import type { Acervo } from "./integridade";
import type { Traducoes } from "./traducoes";
import { mesclar, type IdiomaTraduzido } from "./traducoes";

/**
 * O acervo com o que o LEITOR vê traduzido, para quem monta texto a partir dele
 * sem passar pela unidade: o título do outro lado de uma conexão (evento ou
 * episódio) e a nota da conexão. `conexoesDoEvento(acervoNoIdioma(...), id)` já
 * devolve as pontas no idioma, e o resto do acervo (ids, datas, fontes) é o mesmo.
 *
 * Em memória, uma vez por idioma e por acervo: a página de cada período chama
 * isto, e são 824 delas.
 */
const memoria = new WeakMap<Acervo, Map<string, Acervo>>();

export function acervoNoIdioma(acervo: Acervo, traducoes: Traducoes, idioma: "pt" | IdiomaTraduzido): Acervo {
  if (idioma === "pt") return acervo;
  let porIdioma = memoria.get(acervo);
  if (!porIdioma) memoria.set(acervo, (porIdioma = new Map()));
  const guardado = porIdioma.get(idioma);
  if (guardado) return guardado;

  const t = traducoes[idioma];
  const feito: Acervo = {
    ...acervo,
    eventos: acervo.eventos.map((e) => mesclar(e, t[`e:${e.id}`] && { titulo: t[`e:${e.id}`]!.titulo })),
    episodios: acervo.episodios.map((e) => mesclar(e, t[`ep:${e.id}`] && { titulo: t[`ep:${e.id}`]!.titulo })),
    conexoes: acervo.conexoes.map((c) => mesclar(c, t[`cx:${c.de}|${c.para}|${c.tipo}`])),
  };
  porIdioma.set(idioma, feito);
  return feito;
}
