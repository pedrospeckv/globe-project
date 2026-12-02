"use client";

import { useMemo } from "react";
import { geoPath } from "d3-geo";
import { criarProjecao, pontoVisivel } from "@/lib/geo/projecao";
import { desenhoDaIlha, temFormaVisivel } from "@/lib/geo/ilhas";
import type { PaisCurado } from "@/lib/geo/mundo";
import type { RotaFeature } from "@/lib/geo/rota";
import type { Alpha3 } from "@/lib/geo/iso";
import type { DisputaSemRecorte, TerritorioDisputado } from "@/lib/geo/disputas";
import type { Evento } from "@/lib/conteudo/evento";
import { rotuloDeData } from "@/lib/conteudo/tempo";
import { useTextos } from "@/lib/i18n/textos";
import { TEXTOS_GEO_OVERLAY } from "./textos/GeoOverlay.textos";

/**
 * Ilha pequena com a soberania já resolvida para a data em tela.
 *
 * Resolvida FORA daqui, no `Atlas`, porque esta camada é só desenho: se ela
 * recebesse a lista de trechos e o ano, passaria a ter regra de conteúdo
 * dentro de um componente de apresentação.
 */
export interface IlhaMarcada {
  id: string;
  nome: string;
  ponto: [number, number];
  /** Quem exercia. `null` onde a fonte não atribui posse a ninguém. */
  poder: string | null;
  /**
   * A natureza do laço, já em texto. Vazio quando é soberania — o caso comum
   * não precisa de etiqueta, e escrever "(soberania)" em treze das dezessete
   * ilhas viraria ruído que esconde as quatro que importam.
   */
  vinculo: string | null;
  disputada: boolean;
}

export interface NacaoMarcada {
  id: string;
  nome: string;
  ponto: [number, number];
  /** Como a nação se chama na própria língua, para a etiqueta do marcador. */
  outroNome: string | null;
}

/**
 * O ano em que a base cartográfica moderna é exata.
 *
 * É a data da fatia local do atlas, que vem do Natural Earth 4.1.0 — a mesma
 * geometria com que os países acesos são desenhados. Ver `conteudo/fatias/`.
 */
const ANO_DA_BASE = 2018;

/**
 * Piso de nitidez do contorno atual.
 *
 * Não pode chegar a zero. O contorno é duas coisas ao mesmo tempo: referência
 * geográfica E o aviso de que aquele país tem dossiê para clicar. Apagá-lo por
 * completo em 500 d.C. resolveria a primeira e destruiria a segunda — o leitor
 * não teria como descobrir onde clicar.
 */
const PISO_DE_NITIDEZ = 0.2;

/** A cada quantos anos a nitidez cai pela metade da distância até o piso. */
const MEIA_VIDA = 60;

/**
 * Quão firme desenhar o contorno dos países com dossiê, numa data.
 *
 * O contorno é o de HOJE em todas as épocas, porque a geometria histórica dos
 * dossiês ainda não existe. Desenhado sempre com a mesma força, ele afirma o que
 * não é: numa captura de 573 d.C. com zoom, a fronteira atual da China aparecia
 * cortando o Toba Wei, e em 1945 as linhas cianas do Japão e da China liam igual
 * às fronteiras da época. Quem estuda não tem como distinguir "fronteira daquele
 * ano" de "referência de hoje" se as duas têm o mesmo peso.
 *
 * A queda é por meia-vida e não linear porque a perda de validade também é: a
 * fronteira de 2010 é quase a de hoje, a de 1990 já perdeu a URSS, e antes de 1900
 * o mapa é colonial e o contorno atual vira apenas um localizador. Nos anos que o
 * Pedro olhou: 2027 dá 1,00, 1945 dá 0,54, 573 dá 0,20 — o piso.
 */
export function nitidezDoContornoAtual(ano: number): number {
  const anos = Math.max(0, ANO_DA_BASE - ano);
  const restante = Math.pow(2, -anos / MEIA_VIDA);
  return PISO_DE_NITIDEZ + (1 - PISO_DE_NITIDEZ) * restante;
}

