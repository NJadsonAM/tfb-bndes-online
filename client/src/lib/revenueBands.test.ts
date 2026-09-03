import { describe, expect, it } from "vitest";
import { revenueBandFor, revenueMatchesSize } from "./revenueBands";

describe("faixas de receita por porte", () => {
  it("classifica Microempresa até R$ 360 mil", () => {
    const band = revenueBandFor("Microempresa");
    expect(revenueMatchesSize(360_000, band)).toBe(true);
    expect(revenueMatchesSize(360_000.01, band)).toBe(false);
  });

  it("classifica Pequena Empresa acima de R$ 360 mil até R$ 4,8 milhões", () => {
    const band = revenueBandFor("Pequena Empresa");
    expect(revenueMatchesSize(360_000, band)).toBe(false);
    expect(revenueMatchesSize(360_000.01, band)).toBe(true);
    expect(revenueMatchesSize(4_800_000, band)).toBe(true);
    expect(revenueMatchesSize(4_800_000.01, band)).toBe(false);
  });

  it("classifica Média Empresa I e II nos limites corretos", () => {
    expect(revenueMatchesSize(4_800_000.01, revenueBandFor("Média Empresa I"))).toBe(true);
    expect(revenueMatchesSize(90_000_000, revenueBandFor("Média Empresa I"))).toBe(true);
    expect(revenueMatchesSize(90_000_000.01, revenueBandFor("Média Empresa II"))).toBe(true);
    expect(revenueMatchesSize(300_000_000, revenueBandFor("Média Empresa II"))).toBe(true);
  });

  it("classifica Grande Empresa acima de R$ 300 milhões", () => {
    const band = revenueBandFor("Grande Empresa");
    expect(revenueMatchesSize(300_000_000, band)).toBe(false);
    expect(revenueMatchesSize(300_000_000.01, band)).toBe(true);
  });

  it("usa Microempresa como fallback para porte desconhecido", () => {
    expect(revenueBandFor("desconhecido").label).toBe("Até R$ 360.000,00");
  });
});
