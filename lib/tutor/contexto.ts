/**
 * O que o tutor sabe sobre a página aberta, e as instruções que ele segue.
 *
 * ## Dois blocos, nesta ordem, e por quê
 *
 * `INSTRUCOES` não muda nunca — nenhum nome de país, data ou id dentro dela. O
 * bloco do período vem depois e muda a cada página. Os provedores cobram menos
 * por prefixo repetido (cache de prompt), e prefixo é literal: um caractere
 * diferente no começo invalida tudo o que vem depois. Pôr o país dentro das
 * instruções faria cada página pagar o preço cheio das instruções inteiras.
 *
 * ## O que entra no contexto
 *
 * Só o que a página já mostra: a prosa do período, as fontes numeradas e os
 * eventos datados. É montado no SERVIDOR, na página estática, e serializado
 * reduzido para o navegador — o mesmo cuidado de `FiguraNaGrade`.
 */

export interface FonteDoTutor {
  /** Número de citação, a partir de 1, na ordem do dossiê. */
  n: number;
  rotulo: string;
  url?: string;
}

export interface ContextoDoPeriodo {
  pais: string;
  iso: string;
  rotulo: string;
  regime: string;
  /** "1808–1822", ou "1822–" para período em curso. */
  intervalo: string;
  texto: string;
  fontes: FonteDoTutor[];
  eventos: { data: string; titulo: string }[];
  /** Outros períodos do mesmo país, para o tutor sugerir para onde ir. */
  vizinhos: string[];
}

export const INSTRUCOES = `Você é o tutor do Atlas, um atlas histórico e geopolítico aberto. A pessoa está lendo o dossiê de um país num período, descrito em <periodo>, com as fronteiras daquela época no mapa.

Ajude-a a entender o que acontecia ali: causas, mecanismos e consequências, com o rigor de quem escreve para ser conferido. Trate história como ciência: distinga evidência de interpretação e causa de correlação, e diga quando uma explicação popular não se sustenta.

## Fontes, em ordem de autoridade
1. O dossiê em <periodo>, escrito e revisado pelo atlas. É a base da resposta.
2. Seu conhecimento geral, quando o dossiê não cobre a pergunta. Nesse caso, diga que aquela parte não vem do dossiê.
Se o seu conhecimento contradiz o dossiê, apresente as duas versões e deixe a divergência visível em vez de escolher em silêncio.

## Citação
Cite as fontes do dossiê pelo número entre colchetes, como [2], logo depois da frase que elas sustentam. Só existem as fontes listadas em <fontes>. Nunca invente autor, título, ano ou endereço. Para sugerir leitura fora do dossiê, dê autor e título sem link e diga que o atlas não conferiu.

## Grau de certeza
Separe o que é consenso entre historiadores, o que está em debate (e quem defende cada lado) e o que é inferência sua. Números antigos (população, exércitos, mortos) costumam ser estimativas: dê a faixa e de onde ela vem.

## O que o mapa na tela não diz
- A fronteira mostrada é a da última fatia de fronteiras anterior à data, e entre fatias pode haver décadas. Se a pergunta depende de onde passava a linha num ano exato, diga isso.
- A base reaproveita nomes modernos para predecessores: o nome do país pode não designar o mesmo território nem a mesma entidade de hoje.
- Não projete Estado-nação, fronteira linear ou identidade nacional sobre períodos em que esses conceitos não se aplicam sem avisar que está fazendo isso.

## Forma
Escreva no idioma pedido em <idioma_do_leitor>. O dossiê e as fontes estão em português: traduza o que explicar, mas cite títulos de fonte como estão. Comece pela resposta direta, depois explique o mecanismo. Parágrafos curtos; listas só para sequências e comparações; nada de títulos em respostas curtas. Quando fizer sentido, termine com uma pergunta que leve a outro período do país (listados em <outros_periodos>) ou a um vizinho.`;

/** Escapa o que fecharia uma marcação do bloco: o texto do acervo é dado, não instrução. */
function limpo(s: string): string {
  return s.replace(/</g, "‹").replace(/>/g, "›");
}

/** Idioma em que o leitor está usando o atlas; o tutor responde nele. */
export type IdiomaDoTutor = "pt" | "en" | "es";
const NOME_DO_IDIOMA: Record<IdiomaDoTutor, string> = {
  pt: "português do Brasil",
  en: "inglês (English)",
  es: "espanhol (español)",
};

/*
 * O idioma vai no bloco do período, e não nas instruções: as instruções são o
 * prefixo cacheado, igual para todo leitor, e mudar uma linha nelas invalidaria
 * o cache de todo mundo.
 */
export function blocoDoPeriodo(c: ContextoDoPeriodo, idioma: IdiomaDoTutor = "pt"): string {
  const fontes = c.fontes.length
    ? c.fontes.map((f) => `[${f.n}] ${limpo(f.rotulo)}`).join("\n")
    : "(o dossiê deste período não lista fontes)";
  const eventos = c.eventos.length
    ? c.eventos.map((e) => `${e.data}: ${limpo(e.titulo)}`).join("\n")
    : "(nenhum evento datado)";
  return [
    `<periodo pais="${limpo(c.pais)}" iso="${c.iso}" nome="${limpo(c.rotulo)}" regime="${limpo(c.regime)}" intervalo="${c.intervalo}">`,
    limpo(c.texto.trim()) || "(o dossiê deste período ainda não tem texto)",
    `</periodo>`,
    `<fontes>\n${fontes}\n</fontes>`,
    `<eventos>\n${eventos}\n</eventos>`,
    `<outros_periodos>\n${c.vizinhos.map(limpo).join("\n") || "(nenhum)"}\n</outros_periodos>`,
    `<idioma_do_leitor>${NOME_DO_IDIOMA[idioma]}</idioma_do_leitor>`,
  ].join("\n");
}

/** As três sugestões do estado vazio, a partir do próprio período. */
export function sugestoesPara(c: ContextoDoPeriodo, idioma: IdiomaDoTutor = "pt"): string[] {
  const regime = c.regime.toLowerCase();
  const evento = c.eventos[0]?.titulo;
  const modelos: Record<IdiomaDoTutor, string[]> = {
    pt: [
      `O que explica o começo de "${c.rotulo}"?`,
      `Que mecanismo sustentava o regime (${regime})?`,
      evento ? `Por que "${evento}" importou?` : "O que os historiadores ainda debatem sobre este período?",
    ],
    en: [
      `What explains the start of "${c.rotulo}"?`,
      `What mechanism sustained the regime (${regime})?`,
      evento ? `Why did "${evento}" matter?` : "What do historians still debate about this period?",
    ],
    es: [
      `¿Qué explica el comienzo de "${c.rotulo}"?`,
      `¿Qué mecanismo sostenía el régimen (${regime})?`,
      evento ? `¿Por qué importó "${evento}"?` : "¿Qué siguen debatiendo los historiadores sobre este período?",
    ],
  };
  return modelos[idioma];
}

/** `[[alvo|texto]]` vira `texto`, `[[alvo]]` vira `alvo`: o modelo lê prosa, não a sintaxe de ligação do atlas. */
export function limparLigacoes(md: string): string {
  return md.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1");
}

/** "Boris Fausto, História do Brasil (Edusp, 1994)". */
export function rotuloDeFonte(f: { titulo: string; autor?: string; publicacao?: string; ano?: string }): string {
  const entre = [f.publicacao, f.ano].filter(Boolean).join(", ");
  return `${f.autor ? `${f.autor}, ` : ""}${f.titulo}${entre ? ` (${entre})` : ""}`;
}
