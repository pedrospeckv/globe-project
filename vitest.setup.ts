/*
 * Os testes de componente leem os textos em português, que é o idioma de
 * referência. O jsdom diz que o navegador fala inglês, e o atlas obedeceria.
 */
if (typeof navigator !== "undefined") {
  Object.defineProperty(navigator, "languages", { value: ["pt-BR"], configurable: true });
  Object.defineProperty(navigator, "language", { value: "pt-BR", configurable: true });
}
