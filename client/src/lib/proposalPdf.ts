import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { buildCooperadoPdfRows, type CooperadoPdfData } from "@shared/proposal";
import { type ProductKey, type Periodicity } from "@shared/simulator";

export type ProposalPdfAudience = "cooperativa" | "cooperado";

export type ProposalPdfResult = {
  doc: jsPDF;
  cooperadoRows: Array<[string, string]>;
};

type SimulationResult = {
  totalInterest: number;
  totalPrincipal: number;
  iof: number;
  effectiveAnnualRate: number;
  totalPaid: number;
  schedule: Array<{ installment: number; payment: number; interest: number; principal: number; balance: number; paymentDate?: string }>;
};

type CapitalYield = {
  annualSelic: number;
  monthlyRate: number;
  finalCapital: number;
  capitalGain: number;
  costGainDifference: number;
} | null;

export type ProposalPdfOptions = {
  cooperado: CooperadoPdfData;
  productKey: ProductKey;
  productTitle: string;
  subproductName: string;
  amount: number;
  periodicity: Periodicity;
  term: number;
  months: number;
  grace: number;
  amortization: string;
  releaseDays: 30 | 90;
  hasTfb: boolean;
  tfb: number | null;
  fixedRate: number | null;
  spreadBndes: number;
  cooperativeSpread: number;
  annualRate: number;
  result: SimulationResult;
  capitalYield: CapitalYield;
  logoDataUrl?: string;
  audience?: ProposalPdfAudience;
};

export function buildProposalPdf(options: ProposalPdfOptions): ProposalPdfResult {
  const { cooperado, productKey, productTitle, subproductName, amount, periodicity, term, months, grace, amortization, releaseDays, hasTfb, tfb, fixedRate, spreadBndes, cooperativeSpread, annualRate, result, capitalYield, logoDataUrl, audience = "cooperativa" } = options;
  const isCooperadoPdf = audience === "cooperado";
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const green: [number, number, number] = [0, 105, 73];
  const lightGreen: [number, number, number] = [238, 247, 241];
  const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const number = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const tfbNumber = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const periodLabel = periodicity === "mensal" ? "Mensal" : periodicity === "semestral" ? "Semestral" : "Anual";

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, "PNG", 14, 10, 52, 16);
  } else {
    doc.setFillColor(...green);
    doc.roundedRect(14, 10, 14, 14, 3, 3, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("C", 21, 20, { align: "center" });
    doc.setTextColor(...green);
    doc.setFontSize(12);
    doc.text("CrediSIS", 32, 17);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(95, 108, 101);
    doc.text("Cooperativa de crédito", 32, 22);
  }
  doc.setTextColor(...green);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(isCooperadoPdf ? "PROPOSTA PARA O COOPERADO" : "PROPOSTA DE SIMULAÇÃO FINANCEIRA", pageWidth - 14, 18, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(95, 108, 101);
  doc.text(`Gerada em ${new Date().toLocaleString("pt-BR")}`, pageWidth - 14, 24, { align: "right" });
  doc.setDrawColor(...green);
  doc.setLineWidth(0.5);
  doc.line(14, 32, pageWidth - 14, 32);

  let y = 42;
  const ensureSpace = (height: number) => {
    if (y + height > 278) {
      doc.addPage();
      y = 20;
    }
  };
  const section = (title: string) => {
    ensureSpace(16);
    doc.setFillColor(...lightGreen);
    doc.roundedRect(14, y - 6, pageWidth - 28, 9, 2, 2, "F");
    doc.setTextColor(...green);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(title, 18, y);
    y += 10;
  };
  const rows = (items: Array<[string, string]>) => {
    doc.setFontSize(9);
    items.forEach(([label, value]) => {
      ensureSpace(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(90, 100, 95);
      doc.text(label, 18, y);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(28, 65, 49);
      doc.text(value, pageWidth - 18, y, { align: "right" });
      y += 6;
    });
    y += 4;
  };

  section("Dados do cooperado");
  const cooperadoRows = buildCooperadoPdfRows(cooperado, productKey);
  rows(cooperadoRows);

  section("Identificação da operação");
  rows([
    ["Produto", productTitle],
    ["Modalidade", subproductName],
    ["Valor solicitado", money.format(amount)],
    ["Periodicidade", periodLabel],
    ["Prazo total", `${term} período(s) / ${months} meses`],
    ["Carência", `${grace} período(s)`],
    ["Amortização", amortization],
    ...(hasTfb ? [["Liberação", `Em até ${releaseDays} dias`] as [string, string]] : []),
  ]);

  if (isCooperadoPdf) {
    section("Taxa da operação");
    rows([["Taxa final da operação", `${number.format(annualRate)}% a.a.`]]);
  } else {
    section("Composição da taxa");
    rows([
      [hasTfb ? `TFB (${releaseDays} dias)` : "Taxa fixa do produto", `${hasTfb ? tfbNumber.format(tfb ?? 0) : number.format(fixedRate ?? 0)}% a.a.`],
      ["Spread BNDES", `${number.format(spreadBndes)}% a.a.`],
      ["Spread cooperativa", `${number.format(cooperativeSpread)}% a.a.`],
      ["Taxa da operação", `${number.format(annualRate)}% a.a.`],
    ]);
  }

  section("Resumo financeiro");
  rows([
    ["Total de juros", money.format(result.totalInterest)],
    ["Total amortizado", money.format(result.totalPrincipal)],
    ["IOF estimado", money.format(result.iof)],
    ["CET (TIR/XIRR)", `${number.format(result.effectiveAnnualRate)}% a.a.`],
    ["Total pago", money.format(result.totalPaid)],
  ]);

  if (capitalYield && !isCooperadoPdf) {
    section("Rendimento da Cota Capital — Procapcred");
    rows([
      ["Selic considerada", `${number.format(capitalYield.annualSelic)}% a.a. / ${number.format(capitalYield.monthlyRate * 100)}% a.m.`],
      ["Capital final projetado", money.format(capitalYield.finalCapital)],
      ["Ganho de capital", money.format(capitalYield.capitalGain)],
      ["Diferença custos/ganhos", money.format(capitalYield.costGainDifference)],
    ]);
  }

  doc.addPage();
  const scheduleStartY = 24;
  doc.setTextColor(...green);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Cronograma de parcelas", 14, scheduleStartY);
  autoTable(doc, {
    startY: scheduleStartY + 6,
    head: [["Parcela", "Vencimento", "Prestação", "Juros", "Amortização", "Saldo devedor"]],
    body: result.schedule.map(row => [row.installment, row.paymentDate ? new Date(row.paymentDate).toLocaleDateString("pt-BR") : "—", money.format(row.payment), money.format(row.interest), money.format(row.principal), money.format(row.balance)]),
    styles: { font: "helvetica", fontSize: 7, cellPadding: 2.2, textColor: [35, 55, 45] },
    headStyles: { fillColor: green, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 250, 248] },
    margin: { left: 14, right: 14 },
  });
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 270;
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(105, 115, 108);
  doc.text("Documento de simulação. Valores sujeitos à confirmação na contratação e às regras vigentes.", 14, finalY + 10 <= 287 ? finalY + 10 : 287);
  return { doc, cooperadoRows };
}
