export const SINGULAR_COOPERATIVE_CNPJ = "05.439.425/0001-15" as const;

export const cooperativeDirectory = [
  { name: "JiCred", code: "002", cnpj: "02.309.070/0001-51" },
  { name: "Sudoeste", code: "004", cnpj: "03.985.375/0001-46" },
  { name: "Crediari", code: "005", cnpj: "03.222.753/0001-30" },
  { name: "Oeste", code: "009", cnpj: "04.985.665/0001-52" },
  { name: "CapitalCredi", code: "011", cnpj: "05.439.425/0001-15" },
  { name: "Credibras", code: "012", cnpj: "05.597.773/0001-10" },
  { name: "Credbem", code: "017", cnpj: "00.991.739/0001-02" },
  { name: "Cooperufpa", code: "020", cnpj: "83.325.811/0001-90" },
  { name: "Coapesa", code: "022", cnpj: "06.975.532/0001-20" },
  { name: "Crediplan", code: "023", cnpj: "97.259.253/0001-16" },
  { name: "Credisul", code: "024", cnpj: "07.494.300/0001-13" },
  { name: "Primacredi", code: "025", cnpj: "26.563.270/0001-02" },
  { name: "Creserv", code: "026", cnpj: "04.831.810/0001-40" },
  { name: "Unidustria", code: "027", cnpj: "53.841.911/0001-08" },
] as const;

export type InvestmentItem = {
  objective: string;
  cfiCode: string;
  quantity: string;
  unitValue: string;
  financedValue: string;
};

export type CooperadoPdfData = {
  name: string; document: string; size: string; incomeType: string; colorOrEthnicity: string; capitalSocialCharacterization: string;
  phone: string; email: string; agency: string; cooperative: string; cooperativeCode: string; cooperativeCnpj: string; investmentCnpj: string;
  cnae: string; investmentLocation: string; investmentState: string; objective: string; annualRevenue: string;
  groupRevenue: string; leaderDocument: string; contractReference: string;
  investmentDetails: string; investmentItems?: InvestmentItem[]; guarantee: string; investmentForImplementation: string;
};

export function buildCooperadoPdfRows(data: CooperadoPdfData, productKey: string): Array<[string, string]> {
  return [
    ["Nome", data.name || "Não informado"],
    ["CPF / CNPJ", data.document || "Não informado"],
    ["Porte", data.size || "Não informado"],
    ["Renda", data.incomeType || "Não informado"],
    ["Cor ou etnia", data.colorOrEthnicity || "Não informado"],
    ...(data.capitalSocialCharacterization ? [["Caracterização do capital social", data.capitalSocialCharacterization] as [string, string]] : []),
    ["Celular", data.phone || "Não informado"],
    ["E-mail", data.email || "Não informado"],
    ["Agência", data.agency || "Não informado"],
    ["Cooperativa", data.cooperative || "Não informado"],
    ["CNPJ da cooperativa singular de crédito", data.cooperativeCnpj || "Não informado"],
    ...(productKey === "procapcred" ? [["Destinado à implantação", data.investmentForImplementation || "Não informado"] as [string, string]] : []),
    ...(productKey === "procapcred" ? [["CNPJ do investimento", data.investmentForImplementation === "Sim" ? "Dispensado para operação destinada à implantação" : (data.investmentCnpj || "Não informado")] as [string, string]] : [["CPF/CNPJ do investimento", data.document || "Não informado"] as [string, string]]),
    ["Código CNAE", data.cnae || "Não informado"],
    ["Cidade", data.investmentLocation || "Não informado"],
    ["Sigla do estado (UF)", data.investmentState || "Não informado"],
    ["Objetivo", data.objective || "Não informado"],
    ...(data.annualRevenue ? [["Receita operacional anual", data.annualRevenue] as [string, string]] : []),
    ...(data.groupRevenue ? [["Receita anual do grupo", data.groupRevenue] as [string, string]] : []),
    ...(data.leaderDocument ? [["CNPJ do líder do grupo", data.leaderDocument] as [string, string]] : []),
    ...(productKey === "pme" ? [["Contrato de referência", data.contractReference || "Não informado"] as [string, string]] : []),
    ...((productKey === "finamebk" || productKey === "materiais") ? (data.investmentItems?.length ? data.investmentItems.flatMap((item, index) => [
      [`Item ${index + 1} — Objetivo`, item.objective || "Não informado"],
      [`Item ${index + 1} — Código CFI`, item.cfiCode || "Não informado"],
      [`Item ${index + 1} — Quantidade`, item.quantity || "Não informado"],
      [`Item ${index + 1} — Valor unitário`, item.unitValue || "Não informado"],
      [`Item ${index + 1} — Valor financiado`, item.financedValue || "Não informado"],
    ] as [string, string][]) : [["Itens financiados", data.investmentDetails || "Não informado"] as [string, string]]) : []),
    ...(productKey === "procapcred" ? [["Garantia principal", data.guarantee || "Não informado"] as [string, string]] : []),
  ];
}
