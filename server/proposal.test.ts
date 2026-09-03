import { describe, expect, it } from "vitest";
import { buildCooperadoPdfRows, cooperativeDirectory } from "@shared/proposal";

describe("proposal cooperative rows", () => {
  it("maps Creserv from the canonical directory", () => {
    expect(cooperativeDirectory.find(item => item.name === "Creserv")).toEqual({ name: "Creserv", code: "026", cnpj: "04.831.810/0001-40" });
  });
  it("keeps Procapcred fixed cooperative data in PDF rows", () => {
    const rows = buildCooperadoPdfRows({
      name: "Cooperado Teste", document: "529.982.247-25", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica",
      phone: "(69) 99999-9999", email: "teste@example.com", agency: "026", cooperative: "Creserv", cooperativeCode: "026", cooperativeCnpj: "04.831.810/0001-40", capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira", investmentCnpj: "04.831.810/0001-40", investmentForImplementation: "Não",
      cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL", investmentLocation: "Porto Velho", investmentState: "RO", objective: "Outro", annualRevenue: "", groupRevenue: "", leaderDocument: "",
      contractReference: "", investmentDetails: "", guarantee: "Sem Garantia",
    }, "procapcred");
    expect(rows).toContainEqual(["Objetivo", "Outro"]);
    expect(rows).toContainEqual(["Garantia principal", "Sem Garantia"]);
    expect(rows).toContainEqual(["Código CNAE", "K6424704: COOPERATIVAS DE CREDITO RURAL"]);
    expect(rows).toContainEqual(["Agência", "026"]);
    expect(rows).toContainEqual(["Cooperativa", "Creserv"]);
    expect(rows).toContainEqual(["CNPJ da cooperativa singular de crédito", "04.831.810/0001-40"]);
    expect(rows).toContainEqual(["Caracterização do capital social", "Empresa brasileira sem participação estrangeira"]);
    expect(rows).toContainEqual(["CNPJ do investimento", "04.831.810/0001-40"]);
    expect(rows).toContainEqual(["Destinado à implantação", "Não"]);
    expect(rows).toContainEqual(["Cidade", "Porto Velho"]);
    expect(rows).toContainEqual(["Sigla do estado (UF)", "RO"]);
  });
  it("uses the selected cooperative CNPJ for Procapcred CPF", () => {
    const rows = buildCooperadoPdfRows({
      name: "Cooperado CPF", document: "529.982.247-25", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "",
      phone: "(69) 99999-9999", email: "teste@example.com", agency: "022", cooperative: "Coapesa", cooperativeCode: "022", cooperativeCnpj: "06.975.532/0001-20", investmentCnpj: "06.975.532/0001-20", investmentForImplementation: "Não",
      cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL", investmentLocation: "Porto Velho", investmentState: "RO", objective: "Outro", annualRevenue: "", groupRevenue: "", leaderDocument: "", contractReference: "", investmentDetails: "", guarantee: "Sem Garantia",
    }, "procapcred");
    expect(rows).toContainEqual(["CNPJ do investimento", "06.975.532/0001-20"]);
    expect(rows).not.toContainEqual(["CNPJ do investimento", "529.982.247-25"]);
  });
  it("marks the investment CNPJ as waived for implementation", () => {
    const rows = buildCooperadoPdfRows({
      name: "Cooperado PJ", document: "03.985.375/0001-46", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira",
      phone: "(69) 99999-9999", email: "teste@example.com", agency: "004", cooperative: "Sudoeste", cooperativeCode: "004", cooperativeCnpj: "03.985.375/0001-46", investmentCnpj: "", investmentForImplementation: "Sim",
      cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL", investmentLocation: "", objective: "Outro", annualRevenue: "", groupRevenue: "", leaderDocument: "", contractReference: "", investmentDetails: "", guarantee: "Sem Garantia",
    }, "procapcred");
    expect(rows).toContainEqual(["Destinado à implantação", "Sim"]);
    expect(rows).toContainEqual(["CNPJ do investimento", "Dispensado para operação destinada à implantação"]);
  });
  it("renders multiple FINAME investment items with all structured fields", () => {
    const rows = buildCooperadoPdfRows({
      name: "Empresa FINAME", document: "03.985.375/0001-46", size: "Pequena Empresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira",
      phone: "(69) 99999-9999", email: "finame@example.com", agency: "004", cooperative: "Sudoeste", cooperativeCode: "004", cooperativeCnpj: "03.985.375/0001-46", investmentCnpj: "", investmentForImplementation: "Não",
      cnae: "", investmentLocation: "", objective: "Objetivo", annualRevenue: "R$ 1.000.000,00", groupRevenue: "", leaderDocument: "", contractReference: "", investmentDetails: "", investmentItems: [
        { objective: "Máquina agrícola", cfiCode: "123456", quantity: "2", unitValue: "R$ 100.000,00", financedValue: "R$ 180.000,00" },
        { objective: "Implemento rodoviário", cfiCode: "789012", quantity: "1", unitValue: "R$ 80.000,00", financedValue: "R$ 70.000,00" },
      ], guarantee: "",
    }, "finamebk");
    expect(rows).toContainEqual(["Item 1 — Objetivo", "Máquina agrícola"]);
    expect(rows).toContainEqual(["Item 1 — Código CFI", "123456"]);
    expect(rows).toContainEqual(["Item 2 — Objetivo", "Implemento rodoviário"]);
    expect(rows).toContainEqual(["Item 2 — Valor financiado", "R$ 70.000,00"]);
  });

  it("keeps FINAME Materiais item valid without CFI", () => {
    const rows = buildCooperadoPdfRows({
      name: "Empresa Materiais", document: "03.985.375/0001-46", size: "Pequena Empresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira",
      phone: "(69) 99999-9999", email: "materiais@example.com", agency: "004", cooperative: "Sudoeste", cooperativeCode: "004", cooperativeCnpj: "03.985.375/0001-46", investmentCnpj: "", investmentForImplementation: "Não",
      cnae: "", investmentLocation: "", investmentState: "", objective: "", annualRevenue: "R$ 1.000.000,00", groupRevenue: "", leaderDocument: "", contractReference: "", investmentDetails: "", investmentItems: [{ objective: "Material de construção", cfiCode: "", quantity: "10", unitValue: "R$ 1.000,00", financedValue: "R$ 9.000,00" }], guarantee: "",
    }, "materiais");
    expect(rows).toContainEqual(["Item 1 — Objetivo", "Material de construção"]);
    expect(rows).toContainEqual(["Item 1 — Código CFI", "Não informado"]);
  });

  it("repeats the cooperative document for other products", () => {
    const rows = buildCooperadoPdfRows({
      name: "Cooperado CPF", document: "529.982.247-25", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "",
      phone: "(69) 99999-9999", email: "teste@example.com", agency: "026", cooperative: "Creserv", cooperativeCode: "026", cooperativeCnpj: "04.831.810/0001-40", investmentCnpj: "", investmentForImplementation: "Não",
      cnae: "", investmentLocation: "", objective: "Objetivo", annualRevenue: "", groupRevenue: "", leaderDocument: "", contractReference: "", investmentDetails: "", guarantee: "",
    }, "move");
    expect(rows).toContainEqual(["CNPJ da cooperativa singular de crédito", "04.831.810/0001-40"]);
    expect(rows).toContainEqual(["CPF/CNPJ do investimento", "529.982.247-25"]);
  });
});
