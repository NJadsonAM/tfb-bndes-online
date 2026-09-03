import { execFileSync } from "node:child_process";
import { jsPDF } from "jspdf";
import { buildCooperadoPdfRows } from "../shared/proposal";

const output = "/tmp/proposta-procapcred-cnpj-sudoeste.pdf";
const rows = buildCooperadoPdfRows({
  name: "Cooperado Teste", document: "529.982.247-25", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica",
  phone: "(69) 99999-9999", email: "teste@example.com", agency: "004", cooperative: "Sudoeste", cooperativeCode: "004", cooperativeCnpj: "03.985.375/0001-46", capitalSocialCharacterization: "Empresa brasileira sem participação estrangeira", investmentCnpj: "03.985.375/0001-46",
  cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL", investmentLocation: "Porto Velho", investmentState: "RO", objective: "Outro", annualRevenue: "", groupRevenue: "", leaderDocument: "",
  contractReference: "", investmentDetails: "", guarantee: "Sem Garantia",
}, "procapcred");
const doc = new jsPDF({ unit: "mm", format: "a4" });
doc.setFont("helvetica", "bold");
doc.text("Dados do cooperado", 14, 24);
doc.setFont("helvetica", "normal");
rows.forEach(([label, value], index) => { const y = 34 + index * 6; doc.text(label, 18, y); doc.text(value, 196, y, { align: "right" }); });
doc.save(output);
const text = execFileSync("pdftotext", ["-layout", output, "-"], { encoding: "utf8" });
for (const expected of ["Agência", "004", "Cooperativa", "Sudoeste", "Caracterização do capital", "brasileira sem participação estrangeira", "CNPJ do investimento", "03.985.375/0001-46", "Cidade", "Porto Velho", "Sigla do estado (UF)", "RO"]) if (!text.includes(expected)) throw new Error(`Ausente no PDF: ${expected}`);
console.log(JSON.stringify({ output, pages: doc.internal.getNumberOfPages(), verified: ["Agência: 004", "Cooperativa: Sudoeste", "Caracterização do capital social", "CNPJ do investimento: 03.985.375/0001-46", "Cidade: Porto Velho", "UF: RO"] }));
