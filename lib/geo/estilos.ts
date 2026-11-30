import { BALDES, NEUTRO, NEUTRO_CLARO, PALETA, PALETA_CLARA, TRACO, TRACO_CLARO, oklchParaHex } from "./cores";

/**
 * Estilos visuais do globo e do mapa — PROTÓTIPO de comparação.
 *
 * O atlas tem um visual só (`atual`). Os outros três existem para serem
 * comparados lado a lado antes de uma decisão, e são escolhidos pela URL:
 * `/?estilo=obsidiana`, `/?estilo=pergaminho`, `/?estilo=relevo`. Sem o
 * parâmetro, nada muda.
 *
 * O que NÃO muda entre estilos, de propósito: a regra de cor por entidade.
 * Os baldes continuam os mesmos (`lib/geo/cores.ts`), e cada estilo só refaz o
 * L e o C da paleta, mantendo o MATIZ de cada balde. Roma continua sendo "a cor
 * de Roma" em qualquer estilo; o que muda é o quanto essa cor grita.
 *
 * ## Por que o `atual` lê como 2D
 *
 * 1. **24 matizes com o mesmo peso**, preenchendo tudo: é a linguagem do
 *    mapa-múndi escolar e do coroplético, não a de um objeto no espaço.
 * 2. **Luz presa na frente da câmera**: o lado olhado é sempre o iluminado e o
 *    terminador nunca aparece, então a esfera perde o sombreamento que diz "volume".
 * 3. **Oceano chapado**, sem gradiente de profundidade nem plataforma continental.
 * 4. **Sem tone mapping**: o branco do brilho especular estoura em vez de rolar.
 * 5. No mapa, o contorno CIANO de todo país com dossiê, por cima de tudo.
 */
export type NomeDoEstilo = "atual" | "atlas" | "obsidiana" | "pergaminho" | "relevo";

/**
 * `atlas` é a combinação escolhida para teste: Relevo no tema Noite, Pergaminho
 * no tema Dia. O atlas já tem os dois temas, e cada direção só é forte num deles.
 */
export const ESTILOS: readonly NomeDoEstilo[] = ["atual", "atlas", "obsidiana", "pergaminho", "relevo"];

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
 * OBSIDIANA — o objeto escuro e luminoso (GitHub, Stripe, Linear).
 *
 * A cor da entidade desce para um tom quase grafite (C ≈ 0,03): continua
 * distinguível de perto, mas deixa de ser a primeira coisa que se vê. Quem
 * desenha a forma passa a ser a LINHA — fronteira clara, fina, com brilho —, e a
 * luz rasante faz a esfera virar esfera.
 */
