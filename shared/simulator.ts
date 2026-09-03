export type ProductKey = "procapcred" | "move" | "pme" | "procdd" | "materiais" | "finamebk";
export type Periodicity = "mensal" | "semestral" | "anual";
export type Amortization = "SAC" | "PRICE";

export type Subproduct = {
  id: string;
  name: string;
  spreadBndes?: number;
  fixedRate?: number;
  ceiling: number;
};

export type ProductConfig = {
  title: string;
  hasTfb: boolean;
  iofExempt: boolean;
  maxMonths: number;
  maxSemesters: number;
  maxYears: number;
  maxGraceMonths: number;
  subproducts: Subproduct[];
  alerts: string[];
};

export const PRODUCTS: Record<ProductKey, ProductConfig> = {
  procapcred: {
    title: "BNDES Procapcred",
    hasTfb: true,
    iofExempt: false,
    maxMonths: 120,
    maxSemesters: 20,
    maxYears: 10,
    maxGraceMonths: 24,
    subproducts: [
      { id: "PROCAPCRED_N_NE", name: "Procapcred Norte/Nordeste", spreadBndes: 0.95, ceiling: 100000 },
      { id: "PROCAPCRED_DEMAIS", name: "Procapcred Demais Regiões", spreadBndes: 1.35, ceiling: 100000 },
      { id: "PROCAPCRED_MULHER_N_NE", name: "Procapcred Mulher Norte/Nordeste", spreadBndes: 0.6, ceiling: 100000 },
      { id: "PROCAPCRED_MULHER_DEMAIS", name: "Procapcred Mulher Demais Regiões", spreadBndes: 0.95, ceiling: 100000 },
    ],
    alerts: ["Integralização de cotas-partes de capital de cooperativas singulares.", "Teto de R$ 100.000,00 por cooperado a cada 24 meses.", "Valor do capital fica bloqueado no ERP até a quitação."],
  },
  move: {
    title: "BNDES Move Motoristas",
    hasTfb: false,
    iofExempt: true,
    maxMonths: 72,
    maxSemesters: 12,
    maxYears: 6,
    maxGraceMonths: 0,
    subproducts: [
      { id: "MOVE_MOTORISTAS", name: "MOVE MOTORISTAS", fixedRate: 2.5, ceiling: 150000 },
      { id: "MOVE_COOP", name: "MOVE MOTORISTAS COOPERATIVA", fixedRate: 2.5, ceiling: 150000 },
      { id: "MOVE_MULHERES", name: "MOVE MOTORISTAS MULHERES", fixedRate: 1.5, ceiling: 150000 },
    ],
    alerts: ["Consulta SERPRO prévia para validação de cadastro (mín. 12 meses e 100 viagens).", "Teto de R$ 150.000,00 por veículo (vedado financiamento parcial).", "Isenção total de IOF conforme legislação."],
  },
  pme: {
    title: "BNDES Crédito Pequenas e Médias Empresas (PME)",
    hasTfb: true,
    iofExempt: false,
    maxMonths: 60,
    maxSemesters: 10,
    maxYears: 5,
    maxGraceMonths: 12,
    subproducts: [
      { id: "PME_MPME", name: "Micro, Pequenas e Médias Empresas", spreadBndes: 0.95, ceiling: 20000000 },
      { id: "PME_GRANDE", name: "Grandes Empresas", spreadBndes: 1.35, ceiling: 20000000 },
    ],
    alerts: ["Capital de Giro rápido sem necessidade de comprovação de destinação de recursos.", "Prazo de até 60 meses na TFB, com carência de até 12 meses."],
  },
  procdd: {
    title: "BNDES Canal Desenvolve - PRO CDD",
    hasTfb: true,
    iofExempt: false,
    maxMonths: 84,
    maxSemesters: 14,
    maxYears: 7,
    maxGraceMonths: 12,
    subproducts: [
      { id: "PROCDD_MPME", name: "Micro, Pequenas e Médias Empresas", spreadBndes: 1.45, ceiling: 20000000 },
      { id: "PROCDD_GRANDE", name: "Grandes Empresas", spreadBndes: 2.25, ceiling: 20000000 },
    ],
    alerts: ["Operação enquadrada no produto BNDES Automático / Crédito Pequenas Empresas.", "Validação obrigatória do porte da empresa com base na ROB.", "Prazo de até 84 meses na TFB (TFB36, TFB60 ou TFB84)."],
  },
  materiais: {
    title: "BNDES Finame Materiais Industrializados",
    hasTfb: true,
    iofExempt: false,
    maxMonths: 84,
    maxSemesters: 14,
    maxYears: 7,
    maxGraceMonths: 12,
    subproducts: [
      { id: "MAT_N_NE", name: "Finame Materiais MPMEs nas regiões N e NE", spreadBndes: 0.95, ceiling: 150000000 },
      { id: "MAT_DEMAIS", name: "Finame Materiais MPMEs nas demais regiões e grandes empresas", spreadBndes: 1.25, ceiling: 150000000 },
    ],
    alerts: ["Consulta de NCM e validação de CST/CSOSN (0, 4 ou 5) obrigatórios.", "Itens com credenciamento CFI não podem ser contratados nesta linha."],
  },
  finamebk: {
    title: "BNDES Finame BK",
    hasTfb: true,
    iofExempt: false,
    maxMonths: 120,
    maxSemesters: 20,
    maxYears: 10,
    maxGraceMonths: 12,
    subproducts: [
      { id: "BK_PF", name: "194 - BNDES Finame BK PF", spreadBndes: 0.75, ceiling: 150000000 },
      { id: "BK_PJ", name: "195 - BNDES Finame BK PJ", spreadBndes: 0.75, ceiling: 150000000 },
      { id: "BK_CAMINHOES_MPME", name: "Ônibus e Caminhões - MPMEs N e NE", spreadBndes: 0.95, ceiling: 150000000 },
      { id: "BK_CAMINHOES_DEMAIS", name: "Ônibus e Caminhões - Demais Regiões e Grandes", spreadBndes: 1.25, ceiling: 150000000 },
    ],
    alerts: ["Código CFI válido e Declaração da Compradora assinada com termo de recebimento."],
  },
};

