/**
 * Gestos de ampliação, comuns ao mapa (2D) e ao globo (3D).
 */

/**
 * Converte um evento de roda em fator de ampliação.
 *
 * O defeito antigo era multiplicar por 1,25 a CADA evento. Um mouse de roda
 * manda um evento por dente, mas um trackpad manda dezenas por segundo de
 * deltas pequenos — e a pinça no trackpad chega como roda com `ctrlKey`. Cada
 * um virava 25%, e um gesto curto ia de 1× a 24× num piscar.
 *
 * Aqui o fator é proporcional ao delta: `exp(-delta × k)`. Um dente de mouse
 * (≈100 px) dá ~16%; um tique de trackpad (≈4 px) dá menos de 1%. A pinça tem
 * deltas muito menores para o mesmo movimento dos dedos, daí o `k` maior. O
 * teto por evento segura mouses que mandam deltas enormes de uma vez.
 */
export function fatorDaRoda(e: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">): number {
  const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
  const k = e.ctrlKey ? 0.01 : 0.0015;
  const passo = Math.max(-0.3, Math.min(0.3, px * k));
  return Math.exp(-passo);
}
