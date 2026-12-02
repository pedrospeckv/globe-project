"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  geoBounds,
  geoContains,
  geoDistance,
  geoEquirectangular,
  geoGraticule10,
  geoInterpolate,
  geoPath,
} from "d3-geo";
import type { Feature } from "geojson";
import { pintarCosta, pintarFeicoes, pintarGranulado, pintarPlataforma, pintarSombreado } from "./GlobeCanvas";
import { carregarRasters, type Rasters } from "@/lib/geo/rasters";
import { temaDoEstilo, type NomeDoEstilo } from "@/lib/geo/estilos";
import { fatorDaRoda } from "@/lib/geo/gesto";
import { colocarRotulosNaVista, type VistaDeRotulos } from "@/lib/geo/rotulos";
import { FONTE, REVELAR, criarMedidor, desenharRotulos, rampa } from "./desenhoDosRotulos";
import type { ArcoDeConexao } from "./GeoOverlay";
import { precisaoBaixa, type Fatia } from "@/lib/geo/fatias";
import type { PaisFeature } from "@/lib/geo/mundo";
import type { Evento } from "@/lib/conteudo/evento";

interface Props {
  largura: number;
  altura: number;
  fatia?: Fatia;
  claro: boolean;
  /** Giro no formato do d3 (`[λ, φ]` centra em `-λ, -φ`), para o globo 2D e este concordarem. */
  rotacao: [number, number];
  onGirar: (r: [number, number]) => void;
  /** Geometria de hoje: é ela que diz de que país é o ponto clicado. */
  mundo: PaisFeature[];
  selecionado: PaisFeature | null;
  /** O país de hoje no ponto (abre o dossiê) e a entidade histórica que estava ali. */
  onClicar: (pais: PaisFeature | null, entidade: string | null) => void;
  onAbrir: (pais: PaisFeature) => void;
  /** Índice, em `fatia.feicoes`, da entidade histórica sob o ponteiro. */
  onSob: (indice: number | null) => void;
  eventos: readonly Evento[];
  eventoFoco: string | null;
  onFocarEvento: (id: string) => void;
  arcos?: readonly ArcoDeConexao[];
  /** Estilo visual em comparação (protótipo). Ver `lib/geo/estilos.ts`. */
  estilo?: NomeDoEstilo;
  /** O nome da entidade no idioma do leitor, para os rótulos. */
  exibir?: (nome: string) => string;
}

/**
 * O globo em WebGL: a fatia histórica pintada numa textura equirretangular e
 * enrolada numa esfera iluminada, com atmosfera, eventos e arcos em 3D.
 *
 * A textura é pintada pela MESMA função do globo 2D (`pintarFeicoes`), então
 * cor por nome, neutro e tracejado do conjectural não têm segunda cópia. O
 * modo mapa continua 2D: lá estão os nomes e o zoom de 24×, que uma textura não
 * entrega com nitidez.
 */
export function Globo3D(props: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  /* Os ouvintes do WebGL vivem fora do ciclo do React e leem a prop mais nova daqui. */
  const atual = useRef(props);
  useEffect(() => {
    atual.current = props;
  });
  const cena = useRef<ReturnType<typeof montarCena> | null>(null);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const c = montarCena(el, atual);
    cena.current = c;
    return () => {
      c.desmontar();
      cena.current = null;
    };
  }, []);

  const { largura, altura, fatia, claro, eventos, eventoFoco, arcos, selecionado, estilo = "atual" } = props;
  useEffect(() => cena.current?.tamanho(largura, altura), [largura, altura]);
  useEffect(() => cena.current?.pintar(fatia, claro, estilo), [fatia, claro, estilo]);
  useEffect(() => cena.current?.marcar(eventos, eventoFoco, arcos ?? [], claro), [eventos, eventoFoco, arcos, claro]);
  useEffect(() => cena.current?.destacar(selecionado), [selecionado]);
  useEffect(() => cena.current?.renomear(), [props.exibir]);
  useEffect(() => {
    const e = eventos.find((x) => x.id === eventoFoco);
    if (e) cena.current?.voarPara(e.ponto[0], e.ponto[1]);
  }, [eventoFoco, eventos]);

  return <div ref={raiz} className="absolute inset-0" />;
}

