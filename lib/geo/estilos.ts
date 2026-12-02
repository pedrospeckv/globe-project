import { BALDES, NEUTRO, NEUTRO_CLARO, PALETA, PALETA_CLARA, TRACO, TRACO_CLARO, oklchParaHex } from "./cores";

/**
 * O visual do globo e do mapa.
 *
 * Há UM estilo, `atlas`: Relevo no tema Noite, Pergaminho no tema Dia. Foi o
 * que sobrou da comparação com Obsidiana e com as variantes cruzadas (Relevo de
 * dia, Pergaminho de noite) — cada direção só era forte num dos temas, e o
 * atlas já tem os dois.
 *
 * `atual` é o desenho anterior, chapado. Não aparece para ninguém: fica como o
 * caminho sem tema dos componentes, que é o que os testes de pintura exercitam.
 *
 * O que NÃO muda entre os temas, de propósito: a regra de cor por entidade.
 * Os baldes continuam os mesmos (`lib/geo/cores.ts`), e cada tema só refaz o L
 * e o C da paleta, mantendo o MATIZ de cada balde. Roma continua sendo "a cor
 * de Roma" de dia e de noite; o que muda é o quanto essa cor grita.
 */
export type NomeDoEstilo = "atual" | "atlas";

export interface Tema {
  /** Oceano. */
  oceano: string;
  /** Cores dos 24 baldes e da terra sem dono. */
  paleta: readonly string[];
  neutro: string;
  /** Fronteira entre entidades. */
  traco: string;
  larguraTraco: number;
  /** Segundo traço, largo e transparente, por baixo do primeiro: brilho. */
  brilhoTraco?: string;
  /**
   * Faixa interna de cor junto à fronteira, no lugar do preenchimento cheio.
   * É a técnica dos mapas políticos coloridos à mão do séc. XIX: a terra fica
   * em tom de papel e só a borda de cada Estado leva a cor dele.
   */
  faixa?: { cor: (balde: number | undefined) => string; largura: number; base: string };
  /** Linhas d'água paralelas à costa (cartografia de gravura) ou plataforma continental. */
  costa?: { cor: string; passos: number; espaco: number; suave: boolean };
  graticula: string;
  /** 0 a 1. Ruído de papel/filme por cima de tudo. */
  granulado: number;
  /** Contorno do país com dossiê, no mapa. */
  contornoDossie: string;
  contornoAtivo: string;
  /** Globo 3D. */
  luz: { ambiente: number; sol: number; posicao: [number, number, number] };
  brilhoEspecular: number;
  especular: number;
  atmosfera: { cor: number; forca: number; raio: number; aditiva: boolean };
  estrelas: number;
  /** Relevo em bump map, de `/geo/relevo.png`. Zero desliga. */
  relevo: number;
  /** Sombreado de encosta pintado na terra (`soft-light`), de 0 a 1. */
  sombreado?: number;
  /** Plataforma continental: a cor do mar raso, a partir da batimetria real. */
  profundidade?: { raso: string; alfa: number };
  /**
   * Fronteira conjectural em linha contínua e mais fraca, no lugar do tracejado.
   * Num estilo de linha clara sobre fundo escuro, o tracejado vira um colar de
   * contas luminosas e passa a ser o elemento mais visível do mapa — o oposto do
   * que "incerto" deveria parecer.
   */
  conjecturalContinuo?: boolean;
  toneMapping: boolean;
  exposicao: number;
}

/** A paleta com o MATIZ de cada balde e o L/C do estilo. */
function paleta(L: number, C: number, dL = 0.02, dC = 0.01): string[] {
  return Array.from({ length: BALDES }, (_, i) =>
    oklchParaHex(L + dL * (i % 3), C + dC * (i % 2), (i * 137.508) % 360)
  );
}
const matizDe = (b: number) => (b * 137.508) % 360;

const ATUAL: Record<"escuro" | "claro", Tema> = {
  escuro: {
    oceano: "#0b1930",
    paleta: PALETA,
    neutro: NEUTRO,
    traco: TRACO,
    larguraTraco: 0.5,
    graticula: "rgba(255,255,255,.05)",
    granulado: 0,
    contornoDossie: "#38bdf8",
    contornoAtivo: "#7dd3fc",
    luz: { ambiente: 0.55, sol: 2.2, posicao: [-1.6, 1.3, 1.2] },
    brilhoEspecular: 18,
    especular: 0x3a4658,
    atmosfera: { cor: 0x5aa8ff, forca: 0.85, raio: 1.12, aditiva: true },
    estrelas: 0.6,
    relevo: 0,
    toneMapping: false,
    exposicao: 1,
  },
  claro: {
    oceano: "#c6d5e3",
    paleta: PALETA_CLARA,
    neutro: NEUTRO_CLARO,
    traco: TRACO_CLARO,
    larguraTraco: 0.5,
    graticula: "rgba(20,40,70,.08)",
    granulado: 0,
    contornoDossie: "#38bdf8",
    contornoAtivo: "#7dd3fc",
    luz: { ambiente: 1.25, sol: 1.5, posicao: [-1.6, 1.3, 1.2] },
    brilhoEspecular: 18,
    especular: 0x5a6a80,
    atmosfera: { cor: 0x8fbaf0, forca: 0.75, raio: 1.12, aditiva: false },
    estrelas: 0,
    relevo: 0,
    toneMapping: false,
    exposicao: 1,
  },
};

