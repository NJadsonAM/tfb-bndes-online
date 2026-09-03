import { describe, expect, it } from "vitest";
import { annualRateFor, calculateCapitalYield, calculateSimulation, calculateXirr, canUseTfb, PRODUCTS, tfbForMonths } from "../shared/simulator";
import { BCB_SELIC_SOURCE_URL, cacheToApi, selectOfficialSelic } from "./tfb";

describe("cache oficial da Selic", () => {
  it("ignora registros futuros e seleciona o último registro válido", () => {
    const point = selectOfficialSelic([
      { data: "16/09/2026", valor: 14 },
      { data: "15/08/2026", valor: 13.75 },
    ], new Date("2026-08-17T12:00:00Z"));
    expect(point).toEqual({ data: "15/08/2026", valor: 13.75 });
  });

  it("expõe a cotação, a data e a fonte do Banco Central", () => {
    const row = {
      tfb36_30: 15, tfb60_30: 16, tfb84_30: 17, tfb120_30: 18,
      tfb36_90: 15.2, tfb60_90: 16.2, tfb84_90: 17.2, tfb120_90: 18.2,
      quoteDate: "17.08.2026", sourceUrl: "https://www.bndes.gov.br/", synchronizedAt: new Date(),
      selicRate: 14, selicQuoteDate: "16/09/2026", selicSourceUrl: BCB_SELIC_SOURCE_URL,
    };
    const result = cacheToApi(row as never);
    expect(result?.selicRate).toBe(14);
    expect(result?.selicQuoteDate).toBe("16/09/2026");
    expect(result?.selicSourceUrl).toBe(BCB_SELIC_SOURCE_URL);
  });
});

describe("estado de sincronização da TFB", () => {
  it("bloqueia quando não há cache ou quando o cache é antigo", () => {
    expect(canUseTfb(null)).toBe(false);
    expect(canUseTfb({ isSynchronizedToday: false })).toBe(false);
    expect(canUseTfb({ isSynchronizedToday: true })).toBe(true);
  });
});

describe("TFB por prazo", () => {
  const rates = { tfb36: 15, tfb60: 16, tfb84: 17, tfb120: 18 };

  it("seleciona a faixa correta nos limites de prazo", () => {
    expect(tfbForMonths(rates, 36)).toBe(15);
    expect(tfbForMonths(rates, 60)).toBe(16);
    expect(tfbForMonths(rates, 84)).toBe(17);
    expect(tfbForMonths(rates, 120)).toBe(18);
  });
});

describe("rendimento da Cota Capital", () => {
  it("converte a Selic anual para taxa mensal e acumula o capital", () => {
    const result = calculateCapitalYield({ amount: 50000, months: 60, annualSelic: 14, interestOperation: 19904.053, iofOperation: 1686.5 });
    expect(result.schedule).toHaveLength(60);
    expect(result.monthlyRate * 100).toBeCloseTo(1.0979, 3);
    expect(result.finalCapital).toBeGreaterThan(result.initialCapital);
    expect(result.capitalGain).toBeCloseTo(result.finalCapital - result.initialCapital, 6);
    expect(result.costGainDifference).toBeCloseTo(result.capitalGain - result.interestOperation - result.iofOperation, 6);
  });
});

describe("composição da taxa do Move Motoristas", () => {
  it("mantém a taxa fixa quando o spread da cooperativa é zero", () => {
    const product = PRODUCTS.move;
    const subproduct = product.subproducts[0]!;
    expect(annualRateFor({ product, subproduct, tfb: null, cooperativeSpread: 0 })).toBe(2.5);
  });

  it("soma o spread da cooperativa à taxa fixa, sem depender da TFB", () => {
    const product = PRODUCTS.move;
    const subproduct = product.subproducts[0]!;
    expect(annualRateFor({ product, subproduct, tfb: null, cooperativeSpread: 3 })).toBe(5.5);
    expect(annualRateFor({ product, subproduct, tfb: 99, cooperativeSpread: 3 })).toBe(5.5);
  });
});

describe("CET pela TIR/XIRR", () => {
  it("calcula 10% a.a. em fluxo anual conhecido", () => {
    const result = calculateXirr([
      { amount: 10_000, date: "2026-01-01T00:00:00Z" },
      { amount: -11_000, date: "2027-01-01T00:00:00Z" },
    ]);
    expect(result).not.toBeNull();
    expect(result! * 100).toBeCloseTo(10, 4);
  });

  it("calcula o CET anualizado a partir do fluxo líquido e das parcelas", () => {
    const result = calculateSimulation({ amount: 10_000, term: 12, grace: 0, periodicity: "mensal", amortization: "SAC", annualRate: 12, iofExempt: false, startDate: "2026-01-01T00:00:00Z" });
    expect(result.effectiveAnnualRate).toBeGreaterThan(12);
    expect(result.schedule[0]?.paymentDate).toContain("2026-02");
  });
});

describe("simulação financeira", () => {
  it("gera SAC com amortização total e IOF", () => {
    const result = calculateSimulation({ amount: 12000, term: 12, grace: 0, periodicity: "mensal", amortization: "SAC", annualRate: 12, iofExempt: false });
    expect(result.schedule).toHaveLength(12);
    expect(result.totalPrincipal).toBeCloseTo(12000, 6);
    expect(result.schedule.at(-1)?.balance).toBeCloseTo(0, 6);
    expect(result.iof).toBeGreaterThan(0);
  });

  it("preserva carência e calcula Price após a carência", () => {
    const result = calculateSimulation({ amount: 10000, term: 12, grace: 2, periodicity: "mensal", amortization: "PRICE", annualRate: 10, iofExempt: true });
    expect(result.schedule[0]?.principal).toBe(0);
    expect(result.schedule[1]?.principal).toBe(0);
    expect(result.schedule[2]?.principal).toBeGreaterThan(0);
    expect(result.iof).toBe(0);
    expect(result.schedule.at(-1)?.balance).toBeCloseTo(0, 6);
  });
});
