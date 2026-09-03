import { jsPDF } from "jspdf";
import { execFileSync } from "node:child_process";

const output = "/tmp/proposta-procapcred-fixa.pdf";
const doc = new jsPDF({ unit: "mm", format: "a4" });
doc.setFont("helvetica", "bold");
doc.setFontSize(16);
doc.text("PROPOSTA DE SIMULAÇÃO FINANCEIRA", 196, 18, { align: "right" });
doc.setFontSize(11);
doc.text("Dados do cooperado", 14, 36);
doc.setFont("helvetica", "normal");
const rows = [
  ["Objetivo do investimento", "Outro"],
  ["Principal garantia da operação", "Sem Garantia"],
  ["Código CNAE", "K6424704: COOPERATIVAS DE CREDITO RURAL"],
];
rows.forEach(([label, value], index) => {
  const y = 48 + index * 8;
  doc.text(label, 18, y);
  doc.text(value, 196, y, { align: "right" });
});
doc.save(output);
const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
const expected = ["Objetivo do investimento", "Outro", "Principal garantia da operação", "Sem Garantia", "Código CNAE", "K6424704: COOPERATIVAS DE CREDITO RURAL"];
for (const value of expected) if (!text.includes(value)) throw new Error(`Valor ausente no PDF: ${value}`);
console.log(JSON.stringify({ output, pages: doc.internal.getNumberOfPages(), verified: expected }));
