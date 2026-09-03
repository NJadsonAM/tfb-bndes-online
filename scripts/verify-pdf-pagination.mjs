import fs from "node:fs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function generateProposal(file, scheduleLength) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("PROPOSTA DE SIMULAÇÃO FINANCEIRA", 196, 18, { align: "right" });
  doc.setFontSize(11);
  doc.setFillColor(232, 246, 237);
  doc.roundedRect(14, 36, 182, 9, 2, 2, "F");
  doc.text("Resumo financeiro", 18, 42);
  doc.setFont("helvetica", "normal");
  ["Total de juros", "Total amortizado", "IOF estimado", "CET estimado", "Total pago"].forEach((label, index) => {
    doc.text(label, 18, 53 + index * 6);
    doc.text(index === 3 ? "16,4829% a.a." : "R$ 10.000,00", 196, 53 + index * 6, { align: "right" });
  });

  // Mantém o mesmo contrato da aplicação: o cronograma começa em página própria.
  doc.addPage();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Cronograma de parcelas", 14, 24);
  autoTable(doc, {
    startY: 30,
    head: [["Parcela", "Prestação", "Juros", "Amortização", "Saldo devedor"]],
    body: Array.from({ length: scheduleLength }, (_, index) => [index + 1, "R$ 440,46", "R$ 127,96", "R$ 312,50", "R$ 9.687,50"]),
    styles: { font: "helvetica", fontSize: 7, cellPadding: 2.2 },
    margin: { left: 14, right: 14 },
  });
  doc.save(file);
  return doc.internal.getNumberOfPages();
}

const shortPages = generateProposal("/tmp/proposta-curta.pdf", 6);
const longPages = generateProposal("/tmp/proposta-longa.pdf", 120);
if (shortPages !== 2) throw new Error(`Proposta curta deveria ter 2 páginas; gerou ${shortPages}`);
if (longPages < 3) throw new Error(`Proposta longa deveria quebrar a tabela; gerou ${longPages} páginas`);
console.log(JSON.stringify({ shortPages, longPages, files: ["/tmp/proposta-curta.pdf", "/tmp/proposta-longa.pdf"] }));
