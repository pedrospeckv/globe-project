import { definirTextos } from "@/lib/i18n/textos";

/** Textos do CartaoDoPais (cartão do país selecionado). Português é a referência. */
export const TEXTOS_CARTAO_DO_PAIS = definirTextos({
  pt: {
    paisSelecionado: "País selecionado",
    pontoEm: "Neste ponto em {ano}: ",
    semDossie:
      "Este território ainda não tem dossiê no atlas. É um dos casos abertos a contribuição.",
    intervalo: "{inicio} a {fim}",
    hoje: "hoje",
    naoExistia: "{nome} não existia nesta data.",
    abrirDossie: "Abrir dossiê →",
    comoContribuir: "Como contribuir",
    perguntar: "Perguntar",
    fechar: "Fechar",
  },
  en: {
    paisSelecionado: "Selected country",
    pontoEm: "At this point in {ano}: ",
    semDossie:
      "This territory has no dossier in the atlas yet. It is one of the open cases for contribution.",
    intervalo: "{inicio} to {fim}",
    hoje: "today",
    naoExistia: "{nome} did not exist on this date.",
    abrirDossie: "Open dossier →",
    comoContribuir: "How to contribute",
    perguntar: "Ask",
    fechar: "Close",
  },
  es: {
    paisSelecionado: "País seleccionado",
    pontoEm: "En este punto en {ano}: ",
    semDossie:
      "Este territorio todavía no tiene dossier en el atlas. Es uno de los casos abiertos a contribuciones.",
    intervalo: "{inicio} a {fim}",
    hoje: "hoy",
    naoExistia: "{nome} no existía en esta fecha.",
    abrirDossie: "Abrir dossier →",
    comoContribuir: "Cómo contribuir",
    perguntar: "Preguntar",
    fechar: "Cerrar",
  },
});
