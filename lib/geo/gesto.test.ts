import { describe, expect, it } from "vitest";
import { fatorDaRoda } from "./gesto";

const roda = (deltaY: number, extra: Partial<WheelEvent> = {}) =>
  fatorDaRoda({ deltaY, deltaMode: 0, ctrlKey: false, ...extra });

describe("fatorDaRoda", () => {
  it("um dente de mouse aproxima pouco, não 25%", () => {
    expect(roda(-100)).toBeGreaterThan(1.1);
    expect(roda(-100)).toBeLessThan(1.2);
  });

  it("é proporcional: 40 tiques de trackpad equivalem ao delta somado", () => {
    const tiques = Array.from({ length: 40 }, () => roda(-4)).reduce((a, b) => a * b, 1);
    expect(tiques).toBeCloseTo(roda(-160), 6);
    expect(tiques).toBeLessThan(1.3);
  });

  it("afastar é o inverso de aproximar", () => {
    expect(roda(50) * roda(-50)).toBeCloseTo(1, 10);
  });

  it("pinça de trackpad (ctrlKey) conta mais por pixel, e o passo tem teto", () => {
    expect(roda(-10, { ctrlKey: true })).toBeGreaterThan(roda(-10));
    expect(roda(-100000)).toBeCloseTo(Math.exp(0.3), 10);
  });

  it("delta em linhas vira pixels", () => {
    expect(roda(-3, { deltaMode: 1 })).toBeCloseTo(roda(-48), 10);
  });
});
