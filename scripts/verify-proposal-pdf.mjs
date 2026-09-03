import fs from "node:fs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const logoPath = "/home/ubuntu/webdev-static-assets/simulador-tfb-bndes-online/logo-credisis.png";
const outputPath = "/tmp/proposta-credisis-verificacao.pdf";
const logoBase64 = fs.readFileSync(logoPath).toString("base64");
const doc = new jsPDF({ unit: "mm", format: "a4" });
const width = doc.internal.pageSize.getWidth();
const green = [0, 105, 73];

doc.addImage(`data:image/png;base64,${logoBase64}`, "PNG", 14, 10, 52, 16);
doc.setTextColor(...green);
doc.setFont("helvetica", "bold");
doc.setFontSize(16);
doc.text("PROPOSTA DE SIMULAÇÃO FINANCEIRA", width - 14, 18, { align: "right" });
doc.setFontSize(11);
doc.text("Identificação da operação", 14, 42);
doc.setFont("helvetica", "normal");
doc.setFontSize(9);
doc.text("Produto: BNDES Procapcred", 14, 50);
doc.text("Valor solicitado: R$ 50.000,00", 14, 56);
doc.text("Taxa da operação: 17,043% a.a.", 14, 62);
doc.text("Carência: 0 período(s)", 14, 68);
doc.text("Total pago: R$ 70.130,95", 14, 74);

autoTable(doc, {
  startY: 82,
  head: [["Parcela", "Prestação", "Juros", "Amortização", "Saldo devedor"]],
  body: [[1, "R$ 1.493,36", "R$ 660,03", "R$ 833,33", "R$ 49.166,67"]],
  headStyles: { fillColor: green },
});

doc.save(outputPath);
console.log(JSON.stringify({ outputPath, logoBytes: fs.statSync(logoPath).size, pdfBytes: fs.statSync(outputPath).size }));
