function onlyDigits(value: string) { return value.replace(/\D/g, ""); }

export function formatCpfCnpj(value: string) {
  const digits = onlyDigits(value).slice(0, 14);
  if (digits.length <= 11) return digits.replace(/(\d{3})(\d{0,3})(\d{0,3})(\d{0,2})/, (_, a, b, c, d) => [a, b && "." + b, c && "." + c, d && "-" + d].join(""));
  return digits.replace(/(\d{2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2})/, (_, a, b, c, d, e) => [a, b && "." + b, c && "." + c, d && "/" + d, e && "-" + e].join(""));
}

export function formatPhone(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 10) return digits.replace(/(\d{2})(\d{0,4})(\d{0,4})/, (_, a, b, c) => [a && `(${a}`, a.length === 2 ? ")" : "", b && ` ${b}`, c && `-${c}`].join(""));
  return digits.replace(/(\d{2})(\d{0,5})(\d{0,4})/, (_, a, b, c) => [a && `(${a}`, a.length === 2 ? ")" : "", b && ` ${b}`, c && `-${c}`].join(""));
}

export function isValidPhone(value: string) {
  const digits = onlyDigits(value);
  return digits.length === 10 || digits.length === 11;
}

export function parseMoneyInput(value: string) {
  const digits = onlyDigits(value);
  return digits ? Number(digits) / 100 : 0;
}

export function formatMoneyInput(value: string) {
  const digits = onlyDigits(value);
  return digits ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(digits) / 100).replace(/\u00a0/g, " ") : "";
}

export function isValidCpfCnpj(value: string) {
  const digits = onlyDigits(value);
  if (![11, 14].includes(digits.length) || /^([0-9])\1+$/.test(digits)) return false;
  if (digits.length === 11) {
    let sum = 0;
    for (let index = 0; index < 9; index++) sum += Number(digits[index]) * (10 - index);
    let check = (sum * 10) % 11; if (check === 10) check = 0;
    if (check !== Number(digits[9])) return false;
    sum = 0;
    for (let index = 0; index < 10; index++) sum += Number(digits[index]) * (11 - index);
    check = (sum * 10) % 11; if (check === 10) check = 0;
    return check === Number(digits[10]);
  }
  let sum = 0; let weight = 5;
  for (let index = 0; index < 12; index++) { sum += Number(digits[index]) * weight; weight = weight === 2 ? 9 : weight - 1; }
  let check = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (check !== Number(digits[12])) return false;
  sum = 0; weight = 6;
  for (let index = 0; index < 13; index++) { sum += Number(digits[index]) * weight; weight = weight === 2 ? 9 : weight - 1; }
  check = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  return check === Number(digits[13]);
}