/** Longitude e latitude na esfera de raio `r`, no mapeamento UV da `SphereGeometry`. */
function vetor(lon: number, lat: number, r = 1): THREE.Vector3 {
  const l = (lon * Math.PI) / 180;
  const f = (lat * Math.PI) / 180;
  return new THREE.Vector3(r * Math.cos(f) * Math.cos(l), r * Math.sin(f), -r * Math.cos(f) * Math.sin(l));
}

type Caixa = { w: number; s: number; e: number; n: number };
function caixa(f: Feature): Caixa {
  const [[w, s], [e, n]] = geoBounds(f);
  return { w, s, e, n };
}
/** Caixa que cruza o antimeridiano vem com oeste > leste. */
function naCaixa(b: Caixa, lon: number, lat: number): boolean {
  if (lat < b.s || lat > b.n) return false;
  return b.w <= b.e ? lon >= b.w && lon <= b.e : lon >= b.w || lon <= b.e;
}

/** Tamanho da textura: 4096 px dão ~10 km por pixel no equador. */
const TW = 4096;
const TH = 2048;
const OW = 2048;
const OH = 1024;
/** Distância da câmera em que o globo ocupa ~84% da altura. */
const DISTANCIA = 3.9;
const AMBAR = { escuro: "#fbbf24", claro: "#b45309" };

