"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { geoPath } from "d3-geo";
import { GlobeCanvas } from "./GlobeCanvas";
import {
  GeoOverlay,
  type IlhaMarcada,
  type NacaoMarcada,
} from "./GeoOverlay";
import { RotulosCanvas } from "./RotulosCanvas";
import { rampa } from "./desenhoDosRotulos";
import { TimeScrubber } from "./TimeScrubber";
import { CartaoDoPais } from "./CartaoDoPais";
import { useTema } from "./useTema";

/* Three.js só no cliente e só na página do mapa: fica fora do bundle do resto. */
const Globo3D = dynamic(() => import("./Globo3D").then((m) => m.Globo3D), { ssr: false });

const semAssinatura = () => () => {};

/** Sem WebGL (navegador antigo, jsdom dos testes) o globo continua o 2D de sempre. */
const temWebGL = () => typeof window !== "undefined" && "WebGLRenderingContext" in window;
import { prepararMundo, separarPaises, type PaisFeature } from "@/lib/geo/mundo";
import {
  DISPUTAS,
  disputasSemRecorteVigentes,
  idsDeDisputasVigentes,
  type DisputaSemRecorte,
} from "@/lib/geo/disputas";
import type { Alpha3 } from "@/lib/geo/iso";
import {
  atribuicaoDaFatia,
  carregarFatia,
  defasagemDaFatia,
  faixaDeDefasagem,
  fatiaPara,
  proximaFatia,
  precisaoBaixa,
  rotuloDaConferencia,
  rotuloDaFatia,
  type Fatia,
} from "@/lib/geo/fatias";
import { BALDES } from "@/lib/geo/cores";
import { ESTILO, corNoTema, temaDoEstilo } from "@/lib/geo/estilos";
import { criarProjecao } from "@/lib/geo/projecao";
import { fatorDaRoda } from "@/lib/geo/gesto";
import { criarSeletor } from "@/lib/geo/seletor";
import { rotaAte, type RotaFeature } from "@/lib/geo/rota";
import {
  anoFracionarioDe,
  dataDeAnoFracionario,
  intervaloDaViagem,
  intervaloDoAcervo,
  periodoVigente,
  rotuloDeAnoHistorico,
  rotuloDeData,
} from "@/lib/conteudo/tempo";
import { estaDividido, type Pais } from "@/lib/conteudo/pais";
import { Prosa } from "@/components/conteudo/Prosa";
import type { Fonte } from "@/lib/conteudo/fonte";
import type { Viagem } from "@/lib/conteudo/viagem";
import { eventosEm, type Evento } from "@/lib/conteudo/evento";
import { conexoesDoEvento, type Conexao } from "@/lib/conteudo/conexao";
import type { Acervo } from "@/lib/conteudo/integridade";
import { ConexoesDoEvento } from "@/components/conteudo/ConexoesDoEvento";
import {
  ROTULO_VINCULO,
  conhecidaEm,
  soberaniaEm,
  type Ilha,
} from "@/lib/conteudo/ilha";
import type { Nacao } from "@/lib/conteudo/nacao";

/** Tamanho do globo. Fixo: globo maior não mostra mais mundo, só ocupa mais tela. */
const LARGURA_GLOBO = 900;
const ALTURA_GLOBO = 560;

/**
 * Teto da largura do mapa.
 *
 * O mapa cresce até onde a página deixa, porque tamanho é o que decide quantos
 * nomes cabem escritos nele: medido na fatia de 2018, 900 px nomeiam 25 dos 176
 * países e 1600 px nomeiam 58. Acima de 1600 o ganho continua, mas a tela deixa
 * de caber em monitor comum e o mapa passa a exigir rolagem para ser visto
 * inteiro — o oposto do que este modo serve para fazer.
 */
const LARGURA_MAPA_MAX = 1600;

/** Altura do canvas do mapa em relação à largura: o mapa é 2:1 e sobra folga. */
const PROPORCAO_MAPA = 0.53;

/**
 * Espaço que o resto da página ocupa abaixo do mapa, em pixels.
 *
 * Em tela cheia sobra mais para o mapa, porque ali fica só o essencial: a barra
 * de tempo, os controles e o aviso de qual fatia está no ar. A legenda das cores,
 * a lista de eventos, o país selecionado e a nota dos países acesos saem — em tela
 * cheia se quer o mapa, não o aparato em volta dele.
 */
const RESERVA_VERTICAL = 300;
const RESERVA_EM_TELA_CHEIA = 200;

/**
 * O tamanho do mapa, limitado pelos dois eixos.
 *
 * A largura disponível é o que a página oferece; a altura da janela também
 * manda, senão num monitor largo e baixo o mapa fica mais alto que a tela e a
 * barra de tempo sai de vista. Sai função pura para poder ser medida em teste.
 */
export function tamanhoDoMapa(
  disponivel: number,
  alturaJanela: number,
  reserva: number = RESERVA_VERTICAL
): { largura: number; altura: number } {
  const cabeNaAltura = (alturaJanela - reserva) / PROPORCAO_MAPA;
  /*
   * O piso de 900 px vale só quando a página tem 900 px. No celular o mapa
   * encolhe até a largura da tela: maior que ela, a página inteira rolava de lado.
   */
  const largura = Math.round(
    Math.max(
      Math.min(LARGURA_GLOBO, disponivel),
      Math.min(disponivel, LARGURA_MAPA_MAX, cabeNaAltura)
    )
  );
  return { largura, altura: Math.round(largura * PROPORCAO_MAPA) };
}

/*
 * Constante, e não `[0, 0]` no lugar de uso: literal novo a cada render fazia o
 * `useMemo` do seletor errar e reconstruir o canvas de seleção — que repinta as
 * 1.946 feições de 1492 — em todo render do modo globo. É o mesmo cuidado que
 * levou `sob` a ser índice em vez de feição.
 */
const SEM_DESLOCAMENTO: [number, number] = [0, 0];

/**
 * Ampliação: 1 é o mundo inteiro, 24 é uma ilha.
 *
 * O teto era 8 e subiu por medição. Ilha ganha forma própria quando ocupa 6 px² na
 * tela (ver `AREA_MINIMA_PARA_FORMA`), e com 8× sete das dezessete nunca chegavam
 * lá — Fernando de Noronha precisa de 16×. Com 24 sobram só Midway e Kwajalein, e
 * essas duas são limite da base e não da tela.
 *
 * O preço é honesto: nessa escala a fronteira histórica aparece angulosa, porque a
 * base é simplificada em cerca de 4 km. Angulosa é o que ela é.
 */
const ZOOM_MIN = 1;
const ZOOM_MAX = 24;

/** Abaixo desta largura, a caixa do mapa deixa de ser 2:1 e o mapa abre ampliado. */
const LARGURA_CELULAR = 768;

/**
 * Ampliação em que o mapa plano ocupa a altura inteira da caixa.
 *
 * No mapa (`alpha` 1) a escala é `0,15 × largura` e a equirretangular tem
 * `π × escala` de altura. No desktop a caixa já é 2:1 e isto dá menos de 1;
 * no celular, onde a caixa é quase quadrada, dá cerca de 2: é por aí que o
 * mapa abre, com a faixa de cima a baixo e o resto do mundo a um arrasto.
 */
export function zoomQuePreenche(largura: number, altura: number): number {
  return Math.max(ZOOM_MIN, altura / (Math.PI * 0.15 * largura));
}


/** Metade da extensão desenhada, em pixels. Vem medida da própria projeção. */
export interface Extensao {
  meiaLargura: number;
  meiaAltura: number;
}

/**
 * Limita o deslocamento para o desenho nunca sair de baixo do canvas.
 *
 * Em zoom 1 o mapa é mais estreito que o canvas, então o limite é zero e não se
 * arrasta nada — o que é correto: com o mundo inteiro à vista não há para onde ir.
 *
 * A extensão é MEDIDA e não calculada aqui. A primeira versão deduzia a meia
 * largura como `π × escala`, que só vale para a equirretangular pronta: no meio
 * da animação de desenrolar o desenho ainda é quase um globo, cuja meia largura
 * é `escala`, e o limite saía três vezes maior que o desenho — dava para arrastar
 * o globo até quase fora da tela. Um teste pegou isso.
 */
