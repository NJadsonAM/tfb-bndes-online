import { describe, expect, it } from "vitest";
import { formatCpfCnpj, formatMoneyInput, formatPhone, isValidCpfCnpj, isValidPhone, parseMoneyInput } from "@/lib/inputMasks";

describe("máscaras de entrada", () => {
  it("formata CPF e mantém apenas os onze dígitos", () => {
    expect(formatCpfCnpj("52998224725")).toBe("529.982.247-25");
    expect(formatCpfCnpj("529.982.247-25abc")).toBe("529.982.247-25");
  });

  it("formata CNPJ e mantém apenas os quatorze dígitos", () => {
    expect(formatCpfCnpj("06975532000120")).toBe("06.975.532/0001-20");
  });

  it("aceita documentos mascarados na validação do formulário", () => {
    expect(isValidCpfCnpj(formatCpfCnpj("52998224725"))).toBe(true);
    expect(isValidCpfCnpj(formatCpfCnpj("06975532000120"))).toBe(true);
    expect(isValidCpfCnpj("529.982.247-26")).toBe(false);
  });

  it("formata celular com DDD nos padrões fixo e móvel", () => {
    expect(formatPhone("1133334444")).toBe("(11) 3333-4444");
    expect(formatPhone("69999999999")).toBe("(69) 99999-9999");
    expect(formatPhone("(69) 99999-9999abc")).toBe("(69) 99999-9999");
    expect(isValidPhone(formatPhone("69999999999"))).toBe(true);
    expect(isValidPhone(formatPhone("1133334444"))).toBe(true);
    expect(isValidPhone("(69) 9999-999")).toBe(false);
  });

  it("formata dinheiro em reais e converte de volta para número", () => {
    expect(formatMoneyInput("1234567")).toBe("R$ 12.345,67");
    expect(parseMoneyInput("R$ 12.345,67")).toBe(12345.67);
  });
});
