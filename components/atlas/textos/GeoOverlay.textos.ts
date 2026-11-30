import { definirTextos } from "@/lib/i18n/textos";

/** Textos do GeoOverlay (rótulos e títulos da camada de mapa). Português é a referência. */
export const TEXTOS_GEO_OVERLAY = definirTextos({
  pt: {
    territorioDividido: "{sigla} — território dividido",
    soberaniaDisputada: "{nome} — soberania disputada",
    soberaniaDisputadaSemGeometria: "{nome} — soberania disputada, sem geometria na base",
    ilhaDisputadaAdministrada: "{nome} — soberania disputada, administrada por {poder}",
    ilhaRotulo: "{nome} — {quem}",
    poderComVinculo: "{poder} ({vinculo})",
    semSoberania: "sem soberania exercida",
    nacaoComOutroNome: "{nome} ({outro}) — nação sem contorno próprio na base",
    nacao: "{nome} — nação sem contorno próprio na base",
  },
  en: {
    territorioDividido: "{sigla} — divided territory",
    soberaniaDisputada: "{nome} — disputed sovereignty",
    soberaniaDisputadaSemGeometria: "{nome} — disputed sovereignty, no geometry in the base map",
    ilhaDisputadaAdministrada: "{nome} — disputed sovereignty, administered by {poder}",
    ilhaRotulo: "{nome} — {quem}",
    poderComVinculo: "{poder} ({vinculo})",
    semSoberania: "no sovereignty exercised",
    nacaoComOutroNome: "{nome} ({outro}) — nation with no outline of its own in the base map",
    nacao: "{nome} — nation with no outline of its own in the base map",
  },
  es: {
    territorioDividido: "{sigla} — territorio dividido",
    soberaniaDisputada: "{nome} — soberanía disputada",
    soberaniaDisputadaSemGeometria: "{nome} — soberanía disputada, sin geometría en la base",
    ilhaDisputadaAdministrada: "{nome} — soberanía disputada, administrada por {poder}",
    ilhaRotulo: "{nome} — {quem}",
    poderComVinculo: "{poder} ({vinculo})",
    semSoberania: "sin soberanía ejercida",
    nacaoComOutroNome: "{nome} ({outro}) — nación sin contorno propio en la base",
    nacao: "{nome} — nación sin contorno propio en la base",
  },
});
