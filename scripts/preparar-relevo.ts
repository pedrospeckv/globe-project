#!/usr/bin/env tsx
/**
 * Gera o relevo do globo e do mapa a partir de altimetria aberta.
 *
 *   pnpm tsx scripts/preparar-relevo.ts
 *
 * Saídas, todas equirretangulares (o mapeamento UV da esfera e o do modo mapa):
 *
 * - `public/geo/relevo.png`     4096×2048, altura da terra em cinza. É o bump
 *                               map do globo 3D. Mar = 0.
 * - `public/geo/sombreado.png`  2048×1024, sombreamento de encosta (hillshade)
 *                               com luz de noroeste. 128 = plano. Vai por baixo
 *                               do mapa plano em modo multiplicar.
 * - `public/geo/profundidade.png` 2048×1024, profundidade do mar em cinza. Clareia
 *                               a plataforma continental e escurece o oceano fundo.
 *
 * ## A fonte, e por que esta
 *
 * Terrain Tiles (formato terrarium), do programa Open Data da AWS, em zoom 4:
 * 256 tiles de 256 px, ~10 km por pixel no equador. Nesse zoom os dados vêm das
 * bases globais ETOPO1 (NOAA) e GMTED2010 (USGS), ambas de domínio público. A
 * atribuição completa exigida pelo projeto Tilezen está em LICENSE-CONTEUDO.md.
 *
 * O Shaded Relief do Natural Earth seria a escolha óbvia, mas é uma imagem pronta
 * com luz fixa. Daqui sai a ALTURA, e a luz é decidida no navegador.
 *
 * ## Por que só cinza
 *
 * Altimetria e batimetria quase não mudam na escala de tempo do atlas. Cor de
 * vegetação muda: o Saara era verde há 8 mil anos. Por isso nenhuma saída deste
 * script carrega cor, e a costa continua a de hoje, como no resto do atlas.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";

const Z = 4;
const N = 2 ** Z;
const T = 256;
const FONTE = (x: number, y: number) =>
  `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;
const CACHE = path.join(process.cwd(), ".cache", "terrarium", String(Z));
const SAIDA = path.join(process.cwd(), "public", "geo");

async function tile(x: number, y: number): Promise<PNG> {
  const arq = path.join(CACHE, `${x}-${y}.png`);
  let buf: Buffer;
  try {
    buf = await fs.readFile(arq);
  } catch {
    for (let tentativa = 0; ; tentativa++) {
      const r = await fetch(FONTE(x, y));
      if (r.ok) {
        buf = Buffer.from(await r.arrayBuffer());
        break;
      }
      if (tentativa >= 3) throw new Error(`tile ${x}/${y}: HTTP ${r.status}`);
      await new Promise((ok) => setTimeout(ok, 500 * 2 ** tentativa));
    }
    await fs.mkdir(CACHE, { recursive: true });
    await fs.writeFile(arq, buf);
  }
  return PNG.sync.read(buf);
}

/** Altitude em metros no pixel global de Mercator (0..N*T). */
function montarMercator(tiles: PNG[][]) {
  const L = N * T;
  const alt = new Float32Array(L * L);
  for (let ty = 0; ty < N; ty++)
    for (let tx = 0; tx < N; tx++) {
      const d = tiles[ty][tx].data;
      for (let py = 0; py < T; py++)
        for (let px = 0; px < T; px++) {
          const i = (py * T + px) * 4;
          alt[(ty * T + py) * L + tx * T + px] = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
        }
    }
  return { alt, L };
}

const LAT_MAX = 85.05112878;

/** Reprojeta para equirretangular W×H, com amostragem bilinear. */
function equirretangular(m: { alt: Float32Array; L: number }, W: number, H: number) {
  const out = new Float32Array(W * H);
  const { alt, L } = m;
  const at = (x: number, y: number) =>
    alt[Math.min(L - 1, Math.max(0, y)) * L + (((x % L) + L) % L)];
  for (let y = 0; y < H; y++) {
    const lat = Math.max(-LAT_MAX, Math.min(LAT_MAX, 90 - ((y + 0.5) / H) * 180));
    const f = (lat * Math.PI) / 180;
    const my = ((1 - Math.log(Math.tan(f) + 1 / Math.cos(f)) / Math.PI) / 2) * L - 0.5;
    const y0 = Math.floor(my);
    const fy = my - y0;
    for (let x = 0; x < W; x++) {
      const mx = ((x + 0.5) / W) * L - 0.5;
      const x0 = Math.floor(mx);
      const fx = mx - x0;
      const a = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
      const b = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
      out[y * W + x] = a * (1 - fy) + b * fy;
    }
  }
  return out;
}

