"use client";

import { useEffect, useRef } from "react";
import { geoPath, geoGraticule10 } from "d3-geo";
import { criarProjecao } from "@/lib/geo/projecao";
import type { PaisFeature } from "@/lib/geo/mundo";
import { precisaoBaixa, type Fatia, type FatiaFeature } from "@/lib/geo/fatias";
import { TRACO, TRACO_CLARO, corDoBalde, semCorPropria } from "@/lib/geo/cores";
import type { GeoPermissibleObjects } from "d3-geo";
import { areaNaTela, resumirFatia } from "@/lib/geo/rotulos";

interface Props {
  fundo: PaisFeature[];
  /**
   * A fatia histórica da data atual. Quando presente, substitui `fundo` —
   * é o mundo daquele momento no lugar do mundo de hoje.
   */
  fatia?: Fatia;
  largura: number;
  altura: number;
  alpha: number;
  rotacao: [number, number];
  /** Ampliação e deslocamento da vista. Ver `OpcoesProjecao`. */
  zoom?: number;
  deslocamento?: [number, number];
  /** Tema claro da página: oceano claro, cores claras e traço branco. */
  claro?: boolean;
}

/**
 * A partir de que achatamento vale medir a área de cada entidade na tela.
 *
 * Praticamente "só no mapa". A varredura é o mesmo trabalho de desenhar, e no
 * globo dobraria o custo de cada quadro do arrasto. O gsap termina o tween
 * exatamente em 1, então a conta é feita uma vez, quando o mapa para.
 */
const ACHATADO = 0.999;


/** Anônimos num grupo só, fora da faixa de baldes. */
const ANONIMO = -1;

/**
 * Agrupa as feições por cor, para o desenho pagar uma pincelada por cor.
 *
 * Sem isto seriam até 1.946 pares de `fill`/`stroke` por quadro, um por
 * polígono de 1492, e o arrasto do globo redesenha a cada quadro. Agrupado,
 * são no máximo 25 — os 24 baldes mais o anônimo. O canvas aceita um caminho
 * com vários polígonos e o preenche de uma vez.
 */
function agruparPorCor(
  feicoes: readonly FatiaFeature[],
  cores: ReadonlyMap<string, number>,
  semCor: ReadonlySet<string>
): Map<number, FatiaFeature[]> {
  const grupos = new Map<number, FatiaFeature[]>();
  for (const f of feicoes) {
    const n = f.properties?.n;
    const balde =
      n && !f.properties?.ss && !semCor.has(n)
        ? (cores.get(n) ?? ANONIMO)
        : ANONIMO;
    const atual = grupos.get(balde);
    if (atual) atual.push(f);
    else grupos.set(balde, [f]);
  }
  return grupos;
}

/**
 * Pinta as feições agrupadas por cor, numa passada por balde. Exportada porque o
 * globo 3D pinta a MESMA fatia numa textura equirretangular: duas cópias desta
 * regra (cor por nome, neutro, tracejado do conjectural) logo divergiriam.
 */
export function pintarFeicoes(
  ctx: CanvasRenderingContext2D,
  path: (o: GeoPermissibleObjects) => unknown,
  feicoes: readonly FatiaFeature[],
  cores: ReadonlyMap<string, number>,
  semCor: ReadonlySet<string>,
  tracejado: boolean,
  claro = false,
  escalaTraco = 1
) {
  const grupos = agruparPorCor(feicoes, cores, semCor);
  // Ordem crescente de balde: o desenho não pode depender da ordem em
  // que os polígonos aparecem no arquivo.
  for (const balde of [...grupos.keys()].sort((a, b) => a - b)) {
    ctx.beginPath();
    for (const f of grupos.get(balde)!) path(f);
    ctx.fillStyle = corDoBalde(balde === ANONIMO ? undefined : balde, claro);
    ctx.fill();
    if (tracejado) ctx.setLineDash([2 * escalaTraco, 2 * escalaTraco]);
    ctx.strokeStyle = claro ? TRACO_CLARO : TRACO;
    ctx.lineWidth = 0.5 * escalaTraco;
    ctx.stroke();
    if (tracejado) ctx.setLineDash([]);
  }
}