export const PERIOD_MULTIPLIER: Record<Periodicity, number> = { mensal: 1, semestral: 6, anual: 12 };
export const PERIOD_LABEL: Record<Periodicity, string> = { mensal: "Mensal", semestral: "Semestral", anual: "Anual" };

export function maxPeriods(product: ProductConfig, periodicity: Periodicity) {
  return periodicity === "mensal" ? product.maxMonths : periodicity === "semestral" ? product.maxSemesters : product.maxYears;
}

export type TfbRates = { tfb36: number; tfb60: number; tfb84: number; tfb120: number };

export function canUseTfb(cache: { isSynchronizedToday?: boolean } | null | undefined) {
  return Boolean(cache?.isSynchronizedToday);
}

export function tfbForMonths(rates: TfbRates, months: number) {
  if (months <= 36) return rates.tfb36;
  if (months <= 60) return rates.tfb60;
  if (months <= 84) return rates.tfb84;
  return rates.tfb120;
}

export function annualRateFor(input: { product: ProductConfig; subproduct: Subproduct; tfb: number | null; cooperativeSpread: number }) {
  if (input.product.hasTfb) {
    return (input.tfb ?? 0) + (input.subproduct.spreadBndes ?? 0) + input.cooperativeSpread;
  }
  return (input.subproduct.fixedRate ?? 0) + input.cooperativeSpread;
}

export type ScheduleRow = { installment: number; payment: number; interest: number; principal: number; balance: number; paymentDate?: string };
export type CashFlow = { amount: number; date: Date | string };

function daysBetween(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / 86_400_000;
}

function xnpv(rate: number, cashFlows: CashFlow[]) {
  const dates = cashFlows.map(flow => new Date(flow.date));
  const firstDate = dates[0];
  if (!firstDate || !Number.isFinite(rate) || rate <= -1) return Number.NaN;
  return cashFlows.reduce((total, flow, index) => total + flow.amount / Math.pow(1 + rate, daysBetween(firstDate, dates[index]!) / 365), 0);
}

export function calculateXirr(cashFlows: CashFlow[], guess = 0.1) {
  if (cashFlows.length < 2 || !cashFlows.some(flow => flow.amount > 0) || !cashFlows.some(flow => flow.amount < 0)) return null;
  let rate = Math.max(guess, -0.9);
  for (let iteration = 0; iteration < 100; iteration++) {
    const value = xnpv(rate, cashFlows);
    const dates = cashFlows.map(flow => new Date(flow.date));
    const firstDate = dates[0]!;
    const derivative = cashFlows.reduce((total, flow, index) => {
      const exponent = daysBetween(firstDate, dates[index]!) / 365;
      return total - exponent * flow.amount / Math.pow(1 + rate, exponent + 1);
    }, 0);
    if (!Number.isFinite(value) || !Number.isFinite(derivative) || Math.abs(derivative) < 1e-12) break;
    const next = rate - value / derivative;
    if (!Number.isFinite(next) || next <= -0.999999) break;
    if (Math.abs(next - rate) < 1e-10) return next;
    rate = next;
  }
  let low = -0.9999;
  let high = 1;
  let lowValue = xnpv(low, cashFlows);
  let highValue = xnpv(high, cashFlows);
  while (Number.isFinite(lowValue) && Number.isFinite(highValue) && lowValue * highValue > 0 && high < 1_000_000) {
    high *= 2;
    highValue = xnpv(high, cashFlows);
  }
  if (!Number.isFinite(lowValue) || !Number.isFinite(highValue) || lowValue * highValue > 0) return null;
  for (let iteration = 0; iteration < 200; iteration++) {
    const middle = (low + high) / 2;
    const middleValue = xnpv(middle, cashFlows);
    if (!Number.isFinite(middleValue)) return null;
    if (Math.abs(middleValue) < 1e-8) return middle;
    if (lowValue * middleValue <= 0) { high = middle; highValue = middleValue; } else { low = middle; lowValue = middleValue; }
  }
  return (low + high) / 2;
}
export type CapitalYieldRow = { month: number; monthlyRate: number; monthlyGain: number; accumulated: number };
export type CapitalYieldResult = { annualSelic: number; monthlyRate: number; interestOperation: number; iofOperation: number; paidOperation: number; initialCapital: number; finalCapital: number; capitalGain: number; costGainDifference: number; schedule: CapitalYieldRow[] };

