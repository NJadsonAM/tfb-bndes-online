import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { buildProposalPdf } from "../client/src/lib/proposalPdf";

const logoDataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

function buildTestPdf(cooperative = { name: "Sudoeste", code: "004", cnpj: "03.985.375/0001-46" }, document = cooperative.cnpj, investmentCnpj = cooperative.cnpj, audience: "cooperativa" | "cooperado" = "cooperativa", longSchedule = false, productKey: "procapcred" | "move" = "procapcred", withLogo = true, capitalYield = null as { annualSelic: number; monthlyRate: number; finalCapital: number; capitalGain: number; costGainDifference: number } | null) {
  const result = {
      totalInterest: 20130.95,
    totalPrincipal: 50000,
    iof: 1686.5,
    effectiveAnnualRate: 7.5108,
    totalPaid: 70130.95,
    schedule: longSchedule ? Array.from({ length: 60 }, (_, index) => ({ installment: index + 1, payment: 1493.36, interest: 660.03, principal: 833.33, balance: Math.max(0, 49166.67 - index * 833.33) })) : [{ installment: 1, payment: 1493.36, interest: 660.03, principal: 833.33, balance: 49166.67 }],
  };
  return buildProposalPdf({
    cooperado: {
      name: "Cooperado Teste", document, size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica",
      phone: "(69) 99999-9999", email: "teste@example.com", agency: cooperative.code, cooperative: cooperative.name, cooperativeCode: cooperative.code, cooperativeCnpj: cooperative.cnpj, capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira", investmentCnpj,
      cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL", investmentLocation: "Porto Velho", investmentState: "RO", objective: "Outro", annualRevenue: "R$ 300.000,00", groupRevenue: "R$ 350.000,00", leaderDocument: "", contractReference: "", investmentDetails: "", guarantee: "Sem Garantia",
    },
    productKey, productTitle: productKey === "move" ? "BNDES Move Motoristas" : "BNDES Procapcred", subproductName: productKey === "move" ? "MOVE MOTORISTAS" : "Procapcred Norte/Nordeste", amount: 50000, periodicity: "mensal", term: 60, months: 60, grace: 0, amortization: "SAC", releaseDays: 30, hasTfb: productKey !== "move", tfb: productKey === "move" ? null : 15.593, fixedRate: productKey === "move" ? 2.5 : null, spreadBndes: productKey === "move" ? 0 : 0.95, cooperativeSpread: productKey === "move" ? 3 : 0.5, annualRate: productKey === "move" ? 5.5 : 17.043, result, capitalYield, logoDataUrl: withLogo ? logoDataUrl : undefined, audience,
  });
}

describe("buildProposalPdf", () => {
  it("gera o PDF final com Cidade, UF e CNPJ do investimento", () => {
    const output = "/tmp/proposta-procapcred-final-shared.pdf";
    const { doc } = buildTestPdf();
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    for (const expected of ["Cidade", "Porto Velho", "Sigla do estado (UF)", "RO", "Celular", "(69) 99999-9999", "Receita operacional anual", "R$ 300.000,00", "Receita anual do grupo", "R$ 350.000,00", "CNPJ do investimento", "03.985.375/0001-46", "Agência", "004", "Cooperativa", "Sudoeste", "CNPJ da cooperativa singular de crédito", "03.985.375/0001-46", "CET (TIR/XIRR)"]) expect(text).toContain(expected);
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(2);
  });

  it("gera um PDF válido mesmo sem o ativo externo da logo", () => {
    const { doc } = buildTestPdf(undefined, undefined, undefined, "cooperativa", false, "procapcred", false);
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(2);
  });

  it("gera o PDF do Procapcred CPF com CNPJ da cooperativa no investimento", () => {
    const output = "/tmp/proposta-procapcred-cpf-coapesa.pdf";
    const { doc } = buildTestPdf({ name: "Coapesa", code: "022", cnpj: "06.975.532/0001-20" }, "529.982.247-25", "06.975.532/0001-20");
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    for (const expected of ["CPF / CNPJ", "529.982.247-25", "Cooperativa", "Coapesa", "CNPJ do investimento", "06.975.532/0001-20"]) expect(text).toContain(expected);
    expect(text).not.toContain("CNPJ do investimento 529.982.247-25");
  });

  it("gera o PDF para o cooperado sem expor o ganho da cooperativa", () => {
    const output = "/tmp/proposta-para-cooperado.pdf";
    const { doc } = buildTestPdf(undefined, "529.982.247-25", "03.985.375/0001-46", "cooperado");
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    expect(text).toContain("PROPOSTA PARA O COOPERADO");
    expect(text).toContain("Taxa final da operação");
    expect(text).not.toContain("Composição da taxa");
    expect(text).not.toContain("Spread cooperativa");
    expect(text).not.toContain("0,5% a.a.");
  });

  it("inclui o Rendimento da Cota Capital no PDF do cooperado", () => {
    const output = "/tmp/proposta-cooperado-rendimento-cota.pdf";
    const { doc } = buildTestPdf(undefined, undefined, undefined, "cooperado", false, "procapcred", true, {
      annualSelic: 10.5,
      monthlyRate: 0.0083,
      finalCapital: 53100,
      capitalGain: 3100,
      costGainDifference: -15000,
    });
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    expect(text).toContain("Rendimento da Cota Capital");
    expect(text).toContain("Selic considerada");
    expect(text).toContain("Capital final projetado");
    expect(text).toContain("R$ 53.100,00");
  });

  it("mantém resumo e cronograma em ordem e paginação nos dois modos", () => {
    for (const audience of ["cooperativa", "cooperado"] as const) {
      const output = `/tmp/proposta-paginacao-${audience}.pdf`;
      const { doc } = buildTestPdf(undefined, undefined, undefined, audience, true);
      doc.save(output);
      const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
      expect(doc.internal.getNumberOfPages()).toBeGreaterThan(2);
      expect(text.indexOf("Resumo financeiro")).toBeGreaterThanOrEqual(0);
      expect(text.indexOf("Cronograma de parcelas")).toBeGreaterThan(text.indexOf("Resumo financeiro"));
      expect(text).toContain("60");
    }
  });

  it("gera o PDF do Move Motoristas com taxa fixa mais spread da cooperativa", () => {
    const output = "/tmp/proposta-move-motoristas.pdf";
    const { doc } = buildTestPdf(undefined, undefined, undefined, "cooperativa", false, "move");
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    expect(text).toContain("Taxa da operação");
    expect(text).toContain("5,50% a.a.");
    expect(text).toContain("Spread cooperativa");
    expect(text).toContain("3,00% a.a.");
  });

  it("gera o PDF de Coapesa com o CNPJ correspondente", () => {
    const output = "/tmp/proposta-coapesa.pdf";
    const { doc } = buildTestPdf({ name: "Coapesa", code: "022", cnpj: "06.975.532/0001-20" });
    doc.save(output);
    const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
    for (const expected of ["Cooperativa", "Coapesa", "Agência", "022", "CNPJ da cooperativa singular de crédito", "06.975.532/0001-20"]) expect(text).toContain(expected);
  });
});
