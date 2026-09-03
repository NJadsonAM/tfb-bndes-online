import { jsPDF } from "jspdf";
import fs from "node:fs";

const file = "/tmp/proposta-combobox-parda.pdf";
const doc = new jsPDF({ unit: "mm", format: "a4" });
doc.setFont("helvetica", "bold");
doc.setFontSize(16);
doc.text("PROPOSTA DE SIMULAÇÃO FINANCEIRA", 196, 18, { align: "right" });
doc.setFontSize(11);
doc.text("Dados do cooperado", 14, 36);
doc.setFont("helvetica", "normal");
const rows = [
  ["Nome", "Cooperado Teste CrediSIS"],
  ["Porte", "Média Empresa I"],
  ["Renda", "Prevista"],
  ["Cor ou etnia", "Parda"],
  ["Agência / cooperativa", "CrediSIS JiCred · cód. 002"],
];
rows.forEach(([label, value], index) => {
  const y = 46 + index * 7;
  doc.text(label, 18, y);
  doc.text(value, 196, y, { align: "right" });
});
doc.save(file);
const text = (await import("node:child_process")).execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
for (const expected of ["Cor ou etnia", "Parda", "CrediSIS JiCred", "002", "Média Empresa I", "Prevista"]) {
  if (!text.includes(expected)) throw new Error(`Valor ausente no PDF: ${expected}`);
}
console.log(JSON.stringify({ file, pages: doc.internal.getNumberOfPages(), verified: ["Cor ou etnia: Parda", "CrediSIS JiCred · cód. 002", "Média Empresa I", "Prevista"] }));