const OBSIDIANA: Record<"escuro" | "claro", Tema> = {
  escuro: {
    oceano: "#04070d",
    paleta: paleta(0.31, 0.032, 0.025, 0.012),
    neutro: oklchParaHex(0.26, 0, 0),
    traco: "rgba(236,226,206,.62)",
    larguraTraco: 0.45,
    brilhoTraco: "rgba(236,214,170,.10)",
    costa: { cor: "rgba(120,170,255,.035)", passos: 5, espaco: 2, suave: true },
    graticula: "rgba(255,255,255,.025)",
    granulado: 0.035,
    contornoDossie: "rgba(236,226,206,.55)",
    contornoAtivo: "#fbbf24",
    conjecturalContinuo: true,
    luz: { ambiente: 0.3, sol: 2.8, posicao: [-2.4, 1.1, 0.5] },
    brilhoEspecular: 70,
    especular: 0x3c4a60,
    atmosfera: { cor: 0x6d9cff, forca: 1.15, raio: 1.055, aditiva: true },
    estrelas: 0.35,
    relevo: 0.018,
    toneMapping: true,
    exposicao: 1.15,
  },
  claro: {
    oceano: "#e6eaef",
    paleta: paleta(0.9, 0.028, 0.02, 0.01),
    neutro: oklchParaHex(0.88, 0, 0),
    traco: "rgba(30,36,48,.55)",
    larguraTraco: 0.45,
    costa: { cor: "rgba(60,80,110,.05)", passos: 5, espaco: 2.2, suave: true },
    graticula: "rgba(20,30,50,.05)",
    granulado: 0.025,
    contornoDossie: "rgba(30,36,48,.45)",
    contornoAtivo: "#b45309",
    luz: { ambiente: 0.9, sol: 2.1, posicao: [-2.4, 1.1, 0.5] },
    brilhoEspecular: 30,
    especular: 0x8090a8,
    atmosfera: { cor: 0x9bb8e8, forca: 0.6, raio: 1.05, aditiva: false },
    estrelas: 0,
    relevo: 0.018,
    toneMapping: true,
    exposicao: 1.05,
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
const PERGAMINHO: Record<"escuro" | "claro", Tema> = {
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
  escuro: {
    oceano: "#16130e",
    paleta: paleta(0.5, 0.07, 0.03, 0.012),
    neutro: "#2f2920",
    traco: "rgba(214,192,148,.7)",
    larguraTraco: 0.55,
    faixa: {
      cor: (b) => (b === undefined ? "rgba(0,0,0,0)" : oklchParaHex(0.58 + 0.03 * (b % 3), 0.085, matizDe(b))),
      largura: 2.2,
      base: "#2f2920",
    },
    costa: { cor: "rgba(214,192,148,.22)", passos: 5, espaco: 2.4, suave: false },
    graticula: "rgba(214,192,148,.06)",
    granulado: 0.06,
    contornoDossie: "rgba(214,192,148,.5)",
    contornoAtivo: "#fbbf24",
    luz: { ambiente: 0.5, sol: 2.2, posicao: [-2.2, 1.3, 0.8] },
    brilhoEspecular: 6,
    especular: 0x221c14,
    atmosfera: { cor: 0xc9a86a, forca: 0.7, raio: 1.06, aditiva: true },
    estrelas: 0.25,
    relevo: 0.014,
    toneMapping: true,
    exposicao: 1.1,
  },
};

/**
 * RELEVO — a Terra como objeto físico (Mapbox globe, Google Earth, nullschool).
 *
 * Relevo em tons de cinza (montanha não muda em dez mil anos; vegetação muda, e
 * por isso NÃO há textura de satélite), a cor política como verniz translúcido
 * por cima, plataforma continental clareando a costa e luz rasante.
 */
const RELEVO: Record<"escuro" | "claro", Tema> = {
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
  claro: {
    oceano: "#b9cfe0",
    paleta: paleta(0.8, 0.06, 0.03, 0.012),
    neutro: oklchParaHex(0.84, 0, 0),
    traco: "rgba(255,255,255,.9)",
    larguraTraco: 0.45,
    graticula: "rgba(20,40,70,.05)",
    sombreado: 0.6,
    profundidade: { raso: "#d9e8f2", alfa: 0.8 },
    granulado: 0.015,
    contornoDossie: "rgba(30,50,80,.45)",
    contornoAtivo: "#b45309",
    luz: { ambiente: 0.95, sol: 2.0, posicao: [-2.3, 1.2, 0.6] },
    brilhoEspecular: 36,
    especular: 0x8898b0,
    atmosfera: { cor: 0x8fbaf0, forca: 0.7, raio: 1.06, aditiva: false },
    estrelas: 0,
    relevo: 0.035,
    toneMapping: true,
    exposicao: 1.05,
  },
};

const TABELA: Record<NomeDoEstilo, Record<"escuro" | "claro", Tema>> = {
  atual: ATUAL,
  atlas: { escuro: RELEVO.escuro, claro: PERGAMINHO.claro },
  obsidiana: OBSIDIANA,
  pergaminho: PERGAMINHO,
  relevo: RELEVO,
};

export function temaDoEstilo(nome: NomeDoEstilo, claro: boolean): Tema {
  return TABELA[nome][claro ? "claro" : "escuro"];
}

/**
 * O estilo de quem abre o atlas sem escolher nada: Relevo à noite, Pergaminho de
 * dia. O visual anterior continua disponível como "Original".
 */
export const ESTILO_PADRAO: NomeDoEstilo = "atlas";

/** Como cada estilo aparece no seletor. */
export const ROTULO_DO_ESTILO: Record<NomeDoEstilo, string> = {
  atual: "Original",
  atlas: "Atlas",
  obsidiana: "Obsidiana",
  pergaminho: "Pergaminho",
  relevo: "Relevo",
};

/** O estilo pedido na URL (`?estilo=`); sem pedido, o padrão. */
export function estiloDaUrl(busca: string): NomeDoEstilo {
  const v = new URLSearchParams(busca).get("estilo");
  return (ESTILOS as readonly string[]).includes(v ?? "") ? (v as NomeDoEstilo) : ESTILO_PADRAO;
}

/** A cor de um balde no tema. Fora da faixa, o neutro. */
export function corNoTema(t: Tema, b: number | undefined): string {
  return b === undefined || !Number.isInteger(b) || b < 0 || b >= BALDES ? t.neutro : t.paleta[b];
}