function montarCena(el: HTMLDivElement, atual: { current: Props }) {
  const p0 = atual.current;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(p0.largura, p0.altura);
  el.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, p0.largura / p0.altura, 0.1, 200);
  cena.add(camera);
  /* Distância em que o raio na tela é largura/4, o mesmo do globo 2D: a troca não dá salto. */
  const tg = Math.tan(THREE.MathUtils.degToRad(35 / 2));
  /* No celular a caixa é quase quadrada e o globo pode ocupar quase toda ela. */
  const raioNaTela = p0.largura < 768 ? Math.min(p0.largura * 0.44, p0.altura * 0.44) : p0.largura / 4;
  const inicial = Math.min(DISTANCIA * 1.6, Math.hypot(p0.altura / 2 / (raioNaTela * tg), 1));
  camera.position.copy(vetor(-p0.rotacao[0], -p0.rotacao[1], inicial));

  const controles = new OrbitControls(camera, renderer.domElement);
  Object.assign(controles, {
    enableDamping: true,
    dampingFactor: 0.08,
    rotateSpeed: 0.45,
    enablePan: false,
    /*
     * O zoom do OrbitControls fica desligado e é feito abaixo. O dele anda em
     * passos fixos por evento — e a pinça no trackpad, que chega como roda com
     * `ctrlKey`, ainda é multiplicada por 10 —, então um gesto curto atravessava
     * a faixa inteira de distância. Aqui o passo é proporcional ao gesto e a
     * câmera chega lá amortecida, em vez de pular.
     */
    enableZoom: false,
    minDistance: 1.3,
    maxDistance: 6,
  });
  /* Dois dedos: pinça nossa, e o OrbitControls fica parado (estado NONE). */
  controles.touches.TWO = -1 as unknown as THREE.TOUCH;
  let voo: { de: THREE.Vector3; para: THREE.Vector3; t: number } | null = null;
  /**
   * Altitude pedida (distância ao centro menos o raio). Trabalhar na altitude,
   * e não na distância, é o que deixa o zoom uniforme: perto da superfície cada
   * passo aproxima tanto, proporcionalmente, quanto lá longe.
   */
  let altitudeAlvo: number | null = null;
  const ALT_MIN = 1.3 - 1;
  const ALT_MAX = 6 - 1;
  const pedirAltitude = (fator: number) => {
    voo = null;
    const base = altitudeAlvo ?? camera.position.length() - 1;
    altitudeAlvo = THREE.MathUtils.clamp(base / fator, ALT_MIN, ALT_MAX);
  };
  controles.addEventListener("start", () => (voo = null));
  controles.addEventListener("end", () => {
    const v = camera.position;
    const lat = (Math.asin(v.y / v.length()) * 180) / Math.PI;
    const lon = (Math.atan2(-v.z, v.x) * 180) / Math.PI;
    atual.current.onGirar([-lon, -lat]);
  });

  /* Luz presa à câmera: o lado que se olha é sempre o iluminado, vindo de cima e da esquerda. */
  const ambiente = new THREE.AmbientLight(0xffffff, 0.6);
  cena.add(ambiente);
  const sol = new THREE.DirectionalLight(0xffffff, 2.1);
  sol.position.set(-1.6, 1.3, 1.2);
  camera.add(sol);

  /* Textura do mundo. */
  const tela = document.createElement("canvas");
  tela.width = TW;
  tela.height = TH;
  const ctx = tela.getContext("2d")!;
  const proj = geoEquirectangular().scale(TW / (2 * Math.PI)).translate([TW / 2, TH / 2]).precision(0.2);
  const caminho = geoPath(proj, ctx);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = renderer.capabilities.getMaxAnisotropy();

  /*
   * Mapa de brilho feito da geometria de hoje: mar brilha, terra não. É o reflexo
   * do sol no oceano que dá volume à esfera, sem textura de satélite, que mostraria
   * a paisagem de hoje em qualquer data.
   */
  const telaBrilho = document.createElement("canvas");
  telaBrilho.width = 2048;
  telaBrilho.height = 1024;
  const cb = telaBrilho.getContext("2d")!;
  cb.fillStyle = "#fff";
  cb.fillRect(0, 0, 2048, 1024);
  cb.beginPath();
  const caminhoBrilho = geoPath(geoEquirectangular().scale(2048 / (2 * Math.PI)).translate([1024, 512]), cb);
  for (const f of p0.mundo) caminhoBrilho(f);
  cb.fillStyle = "#000";
  cb.fill();
  const brilho = new THREE.CanvasTexture(telaBrilho);

  const material = new THREE.MeshPhongMaterial({ map: textura, specularMap: brilho, shininess: 18 });
  const globo = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), material);
  cena.add(globo);

  /* Destaque do país sob o ponteiro e do selecionado, numa casca transparente. */
  const telaSobre = document.createElement("canvas");
  telaSobre.width = OW;
  telaSobre.height = OH;
  const cs = telaSobre.getContext("2d")!;
  const caminhoSobre = geoPath(geoEquirectangular().scale(OW / (2 * Math.PI)).translate([OW / 2, OH / 2]), cs);
  const texSobre = new THREE.CanvasTexture(telaSobre);
  texSobre.colorSpace = THREE.SRGBColorSpace;
  const sobre = new THREE.Mesh(
    new THREE.SphereGeometry(1.0015, 128, 64),
    new THREE.MeshBasicMaterial({ map: texSobre, transparent: true, depthWrite: false })
  );
  cena.add(sobre);

  const atmosfera = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 96, 48),
    new THREE.ShaderMaterial({
      uniforms: { cor: { value: new THREE.Color(0x5aa8ff) }, forca: { value: 0.85 } },
      vertexShader:
        "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader:
        "uniform vec3 cor; uniform float forca; varying vec3 vN; void main(){ float i = pow(0.62 - dot(vN, vec3(0.0,0.0,1.0)), 4.0); gl_FragColor = vec4(cor, clamp(i * forca, 0.0, 1.0)); }",
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  cena.add(atmosfera);

  /*
   * Borda atmosférica SOBRE o planeta (fresnel), mais forte do lado do sol. É o
   * que separa "esfera com textura" de "planeta": o limbo acende e o terminador
   * esfria. Só nos estilos novos.
   */
  const limbo = new THREE.Mesh(
    new THREE.SphereGeometry(1.002, 128, 64),
    new THREE.ShaderMaterial({
      uniforms: {
        cor: { value: new THREE.Color(0x6d9cff) },
        forca: { value: 0 },
        sol: { value: new THREE.Vector3(-1.6, 1.3, 1.2).normalize() },
      },
      vertexShader:
        "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); vV = -p.xyz; gl_Position = projectionMatrix * p; }",
      fragmentShader: `uniform vec3 cor; uniform float forca; uniform vec3 sol; varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN);
          float f = 1.0 - max(dot(n, normalize(vV)), 0.0);
          float luz = smoothstep(-0.25, 0.6, dot(n, sol));
          float i = pow(f, 3.2) * forca * (0.15 + 0.85 * luz);
          gl_FragColor = vec4(cor * i, i);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  cena.add(limbo);

  /*
   * Relevo, de `/geo/relevo.png` em bump map, mais o sombreado e a plataforma
   * continental pintados na textura. Sem os arquivos o globo continua liso.
   */
  let rasters: Rasters | null = null;
  let rastersPedidos = false;
  let forcaRelevo = 0;
  let relevo: THREE.Texture | null = null;
  function aplicarRelevo() {
    material.bumpMap = forcaRelevo > 0 ? relevo : null;
    material.bumpScale = forcaRelevo * 100;
    material.needsUpdate = true;
  }
  function pedirRasters() {
    if (rastersPedidos) return;
    rastersPedidos = true;
    carregarRasters()
      .then((r) => {
        rasters = r;
        relevo = new THREE.Texture(r.relevo);
        relevo.needsUpdate = true;
        pintar(fatiaAtual, claro, estiloAtual);
      })
      .catch(() => {
        rastersPedidos = false;
      });
  }

  const estrelas = (() => {
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    for (let i = 0; i < 2200; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 40);
      pos.push(v.x, v.y, v.z);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0xc8d4ff, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.6 })
    );
  })();
  cena.add(estrelas);

  const grupoEventos = new THREE.Group();
  const grupoArcos = new THREE.Group();
  cena.add(grupoEventos, grupoArcos);

  const modernos = p0.mundo.map((f) => ({ f, b: caixa(f) }));
  let historicos: { b: Caixa; i: number }[] = [];
  let fatiaAtual: Fatia | undefined;
  /* Pede recolocar os nomes no próximo quadro mesmo com a câmera parada. */
  let nomesSujos = true;
  let claro = p0.claro;
  let estiloAtual: NomeDoEstilo = p0.estilo ?? "atual";
  /*
   * O destaque é da ENTIDADE HISTÓRICA sob o ponteiro, e não do país de hoje:
   * em 1337 o contorno tem de ser o do Sacro Império, não o da Itália atual.
   * A chave é o nome, para pegar todas as partes da entidade (exclave, colônia);
   * território sem nome usa o índice e some quando a fatia troca.
   */
  let sob: string | null = null;
  let selecionada: string | null = null;
  const chaveDe = (i: number | null) =>
    i === null || !fatiaAtual ? null : (fatiaAtual.feicoes[i]?.properties?.n ?? `#${i}`);
  const partesDe = (chave: string) =>
    !fatiaAtual
      ? []
      : chave.startsWith("#")
        ? [fatiaAtual.feicoes[Number(chave.slice(1))]].filter(Boolean)
        : fatiaAtual.feicoes.filter((f) => f.properties?.n === chave);

  function pintar(fatia: Fatia | undefined, tema: boolean, estilo: NomeDoEstilo = "atual") {
    if (fatia !== fatiaAtual) {
      if (sob?.startsWith("#")) sob = null;
      if (selecionada?.startsWith("#")) selecionada = null;
    }
    fatiaAtual = fatia;
    claro = tema;
    estiloAtual = estilo;
    nomesSujos = true;
    historicos = fatia ? fatia.feicoes.map((f, i) => ({ b: caixa(f), i })) : [];
    const t = temaDoEstilo(estilo, claro);
    const novo = estilo !== "atual";
    ctx.fillStyle = t.oceano;
    ctx.fillRect(0, 0, TW, TH);
    const mundoTodo = { x: 0, y: 0, w: TW, h: TH };
    if (novo && rasters) pintarPlataforma(ctx, rasters, t, mundoTodo);
    ctx.beginPath();
    caminho(geoGraticule10());
    ctx.strokeStyle = t.graticula;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (novo) pintarCosta(ctx, caminho, fatia?.feicoes ?? atual.current.mundo, t, 3);
    if (fatia) {
      const vazio = new Set<string>();
      const tm = novo ? t : undefined;
      pintarFeicoes(ctx, caminho, fatia.feicoes.filter((f) => !precisaoBaixa(f)), fatia.cores, vazio, false, claro, 3, tm);
      pintarFeicoes(ctx, caminho, fatia.feicoes.filter(precisaoBaixa), fatia.cores, vazio, true, claro, 3, tm);
    } else {
      ctx.beginPath();
      for (const f of atual.current.mundo) caminho(f);
      ctx.fillStyle = claro ? "#e3e7ec" : "#16203a";
      ctx.fill();
    }
    if (novo && rasters) pintarSombreado(ctx, rasters, t, mundoTodo);
    if (novo) pintarGranulado(ctx, TW, TH, t.granulado);
    textura.needsUpdate = true;

    estrelas.visible = t.estrelas > 0;
    (estrelas.material as THREE.PointsMaterial).opacity = t.estrelas;
    ambiente.intensity = t.luz.ambiente;
    sol.intensity = t.luz.sol;
    sol.position.set(...t.luz.posicao);
    material.specular.set(t.especular);
    material.shininess = t.brilhoEspecular;
    const at = atmosfera.material as THREE.ShaderMaterial;
    at.uniforms.cor.value.set(t.atmosfera.cor);
    at.uniforms.forca.value = t.atmosfera.forca;
    at.blending = t.atmosfera.aditiva ? THREE.AdditiveBlending : THREE.NormalBlending;
    at.needsUpdate = true;
    /* A casca de 1,12 foi afinada para o shader de halo; os estilos novos a encolhem para um anel fino. */
    atmosfera.scale.setScalar(novo ? t.atmosfera.raio / 1.12 : 1);
    const lm = limbo.material as THREE.ShaderMaterial;
    limbo.visible = novo;
    lm.uniforms.cor.value.set(t.atmosfera.cor);
    lm.uniforms.forca.value = claro ? 0.35 : 0.9;
    lm.uniforms.sol.value.set(...t.luz.posicao).normalize();
    renderer.toneMapping = t.toneMapping ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    renderer.toneMappingExposure = t.exposicao;
    forcaRelevo = t.relevo;
    if (novo && (forcaRelevo > 0 || t.sombreado || t.profundidade)) pedirRasters();
    aplicarRelevo();
    pintarSobre();
  }

  function pintarSobre() {
    cs.clearRect(0, 0, OW, OH);
    if (sob && sob !== selecionada) {
      cs.beginPath();
      for (const f of partesDe(sob)) caminhoSobre(f);
      cs.fillStyle = claro ? "rgba(19,32,58,.10)" : "rgba(255,255,255,.14)";
      cs.fill();
      cs.strokeStyle = claro ? "rgba(19,32,58,.55)" : "rgba(255,255,255,.7)";
      cs.lineWidth = 1.4;
      cs.stroke();
    }
    if (selecionada) {
      cs.beginPath();
      for (const f of partesDe(selecionada)) caminhoSobre(f);
      cs.fillStyle = claro ? "rgba(180,83,10,.16)" : "rgba(251,191,36,.2)";
      cs.fill();
      cs.strokeStyle = claro ? AMBAR.claro : AMBAR.escuro;
      cs.lineWidth = 2.4;
      cs.stroke();
    }
    texSobre.needsUpdate = true;
  }

  function limpar(g: THREE.Group) {
    for (const o of g.children) {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material)?.dispose();
    }
    g.clear();
  }

  function materialDoArco(tipo: ArcoDeConexao["tipo"], cor: string) {
    return new THREE.ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        cor: { value: new THREE.Color(cor) },
        traco: { value: tipo === "inspirou" ? 1 : tipo === "deslocou-para" ? 2 : 0 },
      },
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      /* Cheio para "levou a", tracejado para "inspirou", pontilhado para "deslocou para"; o pulso anda da causa para o efeito. */
      fragmentShader: `uniform float t; uniform vec3 cor; uniform float traco; varying vec2 vU;
        void main(){
          if (traco > 0.5) { float f = fract(vU.x * (traco > 1.5 ? 90.0 : 34.0)); if (f > (traco > 1.5 ? 0.35 : 0.6)) discard; }
          float pulso = smoothstep(0.82, 1.0, fract(vU.x - t * 0.45));
          gl_FragColor = vec4(cor, 0.55 + 0.45 * pulso);
        }`,
      transparent: true,
      depthWrite: false,
    });
  }

  function marcar(eventos: readonly Evento[], foco: string | null, arcos: readonly ArcoDeConexao[], tema: boolean) {
    limpar(grupoEventos);
    limpar(grupoArcos);
    const cor = tema ? AMBAR.claro : AMBAR.escuro;
    for (const e of eventos) {
      const focado = e.id === foco;
      const ponto = new THREE.Mesh(new THREE.SphereGeometry(focado ? 0.009 : 0.0065, 16, 12), new THREE.MeshBasicMaterial({ color: cor }));
      ponto.position.copy(vetor(e.ponto[0], e.ponto[1], 1.003));
      /* Alvo de clique maior que o ponto; invisível mas atingível pelo raio. */
      const alvo = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 12, 8),
        new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: focado ? 0.35 : 0, depthWrite: false })
      );
      alvo.position.copy(ponto.position);
      alvo.userData.evento = e;
      grupoEventos.add(ponto, alvo);
    }
    for (const a of arcos) {
      const interp = geoInterpolate(a.de.ponto, a.para.ponto);
      const dist = geoDistance(a.de.ponto, a.para.ponto);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const s = i / 64;
        const [lo, la] = interp(s);
        pts.push(vetor(lo, la, 1.004 + Math.sin(Math.PI * s) * (0.04 + dist * 0.18)));
      }
      grupoArcos.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 128, 0.0035, 8), materialDoArco(a.tipo, cor)));
      const outro = a.de.id === foco ? a.para : a.de;
      const anel = new THREE.Mesh(
        new THREE.RingGeometry(0.012, 0.017, 32),
        new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      anel.position.copy(vetor(outro.ponto[0], outro.ponto[1], 1.004));
      anel.lookAt(0, 0, 0);
      grupoArcos.add(anel);
    }
  }

  function voarPara(lon: number, lat: number) {
    altitudeAlvo = null;
    voo = { de: camera.position.clone(), para: vetor(lon, lat, Math.max(2.4, Math.min(camera.position.length(), DISTANCIA))), t: 0 };
  }

  /* Ponteiro. */
  const raio = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function mirar(x: number, y: number) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ndc, camera);
    const alvos = grupoEventos.children.filter((o) => o.userData.evento);
    const h = raio.intersectObjects([globo, ...alvos], false)[0];
    if (!h) return null;
    if (h.object.userData.evento) return { evento: h.object.userData.evento as Evento, moderno: null, hist: null };
    const lon = h.uv!.x * 360 - 180;
    const lat = h.uv!.y * 180 - 90;
    const moderno = modernos.find((m) => naCaixa(m.b, lon, lat) && geoContains(m.f, [lon, lat]))?.f ?? null;
    const fs = fatiaAtual?.feicoes;
    const hist = fs ? historicos.find(({ b, i }) => naCaixa(b, lon, lat) && geoContains(fs[i], [lon, lat]))?.i ?? null : null;
    return { evento: null, moderno, hist };
  }

  const tela3d = renderer.domElement;
  let pendente = 0;
  const aoMover = (ev: PointerEvent) => {
    if (pendente) return;
    pendente = requestAnimationFrame(() => {
      pendente = 0;
      if (ev.buttons) return;
      const m = mirar(ev.clientX, ev.clientY);
      const novo = chaveDe(m?.hist ?? null);
      if (novo !== sob) {
        sob = novo;
        pintarSobre();
      }
      atual.current.onSob(m?.hist ?? null);
      tela3d.style.cursor = m?.evento || m?.moderno ? "pointer" : "grab";
    });
  };
  const aoSair = () => {
    sob = null;
    pintarSobre();
    atual.current.onSob(null);
  };
  let toque: { x: number; y: number; t: number } | null = null;
  const aoPressionar = (ev: PointerEvent) => (toque = { x: ev.clientX, y: ev.clientY, t: performance.now() });
  /* Clique é pressionar e soltar sem arrastar: girar o globo não pode abrir país. */
  const aoSoltar = (ev: PointerEvent) => {
    if (!toque || Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y) > 5 || performance.now() - toque.t > 500) return;
    const m = mirar(ev.clientX, ev.clientY);
    if (m?.evento) atual.current.onFocarEvento(m.evento.id);
    else {
      selecionada = chaveDe(m?.hist ?? null);
      pintarSobre();
      const h = m?.hist ?? null;
      atual.current.onClicar(m?.moderno ?? null, h === null ? null : (fatiaAtual?.feicoes[h]?.properties?.n ?? null));
    }
  };
  const aoDuplo = (ev: MouseEvent) => {
    const m = mirar(ev.clientX, ev.clientY);
    if (m?.moderno) atual.current.onAbrir(m.moderno);
  };
  tela3d.addEventListener("pointermove", aoMover);
  tela3d.addEventListener("pointerleave", aoSair);
  tela3d.addEventListener("pointerdown", aoPressionar);
  tela3d.addEventListener("pointerup", aoSoltar);
  tela3d.addEventListener("dblclick", aoDuplo);

  const aoRodar = (ev: WheelEvent) => {
    ev.preventDefault();
    pedirAltitude(fatorDaRoda(ev));
  };
  /* Pinça: a razão entre as distâncias dos dedos, de um evento para o outro. */
  const dedos = new Map<number, [number, number]>();
  let distDedos = 0;
  const medirDedos = () => {
    const [a, b] = [...dedos.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const aoTocar = (ev: PointerEvent) => {
    if (ev.pointerType !== "touch") return;
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2) distDedos = medirDedos();
  };
  const aoArrastarDedo = (ev: PointerEvent) => {
    if (!dedos.has(ev.pointerId)) return;
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size !== 2) return;
    const d = medirDedos();
    if (distDedos > 0 && d > 0) pedirAltitude(d / distDedos);
    distDedos = d;
  };
  const aoSoltarDedo = (ev: PointerEvent) => {
    dedos.delete(ev.pointerId);
    distDedos = dedos.size === 2 ? medirDedos() : 0;
  };
  tela3d.addEventListener("wheel", aoRodar, { passive: false });
  tela3d.addEventListener("pointerdown", aoTocar);
  tela3d.addEventListener("pointermove", aoArrastarDedo);
  tela3d.addEventListener("pointerup", aoSoltarDedo);
  tela3d.addEventListener("pointercancel", aoSoltarDedo);

  /*
   * Os nomes, numa camada 2D por cima do WebGL — texto na textura ficaria
   * borrado de perto e não poderia sumir com o zoom. Recolocados só quando a
   * câmera anda ou a fatia muda; parado, o globo não gasta nada com eles.
   *
   * A revelação vem da altitude relativa à de abertura: com o globo inteiro à
   * vista não há nome nenhum, e eles nascem entre 1,3× e 1,9× mais perto.
   */
  const telaNomes = document.createElement("canvas");
  telaNomes.style.cssText = "position:absolute;inset:0;pointer-events:none";
  el.appendChild(telaNomes);
  const ctxNomes = telaNomes.getContext("2d");
  let medir = ctxNomes ? criarMedidor(ctxNomes) : null;
  let tamNomes = { l: p0.largura, a: p0.altura };
  const dimensionarNomes = (l: number, a: number) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    telaNomes.width = Math.round(l * dpr);
    telaNomes.height = Math.round(a * dpr);
    telaNomes.style.width = `${l}px`;
    telaNomes.style.height = `${a}px`;
    tamNomes = { l, a };
    nomesSujos = true;
  };
  dimensionarNomes(p0.largura, p0.altura);
  const altitudeDeAbertura = inicial - 1;
  const ultimaCamera = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  let haNomes = false;
  const naTela = (v: THREE.Vector3): [number, number] => {
    tmpB.copy(v).project(camera);
    return [((tmpB.x + 1) / 2) * tamNomes.l, ((1 - tmpB.y) / 2) * tamNomes.a];
  };
  /** Cosseno entre o ponto e a câmera; o horizonte fica em 1/|câmera|. */
  const voltado = (lon: number, lat: number) => {
    tmpA.copy(vetor(lon, lat, 1));
    return tmpA.dot(camera.position) / camera.position.length();
  };
  const vistaDoGlobo: VistaDeRotulos = {
    get largura() {
      return tamNomes.l;
    },
    get altura() {
      return tamNomes.a;
    },
    projetar: ([lon, lat]) => {
      const c = voltado(lon, lat);
      return c > 1 / camera.position.length() ? naTela(tmpA) : null;
    },
    escalaEm: ([lon, lat]) => {
      const horizonte = 1 / camera.position.length();
      const c = voltado(lon, lat);
      if (c <= horizonte) return null;
      const [x0, y0] = naTela(tmpA);
      const [x1, y1] = naTela(vetor(lon + 0.5, lat, 1));
      const [x2, y2] = naTela(vetor(lon, lat > 89 ? lat - 0.5 : lat + 0.5, 1));
      return {
        x: Math.hypot(x1 - x0, y1 - y0) / 0.5,
        y: Math.hypot(x2 - x0, y2 - y0) / 0.5,
        /* Some antes do horizonte, onde o escorço espremeria o nome. */
        fade: rampa(c, horizonte, horizonte + 0.25),
      };
    },
  };
  const atualizarNomes = () => {
    if (!ctxNomes || !medir) return;
    const mudou = nomesSujos || ultimaCamera.distanceToSquared(camera.position) > 1e-10;
    if (!mudou) return;
    nomesSujos = false;
    ultimaCamera.copy(camera.position);
    const revelacao = fatiaAtual ? rampa(altitudeDeAbertura / (camera.position.length() - 1), 1.3, 1.9) : 0;
    if (revelacao <= 0 && !haNomes) return;
    const dpr = telaNomes.width / tamNomes.l;
    ctxNomes.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxNomes.clearRect(0, 0, tamNomes.l, tamNomes.a);
    haNomes = false;
    if (revelacao <= 0 || !fatiaAtual) return;
    const rotulos = colocarRotulosNaVista({
      feicoes: fatiaAtual.feicoes,
      vista: vistaDoGlobo,
      medir,
      fonte: FONTE,
      ...REVELAR,
      revelacao,
      exibir: atual.current.exibir,
    });
    desenharRotulos(ctxNomes, rotulos, claro);
    haNomes = rotulos.length > 0;
  };
  /* A fonte da web pode chegar depois do primeiro desenho: mede de novo. */
  void document.fonts?.ready.then(() => {
    if (ctxNomes) medir = criarMedidor(ctxNomes);
    nomesSujos = true;
  });

  const relogio = new THREE.Clock();
  let quadro = 0;
  const desenhar = () => {
    const dt = relogio.getDelta();
    if (voo) {
      voo.t = Math.min(1, voo.t + dt / 1.1);
      const s = 1 - Math.pow(1 - voo.t, 3);
      const r = THREE.MathUtils.lerp(voo.de.length(), voo.para.length(), s);
      camera.position.copy(voo.de.clone().normalize().lerp(voo.para.clone().normalize(), s).normalize().multiplyScalar(r));
      if (voo.t >= 1) voo = null;
    } else if (altitudeAlvo !== null) {
      /* Amortecimento exponencial: ~90% do caminho em 0,2 s, independente do fps. */
      const alt = camera.position.length() - 1;
      const proxima = alt + (altitudeAlvo - alt) * (1 - Math.exp(-dt * 12));
      camera.position.setLength(1 + proxima);
      if (Math.abs(altitudeAlvo - proxima) < 1e-4) altitudeAlvo = null;
    }
    /* Perto da superfície o mesmo arrasto giraria o mundo rápido demais. */
    controles.rotateSpeed = 0.45 * THREE.MathUtils.clamp((camera.position.length() - 1) / 2.9, 0.12, 1);
    controles.update();
    atualizarNomes();
    const t = relogio.elapsedTime;
    for (const o of grupoArcos.children) {
      const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
      if (u?.t) u.t.value = t;
    }
    renderer.render(cena, camera);
    quadro = requestAnimationFrame(desenhar);
  };

  pintar(p0.fatia, p0.claro, p0.estilo);
  desenhar();

  return {
    pintar,
    marcar,
    voarPara,
    /* O Atlas só diz quando a seleção acaba (cartão fechado); o que destacar, o clique já decidiu. */
    destacar(f: PaisFeature | null) {
      if (!f) selecionada = null;
      pintarSobre();
    },
    /* O idioma mudou: os mesmos lugares, outros nomes. */
    renomear() {
      nomesSujos = true;
    },
    tamanho(l: number, a: number) {
      renderer.setSize(l, a);
      dimensionarNomes(l, a);
      camera.aspect = l / a;
      camera.updateProjectionMatrix();
    },
    desmontar() {
      cancelAnimationFrame(quadro);
      cancelAnimationFrame(pendente);
      tela3d.removeEventListener("pointermove", aoMover);
      tela3d.removeEventListener("pointerleave", aoSair);
      tela3d.removeEventListener("pointerdown", aoPressionar);
      tela3d.removeEventListener("pointerup", aoSoltar);
      tela3d.removeEventListener("dblclick", aoDuplo);
      tela3d.removeEventListener("wheel", aoRodar);
      tela3d.removeEventListener("pointerdown", aoTocar);
      tela3d.removeEventListener("pointermove", aoArrastarDedo);
      tela3d.removeEventListener("pointerup", aoSoltarDedo);
      tela3d.removeEventListener("pointercancel", aoSoltarDedo);
      controles.dispose();
      telaNomes.remove();
      limpar(grupoEventos);
      limpar(grupoArcos);
      cena.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose();
      });
      textura.dispose();
      brilho.dispose();
      relevo?.dispose();
      texSobre.dispose();
      renderer.dispose();
      tela3d.remove();
    },
  };
}