export function limitarDeslocamento(
  d: [number, number],
  largura: number,
  altura: number,
  { meiaLargura, meiaAltura }: Extensao
): [number, number] {
  const maxX = Math.max(0, meiaLargura - largura / 2);
  const maxY = Math.max(0, meiaAltura - altura / 2);
  return [
    Math.max(-maxX, Math.min(maxX, d[0])),
    Math.max(-maxY, Math.min(maxY, d[1])),
  ];
}

/**
 * Globo e mapa são MODOS, e não um gesto de ida e volta.
 *
 * O botão "Desenrolar" já existia e a projeção já sabia achatar (`alpha` de 0 a
 * 1). O que faltava era o achatado ser um lugar onde se fica: para estudar, o
 * mapa é mais eficaz que o globo — vê-se o mundo todo de uma vez, sem lado
 * oculto e sem ter de girar para achar o que se procura. O globo continua sendo
 * o modo bonito de olhar.
 */
type Modo = "globo" | "mapa";

/** Vista inicial do globo: Atlântico Sul de frente, um pouco de cima. */
const ROTACAO_GLOBO: [number, number] = [-40, -10];

/**
 * Vista do mapa: Greenwich no meio e inclinação ZERO.
 *
 * A inclinação é o que precisa ser travado. Na equirretangular, `phi` diferente
 * de zero não gira nada — enviesa o mundo inteiro, e um mapa enviesado é pior
 * para estudar do que um globo. O `lambda` fica em 0 porque o mapa-múndi que se
 * reconhece de escola é centrado no meridiano de Greenwich.
 */
const ROTACAO_MAPA: [number, number] = [0, 0];

/**
 * As rotas de viagem estão estacionadas, não removidas.
 *
 * Decisão de 2026-08-17: com a camada de fronteira histórica no fundo, somar
 * traçados de viagem por cima polui o mapa — e a poluição piora conforme
 * mais períodos ganharem geometria própria. O schema, `rota.ts`, os dados e
 * os testes continuam de pé; só a camada e os botões saem da tela.
 *
 * Ligar de volta é trocar este valor. Se ficar desligado por muito tempo, a
 * conversa passa a ser sobre remover o subsistema, não sobre o flag.
 */
export const VIAGENS_NO_MAPA = false;

interface Props {
  mundo: PaisFeature[];
  paises: Pais[];
  viagens: Viagem[];
  eventos: Evento[];
  ilhas?: Ilha[];
  nacoes?: Nacao[];
  fontes?: Fonte[];
  conexoes?: Conexao[];
}

/**
 * Único dono do estado. Tudo abaixo recebe props e não guarda estado próprio,
 * o que torna impossível globo, barra de tempo e rotas dessincronizarem.
 */