function reduzir(src: Float32Array, W: number, H: number) {
  const w = W / 2;
  const h = H / 2;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 2 * y * W + 2 * x;
      out[y * w + x] = (src[i] + src[i + 1] + src[i + W] + src[i + W + 1]) / 4;
    }
  return out;
}

async function gravar(nome: string, W: number, H: number, valor: (i: number) => number) {
  const png = new PNG({ width: W, height: H, colorType: 0, inputColorType: 0, bitDepth: 8 });
  const cinza = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) cinza[i] = Math.max(0, Math.min(255, Math.round(valor(i))));
  png.data = cinza;
  const buf = PNG.sync.write(png, { colorType: 0, inputColorType: 0, inputHasAlpha: false });
  await fs.writeFile(path.join(SAIDA, nome), buf);
  console.log(`${nome}: ${W}×${H}, ${(buf.length / 1024).toFixed(0)} KB`);
}

/**
 * Sombreamento de encosta, luz a 315° e 45° de altura (a convenção cartográfica:
 * de cima e da esquerda, que é de onde o olho espera a luz). O exagero vertical
 * compensa os ~20 km por pixel: sem ele, só o Himalaia apareceria.
 */
function sombreado(alt: Float32Array, W: number, H: number, exagero = 40) {
  const out = new Float32Array(W * H);
  const az = (315 * Math.PI) / 180;
  const el = (45 * Math.PI) / 180;
  const dy = (Math.PI * 6371000) / H;
  for (let y = 0; y < H; y++) {
    const lat = (90 - ((y + 0.5) / H) * 180) * (Math.PI / 180);
    const dx = Math.max(1, (2 * Math.PI * 6371000 * Math.cos(lat)) / W);
    for (let x = 0; x < W; x++) {
      const h = (xx: number, yy: number) =>
        Math.max(0, alt[Math.min(H - 1, Math.max(0, yy)) * W + ((xx + W) % W)]);
      const gx = ((h(x + 1, y) - h(x - 1, y)) / (2 * dx)) * exagero;
      const gy = ((h(x, y + 1) - h(x, y - 1)) / (2 * dy)) * exagero;
      const inclinacao = Math.atan(Math.hypot(gx, gy));
      const aspecto = Math.atan2(gy, -gx);
      const luz =
        Math.sin(el) * Math.cos(inclinacao) +
        Math.cos(el) * Math.sin(inclinacao) * Math.cos(az - Math.PI / 2 - aspecto);
      /*
       * 128 é o plano; acima clareia, abaixo escurece. Além de 84° a fonte é a
       * borda do Mercator repetida, e sombrear isso desenharia listras.
       */
      const polar = Math.abs(lat) > (84 * Math.PI) / 180;
      out[y * W + x] = polar ? 128 : 128 + (luz / Math.sin(el) - 1) * 150;
    }
  }
  return out;
}

async function main() {
  console.log(`baixando ${N * N} tiles terrarium z${Z}…`);
  const tiles: PNG[][] = [];
  for (let y = 0; y < N; y++) {
    tiles.push(await Promise.all(Array.from({ length: N }, (_, x) => tile(x, y))));
  }
  const merc = montarMercator(tiles);
  const W = 4096;
  const H = 2048;
  const alt = equirretangular(merc, W, H);
  await fs.mkdir(SAIDA, { recursive: true });

  /* Raiz quadrada: dá relevo às terras baixas sem que o Himalaia sature. */
  await gravar("relevo.png", W, H, (i) => Math.sqrt(Math.max(0, alt[i]) / 7000) * 255);

  const meia = reduzir(alt, W, H);
  const w = W / 2;
  const h = H / 2;
  const sombra = sombreado(meia, w, h);
  await gravar("sombreado.png", w, h, (i) => (meia[i] > 0 ? sombra[i] : 128));
  await gravar("profundidade.png", w, h, (i) => Math.sqrt(Math.max(0, -meia[i]) / 8000) * 255);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