/**
 * Camada decorativa: o mundo que o atlas não cobre com dossiê, mais a malha
 * de meridianos e o contorno da esfera. Redesenhada a cada frame.
 *
 * Vai em canvas justamente por ser a camada pesada e não-interativa — o que
 * é clicável mora no SVG por cima. É por não ser clicável que ela pode usar
 * geometria histórica sem id do atlas: nada aponta para estes polígonos.
 */
export function GlobeCanvas({
  fundo,
  fatia,
  largura,
  altura,
  alpha,
  rotacao,
  zoom = 1,
  deslocamento = [0, 0],
  claro = false,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = largura * dpr;
    canvas.height = altura * dpr;
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, largura, altura);

    const projecao = criarProjecao({
      largura,
      altura,
      alpha,
      rotacao,
      zoom,
      deslocamento,
    });
    const path = geoPath(projecao, ctx);

    // Contorno do planeta
    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.fillStyle = claro ? "#c6d5e3" : "#0b1220";
    ctx.fill();
    ctx.strokeStyle = claro ? "#a9bccd" : "#1e293b";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Malha de meridianos e paralelos
    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = claro ? "#9fb3c6" : "#1e293b";
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (fatia) {
      /*
       * Uma cor por entidade política, e é isso que faz a extensão de cada
       * país aparecer. Antes havia um preenchimento único para o mundo todo, e
       * a fronteira entre dois vizinhos era um traço de 0,5 px entre duas áreas
       * idênticas — ou seja, invisível: em 1500 a Europa era uma mancha só.
       *
       * As cores vêm resolvidas do carregador, por NOME, e a mesma entidade
       * guarda a mesma cor de uma fatia para a outra. Ver `lib/geo/cores.ts`.
       *
       * Duas passadas, separadas pela precisão que a própria fonte declara.
       * Fronteira conjectural sai tracejada; fronteira de registro sai
       * contínua. Desenhar as duas iguais afirmaria que sabemos onde passava a
       * linha da Núbia em 1500 a.C. com a mesma confiança com que sabemos a de
       * 1914 — e não sabemos. É o mesmo princípio do status de uma alegação: a
       * incerteza aparece, não é alisada.
       *
       * O PREENCHIMENTO é o mesmo nas duas, e só o traço muda. A primeira
       * versão escurecia o polígono conjectural além de tracejar a borda, e em
       * 323 a.C. o globo ficava praticamente vazio — dois sinais para a mesma
       * informação, ao custo de não se ver nada. Terra incerta é terra do mesmo
       * jeito; o que é incerto é onde ela acaba, e o tracejado já diz isso.
       */
      const firmes = fatia.feicoes.filter((f) => !precisaoBaixa(f));
      const conjecturais = fatia.feicoes.filter(precisaoBaixa);

      /*
       * Quem é pequeno demais para a cor dizer algo — ver `AREA_MINIMA_PARA_COR`.
       *
       * A área vem do resumo da fatia, que é calculado UMA vez, e aqui só se
       * multiplica pela escala. A primeira versão media a área projetada varrendo
       * a geometria de cada feição a cada quadro, e arrastar o mapa ficava pesado
       * com razão: são até 1.946 varreduras por quadro, o mesmo trabalho de
       * desenhar o mapa outra vez.
       *
       * Só no mapa, porque no globo a conta de área plana não valeria — lá a
       * projeção não é linear em longitude e latitude.
       */
      const semCor = new Set<string>();
      if (alpha >= ACHATADO) {
        const escala = projecao.scale();
        for (const [nome, r] of resumirFatia(fatia.feicoes)) {
          if (semCorPropria(areaNaTela(r, escala))) semCor.add(nome);
        }
      }

      pintarFeicoes(ctx, path, firmes, fatia.cores, semCor, false, claro);
      pintarFeicoes(ctx, path, conjecturais, fatia.cores, semCor, true, claro);
    } else {
      // Sem fatia carregada ainda: os países de hoje seguram o lugar.
      ctx.beginPath();
      for (const f of fundo) path(f);
      ctx.fillStyle = claro ? "#e3e7ec" : "#16203a";
      ctx.fill();
      ctx.strokeStyle = claro ? "#ffffff" : "#243049";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }, [fundo, fatia, largura, altura, alpha, rotacao, zoom, deslocamento, claro]);

  return <canvas ref={ref} className="absolute inset-0" />;
}