export function Atlas({
  mundo,
  paises,
  viagens,
  eventos,
  ilhas = [],
  nacoes = [],
  fontes = [],
  conexoes = [],
}: Props) {
  const [alpha, setAlpha] = useState(0);
  const [modo, setModo] = useState<Modo>("globo");
  const [rotacao, setRotacao] = useState<[number, number]>(ROTACAO_GLOBO);
  /**
   * A rotação que vai para a tela, e não a que o arrasto guardou.
   *
   * É derivada do modo, e não animada, de propósito: assim o mapa está sempre
   * aprumado no instante em que se entra nele, mesmo que a animação do achatado
   * ainda esteja correndo — e o giro que o globo tinha fica guardado em
   * `rotacao`, esperando a volta. Amarrar isto ao tween deixaria o mapa
   * enviesado durante mais de um segundo a cada troca, e enviesado é exatamente
   * o defeito que o modo mapa existe para não ter.
   */
  const rotacaoEfetiva = modo === "mapa" ? ROTACAO_MAPA : rotacao;

  /**
   * Quanto espaço a página oferece.
   *
   * Medido, e não fixo, porque o mapa cresce até onde couber — e é o tamanho que
   * determina quantos nomes de país cabem escritos nele. O `ResizeObserver` já
   * dispara uma vez ao começar a observar, então não é preciso medir à mão na
   * montagem (o que também evitaria acusar a regra de setState em efeito).
   */
  const raiz = useRef<HTMLDivElement>(null);
  const [espaco, setEspaco] = useState({
    largura: LARGURA_GLOBO,
    alturaJanela: 900,
  });

  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const medir = () =>
      setEspaco({ largura: el.clientWidth, alturaJanela: window.innerHeight });
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    window.addEventListener("resize", medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, []);

  /**
   * Tela cheia pedida na RAIZ do Atlas, e não só na área do mapa.
   *
   * Duas razões. A raiz leva a barra de tempo e os controles junto, e mapa em
   * tela cheia sem a linha do tempo seria um mapa mudo. E é a raiz que o
   * `ResizeObserver` observa, então o mapa cresce sozinho, sem nenhuma conta
   * nova: `tamanhoDoMapa` recebe a largura e a altura novas e responde.
   */
  const [telaCheia, setTelaCheia] = useState(false);

  /* A escolha mora no ícone da barra do topo; aqui o mapa só lê o tema. */
  const [tema] = useTema();
  const claro = tema === "claro";
  const estilo = ESTILO;
  const temaVisual = temaDoEstilo(estilo, claro);
  const webgl = useSyncExternalStore(semAssinatura, temWebGL, () => false);

  /*
   * No celular a faixa 2:1 do mapa deixaria tudo minúsculo — o mundo inteiro
   * em 170 px de altura, sem dedo que acerte um país. Ali a caixa fica quase
   * quadrada, até 62% da altura da janela, e é a MESMA caixa nos dois modos:
   * trocar globo por mapa não faz a página pular.
   */
  const { largura: LARGURA, altura: ALTURA } = useMemo(() => {
    if (modo !== "mapa" && !webgl) return { largura: LARGURA_GLOBO, altura: ALTURA_GLOBO };
    const t = tamanhoDoMapa(
      espaco.largura,
      espaco.alturaJanela,
      telaCheia ? RESERVA_EM_TELA_CHEIA : RESERVA_VERTICAL
    );
    if (t.largura >= LARGURA_CELULAR) return t;
    return {
      largura: t.largura,
      altura: Math.round(Math.max(t.altura, Math.min(t.largura, espaco.alturaJanela * 0.62))),
    };
  }, [modo, espaco, telaCheia, webgl]);

  /*
   * Zoom e deslocamento valem só no mapa. No globo, aproximar não revela nada
   * que girar não revele, e arrastar já tem outro significado — girar.
   */
  const [zoom, setZoom] = useState(1);
  const [deslocamento, setDeslocamento] = useState<[number, number]>([0, 0]);
  const zoomEfetivo = modo === "mapa" ? zoom : 1;
  const deslocamentoEfetivo = modo === "mapa" ? deslocamento : SEM_DESLOCAMENTO;

  /**
   * Quanto do canvas o desenho ocupa AGORA, medido na projeção.
   *
   * Serve para limitar o arrasto, e precisa ser medido porque a extensão muda com
   * o achatamento de forma que não se deduz da escala — a esfera ocupa `escala`
   * de meia largura, o mapa plano ocupa `π × escala`, e no meio da animação fica
   * entre os dois sem ser linear.
   */
  const extensao = useMemo<Extensao>(() => {
    const p = criarProjecao({
      largura: LARGURA,
      altura: ALTURA,
      alpha,
      rotacao: rotacaoEfetiva,
      zoom: zoomEfetivo,
    });
    const [[x0, y0], [x1, y1]] = geoPath(p).bounds({ type: "Sphere" });
    return { meiaLargura: (x1 - x0) / 2, meiaAltura: (y1 - y0) / 2 };
  }, [LARGURA, ALTURA, alpha, rotacaoEfetiva, zoomEfetivo]);

  const [selecionado, setSelecionado] = useState<Alpha3 | null>(null);
  /** O país de hoje clicado no globo 3D: destaca o contorno e nomeia o território sem dossiê. */
  const [clicado, setClicado] = useState<PaisFeature | null>(null);
  /** Quem a base diz que estava no ponto clicado, naquela data. */
  const [entidadeClicada, setEntidadeClicada] = useState<string | null>(null);
  /** Evento cujas conexões estão no mapa. Clicar de novo apaga. */
  const [eventoFoco, setEventoFoco] = useState<string | null>(null);
  const focarEvento = useCallback((id: string) => setEventoFoco((f) => (f === id ? null : id)), []);
  const [viagemFoco, setViagemFoco] = useState<string | null>(null);

  const router = useRouter();

  /**
   * Duplo clique num país aceso entra no dossiê dele.
   *
   * Também SELECIONA antes de navegar, e isso não é redundante: o duplo
   * clique dispara depois de um clique simples, então o país já ficaria
   * selecionado de qualquer jeito — mas em navegador que engole o primeiro
   * clique, voltar para o mapa acharia a seleção vazia. Marcar aqui garante
   * que o país continue aceso quando a pessoa voltar.
   */
  const abrirDossie = useCallback(
    (iso: Alpha3) => {
      setSelecionado(iso);
      router.push(`/pais/${iso}`);
    },
    [router]
  );

  const isoDoNumero = useMemo(
    () => new Map(paises.map((p) => [p.isoNumerico, p.iso] as const)),
    [paises]
  );
  const clicarNoGlobo = useCallback(
    (f: PaisFeature | null, entidade: string | null = null) => {
      setClicado(f);
      setEntidadeClicada(entidade);
      setSelecionado(f ? ((isoDoNumero.get(String(f.id)) as Alpha3 | undefined) ?? null) : null);
    },
    [isoDoNumero]
  );
  const abrirNoGlobo = useCallback(
    (f: PaisFeature) => {
      const iso = isoDoNumero.get(String(f.id)) as Alpha3 | undefined;
      if (iso) abrirDossie(iso);
    },
    [isoDoNumero, abrirDossie]
  );
  const fecharCartao = useCallback(() => {
    setSelecionado(null);
    setClicado(null);
    setEntidadeClicada(null);
  }, []);

  const dominioAcervo = useMemo(() => intervaloDoAcervo(paises), [paises]);

  /**
   * Domínio em dois níveis. Numa barra de 843 até hoje, os 46 dias do Cabral
   * ocupam menos de um pixel — selecionar a viagem estreita a barra para o
   * intervalo dela e torna a rota navegável.
   */
  const dominio = useMemo<[number, number]>(() => {
    const v = viagens.find((x) => x.id === viagemFoco);
    return v ? intervaloDaViagem(v) : dominioAcervo;
  }, [viagemFoco, viagens, dominioAcervo]);

  const [tempo, setTempo] = useState(dominioAcervo[1]);

  /**
   * Focar uma viagem estreita o domínio, e o tempo é recolocado dentro dele AQUI,
   * no gesto que causa a mudança — não num efeito que observa o domínio depois.
   *
   * Era um efeito, e o `react-hooks/set-state-in-effect` reclamava com razão:
   * `setState` no corpo de efeito faz render em cascata, e o React manda ajustar
   * estado no evento ou derivar na leitura.
   *
   * Derivar na leitura foi considerado e **descartado por mudar o comportamento**:
   * prensar `tempo` só na leitura faria desfocar a viagem devolver a data anterior
   * ao foco. Quem foi de 1900 para os 46 dias do Cabral e fecha a viagem espera
   * continuar em 1500, e não ser jogado de volta a 1900. Escrevendo no gesto, o
   * tempo prensado é o estado de verdade, como antes.
   */
  const focarViagem = useCallback(
    (id: string | null) => {
      setViagemFoco(id);
      const v = viagens.find((x) => x.id === id);
      const [minimo, maximo] = v ? intervaloDaViagem(v) : dominioAcervo;
      setTempo((t) => Math.min(Math.max(t, minimo), maximo));
    },
    [viagens, dominioAcervo]
  );

  const dataAtual = useMemo(() => dataDeAnoFracionario(tempo), [tempo]);

  /**
   * A linha mais importante do plano: aceso depende do TEMPO, não de uma
   * lista fixa. Em 843 o Brasil apaga; em 1500 acende. O globo deixa de ser
   * "mapa com países marcados" e vira o retrato do mundo naquele instante.
   */
  /*
   * A CHAVE muda a cada ano; a LISTA só muda quando um país nasce ou morre.
   * Congelar a identidade da lista é o que impede o canvas de redesenhar o
   * mundo inteiro a cada ano que a barra atravessa — o array novo invalidava
   * tudo abaixo mesmo com conteúdo idêntico.
   */
  /*
   * Havia aqui um `.filter(iso => iso in ISO_NUMERICO)`, que era tautologia:
   * `paises` É o acervo, então todo `p.iso` estava na tabela. Servia só para
   * estreitar o tipo — e tinha um efeito ruim, o de fazer um país recém-escrito
   * DESAPARECER calado do mapa se alguém esquecesse a linha na tabela. Hoje o
   * código numérico vem do próprio arquivo do país e o build confere.
   */
  const acesosChave = paises
    .filter((p) => periodoVigente(p, tempo) !== null)
    .map((p) => p.iso)
    .join(",");

  const acesos = useMemo(
    () => (acesosChave ? (acesosChave.split(",") as Alpha3[]) : []),
    [acesosChave]
  );

  /** Mesma ideia: em toda a linha do tempo isto muda uma vez, em 2014. */
  const disputasChave = useMemo(() => idsDeDisputasVigentes(tempo).join(","), [tempo]);
  const disputasAtivas = useMemo(
    () => (disputasChave ? disputasChave.split(",") : []),
    [disputasChave]
  );

  /*
   * Disputas sem polígono na base. Vão direto para a camada de marcadores,
   * sem passar por separarPaises — não há geometria a recortar. Passam pela
   * mesma dança de chave em string porque o array novo a cada tique
   * invalidaria o memo do overlay sem nada ter mudado.
   */
  const marcadasChave = useMemo(
    () => disputasSemRecorteVigentes(tempo).map((d) => d.id).join(","),
    [tempo]
  );
  const disputasMarcadas = useMemo(() => {
    const ids = new Set(marcadasChave ? marcadasChave.split(",") : []);
    return DISPUTAS.filter(
      (d): d is DisputaSemRecorte => d.recorte === "nenhum" && ids.has(d.id)
    );
  }, [marcadasChave]);

  /*
   * Decomposição cara, feita uma vez. Ela já esteve junto do cálculo por
   * instante e custava 200ms a cada mexida na barra — a interface inteira
   * emperrava. O recorte de ultramar não depende do tempo; não tem por que
   * refazê-lo quando o tempo muda.
   *
   * `paises` entrou nas dependências junto com a saída da tabela central de
   * `iso.ts`: antes o segundo argumento era uma constante de módulo, e `[mundo]`
   * era lista completa; hoje é uma prop, e omiti-la deixaria o mundo decomposto
   * defasado do acervo. É seguro pelo custo porque `paises` vem do servidor como
   * prop deste componente — identidade estável enquanto ele vive —, então isto
   * continua rodando uma vez e não a cada render.
   */
  const preparado = useMemo(
    () => prepararMundo(mundo, paises),
    [mundo, paises]
  );

  const { curados, fundo, disputados } = useMemo(
    () => separarPaises(preparado, acesos, disputasAtivas),
    [preparado, acesos, disputasAtivas]
  );

  /** Países cujo território abrigava mais de um Estado nesta data. */
  const divididos = useMemo(
    () =>
      paises
        .filter((p) => {
          const periodo = periodoVigente(p, tempo);
          return periodo !== null && estaDividido(periodo);
        })
        .map((p) => p.iso),
    [paises, tempo]
  );

  const rotas = useMemo(
    () =>
      VIAGENS_NO_MAPA
        ? viagens
            .map((v) => rotaAte(v, dataAtual))
            .filter((r): r is RotaFeature => r !== null)
        : [],
    [viagens, dataAtual]
  );

  /**
   * A fatia de fronteiras da data atual.
   *
   * Buscada no cliente, uma por vez, e trocada só quando o ano cruza para
   * outra fatia — arrastar a barra dentro do mesmo intervalo não gera
   * requisição. `fatiaPara` já é a fatia ANTERIOR ou igual à data, então o
   * mapa nunca adianta um arranjo territorial.
   */
  const fatiaAtual = useMemo(() => fatiaPara(tempo), [tempo]);
  const [fatia, setFatia] = useState<Fatia | undefined>(undefined);

  useEffect(() => {
    let vigente = true;
    carregarFatia(fatiaAtual)
      .then((f) => {
        // Descarta resposta de uma fatia que já não é a pedida: arrastar a
        // barra rápido dispara várias buscas e elas não voltam em ordem.
        if (vigente) setFatia(f);
      })
      .catch(() => {
        // Fatia que não carrega não pode apagar o globo. Sem ela, o
        // `GlobeCanvas` cai para os países de hoje.
        if (vigente) setFatia(undefined);
      });
    return () => {
      vigente = false;
    };
  }, [fatiaAtual]);

  /*
   * A defasagem sai da biblioteca e não de um cálculo local. Ela já estava
   * duplicada aqui como `Math.max(0, Math.round(...))`, e duas cópias da mesma
   * regra é como uma delas começa a divergir.
   */
  const credito = atribuicaoDaFatia(fatiaAtual);

  const defasagem = defasagemDaFatia(tempo);
  const faixa = faixaDeDefasagem(defasagem);
  const seguinte = useMemo(() => proximaFatia(tempo), [tempo]);

  /**
   * Ilhas que já eram conhecidas nesta data, com a soberania resolvida.
   *
   * `conhecidaEm` é o filtro que importa: antes de 1504 Fernando de Noronha
   * não aparece, porque marcá-la no mapa de 1400 afirmaria que alguém sabia
   * dela. Ilha conhecida e sem dono aparece — é o caso de Tristão da Cunha
   * por três séculos —, e o marcador sai tracejado para dizer isso.
   */
  const ilhasMarcadas = useMemo<IlhaMarcada[]>(
    () =>
      ilhas
        .filter((i) => conhecidaEm(i, tempo))
        .map((i) => {
          const s = soberaniaEm(i, tempo);
          return {
            id: i.id,
            nome: i.nome,
            ponto: i.ponto,
            poder: s?.poder ?? null,
            /* Soberania é o caso comum e não vira etiqueta. */
            vinculo:
              s && s.vinculo !== "soberania" ? ROTULO_VINCULO[s.vinculo] : null,
            disputada: i.disputada,
          };
        }),
    [ilhas, tempo]
  );

  /*
   * A nação não tem filtro de tempo, ao contrário da ilha.
   *
   * `conhecidaEm` existe porque marcar Fernando de Noronha em 1400 afirmaria
   * que alguém sabia dela. Aqui a pergunta não se põe do mesmo jeito: o ponto
   * marca uma nação que existe hoje, e a data em que ela passou a ser
   * reconhecida está na página, com o instrumento. Piscar o marcador por ano
   * exigiria uma resposta que o atlas não tem — "desde quando a Escócia é uma
   * nação" não tem data, e inventar uma seria pior que não marcar.
   */
  const nacoesMarcadas = useMemo<NacaoMarcada[]>(
    () =>
      nacoes.map((n) => ({
        id: n.id,
        nome: n.nome,
        ponto: n.ponto,
        outroNome: n.outrosNomes[0] ?? null,
      })),
    [nacoes]
  );

  /**
   * Quem estava sob o ponteiro, na camada de fundo.
   *
   * Guardado como índice e não como feição: o estado é comparável por valor,
   * então mover o mouse dentro do mesmo país não gera render novo. Com a
   * feição inteira no estado, cada pixel percorrido invalidava a árvore.
   */
  const [sob, setSob] = useState<number | null>(null);

  const seletor = useMemo(
    () =>
      fatia
        ? criarSeletor({
            fatia: fatia.feicoes,
            largura: LARGURA,
            altura: ALTURA,
            alpha,
            rotacao: rotacaoEfetiva,
            zoom: zoomEfetivo,
            deslocamento: deslocamentoEfetivo,
          })
        : null,
    [fatia, alpha, rotacaoEfetiva, zoomEfetivo, deslocamentoEfetivo, LARGURA, ALTURA]
  );

  const feicaoSob = sob !== null && fatia ? (fatia.feicoes[sob] ?? null) : null;

  /**
   * Eventos próximos ao instante atual.
   *
   * A janela NÃO acompanha o tamanho do domínio. Ela já acompanhou, e o
   * resultado foi que, com a barra cobrindo 3.600 anos, meio século entrava
   * como "agora": parar em 1890 listava Pearl Harbor e as bombas de
   * Hiroshima e Nagasaki como se fossem daquele momento. Meia década para
   * cada lado é o que ainda se lê como contemporâneo.
   *
   * Numa viagem o domínio tem meses, e aí a proporção volta a fazer sentido.
   */
  const eventosVisiveis = useMemo(() => {
    const amplitude = dominio[1] - dominio[0];
    const janela = amplitude > 50 ? 5 : Math.max(amplitude / 8, 0.05);
    return eventosEm(eventos, tempo, janela);
  }, [eventos, tempo, dominio]);

  /*
   * O foco só vale enquanto o evento está na janela: andar a barra para longe
   * apaga os arcos sem apagar a escolha, que volta se a data voltar.
   */
  const focoVisivel = eventoFoco && eventosVisiveis.some((e) => e.id === eventoFoco) ? eventoFoco : null;
  const eventoEmFoco = focoVisivel ? eventosVisiveis.find((e) => e.id === focoVisivel) : undefined;

  /* O período do dossiê onde o evento em foco é contado, para o cartão levar até ele. */
  const dossieDoFoco = useMemo(() => {
    if (!eventoEmFoco) return null;
    const t = anoFracionarioDe(eventoEmFoco.data);
    for (const iso of eventoEmFoco.paises) {
      const pais = paises.find((p) => p.iso === iso);
      const per = pais && periodoVigente(pais, t);
      if (per) return `/pais/${iso}/${per.id}#${eventoEmFoco.id}`;
    }
    return null;
  }, [eventoEmFoco, paises]);

  /* Os nove mais perto do instante da barra; o resto da janela abre a pedido. */
  const [todosOsEventos, setTodosOsEventos] = useState(false);
  const maisProximos = useMemo(
    () =>
      new Set(
        [...eventosVisiveis]
          .sort((a, b) => Math.abs(anoFracionarioDe(a.data) - tempo) - Math.abs(anoFracionarioDe(b.data) - tempo))
          .slice(0, 9)
          .map((e) => e.id)
      ),
    [eventosVisiveis, tempo]
  );
  const conexoesDoFoco = useMemo(() => {
    if (!focoVisivel) return null;
    const porId = new Map(eventos.map((e) => [e.id, e]));
    const arcos = conexoes
      .filter((c) => c.tipo !== "parte-de" && (c.de === focoVisivel || c.para === focoVisivel))
      .flatMap((c) => {
        const de = porId.get(c.de);
        const para = porId.get(c.para);
        return de && para ? [{ de, para, tipo: c.tipo as Exclude<Conexao["tipo"], "parte-de"> }] : [];
      });
    // O mapa não tem episódios: a lista sai só com as conexões entre eventos.
    const acervo = { eventos, episodios: [], paises, conexoes } as unknown as Acervo;
    return { arcos, ...conexoesDoEvento(acervo, focoVisivel) };
  }, [focoVisivel, eventos, paises, conexoes]);
  const fontesPorId = useMemo(() => new Map(fontes.map((f) => [f.id, f])), [fontes]);
  /** Quem clicou na lista, lá embaixo, precisa ver o painel abrir aqui em cima. */
  const painelConexoes = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focoVisivel) painelConexoes.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focoVisivel]);

  /**
   * Marcas da barra. Os eventos entram porque a janela é estreita: com 3.600
   * anos numa barra de 900px, cada pixel vale quatro anos e meia década é
   * menos de dois pixels. Sem um alvo visível, o evento existiria sem ser
   * alcançável pelo arrasto.
   */
  const marcas = useMemo(() => {
    const v = viagens.find((x) => x.id === viagemFoco);
    const base = v
      ? v.paradas.map((p) => ({
          pos: anoFracionarioDe(p.data),
          rotulo: `${p.local} · ${rotuloDeData(p.data)}`,
          tipo: "periodo" as const,
        }))
      : paises.flatMap((p) =>
          p.periodos.map((per) => ({
            pos: anoFracionarioDe(per.inicio),
            rotulo: `${p.nome} · ${per.rotulo}`,
            tipo: "periodo" as const,
          }))
        );

    const deEventos = eventos.map((ev) => ({
      pos: anoFracionarioDe(ev.data),
      rotulo: `${ev.titulo} · ${rotuloDeData(ev.data)}`,
      tipo: "evento" as const,
    }));

    // Marca fora do domínio seria posicionada fora da barra.
    return [...base, ...deEventos].filter(
      (m) => m.pos >= dominio[0] && m.pos <= dominio[1]
    );
  }, [viagens, viagemFoco, paises, eventos, dominio]);

  const viagemSelecionada = useMemo(
    () => viagens.find((v) => v.id === viagemFoco) ?? null,
    [viagens, viagemFoco]
  );

  const fontesDaViagem = useMemo(
    () =>
      viagemSelecionada
        ? fontes.filter((f) => viagemSelecionada.fontes.includes(f.id))
        : [],
    [fontes, viagemSelecionada]
  );

  const paisSelecionado = useMemo(
    () => paises.find((p) => p.iso === selecionado) ?? null,
    [paises, selecionado]
  );
  const periodoDoSelecionado = paisSelecionado
    ? periodoVigente(paisSelecionado, tempo)
    : null;

  const arrastando = useRef(false);
  const ultimo = useRef<[number, number]>([0, 0]);
  /*
   * A vista vive também em refs. Pinça e trackpad mandam vários eventos entre
   * dois renders; lendo o estado, cada um partiria do mesmo zoom velho e os
   * passos se perderiam (ou, somados depois, dariam salto). A ref é atualizada
   * na hora, o estado só segue para desenhar.
   */
  const vista = useRef({ zoom: 1, deslocamento: [0, 0] as [number, number] });

  const tween = useRef({ v: 0 });
  const animacao = useRef<gsap.core.Tween | null>(null);
  useEffect(() => () => void animacao.current?.kill(), []);

  /**
   * Troca de modo: o estado muda na hora, o achatado é que é animado.
   *
   * O desenrolar é a assinatura visual do projeto e fica. Mas o MODO não espera
   * a animação: quem clicou em "Mapa" já está no mapa para todo efeito — arrasto
   * desligado, vista aprumada —, e o `alpha` só leva 1,2 s para chegar lá. Isso
   * também é o que torna a troca verificável sem depender do tween, que roda em
   * `requestAnimationFrame` e fica parado quando a aba não está visível.
   */
  const trocarModo = useCallback(
    (destino: Modo) => {
      if (destino === modo) return;
      /* A animação é disparada AQUI e não dentro do atualizador de estado: o
         React pode chamar o atualizador duas vezes, e efeito colateral lá
         dentro criaria dois tweens. */
      animacao.current?.kill();
      animacao.current = gsap.to(tween.current, {
        v: destino === "mapa" ? 1 : 0,
        duration: 1.2,
        ease: "power2.inOut",
        onUpdate: () => setAlpha(tween.current.v),
      });
      setModo(destino);
      if (destino === "mapa" && LARGURA < LARGURA_CELULAR) {
        const z = zoomQuePreenche(LARGURA, ALTURA);
        vista.current = { zoom: z, deslocamento: [0, 0] };
        setZoom(z);
        setDeslocamento([0, 0]);
      }
    },
    [modo, LARGURA, ALTURA]
  );

  /**
   * Aproxima ou afasta, mantendo fixo o ponto sob o cursor.
   *
   * A conta é a de sempre em mapa que amplia: se o ponto `p` tem de continuar
   * onde está, o deslocamento tem de absorver a diferença de escala, daí o fator
   * `(1 - novo/velho)`. Sem isso, aproximar puxaria a vista para o centro e o
   * lugar que se queria ver escaparia da tela — que é o defeito que faz zoom de
   * mapa parecer quebrado.
   *
   * Sem `ponto`, amplia pelo centro: é o caso dos botões, que não têm cursor.
   */
  /* Extensão por unidade de zoom: no mapa ela cresce linear com o zoom. */
  const extensaoPorZoom = useRef(extensao);
  useEffect(() => {
    extensaoPorZoom.current = {
      meiaLargura: extensao.meiaLargura / zoomEfetivo,
      meiaAltura: extensao.meiaAltura / zoomEfetivo,
    };
  }, [extensao, zoomEfetivo]);

  const definirVista = useCallback(
    (z: number, d: [number, number]) => {
      const e = extensaoPorZoom.current;
      const limitado = limitarDeslocamento(d, LARGURA, ALTURA, {
        meiaLargura: e.meiaLargura * z,
        meiaAltura: e.meiaAltura * z,
      });
      vista.current = { zoom: z, deslocamento: limitado };
      setZoom(z);
      setDeslocamento(limitado);
    },
    [LARGURA, ALTURA]
  );

  const aplicarZoom = useCallback(
    (fator: number, ponto?: [number, number]) => {
      const { zoom: velho, deslocamento: d } = vista.current;
      const novo = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, velho * fator));
      if (novo === velho) return;
      const razao = novo / velho;
      const cx = LARGURA / 2;
      const cy = ALTURA / 2;
      const [px, py] = ponto ?? [cx, cy];
      definirVista(novo, [
        d[0] + (px - cx - d[0]) * (1 - razao),
        d[1] + (py - cy - d[1]) * (1 - razao),
      ]);
    },
    [LARGURA, ALTURA, definirVista]
  );

  /* "Mundo inteiro": no celular é a faixa de cima a baixo, que é onde o mapa abre. */
  /*
   * Nomes conforme o zoom, como no Google Maps: nenhum com o mundo inteiro à
   * vista — o mapa fica só cor e relevo —, aparecendo entre 1,15× e 1,7× da
   * vista inicial (que no celular já abre ampliada), e daí em diante em ordem
   * de tamanho (`lib/geo/rotulos.ts`).
   */
  const zoomDeAbertura = LARGURA < LARGURA_CELULAR ? zoomQuePreenche(LARGURA, ALTURA) : 1;
  const revelacaoDosNomes = rampa(zoom / zoomDeAbertura, 1.15, 1.7);

  const reenquadrar = useCallback(() => {
    definirVista(LARGURA < LARGURA_CELULAR ? zoomQuePreenche(LARGURA, ALTURA) : 1, [0, 0]);
  }, [definirVista, LARGURA, ALTURA]);


  useEffect(() => {
    const aoMudar = () => setTelaCheia(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  const alternarTelaCheia = useCallback(() => {
    const el = raiz.current;
    if (!el) return;
    /*
     * A promessa é rejeitada quando o navegador recusa — falta de gesto do
     * usuário, política de permissão — e engolir o erro é o certo: tela cheia é
     * conforto, e conforto não pode derrubar o mapa.
     *
     * As DUAS chamadas são opcionais pelo mesmo motivo: a API de tela cheia pode
     * não existir. Guardar só a de entrada era assimetria, e ela mordia — quem
     * não tem `requestFullscreen` também não tem `exitFullscreen`, e a saída
     * desguardada estourava fora do fluxo do React, onde nenhum `catch` pega.
     */
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
    else void el.requestFullscreen?.().catch(() => {});
  }, []);

  /*
   * A roda entra por ouvinte nativo com `passive: false`, e não por `onWheel`:
   * o React registra `wheel` como passivo na raiz, e em ouvinte passivo o
   * `preventDefault` é ignorado — a página rolaria junto com o zoom.
   */
  const areaDoMapa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = areaDoMapa.current;
    if (!el || modo !== "mapa") return;
    /* Os eventos de um quadro se somam e são aplicados uma vez, no próximo quadro. */
    let fator = 1;
    let ponto: [number, number] = [0, 0];
    let quadro = 0;
    const aoRodar = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      fator *= fatorDaRoda(e);
      ponto = [e.clientX - r.left, e.clientY - r.top];
      if (!quadro)
        quadro = requestAnimationFrame(() => {
          quadro = 0;
          aplicarZoom(fator, ponto);
          fator = 1;
        });
    };
    el.addEventListener("wheel", aoRodar, { passive: false });
    return () => {
      el.removeEventListener("wheel", aoRodar);
      cancelAnimationFrame(quadro);
    };
  }, [modo, aplicarZoom]);

  /*
   * Arrastar significa coisas diferentes nos dois modos, e é de propósito.
   *
   * No globo, gira. No mapa, NÃO gira — girar a equirretangular levaria a emenda
   * do antimeridiano para o meio de um continente — e passa a deslocar a vista,
   * que é o que serve quando se está ampliado. Em zoom 1 o limite de
   * deslocamento é zero, então o mapa continua imóvel enquanto mostra o mundo
   * inteiro, e só ganha arrasto depois de aproximar.
   */
  /*
   * Dedos na tela, por `pointerId`. Com dois no mapa o gesto é pinça: a razão
   * entre as distâncias dos dedos amplia em torno do ponto médio, e o ponto
   * médio que anda arrasta junto — é o gesto de qualquer mapa de celular. O
   * `touch-none` da caixa tira do navegador o zoom da página, então sem isto
   * não havia zoom nenhum no celular, só os botões.
   */
  const dedos = useRef(new Map<number, [number, number]>());
  const pinca = useRef<{ dist: number; meio: [number, number] } | null>(null);
  const medirPinca = () => {
    const [a, b] = [...dedos.current.values()];
    return {
      dist: Math.hypot(a[0] - b[0], a[1] - b[1]),
      meio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as [number, number],
    };
  };

  const aoPressionar = useCallback((e: React.PointerEvent) => {
    arrastando.current = true;
    ultimo.current = [e.clientX, e.clientY];
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dedos.current.set(e.pointerId, [e.clientX, e.clientY]);
    pinca.current = dedos.current.size === 2 ? medirPinca() : null;
  }, []);

  const aoMover = useCallback(
    (e: React.PointerEvent) => {
      if (!arrastando.current) return;
      if (dedos.current.has(e.pointerId)) dedos.current.set(e.pointerId, [e.clientX, e.clientY]);

      if (modo === "mapa" && pinca.current && dedos.current.size === 2) {
        const agora = medirPinca();
        const r = e.currentTarget.getBoundingClientRect();
        const { meio: antes, dist } = pinca.current;
        const d = vista.current.deslocamento;
        definirVista(vista.current.zoom, [d[0] + agora.meio[0] - antes[0], d[1] + agora.meio[1] - antes[1]]);
        if (dist > 0) aplicarZoom(agora.dist / dist, [agora.meio[0] - r.left, agora.meio[1] - r.top]);
        pinca.current = agora;
        return;
      }
      /* Um dedo que sobrou de uma pinça não deve dar tranco: recomeça dali. */
      if (dedos.current.size > 1) return;

      const [px, py] = ultimo.current;
      const dx = e.clientX - px;
      const dy = e.clientY - py;
      ultimo.current = [e.clientX, e.clientY];

      if (modo === "mapa") {
        const d = vista.current.deslocamento;
        definirVista(vista.current.zoom, [d[0] + dx, d[1] + dy]);
        return;
      }
      setRotacao(([lambda, phi]) => [
        lambda + dx * 0.35,
        Math.max(-90, Math.min(90, phi - dy * 0.35)),
      ]);
    },
    [modo, aplicarZoom, definirVista]
  );

  const aoSoltar = useCallback((e?: React.PointerEvent) => {
    if (e) dedos.current.delete(e.pointerId);
    else dedos.current.clear();
    pinca.current = null;
    const resta = [...dedos.current.values()][0];
    if (resta) ultimo.current = resta;
    arrastando.current = dedos.current.size > 0;
  }, []);

  /*
   * Hover só quando não está arrastando: girar o globo com o botão apertado
   * não é consulta, e manter a etiqueta viva no meio do arrasto a fazia
   * piscar de país em país.
   */
  const aoPassar = useCallback(
    (e: React.PointerEvent) => {
      if (arrastando.current || !seletor || !fatia) {
        setSob(null);
        return;
      }
      const r = e.currentTarget.getBoundingClientRect();
      const f = seletor.em(e.clientX - r.left, e.clientY - r.top);
      setSob(f ? fatia.feicoes.indexOf(f) : null);
    },
    [seletor, fatia]
  );

  /*
   * O globo parado é 3D; a animação de desenrolar e o mapa continuam no 2D, que
   * tem os nomes e o zoom de 24×. A troca acontece quando o achatado chega a
   * zero, e o giro passa de um para o outro por `rotacao`.
   */
  const em3D = webgl && modo === "globo" && alpha === 0;

  return (
    <div
      ref={raiz}
      /*
        Em tela cheia a raiz passa a ser o documento inteiro, e sem fundo próprio
        ela herdaria o preto do navegador em volta de uma página que é
        `bg-zinc-950`. O respiro impede a barra de tempo de encostar na borda.
      */
      className={`flex w-full flex-col items-center gap-4 ${
        telaCheia ? "justify-center bg-zinc-950 p-6" : ""
      }`}
    >
      <div
        ref={areaDoMapa}
        className={`relative touch-none ${
          modo === "globo" || zoom > 1
            ? "cursor-grab active:cursor-grabbing"
            : "cursor-default"
        }`}
        style={{ width: LARGURA, height: ALTURA }}
        onPointerDown={em3D ? undefined : aoPressionar}
        onPointerMove={
          em3D
            ? undefined
            : (e) => {
                aoMover(e);
                aoPassar(e);
              }
        }
        onPointerUp={em3D ? undefined : aoSoltar}
        onPointerCancel={em3D ? undefined : aoSoltar}
        onPointerLeave={() => {
          aoSoltar();
          setSob(null);
        }}
      >
        {em3D ? (
          <Globo3D
            largura={LARGURA}
            altura={ALTURA}
            fatia={fatia}
            claro={claro}
            rotacao={rotacao}
            onGirar={setRotacao}
            mundo={mundo}
            selecionado={clicado}
            onClicar={clicarNoGlobo}
            onAbrir={abrirNoGlobo}
            onSob={setSob}
            eventos={eventosVisiveis}
            eventoFoco={focoVisivel}
            onFocarEvento={focarEvento}
            arcos={conexoesDoFoco?.arcos}
            estilo={estilo}
          />
        ) : (
        <GlobeCanvas
          claro={claro}
          fundo={fundo}
          fatia={fatia}
          largura={LARGURA}
          altura={ALTURA}
          alpha={alpha}
          rotacao={rotacaoEfetiva}
          zoom={zoomEfetivo}
          deslocamento={deslocamentoEfetivo}
          estilo={estilo}
        />
        )}
        {/*
          Etiqueta do que está sob o ponteiro, fixa num canto e não seguindo o
          cursor. Seguir exigiria guardar a posição em estado a cada pixel, e
          o motivo de `sob` ser índice em vez de feição foi justamente não
          renderizar de novo dentro do mesmo país. Canto fixo mantém isso.

          `s` é o `SUBJECTO` da fonte: a quem aquele território respondia. É a
          resposta para "de quem era isto", e vem do dado, não de inferência
          nossa — quando a fonte não diz, a linha não aparece.
        */}
        {feicaoSob && (
          <div className="pointer-events-none absolute left-3 top-3 max-w-[15rem] rounded border border-zinc-700 bg-zinc-950/85 px-2 py-1.5">
            {/*
              A amostra da cor liga a etiqueta ao mapa. Com 24 cores para
              centenas de entidades, ela é o que permite achar a olho as outras
              partes da mesma entidade — exclave, colônia, ilha — em vez de
              passar o ponteiro por cada mancha para descobrir de quem é.
            */}
            <p className="flex items-center gap-1.5 font-mono text-xs text-zinc-200">
              <span
                aria-hidden
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-zinc-700"
                style={{
                  background: corNoTema(temaVisual, (() => {
                    const n = feicaoSob.properties?.n;
                    const b = n && !feicaoSob.properties?.ss ? fatia?.cores.get(n) : undefined;
                    return b !== undefined && b < BALDES ? b : undefined;
                  })()),
                }}
              />
              {rotuloDaFatia(feicaoSob) ?? "sem atribuição na fonte"}
            </p>
            {feicaoSob.properties?.s && (
              <p className="mt-0.5 text-[10px] text-amber-300/80">
                sob domínio de {feicaoSob.properties.s}
              </p>
            )}
            <p className="mt-0.5 text-[10px] text-zinc-500">
              {rotuloDeAnoHistorico(fatiaAtual.ano)}
              {precisaoBaixa(feicaoSob) && " · fronteira conjectural"}
            </p>
          </div>
        )}

        {!em3D && (
        <GeoOverlay
          curados={curados}
          rotas={rotas}
          eventos={eventosVisiveis}
          largura={LARGURA}
          altura={ALTURA}
          alpha={alpha}
          rotacao={rotacaoEfetiva}
          ano={tempo}
          zoom={zoomEfetivo}
          deslocamento={deslocamentoEfetivo}
          selecionado={selecionado}
          onSelecionar={setSelecionado}
          tintaContorno={temaVisual ? { normal: temaVisual.contornoDossie, ativo: temaVisual.contornoAtivo } : undefined}
          onAbrir={abrirDossie}
          divididos={divididos}
          disputados={disputados}
          disputasMarcadas={disputasMarcadas}
          ilhas={ilhasMarcadas}
          nacoes={nacoesMarcadas}
          eventoFoco={focoVisivel}
          onFocarEvento={focarEvento}
          arcos={conexoesDoFoco?.arcos}
        />
        )}

        {/*
          Os nomes vêm DEPOIS do overlay, e é o que os torna legíveis nos países
          que têm dossiê: eles são pintados com ciano a 55% de opacidade, e um
          rótulo desenhado por baixo saía lavado.
        */}
        {!em3D && (
        <RotulosCanvas
          claro={claro}
          fatia={fatia}
          largura={LARGURA}
          altura={ALTURA}
          alpha={alpha}
          rotacao={rotacaoEfetiva}
          zoom={zoomEfetivo}
          deslocamento={deslocamentoEfetivo}
          revelacao={revelacaoDosNomes}
        />
        )}

        {!telaCheia && (paisSelecionado || clicado) && (
          <CartaoDoPais
            pais={paisSelecionado}
            nomeSemDossie={clicado?.properties?.name ?? null}
            periodo={periodoDoSelecionado}
            entidade={entidadeClicada}
            ano={rotuloDeAnoHistorico(Math.floor(tempo))}
            onFechar={fecharCartao}
          />
        )}
      </div>

      <TimeScrubber
        largura={LARGURA}
        valor={tempo}
        dominio={dominio}
        onChange={setTempo}
        marcas={marcas}
      />

      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        {VIAGENS_NO_MAPA &&
          viagens.map((v) => (
          <button
            key={v.id}
            onClick={() => focarViagem(viagemFoco === v.id ? null : v.id)}
            className={`rounded border px-2 py-1 transition-colors ${
              viagemFoco === v.id
                ? "border-amber-500 text-amber-400"
                : "border-zinc-600 text-zinc-400 hover:bg-zinc-800"
            }`}
          >
            {v.titulo}
          </button>
        ))}
        {/*
          Dois estados nomeados, e não um botão cujo rótulo depende de onde a
          animação está. "Desenrolar" descrevia o gesto; o leitor precisa saber
          em que modo ESTÁ, e poder escolher — o globo para olhar, o mapa para
          estudar.
        */}
        <div
          role="group"
          aria-label="Modo de visualização"
          className="flex overflow-hidden rounded border border-zinc-600"
        >
          {(["globo", "mapa"] as const).map((m) => (
            <button
              key={m}
              onClick={() => trocarModo(m)}
              aria-pressed={modo === m}
              className={`px-2 py-1 transition-colors ${
                modo === m
                  ? "bg-zinc-700 text-zinc-100"
                  : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              {m === "globo" ? "Globo" : "Mapa"}
            </button>
          ))}
        </div>

        {/*
          Zoom só no mapa. É o que resolve o teto dos rótulos: a 900 px cabem 25
          nomes e a 1600 px cabem 58, e aproximando cabe o resto — quem se
          aproxima da Europa vê aparecer Chéquia e Bélgica, que no mundo inteiro
          nunca teriam espaço.
        */}
        {modo === "mapa" && (
          <div
            role="group"
            aria-label="Ampliação"
            className="flex items-center overflow-hidden rounded border border-zinc-600"
          >
            <button
              onClick={() => aplicarZoom(1 / 1.5)}
              disabled={zoom <= ZOOM_MIN}
              aria-label="Afastar"
              className="px-2 py-1 text-zinc-400 transition-colors hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-transparent"
            >
              −
            </button>
            <span className="min-w-10 border-x border-zinc-700 px-1 py-1 text-center font-mono text-[11px] text-zinc-400">
              {zoom.toFixed(1)}×
            </span>
            <button
              onClick={() => aplicarZoom(1.5)}
              disabled={zoom >= ZOOM_MAX}
              aria-label="Aproximar"
              className="px-2 py-1 text-zinc-400 transition-colors hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-transparent"
            >
              +
            </button>
            {zoom > ZOOM_MIN && (
              <button
                onClick={reenquadrar}
                className="border-l border-zinc-700 px-2 py-1 text-zinc-400 transition-colors hover:bg-zinc-800"
              >
                Mundo inteiro
              </button>
            )}
          </div>
        )}

        <button
          onClick={alternarTelaCheia}
          aria-pressed={telaCheia}
          className="rounded border border-zinc-600 px-2 py-1 text-zinc-400 transition-colors hover:bg-zinc-800"
        >
          {telaCheia ? "Sair da tela cheia" : "Tela cheia"}
        </button>
      </div>

      {/*
        Conexões do evento em foco logo abaixo dos controles, colado no mapa:
        embaixo da lista de eventos, que numa década movimentada passa de
        cinquenta linhas, o painel aparecia fora da tela de quem clicou.
      */}
      {!telaCheia && conexoesDoFoco && eventoEmFoco && (
        <section
          ref={painelConexoes}
          aria-label="Acontecimento em foco"
          className="w-full max-w-3xl scroll-mt-20 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <time className="font-mono text-xs text-amber-500">{rotuloDeData(eventoEmFoco.data)}</time>
              <h2 className="mt-1 font-serif text-2xl leading-tight text-zinc-100 [text-wrap:balance]">
                {eventoEmFoco.titulo}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setEventoFoco(null)}
              aria-label="Fechar"
              className="grid size-8 shrink-0 place-items-center rounded-full border border-zinc-800 text-lg leading-none text-zinc-500 transition hover:border-amber-500/50 hover:text-amber-500 active:scale-95"
            >
              ×
            </button>
          </div>
          <div className="mt-3 max-w-[65ch] text-sm text-zinc-400 [text-wrap:pretty]">
            <Prosa texto={eventoEmFoco.textoMdx} />
          </div>
          {conexoesDoFoco.antes.length + conexoesDoFoco.depois.length > 0 && (
            <div className="mt-6">
              <ConexoesDoEvento antes={conexoesDoFoco.antes} depois={conexoesDoFoco.depois} fontes={fontesPorId} />
            </div>
          )}
          {dossieDoFoco && (
            <Link
              href={dossieDoFoco}
              className="mt-5 inline-block rounded-full bg-amber-400 px-4 py-1.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 active:scale-[0.98]"
            >
              Ler no dossiê →
            </Link>
          )}
        </section>
      )}

      {/*
        Contexto da viagem selecionada. O traço no mapa não comporta ressalva:
        a rota do Colombo desenha um desembarque cuja ilha é disputada, e a
        linha sozinha afirmaria uma certeza que as fontes não têm.
      */}
      {!telaCheia && viagemSelecionada && (
        <article className="w-full max-w-3xl rounded-2xl border border-amber-900/40 bg-amber-950/10 p-5">
          <h2 className="text-sm font-semibold text-amber-200">
            {viagemSelecionada.titulo}
          </h2>
          <Prosa texto={viagemSelecionada.textoMdx} />

          {fontesDaViagem.length > 0 && (
            <footer className="mt-3 border-t border-amber-900/30 pt-2">
              <p className="mb-1 text-[10px] uppercase tracking-wide text-zinc-600">
                {fontesDaViagem.length === 1 ? "Fonte" : "Fontes"}
              </p>
              <ul className="space-y-1">
                {fontesDaViagem.map((f) => (
                  <li key={f.id} className="text-xs text-zinc-400">
                    {f.titulo}
                    {f.autor && <span className="text-zinc-600"> · {f.autor}</span>}
                    {f.data && (
                      <span className="text-zinc-600"> · {rotuloDeData(f.data)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </footer>
          )}
        </article>
      )}

      {/*
        Os acontecimentos perto da data, em colunas que se leem de cima para
        baixo. Era uma nuvem de texto rosa centrada, com cinquenta linhas numa
        década movimentada; agora aparecem os nove mais próximos do instante da
        barra e o resto abre a pedido. Os outros continuam no DOM (só ocultos),
        para leitor de tela e busca da página acharem todos.
      */}
      {!telaCheia && eventosVisiveis.length > 0 && (
        <section aria-label="Acontecimentos perto desta data" className="w-full max-w-5xl">
          <div className="mb-2 flex items-baseline justify-between gap-4 border-b border-zinc-800 pb-2">
            <h2 className="font-mono text-[11px] tracking-widest text-zinc-500">ACONTECIMENTOS PERTO DESTA DATA</h2>
            <span className="font-mono text-[11px] text-zinc-600">{eventosVisiveis.length}</span>
          </div>
          <ul className="gap-x-8 sm:columns-2 lg:columns-3">
            {eventosVisiveis.map((ev) => {
              const emFoco = ev.id === focoVisivel;
              return (
                <li
                  key={ev.id}
                  className={`break-inside-avoid ${!todosOsEventos && !maisProximos.has(ev.id) ? "hidden" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => focarEvento(ev.id)}
                    aria-pressed={emFoco}
                    className={`group grid w-full grid-cols-[5.75rem_1fr] gap-3 rounded-lg px-2 py-2 text-left text-sm leading-snug transition-colors hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      emFoco ? "bg-amber-500/10" : ""
                    }`}
                  >
                    <span
                      className={`pt-px font-mono text-[11px] transition-colors group-hover:text-amber-500 ${
                        emFoco ? "text-amber-500" : "text-zinc-500"
                      }`}
                    >
                      {rotuloDeData(ev.data)}
                    </span>
                    <span
                      className={`transition-colors [text-wrap:pretty] group-hover:text-zinc-100 ${
                        emFoco ? "text-zinc-100" : "text-zinc-300"
                      }`}
                    >
                      {ev.titulo}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {eventosVisiveis.length > maisProximos.size && (
            <button
              type="button"
              onClick={() => setTodosOsEventos((v) => !v)}
              className="mt-2 rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100"
            >
              {todosOsEventos ? "Mostrar só os mais próximos" : `Mostrar os ${eventosVisiveis.length}`}
            </button>
          )}
        </section>
      )}

      {!telaCheia && !paisSelecionado && !clicado && (
        <p className="text-xs text-zinc-500 [text-wrap:balance]">
          Clique num país para abrir o período desta data · duplo clique vai direto ao dossiê
        </p>
      )}

      {/*
        De que ano é a fronteira que está na tela.

        O §12 mandava avisar que as fronteiras eram as de hoje. Agora elas são
        históricas, e o aviso mudou de conteúdo mas não de razão: a fatia é a
        última ANTERIOR à data, então quase sempre há defasagem, e ela precisa
        estar escrita. Sem isso o mapa afirmaria conhecer 1491 quando está
        mostrando 1400.

        O crédito ao lado não é enfeite: a base é CC-BY-SA e a atribuição é
        condição da licença.
      */}
      <p
        className={`max-w-2xl text-center text-[10px] leading-relaxed ${
          faixa === "remota"
            ? "text-amber-400/90"
            : faixa === "distante"
              ? "text-amber-600/80"
              : "text-zinc-600"
        }`}
      >
        {/*
          Quatro tons para quatro faixas. A frase anterior dizia "17 anos atrás
          desta data" no mesmo tom em que diria "900 anos", e com vão mediano de
          70 anos entre fatias isso apresentava o dado como melhor do que é.
        */}
        {faixa === "exata" && fatiaAtual.conferidaAte && tempo >= fatiaAtual.ano + 1 ? (
          <>
            Fronteiras de{" "}
            <span className="font-mono">{rotuloDeAnoHistorico(fatiaAtual.ano)}</span>
            , sem mudança reconhecida até{" "}
            <span className="font-mono">{rotuloDaConferencia(fatiaAtual.conferidaAte)}</span>.
          </>
        ) : faixa === "exata" ? (
          <>
            Fronteiras de{" "}
            <span className="font-mono">{rotuloDeAnoHistorico(fatiaAtual.ano)}</span>
            , a base desta data.
          </>
        ) : faixa === "proxima" ? (
          <>
            Fronteiras de{" "}
            <span className="font-mono">{rotuloDeAnoHistorico(fatiaAtual.ano)}</span>
            {fatiaAtual.conferidaAte && (
              <>
                , conferidas até{" "}
                <span className="font-mono">{rotuloDaConferencia(fatiaAtual.conferidaAte)}</span>
              </>
            )}
            , {defasagem} {defasagem === 1 ? "ano" : "anos"} antes desta data.
          </>
        ) : faixa === "distante" ? (
          <>
            Atenção: fronteiras de{" "}
            <span className="font-mono">{rotuloDeAnoHistorico(fatiaAtual.ano)}</span>
            , <strong>{defasagem} anos</strong> antes desta data
            {seguinte && (
              <>
                {" "}
                — a base seguinte é{" "}
                <span className="font-mono">{rotuloDeAnoHistorico(seguinte.ano)}</span>,
                então todo esse intervalo aparece igual
              </>
            )}
            .
          </>
        ) : (
          <>
            Nesta faixa o mapa não é retrato do ano escolhido: a base é de{" "}
            <span className="font-mono">{rotuloDeAnoHistorico(fatiaAtual.ano)}</span>,{" "}
            <strong>{defasagem.toLocaleString("pt-BR")} anos</strong> antes
            {seguinte && (
              <>
                {" "}
                e a seguinte só vem em{" "}
                <span className="font-mono">{rotuloDeAnoHistorico(seguinte.ano)}</span>
              </>
            )}
            {/* Travessão e não ponto: `rotuloDeAnoHistorico` já termina em
                "a.C." nas datas antigas, e o ponto virava "1000 a.C..". */}
            {" — leia como ordem de grandeza, não como fronteira."}
          </>
        )}{" "}
        {/*
          O crédito é POR FATIA, e não um só para o mapa todo. A fatia de 2018 é
          geometria própria, do Natural Earth, e não do upstream — creditá-la a
          ele seria atribuição falsa, o oposto do que a obrigação de crédito
          existe para garantir.
        */}
        <span className="text-zinc-600">
          {fatiaAtual.local && "Geometria própria do atlas. "}
          Base cartográfica de {credito.autor} (
          {credito.url ? (
            <a
              href={credito.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-zinc-700 hover:text-zinc-400"
            >
              {credito.fonte}
            </a>
          ) : (
            credito.fonte
          )}
          ), {credito.licenca}. Traço tracejado marca fronteira que a fonte
          declara como conjectural.
        </span>
      </p>

      {/*
        As notas de leitura do mapa, dobradas. Abertas, eram três parágrafos
        cinzas competindo com a lista de eventos; o aviso de defasagem acima
        continua sempre à vista, porque muda com a data.
      */}
      {!telaCheia && (
        <details className="group/ler w-full max-w-2xl">
          <summary className="mx-auto w-fit cursor-pointer list-none rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100 [&::-webkit-details-marker]:hidden">
            Como ler este mapa
          </summary>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-zinc-500 [text-wrap:pretty]">
            {/*
              Os nomes do fundo. Sai de uma auditoria de 2026-08-19 sobre as 54
              fatias: de 64 Estados modernos de datação incontroversa, 36 aparecem
              antes de existir — a maioria não é erro, é a base reaproveitando o
              nome moderno para o predecessor. Uma tabela de existência corrigiria
              cinco casos e apagaria a Armênia antiga junto. E as 232 entidades que
              "piscam" pedem a segunda metade: lacuna de nome não é ausência de Estado.
            */}
            <p>
              Os nomes do fundo vêm da base e{" "}
              <span className="text-zinc-400">reaproveitam o nome moderno para predecessores históricos</span>
              : &ldquo;Armênia&rdquo; em 323 a.C. é o reino antigo, e &ldquo;Gana&rdquo; em 800 é o império
              medieval, que ficava longe do Gana de hoje. Na direção oposta, a base deixa de nomear
              territórios que tinham Estado — o Egito sai do mapa entre 700 a.C. e 1715 —, então{" "}
              <span className="text-zinc-400">território sem nome não quer dizer território sem Estado</span>.
            </p>
            {/*
              A limitação mais importante do mapa 2D: o país aceso usa a silhueta de
              hoje, e a camada de fundo é a que muda com a data. Esconder isso faria
              o atlas afirmar fronteiras que nunca existiram.
            */}
            <p>
              O contorno dos países <span className="text-zinc-400">acesos</span> é o
              de hoje, em todos os períodos — a geometria histórica dos dossiês ainda
              não existe, e é a camada de fundo que muda com a data. Por isso ele
              <span className="text-zinc-400"> apaga conforme a data recua</span>: em
              2018 coincide com o mapa e sai firme; em 1945 já perdeu impérios e
              colônias, e vira sussurro; antes de 1900 é só um localizador. Territórios
              ultramarinos ficam de fora do país aceso e aparecem só como terra, para
              o mapa não sugerir domínio séculos antes de ele existir.
            </p>
            {/* O cinza tem dois significados, e é preciso dizer os dois. */}
            {modo === "mapa" && (
              <p>
                Território em <span className="text-zinc-400">cinza</span> é terra sem cor
                de identidade, por um de três motivos: a fonte não atribui dono; não há
                soberano, como na Antártida, cujas reivindicações o Tratado de 1959
                suspende; ou a entidade é pequena demais para a cor dizer algo nesta
                escala — em 1650 a base divide a Austrália em 375 territórios de povos, e
                colorir cada um afirmaria 375 Estados com fronteira. Aproximar devolve a
                cor a quem ganhou espaço, e o nome aparece ao passar o mouse sempre.
              </p>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
