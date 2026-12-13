import { geoContains, geoDistance } from "d3-geo";
import type { Evento } from "@/lib/conteudo/evento";
import { paraPoligonos, prepararMundo, type PaisFeature } from "./mundo";
import type { Alpha3, PaisIdentificado } from "./iso";
import { DISPUTAS } from "./disputas";

/**
 * Quem é o dono de um evento: `paises[0]`, que tem de ser o país de hoje mais
 * próximo do ponto. É a regra que deixa subagentes escreverem eventos em
 * paralelo, um arquivo por país, sem que dois escrevam o mesmo acontecimento —
 * ver `docs/superpowers/specs/2026-11-25-eventos-e-ligacoes-design.md` §2.
 *
 * "Mais próximo", e não "dentro", porque o contorno de 110m é grosseiro: põe
 * Recife no mar e pode pôr Estrasburgo do outro lado do Reno. A tolerância diz
 * quanto mais longe que o vizinho mais próximo o dono declarado pode estar.
 * Cobre cidade de fronteira, cidade costeira e batalha naval com uma regra só.
 *
 * Medido nos 100 eventos de 2026-11-25: o único falso alarme foi Kansala, na
 * Guiné-Bissau real e a 54 km dela no contorno de 110m; os sete donos errados
 * de verdade ficavam a 233 km ou mais. A régua não separa Gâmbia de Senegal —
 * nenhuma régua de 110m separa —, e não precisa: pega o evento escrito no
 * arquivo do país errado, que é o defeito que o lote produz.
 *
 * ponytail: calibrado com uma amostra pequena. Novo falso alarme em país
 * pequeno é este número; o próximo passo seria medir no 50m.
 */
export const TOLERANCIA_KM = 60;

const KM_POR_RADIANO = 6371;

export interface Candidato {
  nome: string;
  /** País do atlas dono da feição; ausente quando ela não é de ninguém do atlas. */
  alpha3?: Alpha3;
  /**
   * Feição sem código ISO (Kosovo, Chipre do Norte, Somalilândia) ou recorte
   * disputado (Crimeia). Ali a máquina não escolhe dono: escolher o vizinho
   * mais próximo seria tomar lado por acidente de geometria.
   */
  aDecidir: boolean;
  feature: PaisFeature;
  vertices: [number, number][];
}

/** As feições do mundo de hoje, cada uma com quem a reclama no atlas. */
export function candidatosDoMundo(
  mundo: PaisFeature[],
  doAtlas: readonly PaisIdentificado[]
): Candidato[] {
  const { paises, resto } = prepararMundo(mundo, doAtlas);
  const lista: Candidato[] = [];
  const somar = (feature: PaisFeature, nome: string, alpha3: Alpha3 | undefined, aDecidir: boolean) =>
    lista.push({
      nome,
      alpha3,
      aDecidir,
      feature,
      vertices: paraPoligonos(feature.geometry).flat(2) as [number, number][],
    });

  for (const p of paises) {
    const nome = p.original.properties?.name ?? p.alpha3;
    // `principal` já vem sem o recorte disputado, então a Crimeia não empata
    // com a Rússia: ela é candidata própria, logo abaixo.
    if (p.principal) somar(p.principal, nome, p.alpha3, false);
    if (p.ultramar) somar(p.ultramar, nome, p.alpha3, false);
    for (const d of p.disputados) somar(d.feature, d.disputa.nome, undefined, true);
  }
  for (const f of resto) {
    somar(f, f.properties?.name ?? "(sem nome na base)", undefined, f.id === undefined);
  }
  return lista;
}

/**
 * ponytail: varre todos os vértices de todas as feições por evento (~10 mil).
 * Com 2 mil eventos ainda é coisa de segundos no `validar`; se passar disso,
 * descartar feição pela caixa envolvente antes de medir.
 */
function distanciaKm(c: Candidato, ponto: [number, number]): number {
  if (geoContains(c.feature, ponto)) return 0;
  let min = Infinity;
  for (const v of c.vertices) min = Math.min(min, geoDistance(ponto, v));
  return min * KM_POR_RADIANO;
}

export interface ConferenciaDeDonos {
  /** Reprovam o build. */
  problemas: string[];
  /** Não reprovam: o validador lista, e um humano confere o dono declarado. */
  aDecidir: string[];
}

export function conferirDonos(
  candidatos: readonly Candidato[],
  eventos: readonly Evento[]
): ConferenciaDeDonos {
  const problemas: string[] = [];
  const aDecidir: string[] = [];

  for (const e of eventos) {
    const dono = e.paises[0];
    const medidas = candidatos.map((c) => ({ c, km: distanciaKm(c, e.ponto) }));
    const perto = medidas.reduce((a, b) => (b.km < a.km ? b : a));

    if (perto.c.aDecidir) {
      aDecidir.push(`${e.id}: cai em ${perto.c.nome}, declarado ${dono}`);
      continue;
    }

    const doDono = medidas.filter((m) => m.c.alpha3 === dono).map((m) => m.km);
    // País sem geometria no mapa: a integridade já acusa país fora do atlas.
    if (doDono.length === 0) continue;

    const kmDono = Math.min(...doDono);
    if (kmDono - perto.km > TOLERANCIA_KM && perto.c.alpha3 && naMesmaDisputa(dono, perto.c.alpha3, e.ponto)) {
      aDecidir.push(`${e.id}: cai em ${perto.c.nome}, declarado ${dono}, em território disputado`);
      continue;
    }
    if (kmDono - perto.km > TOLERANCIA_KM) {
      const onde = perto.km === 0 ? "dentro de" : `a ${Math.round(perto.km)} km de`;
      const semDossie = perto.c.alpha3 ? "" : ", que não tem dossiê no atlas";
      problemas.push(
        `evento "${e.id}" declara ${dono} como dono, mas o ponto fica a ` +
          `${Math.round(kmDono)} km dele e ${onde} ${perto.c.nome}${semDossie}`
      );
    }
  }

  return { problemas, aDecidir };
}

/** As duas partes estão numa disputa sem recorte com raio, e o ponto cai nele. */
function naMesmaDisputa(a: Alpha3, b: Alpha3, ponto: [number, number]): boolean {
  return DISPUTAS.some(
    (d) =>
      d.recorte === "nenhum" &&
      d.raioKm !== undefined &&
      d.paises.includes(a) &&
      d.paises.includes(b) &&
      geoDistance(d.centro, ponto) * KM_POR_RADIANO <= d.raioKm
  );
}
