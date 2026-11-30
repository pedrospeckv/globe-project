// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { CapaDaObra } from "./CapaDaObra";

const imagem = {
  url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Capa.jpg/800px-Capa.jpg",
  alt: "Folha de rosto da edição de 1862",
  credito: "Pierre-Jules Hetzel · Wikimedia Commons",
  licenca: "Public domain",
  origem: "https://commons.wikimedia.org/wiki/File:Capa.jpg",
};

describe("CapaDaObra", () => {
  it("mostra a imagem com descrição, e crédito e licença sempre à vista", () => {
    const { container } = render(<CapaDaObra imagem={imagem} />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).toBe(imagem.url);
    expect(img.getAttribute("alt")).toBe(imagem.alt);
    const legenda = container.querySelector("figcaption")!;
    expect(legenda.textContent).toContain("Pierre-Jules Hetzel");
    expect(legenda.textContent).toContain("Public domain");
    expect(legenda.querySelector("a")!.getAttribute("href")).toBe(imagem.origem);
  });

  it("sem página de origem, o crédito vira texto e a licença continua", () => {
    const { container } = render(<CapaDaObra imagem={{ ...imagem, origem: undefined }} />);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toContain("Public domain");
  });
});
