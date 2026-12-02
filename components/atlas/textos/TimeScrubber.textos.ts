import { definirTextos } from "@/lib/i18n/textos";

/** Textos do TimeScrubber (barra de tempo). Português é a referência. */
export const TEXTOS_TIME_SCRUBBER = definirTextos({
  pt: {
    irParaData: "Ir para a data",
    exemploData: "1206, 221 a.C., 1500-04-22",
    ir: "Ir",
    reproduzir: "Reproduzir",
    pausar: "Pausar",
    linhaDoTempo: "Linha do tempo",
  },
  en: {
    irParaData: "Go to date",
    exemploData: "1206, 221 BC, 1500-04-22",
    ir: "Go",
    reproduzir: "Play",
    pausar: "Pause",
    linhaDoTempo: "Timeline",
  },
  es: {
    irParaData: "Ir a la fecha",
    exemploData: "1206, 221 a. C., 1500-04-22",
    ir: "Ir",
    reproduzir: "Reproducir",
    pausar: "Pausar",
    linhaDoTempo: "Línea del tiempo",
  },
});
