"use client";

import { useEffect, useRef } from "react";
import { criarProjecao } from "@/lib/geo/projecao";
import type { Fatia } from "@/lib/geo/fatias";
import { colocarRotulos } from "@/lib/geo/rotulos";
import { FONTE, REVELAR, criarMedidor, desenharRotulos } from "./desenhoDosRotulos";

interface Props {
  fatia?: Fatia;
  largura: number;
  altura: number;
  alpha: number;
  rotacao: [number, number];
  zoom?: number;
  deslocamento?: [number, number];
  claro?: boolean;
  /**
   * 0 a 1: quanto dos nomes aparece. O Atlas o tira do zoom — zero com o mundo
   * inteiro à vista, um depois de aproximar. Sem ele, todos os que cabem.
   */
  revelacao?: number;
  /** O nome da entidade no idioma do leitor. */
  exibir?: (nome: string) => string;
}

/**
 * A partir de que achatamento os nomes aparecem.
 *
 * Praticamente "só no mapa": a colocação é o passo caro, e no meio da animação de
 * desenrolar seria refeita a cada quadro para um enquadramento que ninguém vai
 * ler. O gsap termina o tween exatamente em 1, então na prática a conta é feita
 * uma vez, quando o mapa para.
 */
const ACHATADO = 0.999;

/**
 * Os nomes dos países, numa camada própria ACIMA do overlay.
 *
 * ## Por que não junto do preenchimento
 *
 * Porque os países com dossiê são pintados no SVG com `#0ea5e9` a 55% de
 * opacidade, e o SVG fica por cima do canvas. Desenhado lá embaixo, o nome do
 * Brasil saía lavado de ciano: contraste de ~2,3:1 contra os ~6,5:1 de um país
 * sem dossiê. O defeito era ao contrário do que interessa — justamente os nove
 * países que o atlas cobre tinham os rótulos menos legíveis.
 *
 * ## Por que canvas e não `<text>` no SVG
 *
 * Porque a colocação precisa medir texto, e medir texto de verdade só o
 * `measureText` do canvas faz. A alternativa era estimar a largura por contagem
 * de caracteres, o que erra alguns por cento e deixa nomes se tocando. Aqui a
 * medida é a real, e o preço é uma camada a mais — que não recebe ponteiro, para
 * o hover continuar valendo no canvas de baixo.
 */
export function RotulosCanvas({
  fatia,
  largura,
  altura,
  alpha,
  rotacao,
  zoom = 1,
  deslocamento = [0, 0],
  claro = false,
  revelacao,
  exibir,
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

    if (!fatia || alpha < ACHATADO) return;

    const projecao = criarProjecao({
      largura,
      altura,
      alpha,
      rotacao,
      zoom,
      deslocamento,
    });

    const rotulos = colocarRotulos({
      feicoes: fatia.feicoes,
      projecao,
      largura,
      altura,
      medir: criarMedidor(ctx),
      fonte: FONTE,
      exibir,
      ...(revelacao === undefined ? {} : { ...REVELAR, revelacao }),
    });
    desenharRotulos(ctx, rotulos, claro);
  }, [fatia, largura, altura, alpha, rotacao, zoom, deslocamento, claro, revelacao, exibir]);

  return (
    <canvas ref={ref} className="pointer-events-none absolute inset-0" />
  );
}