/**
 * PERGAMINHO — o atlas impresso (Times Atlas, Perthes, Vidal-Lablache).
 *
 * Terra em tom de papel, e a cor de cada Estado só numa faixa junto à
 * fronteira, como nos mapas políticos coloridos à mão. Mar com linhas d'água
 * gravadas paralelas à costa. Combina com a EB Garamond que o atlas já usa nos
 * títulos e com o assunto, que é história.
 */
const PERGAMINHO: Record<"claro", Tema> = {
  claro: {
    oceano: "#d8cdb4",
    paleta: paleta(0.66, 0.085, 0.03, 0.015),
    neutro: "#efe6cf",
    traco: "rgba(74,56,36,.85)",
    larguraTraco: 0.6,
    faixa: {
      cor: (b) => (b === undefined ? "rgba(0,0,0,0)" : oklchParaHex(0.66 + 0.03 * (b % 3), 0.09, matizDe(b))),
      largura: 2.2,
      base: "#f1e8d0",
    },
    costa: { cor: "rgba(92,74,48,.38)", passos: 5, espaco: 2.4, suave: false },
    graticula: "rgba(92,74,48,.14)",
    granulado: 0.07,
    contornoDossie: "rgba(74,56,36,.55)",
    contornoAtivo: "#9a3412",
    sombreado: 0.9,
    profundidade: { raso: "#e6dcc3", alfa: 0.55 },
    luz: { ambiente: 1.35, sol: 0.9, posicao: [-2.2, 1.3, 0.8] },
    brilhoEspecular: 4,
    especular: 0x111111,
    atmosfera: { cor: 0xd9c79c, forca: 0.55, raio: 1.07, aditiva: false },
    estrelas: 0,
    relevo: 0.012,
    toneMapping: false,
    exposicao: 1,
  },
};

/**
 * RELEVO — a Terra como objeto físico (Mapbox globe, Google Earth, nullschool).
 *
 * Relevo em tons de cinza (montanha não muda em dez mil anos; vegetação muda, e
 * por isso NÃO há textura de satélite), a cor política como verniz translúcido
 * por cima, plataforma continental clareando a costa e luz rasante.
 */
const RELEVO: Record<"escuro", Tema> = {
  escuro: {
    oceano: "#071426",
    paleta: paleta(0.46, 0.06, 0.03, 0.012),
    neutro: oklchParaHex(0.44, 0, 0),
    traco: "rgba(255,255,255,.55)",
    larguraTraco: 0.4,
    graticula: "rgba(255,255,255,.03)",
    granulado: 0.02,
    contornoDossie: "rgba(255,255,255,.5)",
    contornoAtivo: "#fbbf24",
    sombreado: 0.7,
    profundidade: { raso: "#1f5f8f", alfa: 0.75 },
    conjecturalContinuo: true,
    luz: { ambiente: 0.28, sol: 3.0, posicao: [-2.3, 1.2, 0.6] },
    brilhoEspecular: 60,
    especular: 0x4a5a78,
    atmosfera: { cor: 0x4f8dff, forca: 1.3, raio: 1.06, aditiva: true },
    estrelas: 0.45,
    relevo: 0.035,
    toneMapping: true,
    exposicao: 1.2,
  },
};

const TABELA: Record<NomeDoEstilo, Record<"escuro" | "claro", Tema>> = {
  atual: ATUAL,
  atlas: { escuro: RELEVO.escuro, claro: PERGAMINHO.claro },
};

export function temaDoEstilo(nome: NomeDoEstilo, claro: boolean): Tema {
  return TABELA[nome][claro ? "claro" : "escuro"];
}

/** O visual do atlas. Não há seletor: é este para todo mundo. */
export const ESTILO: NomeDoEstilo = "atlas";

/** A cor de um balde no tema. Fora da faixa, o neutro. */
export function corNoTema(t: Tema, b: number | undefined): string {
  return b === undefined || !Number.isInteger(b) || b < 0 || b >= BALDES ? t.neutro : t.paleta[b];
}