export function calculateCapitalYield(input: { amount: number; months: number; annualSelic: number; interestOperation: number; iofOperation: number }): CapitalYieldResult {
  const monthlyRate = Math.pow(1 + input.annualSelic / 100, 1 / 12) - 1;
  const schedule: CapitalYieldRow[] = [];
  let accumulated = input.amount;
  for (let month = 1; month <= input.months; month++) {
    const monthlyGain = accumulated * monthlyRate;
    accumulated += monthlyGain;
    schedule.push({ month, monthlyRate, monthlyGain, accumulated });
  }
  const capitalGain = accumulated - input.amount;
  const paidOperation = input.amount + input.interestOperation + input.iofOperation;
  return {
    annualSelic: input.annualSelic,
    monthlyRate,
    interestOperation: input.interestOperation,
    iofOperation: input.iofOperation,
    paidOperation,
    initialCapital: input.amount,
    finalCapital: accumulated,
    capitalGain,
    costGainDifference: capitalGain - (paidOperation - input.amount),
    schedule,
  };
}
export type SimulationResult = { annualRate: number; monthlyRate: number; iof: number; totalInterest: number; totalPrincipal: number; totalPaid: number; effectiveAnnualRate: number; schedule: ScheduleRow[] };

export function calculateSimulation(input: { amount: number; term: number; grace: number; periodicity: Periodicity; amortization: Amortization; annualRate: number; iofExempt: boolean; startDate?: Date | string }): SimulationResult {
  const multiplier = PERIOD_MULTIPLIER[input.periodicity];
  const periods = input.term;
  const gracePeriods = input.grace;
  const periodicRate = Math.pow(1 + input.annualRate / 100, multiplier / 12) - 1;
  const principalPeriods = Math.max(periods - gracePeriods, 0);
  const iof = input.iofExempt ? 0 : input.amount * (0.0038 + 0.000082 * Math.min(periods * multiplier * 30, 365));
  const schedule: ScheduleRow[] = [];
  const startDate = new Date(input.startDate ?? Date.now());
  let balance = input.amount;
  const sacPrincipal = principalPeriods > 0 ? input.amount / principalPeriods : 0;
  const pricePayment = principalPeriods > 0 && periodicRate > 0 ? input.amount * periodicRate / (1 - Math.pow(1 + periodicRate, -principalPeriods)) : principalPeriods > 0 ? input.amount / principalPeriods : 0;

  for (let installment = 1; installment <= periods; installment++) {
    const interest = balance * periodicRate;
    let principal = 0;
    let payment = interest;
    if (installment > gracePeriods) {
      principal = input.amortization === "SAC" ? Math.min(sacPrincipal, balance) : Math.min(Math.max(pricePayment - interest, 0), balance);
      payment = interest + principal;
    }
    balance = Math.max(0, balance - principal);
    const paymentDate = new Date(startDate);
    paymentDate.setMonth(paymentDate.getMonth() + installment * multiplier);
    schedule.push({ installment, payment, interest, principal, balance, paymentDate: paymentDate.toISOString() });
  }
  const totalInterest = schedule.reduce((sum, row) => sum + row.interest, 0);
  const totalPrincipal = schedule.reduce((sum, row) => sum + row.principal, 0);
  const totalPaid = schedule.reduce((sum, row) => sum + row.payment, 0);
  const cashFlows: CashFlow[] = [{ amount: input.amount - iof, date: startDate }, ...schedule.map(row => ({ amount: -row.payment, date: row.paymentDate! }))];
  const xirr = input.amount - iof > 0 ? calculateXirr(cashFlows) : null;
  const effectiveAnnualRate = xirr === null ? 0 : xirr * 100;
  return { annualRate: input.annualRate, monthlyRate: Math.pow(1 + input.annualRate / 100, 1 / 12) - 1, iof, totalInterest, totalPrincipal, totalPaid, effectiveAnnualRate, schedule };
}
