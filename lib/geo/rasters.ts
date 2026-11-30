/**
 * Os rasters de relevo, carregados uma vez por página e compartilhados entre o
 * globo 3D e o mapa plano. Ver `scripts/preparar-relevo.ts` para a origem.
 *
 * Só roda no navegador: quem chama está em `useEffect` ou na cena WebGL.
 */

export interface Rasters {
  /** Altura da terra, 4096×2048. Bump map do globo. */
  relevo: HTMLImageElement;
  /** Sombreamento de encosta, 2048×1024, 128 = plano. Vai em `soft-light`. */
  sombreado: HTMLImageElement;
  /** Profundidade do mar, 2048×1024, 0 = raso. */
  profundidade: HTMLImageElement;
}

let pedido: Promise<Rasters> | null = null;

function imagem(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error(`não carregou ${url}`));
    img.src = url;
  });
}

/** Uma promessa só por página; falha de rede volta a permitir nova tentativa. */
export function carregarRasters(): Promise<Rasters> {
  if (!pedido) {
    pedido = Promise.all([
      imagem("/geo/relevo.png"),
      imagem("/geo/sombreado.png"),
      imagem("/geo/profundidade.png"),
    ])
      .then(([relevo, sombreado, profundidade]) => ({ relevo, sombreado, profundidade }))
      .catch((e) => {
        pedido = null;
        throw e;
      });
  }
  return pedido;
}

const plataformas = new Map<string, HTMLCanvasElement>();

/**
 * A plataforma continental como camada de cor: `cor` onde o mar é raso,
 * transparente onde é fundo. A curva `(1 - d)³` concentra a luz na plataforma e
 * deixa a planície abissal no tom do oceano, que é como o mar se lê de cima.
 *
 * Feita uma vez por cor, num canvas, porque o canvas 2D não usa um cinza como
 * máscara de alfa sem passar pelos pixels.
 */
export function plataforma(prof: HTMLImageElement, cor: string, alfa: number): HTMLCanvasElement | null {
  const chave = `${cor}|${alfa}`;
  const pronto = plataformas.get(chave);
  if (pronto) return pronto;
  const c = document.createElement("canvas");
  c.width = prof.naturalWidth;
  c.height = prof.naturalHeight;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(prof, 0, 0);
  const px = ctx.getImageData(0, 0, c.width, c.height);
  const [r, g, b] = hexParaRgb(cor);
  const d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    const raso = 1 - d[i] / 255;
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = Math.round(255 * alfa * raso * raso * raso);
  }
  ctx.putImageData(px, 0, 0);
  plataformas.set(chave, c);
  return c;
}

export function hexParaRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (x) => x + x) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
