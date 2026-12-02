"use client";

import { useEffect, useRef, useState } from "react";
import { geoPath, geoGraticule10 } from "d3-geo";
import { criarProjecao } from "@/lib/geo/projecao";
import type { PaisFeature } from "@/lib/geo/mundo";
import { precisaoBaixa, type Fatia, type FatiaFeature } from "@/lib/geo/fatias";
import { TRACO, TRACO_CLARO, corDoBalde, semCorPropria } from "@/lib/geo/cores";
import type { GeoPermissibleObjects } from "d3-geo";
import { areaNaTela, resumirFatia } from "@/lib/geo/rotulos";
import { corNoTema, temaDoEstilo, type NomeDoEstilo, type Tema } from "@/lib/geo/estilos";
import { carregarRasters, plataforma, type Rasters } from "@/lib/geo/rasters";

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
  /** Estilo visual em comparação (protótipo). Ver `lib/geo/estilos.ts`. */
  estilo?: NomeDoEstilo;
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
  escalaTraco = 1,
  tema?: Tema
) {
  const grupos = agruparPorCor(feicoes, cores, semCor);
  // Ordem crescente de balde: o desenho não pode depender da ordem em
  // que os polígonos aparecem no arquivo.
  const baldes = [...grupos.keys()].sort((a, b) => a - b);
  if (!tema) {
    for (const balde of baldes) {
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
    return;
  }
  for (const balde of baldes) {
    const b = balde === ANONIMO ? undefined : balde;
    ctx.beginPath();
    for (const f of grupos.get(balde)!) path(f);
    if (tema.faixa) {
      /*
       * Faixa interna: papel por baixo, e a cor só junto à fronteira. O traço
       * largo recortado pelo próprio polígono deixa apenas a metade de dentro.
       */
      ctx.fillStyle = b === undefined ? tema.neutro : tema.faixa.base;
      ctx.fill();
      if (b !== undefined) {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = tema.faixa.cor(b);
        ctx.lineWidth = tema.faixa.largura * 2 * escalaTraco;
        ctx.globalAlpha = 0.9;
        ctx.stroke();
        ctx.lineWidth = tema.faixa.largura * 6 * escalaTraco;
        ctx.globalAlpha = 0.14;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = corNoTema(tema, b);
      ctx.fill();
    }
  }
  /* Fronteiras depois de todo o preenchimento, para a faixa de um não cobrir a linha do outro. */
  for (const balde of baldes) {
    ctx.beginPath();
    for (const f of grupos.get(balde)!) path(f);
    /* Incerteza dita pela opacidade, não pelo tracejado: ver `conjecturalContinuo`. */
    const continuo = tracejado && tema.conjecturalContinuo;
    if (tracejado && !continuo) ctx.setLineDash([2 * escalaTraco, 2 * escalaTraco]);
    ctx.globalAlpha = continuo ? 0.42 : 1;
    if (tema.brilhoTraco && !continuo) {
      ctx.strokeStyle = tema.brilhoTraco;
      ctx.lineWidth = 3 * escalaTraco;
      ctx.stroke();
    }
    ctx.strokeStyle = tema.traco;
    ctx.lineWidth = tema.larguraTraco * escalaTraco;
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (tracejado && !continuo) ctx.setLineDash([]);
  }
}

/**
 * Mar do estilo: linhas d'água gravadas (passos discretos) ou plataforma
 * continental (degradê). Pinta ANTES da terra, que cobre a metade de dentro.
 */
export function pintarCosta(
  ctx: CanvasRenderingContext2D,
  path: (o: GeoPermissibleObjects) => unknown,
  terra: readonly GeoPermissibleObjects[],
  tema: Tema,
  escala = 1
) {
  if (!tema.costa) return;
  const { cor, passos, espaco, suave } = tema.costa;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const f of terra) path(f);
  for (let i = passos; i >= 1; i--) {
    const d = i * espaco * escala;
    if (suave) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = d * 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = cor;
      ctx.lineWidth = d * 2 + 0.6 * escala;
      ctx.stroke();
      ctx.strokeStyle = tema.oceano;
      ctx.lineWidth = d * 2 - 0.6 * escala;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Retângulo, em pixels do canvas, onde cabe o mundo inteiro em equirretangular. */
export type Moldura = { x: number; y: number; w: number; h: number };

/** Plataforma continental: pinta ANTES da terra, sobre o oceano. */
export function pintarPlataforma(ctx: CanvasRenderingContext2D, r: Rasters, tema: Tema, m: Moldura) {
  if (!tema.profundidade) return;
  const camada = plataforma(r.profundidade, tema.profundidade.raso, tema.profundidade.alfa);
  if (camada) ctx.drawImage(camada, m.x, m.y, m.w, m.h);
}

/** Sombreado de encosta: pinta DEPOIS da terra. 128 é neutro em `soft-light`, então o mar não muda. */
export function pintarSombreado(ctx: CanvasRenderingContext2D, r: Rasters, tema: Tema, m: Moldura) {
  if (!tema.sombreado) return;
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = tema.sombreado;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(r.sombreado, m.x, m.y, m.w, m.h);
  ctx.restore();
}

let ruido: HTMLCanvasElement | null = null;
/** Granulado de papel ou filme: ruído cinza fixo, repetido. */
export function pintarGranulado(ctx: CanvasRenderingContext2D, w: number, h: number, forca: number) {
  if (forca <= 0) return;
  if (!ruido) {
    ruido = document.createElement("canvas");
    ruido.width = ruido.height = 256;
    const c = ruido.getContext("2d");
    if (!c) return;
    const img = c.createImageData(256, 256);
    let x = 1234567;
    for (let i = 0; i < img.data.length; i += 4) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
      const v = x >>> 24;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  const padrao = ctx.createPattern(ruido, "repeat");
  if (!padrao) return;
  ctx.save();
  ctx.globalAlpha = forca;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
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
  estilo = "atual",
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [rasters, setRasters] = useState<Rasters | null>(null);
  const temaPedido = estilo === "atual" ? undefined : temaDoEstilo(estilo, claro);
  const querRasters = !!(temaPedido?.sombreado || temaPedido?.profundidade);
  useEffect(() => {
    if (!querRasters) return;
    let vivo = true;
    carregarRasters()
      .then((r) => vivo && setRasters(r))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [querRasters]);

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

    const tema = estilo === "atual" ? undefined : temaDoEstilo(estilo, claro);

    // Contorno do planeta
    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.fillStyle = tema ? tema.oceano : claro ? "#c6d5e3" : "#0b1220";
    ctx.fill();
    ctx.strokeStyle = claro ? "#a9bccd" : "#1e293b";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Malha de meridianos e paralelos
    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = tema ? tema.graticula : claro ? "#9fb3c6" : "#1e293b";
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = tema ? 1 : 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    /*
     * O raster só no mapa: no globo 2D a projeção é ortográfica e não linear em
     * longitude e latitude (e o globo parado já é o 3D, que tem relevo próprio).
     */
    let moldura: Moldura | null = null;
    if (tema && rasters && alpha >= ACHATADO) {
      const a = projecao([-179.9999, 89.9999]);
      const b = projecao([179.9999, -89.9999]);
      if (a && b) moldura = { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
    }
    if (tema) {
      ctx.save();
      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.clip();
      if (moldura && rasters) pintarPlataforma(ctx, rasters, tema, moldura);
      pintarCosta(ctx, path, fatia?.feicoes ?? fundo, tema);
      ctx.restore();
    }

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

      pintarFeicoes(ctx, path, firmes, fatia.cores, semCor, false, claro, 1, tema);
      pintarFeicoes(ctx, path, conjecturais, fatia.cores, semCor, true, claro, 1, tema);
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
    if (tema && moldura && rasters) pintarSombreado(ctx, rasters, tema, moldura);
    if (tema) pintarGranulado(ctx, largura, altura, tema.granulado);
  }, [fundo, fatia, largura, altura, alpha, rotacao, zoom, deslocamento, claro, estilo, rasters]);

  return <canvas ref={ref} className="absolute inset-0" />;
}
