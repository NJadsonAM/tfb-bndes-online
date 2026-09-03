export type RevenueBand = {
  minExclusive: number;
  maxInclusive: number | null;
  label: string;
};

export const revenueBands: Record<string, RevenueBand> = {
  Microempresa: { minExclusive: -1, maxInclusive: 360_000, label: "Até R$ 360.000,00" },
  "Pequena Empresa": { minExclusive: 360_000, maxInclusive: 4_800_000, label: "Acima de R$ 360.000,00 até R$ 4.800.000,00" },
  "Média Empresa I": { minExclusive: 4_800_000, maxInclusive: 90_000_000, label: "Acima de R$ 4.800.000,00 até R$ 90.000.000,00" },
  "Média Empresa II": { minExclusive: 90_000_000, maxInclusive: 300_000_000, label: "Acima de R$ 90.000.000,00 até R$ 300.000.000,00" },
  "Grande Empresa": { minExclusive: 300_000_000, maxInclusive: null, label: "Acima de R$ 300.000.000,00" },
};

export function revenueBandFor(size: string) {
  return revenueBands[size] ?? revenueBands.Microempresa;
}

export function revenueMatchesSize(value: number, band: RevenueBand) {
  return value > band.minExclusive && (band.maxInclusive === null || value <= band.maxInclusive);
}