interface Props {
  curados: PaisCurado[];
  rotas: RotaFeature[];
  /** Eventos próximos ao instante atual. */
  eventos?: Evento[];
  largura: number;
  altura: number;
  alpha: number;
  rotacao: [number, number];
  /** Ano fracionário na tela, para graduar a nitidez do contorno atual. */
  ano: number;
  /** Ampliação e deslocamento da vista. Ver `OpcoesProjecao`. */
  zoom?: number;
  deslocamento?: [number, number];
  selecionado: Alpha3 | null;
  onSelecionar: (a: Alpha3) => void;
  /**
   * Duplo clique: entrar no dossiê do país.
   *
   * Fica separado de `onSelecionar` porque as duas ações têm custo diferente.
   * Selecionar é reversível e barato — acende o país, escreve o período e o
   * regime na linha de baixo, e desfaz-se clicando em outro. Entrar troca de
   * página e abandona a data que a pessoa levou tempo escolhendo na barra.
   *
   * Fazer o clique simples navegar deixaria o mapa impossível de explorar:
   * cada tentativa de ler o que um país era em 1650 tiraria o leitor do mapa.
   * O duplo clique é o gesto que já significa "abrir" em toda interface de
   * arquivo, e não colide com o arrasto, que usa eventos de ponteiro.
   *
   * Opcional para não quebrar quem monta o overlay só para ler.
   */
  onAbrir?: (a: Alpha3) => void;
  /** Cor do contorno do país com dossiê, por estilo (protótipo). Sem ela, o ciano de sempre. */
  tintaContorno?: { normal: string; ativo: string };
  /** Países cujo território abrigava mais de um Estado nesta data. */
  divididos?: readonly Alpha3[];
  /** Territórios de soberania disputada, marcados por polígono e não por país. */
  disputados?: readonly TerritorioDisputado[];
  /**
   * Disputas que a base cartográfica não separa em polígono. Viram alfinete,
   * não área — ver a nota em lib/geo/disputas.ts sobre a Caxemira.
   */
  disputasMarcadas?: readonly DisputaSemRecorte[];
  /**
   * Ilhas que a base cartográfica não desenha — ver `lib/conteudo/ilha.ts`.
   * Entram como marcador e não como polígono: Fernando de Noronha tem 18 km²,
   * e nesta escala um polígono fiel seria invisível e um visível seria falso.
   */
  ilhas?: readonly IlhaMarcada[];
  /**
   * Nações sem contorno próprio na base — ver `lib/conteudo/nacao.ts`.
   *
   * Marcador, e por um motivo diferente do das ilhas: ali a forma existe e é
   * pequena demais para caber; aqui a forma NÃO EXISTE na base, que desenha o
   * Reino Unido como feição única. Traçar a linha à mão seria inventá-la, e é
   * por isso que este marcador não ganha polígono com o zoom como o da ilha.
   */
  nacoes?: readonly NacaoMarcada[];
  /** Evento cujas conexões estão desenhadas; o marcador dele fica aceso. */
  eventoFoco?: string | null;
  onFocarEvento?: (id: string) => void;
  /**
   * Arcos do evento em foco, já resolvidos no `Atlas`. Arco de grande círculo
   * pelo `geoPath`, que corta o lado oculto do globo como corta os países.
   */
  arcos?: readonly ArcoDeConexao[];
}

export interface ArcoDeConexao {
  de: Evento;
  para: Evento;
  tipo: "levou-a" | "deslocou-para" | "inspirou";
}

/** Traço por tipo: a causa é linha cheia; o que viaja e o que se copia, não. */
const TRACO_DO_ARCO = { "levou-a": undefined, "deslocou-para": "1 4", inspirou: "6 4" } as const;

/**
 * Camada interativa. Poucos elementos, então SVG compensa: clique e hover
 * saem de graça pelo DOM, e as rotas viram <path> reais — que é o que o
 * DrawSVG do GSAP precisa para desenhá-las progressivamente no plano 3.
 *
 * Usa a MESMA projeção do canvas, então as camadas não podem dessincronizar.
 */
export function GeoOverlay({
  curados,
  rotas,
  eventos = [],
  largura,
  altura,
  alpha,
  rotacao,
  ano,
  zoom,
  deslocamento,
  selecionado,
  onSelecionar,
  onAbrir,
  tintaContorno,
  divididos = [],
  disputados = [],
  disputasMarcadas = [],
  ilhas = [],
  nacoes = [],
  eventoFoco = null,
  onFocarEvento,
  arcos = [],
}: Props) {
  const t = useTextos(TEXTOS_GEO_OVERLAY);
  const projecao = useMemo(
    () => criarProjecao({ largura, altura, alpha, rotacao, zoom, deslocamento }),
    [largura, altura, alpha, rotacao, zoom, deslocamento]
  );
  const path = useMemo(() => geoPath(projecao), [projecao]);
  const nitidez = nitidezDoContornoAtual(ano);

  const dividido = useMemo(() => new Set<string>(divididos), [divididos]);

  /*
   * Os contornos são caros e mudam por dois motivos só: a projeção girou ou
   * a lista de países mudou. Gerá-los dentro do JSX refazia os nove a cada
   * render, inclusive quando só o ano tinha avançado sem acender ou apagar
   * ninguém.
   */
  const caminhosDePais = useMemo(
    () =>
      curados
        .map(({ alpha3, feature }) => ({ alpha3, d: path(feature) }))
        .filter((c): c is { alpha3: Alpha3; d: string } => c.d !== null),
    [curados, path]
  );

  const caminhosDisputados = useMemo(
    () =>
      disputados
        .map(({ alpha3, feature, disputa }) => ({ alpha3, disputa, d: path(feature) }))
        .filter((c): c is typeof c & { d: string } => c.d !== null),
    [disputados, path]
  );

  return (
    <svg width={largura} height={altura} className="pointer-events-none absolute inset-0">
      <defs>
        {/*
          Hachura para território que abrigava mais de um Estado. Ela admite a
          limitação em vez de escondê-la: o atlas não tem a geometria da
          fronteira interna e não vai inventar uma.
        */}
        <pattern
          id="hachura-dividido"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="7" height="7" fill="#0ea5e9" fillOpacity="0.28" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#7dd3fc" strokeWidth="2.2" />
        </pattern>

        {/*
          Disputa de soberania usa hachura própria, em âmbar. Compartilhar a
          hachura azul com o território dividido faria o mapa dizer que são a
          mesma coisa, e não são: uma é país partido em dois Estados, a outra
          é um pedaço cuja soberania está em contestação aberta.
        */}
        <pattern
          id="hachura-disputado"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="7" height="7" fill="#f59e0b" fillOpacity="0.18" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#fbbf24" strokeWidth="2" />
        </pattern>
      </defs>

      {/*
        Cada camada se identifica pelo nome. Antes elas eram alcançadas pela
        posição, e inserir uma no meio quebrava tudo que dependia da ordem.
      */}
      <g data-camada="paises">
        {caminhosDePais.map(({ alpha3, d }) => {
          const ativo = selecionado === alpha3;
          const partido = dividido.has(alpha3);
          return (
            /*
              Contorno, e não mancha.
              
              O preenchimento a 55% cobria o território da época: em 573, com o
              zoom em 6×, a China de hoje aparecia pintada por cima do Toba Wei e
              do Império Jin, afirmando uma fronteira que não existia. O contorno
              da fronteira atual é REFERÊNCIA — é o que a legenda sempre disse —,
              e referência não pode apagar o que está sendo referido.
              
              Só o país selecionado ganha mancha, porque aí a afirmação é outra:
              "este é o dossiê aberto", e não "este era o território".
            */
            <path
              key={alpha3}
              d={d}
              fill={partido ? "url(#hachura-dividido)" : (tintaContorno?.ativo ?? "#0ea5e9")}
              fillOpacity={partido ? 1 : ativo ? (tintaContorno ? 0.22 : 0.35) : 0}
              stroke={ativo ? (tintaContorno?.ativo ?? "#7dd3fc") : (tintaContorno?.normal ?? "#38bdf8")}
              /*
                O selecionado fica firme em qualquer data: ali a afirmação deixa de
                ser "esta era a fronteira" e passa a ser "este é o dossiê aberto".
              */
              strokeOpacity={ativo ? 1 : nitidez}
              strokeWidth={ativo ? 1.75 : 1}
              strokeDasharray={partido ? "4 2" : undefined}
              /*
                `all` e não o padrão `visiblePainted`: com o preenchimento
                transparente, o padrão poderia deixar de acertar o interior, e o
                país viraria clicável só na linha da fronteira.
              */
              style={{ pointerEvents: "all" }}
              className="cursor-pointer transition-[fill-opacity] duration-200"
              onClick={() => onSelecionar(alpha3)}
              onDoubleClick={() => onAbrir?.(alpha3)}
            >
              <title>
                {partido ? t("territorioDividido", { sigla: alpha3 }) : alpha3}
              </title>
            </path>
          );
        })}
      </g>

      {/*
        Território disputado. Fica entre os países e as rotas: por cima do
        país a que a base o atribui, e clicável pelo mesmo país — a disputa
        é sobre a soberania, não sobre a existência do dossiê.
      */}
      <g data-camada="disputados">
        {caminhosDisputados.map(({ alpha3, disputa, d }) => {
          return (
            <path
              key={disputa.id}
              d={d}
              fill="url(#hachura-disputado)"
              stroke="#fbbf24"
              strokeWidth={1}
              strokeDasharray="3 2"
              className="pointer-events-auto cursor-pointer"
              onClick={() => onSelecionar(alpha3)}
              onDoubleClick={() => onAbrir?.(alpha3)}
            >
              <title>{t("soberaniaDisputada", { nome: disputa.nome })}</title>
            </path>
          );
        })}
      </g>

      {/*
        Disputa que a base não recorta. Vira alfinete em vez de área porque
        o polígono não existe na base e desenhá-lo à mão seria traçar a
        fronteira que está em litígio. Usa o âmbar da disputa, e não o rosa
        do evento: é estado permanente, não acontecimento datado.
      */}
      <g data-camada="disputas-marcadas">
        {disputasMarcadas.map((d) => {
          if (!pontoVisivel(d.centro, { alpha, rotacao })) return null;
          const p = projecao(d.centro);
          if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
          // Mesmo arredondamento dos eventos, pelo mesmo motivo de hidratação.
          const x = p[0].toFixed(3);
          const y = p[1].toFixed(3);
          return (
            <g key={d.id} transform={`translate(${x},${y})`}>
              <circle r={9} fill="#f59e0b" fillOpacity={0.15} />
              <path
                d="M 0 -6 L 6 0 L 0 6 L -6 0 Z"
                fill="none"
                stroke="#fbbf24"
                strokeWidth={1.4}
                strokeDasharray="3 2"
              >
                <title>{t("soberaniaDisputadaSemGeometria", { nome: d.nome })}</title>
              </path>
            </g>
          );
        })}
      </g>

      <g data-camada="ilhas">
        {ilhas.map((i) => {
          if (!pontoVisivel(i.ponto, { alpha, rotacao })) return null;
          const p = projecao(i.ponto);
          if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
          const x = p[0].toFixed(3);
          const y = p[1].toFixed(3);

          /*
           * Forma quando há forma para ver; marcador quando não há.
           *
           * A ilha foi registrada como ponto porque num mapa-múndi é isso que ela
           * é — Fernando de Noronha ocupa 0,009 px² a 1.472 px de largura. Com o
           * zoom até 24× a premissa mudou para dez das dezessete, e aí o ponto
           * virava omissão: era a "bola azul" em vez da ilha.
           *
           * Só no mapa plano. A área é calculada por aritmética sobre a área em
           * graus² gravada na geração, e essa conta só vale na equirretangular; no
           * globo o marcador continua, que é onde ele sempre foi o certo.
           */
          const desenho = desenhoDaIlha(i.id);
          const comForma =
            alpha >= 0.999 && temFormaVisivel(desenho, projecao.scale());

          /*
           * Ilha disputada herda o losango tracejado das disputas sem
           * polígono, porque é a mesma afirmação: existe soberania contestada
           * aqui. Usar marca diferente para a mesma coisa faria o leitor
           * procurar uma distinção que não existe.
           */
          /*
           * Na disputada, quem administra continua na etiqueta. Dizer só
           * "disputada" esconderia que o Reino Unido administra as Malvinas
           * desde 1833, e omitir o fato para parecer neutro é escolher um
           * lado por outro caminho. Quem exerce e quem reivindica são coisas
           * diferentes, e as duas cabem numa linha.
           */
          /*
           * O vínculo entra entre parênteses e só quando não é soberania.
           * É a diferença entre ocupar e possuir: em 1943 quem mandava em Guam
           * era o Japão e quem detinha título era Washington, e a etiqueta
           * precisa dizer "ocupação militar" para não afirmar a segunda coisa.
           */
          const quem = i.poder
            ? i.vinculo
              ? t("poderComVinculo", { poder: i.poder, vinculo: i.vinculo })
              : i.poder
            : t("semSoberania");

          const rotulo = i.disputada
            ? i.poder
              ? t("ilhaDisputadaAdministrada", { nome: i.nome, poder: i.poder })
              : t("soberaniaDisputada", { nome: i.nome })
            : t("ilhaRotulo", { nome: i.nome, quem });

          if (comForma && desenho) {
            /*
             * A forma real, com a mesma cor do marcador para o leitor reconhecer
             * que é a mesma coisa vista de perto. Sem `translate`: o caminho já
             * sai em coordenadas de tela.
             */
            return (
              <path
                key={i.id}
                d={path(desenho.geometria) ?? undefined}
                fill={i.disputada ? "#f59e0b" : "#38bdf8"}
                fillOpacity={i.disputada ? 0.35 : 0.5}
                stroke={i.disputada ? "#fbbf24" : "#7dd3fc"}
                strokeWidth={0.75}
                strokeDasharray={i.disputada ? "3 2" : undefined}
              >
                <title>{rotulo}</title>
              </path>
            );
          }

          return (
            <g key={i.id} transform={`translate(${x},${y})`}>
              {i.disputada ? (
                <>
                  <circle r={7} fill="#f59e0b" fillOpacity={0.15} />
                  <path
                    d="M 0 -5 L 5 0 L 0 5 L -5 0 Z"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={1.3}
                    strokeDasharray="3 2"
                  >
                    <title>{rotulo}</title>
                  </path>
                </>
              ) : (
                <>
                  {/* Alvo de mouse maior que a marca: 3 px de raio é difícil
                      de acertar, e a ilha existe para ser consultada. */}
                  <circle r={7} fill="transparent" />
                  <circle
                    r={3}
                    fill="#0b1220"
                    stroke={i.poder ? "#93c5fd" : "#64748b"}
                    strokeWidth={1.2}
                    strokeDasharray={i.poder ? undefined : "2 2"}
                  >
                    <title>{rotulo}</title>
                  </circle>
                </>
              )}
            </g>
          );
        })}
      </g>

      <g data-camada="nacoes">
        {nacoes.map((n) => {
          if (!pontoVisivel(n.ponto, { alpha, rotacao })) return null;
          const p = projecao(n.ponto);
          if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;

          /*
           * Marca própria — nem o círculo da ilha, nem o losango da disputa.
           *
           * As duas já significam coisas: "território que a base não desenha por
           * ser pequeno" e "soberania contestada". A nação não é nenhuma das
           * duas, e reusar a marca faria o leitor procurar uma disputa que não
           * existe: nem o Reino Unido nem a Escócia discordam de que a Escócia
           * existe. O mastro é a mesma figura do ícone da ala, para quem vem da
           * página reconhecer.
           */
          const rotulo = n.outroNome
            ? t("nacaoComOutroNome", { nome: n.nome, outro: n.outroNome })
            : t("nacao", { nome: n.nome });

          return (
            <g
              key={n.id}
              transform={`translate(${p[0].toFixed(3)},${p[1].toFixed(3)})`}
            >
              {/* Alvo de mouse maior que a marca, como no marcador da ilha. */}
              <circle r={8} fill="transparent" />
              <path
                d="M -0.5 4 L -0.5 -5 L 4.5 -5 L 2.5 -2.75 L 4.5 -0.5 L -0.5 -0.5"
                fill="none"
                stroke="#c4b5fd"
                strokeWidth={1.2}
                strokeLinejoin="round"
              />
              <path d="M -3.5 4.5 L 3.5 4.5" stroke="#8b5cf6" strokeWidth={1.2} />
              <title>{rotulo}</title>
            </g>
          );
        })}
      </g>

      <g data-camada="rotas">
        {rotas.map((rota) => {
          const d = path(rota);
          if (!d) return null;
          return (
            <path
              key={rota.properties.viagemId}
              d={d}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray="5 4"
            >
              <title>{rota.properties.titulo}</title>
            </path>
          );
        })}
      </g>

      {/*
        Marcadores de evento. Projetados pela MESMA projeção das outras
        camadas — mas um ponto avulso não passa pelo corte que o `geoPath`
        aplica, então o lado oculto precisa ser perguntado antes: sem isso o
        marcador de um evento na China aparece sobre a América do Sul.
      */}
      <g data-camada="conexoes">
        {arcos.map((a) => {
          const d = path({ type: "LineString", coordinates: [a.de.ponto, a.para.ponto] });
          const outro = a.de.id === eventoFoco ? a.para : a.de;
          const p = pontoVisivel(outro.ponto, { alpha, rotacao }) ? projecao(outro.ponto) : null;
          return (
            <g key={`${a.de.id}|${a.para.id}|${a.tipo}`}>
              {/* Halo escuro embaixo: sem ele o âmbar some sobre país colorido. */}
              {d && <path d={d} fill="none" stroke="#0b1220" strokeOpacity={0.7} strokeWidth={4} strokeLinecap="round" />}
              {d && (
                <path
                  d={d}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray={TRACO_DO_ARCO[a.tipo]}
                />
              )}
              {p && Number.isFinite(p[0]) && (
                <circle cx={p[0].toFixed(3)} cy={p[1].toFixed(3)} r={3.5} fill="#0b1220" stroke="#f59e0b" strokeWidth={1.2}>
                  <title>{`${outro.titulo} · ${rotuloDeData(outro.data, t.idioma)}`}</title>
                </circle>
              )}
            </g>
          );
        })}
      </g>

      <g data-camada="eventos">
        {eventos.map((ev) => {
          if (!pontoVisivel(ev.ponto, { alpha, rotacao })) return null;
          const p = projecao(ev.ponto);
          if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
          /*
             Arredondar não é cosmético: sem isso o servidor escrevia
             `388.6494362206221` e o navegador `388.649436220622`, e o React
             acusava divergência de hidratação. Trigonometria em ponto
             flutuante pode diferir no último dígito entre o V8 do Node e o do
             navegador. O `d` dos países não sofre disso porque o geoPath do
             d3 já arredonda em 3 casas por conta própria — aqui a string é
             montada à mão, então o arredondamento também precisa ser.
          */
          const x = p[0].toFixed(3);
          const y = p[1].toFixed(3);
          return (
            <g
              key={ev.id}
              transform={`translate(${x},${y})`}
              className={onFocarEvento ? "pointer-events-auto cursor-pointer" : undefined}
              onClick={onFocarEvento && (() => onFocarEvento(ev.id))}
            >
              <circle r={7} fill="#f43f5e" fillOpacity={ev.id === eventoFoco ? 0.45 : 0.18} />
              <circle r={3} fill="#f43f5e" stroke="#fecdd3" strokeWidth={0.8}>
                <title>{`${ev.titulo} · ${rotuloDeData(ev.data, t.idioma)}`}</title>
              </circle>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
