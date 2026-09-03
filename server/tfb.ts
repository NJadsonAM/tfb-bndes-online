import { desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { tfbRates, type TfbRates } from "../drizzle/schema";

export const BNDES_TFB_PAGE =
  "https://www.bndes.gov.br/wps/portal/site/home/financiamento/guia/custos-financeiros/tfb-taxa-fixa-bndes";
const BNDES_TFB_API = "https://www.bndes.gov.br/apoioFinanceiro/rest/taxas";
export const BCB_SELIC_SOURCE_URL = "https://dadosabertos.bcb.gov.br/en/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom";
const BCB_SELIC_API = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados";
const PERIODS = [36, 60, 84, 120] as const;
const RELEASE_DAYS = [30, 90] as const;

type OfficialPoint = { data?: string; valor?: number | string };
type SelicPoint = { data?: string; valor?: number | string };
type RateSeries = Record<`tfb${(typeof PERIODS)[number]}`, number>;

export type TfbSnapshot = {
  taxas30: RateSeries;
  taxas90: RateSeries;
  quoteDate: string;
  sourceUrl: string;
  synchronizedAt: string;
  selicRate: number;
  selicQuoteDate: string;
  selicSourceUrl: string;
};

function bndesDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}${values.month}${values.day}`;
}

function displayDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-");
  return day && month && year ? `${day}.${month}.${year}` : isoDate;
}

function latestPoint(points: OfficialPoint[], period: number, days: number) {
  const point = [...points].reverse().find(item => Number.isFinite(Number(item.valor)) && item.data);
  if (!point) throw new Error(`BNDES não retornou TFB${period}.${days}.`);
  return { value: Number(point.valor), date: String(point.data) };
}

function brDateToIso(value?: string) {
  if (!value) return null;
  const parts = value.split("/");
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  return day && month && year ? `${year}-${month}-${day}` : null;
}

function formatBcbDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function saoPauloTodayIso(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function selectOfficialSelic(points: SelicPoint[], referenceDate = new Date()) {
  const todayIso = saoPauloTodayIso(referenceDate);
  return [...points]
    .filter(item => {
      const isoDate = brDateToIso(item.data);
      const value = Number(item.valor);
      return Boolean(isoDate && isoDate <= todayIso && Number.isFinite(value) && value > 0);
    })
    .sort((left, right) => String(brDateToIso(left.data)).localeCompare(String(brDateToIso(right.data))))
    .at(-1);
}

async function fetchOfficialSelic(): Promise<{ rate: number; quoteDate: string }> {
  const today = new Date();
  const start = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000);
  const endpoint = `${BCB_SELIC_API}?formato=json&dataInicial=${encodeURIComponent(formatBcbDate(start))}&dataFinal=${encodeURIComponent(formatBcbDate(today))}`;
  const response = await fetch(endpoint, {
    headers: { accept: "application/json", "user-agent": "Simulador TFB BNDES Online/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Banco Central retornou HTTP ${response.status} para a Meta Selic.`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Resposta inválida do Banco Central para a Meta Selic.");
  const point = selectOfficialSelic(data as SelicPoint[]);
  if (!point) throw new Error("O Banco Central não retornou uma Meta Selic oficial válida até a data atual.");
  return { rate: Number(point.valor), quoteDate: String(point.data) };
}

async function fetchSeries(period: number, days: number): Promise<OfficialPoint[]> {
  const endpoint = `${BNDES_TFB_API}/TFB_${period}_${days}/20180101/${bndesDate()}`;
  const response = await fetch(endpoint, {
    headers: {
      accept: "application/json",
      "user-agent": "Simulador TFB BNDES Online/1.0",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`BNDES retornou HTTP ${response.status} para TFB${period}.${days}.`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error(`Resposta inválida do BNDES para TFB${period}.${days}.`);
  return data as OfficialPoint[];
}

export async function fetchOfficialTfb(): Promise<TfbSnapshot> {
  const collected: Record<string, number> = {};
  let quoteDate: string | null = null;
  const selic = await fetchOfficialSelic();

  for (const days of RELEASE_DAYS) {
    for (const period of PERIODS) {
      const points = await fetchSeries(period, days);
      const latest = latestPoint(points, period, days);
      collected[`tfb${period}_${days}`] = latest.value;
      quoteDate ??= latest.date;
    }
  }

  const snapshot: TfbSnapshot = {
    taxas30: {
      tfb36: collected.tfb36_30,
      tfb60: collected.tfb60_30,
      tfb84: collected.tfb84_30,
      tfb120: collected.tfb120_30,
    },
    taxas90: {
      tfb36: collected.tfb36_90,
      tfb60: collected.tfb60_90,
      tfb84: collected.tfb84_90,
      tfb120: collected.tfb120_90,
    },
    quoteDate: displayDate(quoteDate ?? ""),
    sourceUrl: BNDES_TFB_PAGE,
    synchronizedAt: new Date().toISOString(),
    selicRate: selic.rate,
    selicQuoteDate: selic.quoteDate,
    selicSourceUrl: BCB_SELIC_SOURCE_URL,
  };

  const allValues = [...Object.values(snapshot.taxas30), ...Object.values(snapshot.taxas90)];
  if (allValues.length !== 8 || allValues.some(value => !Number.isFinite(value) || value <= 0)) {
    throw new Error("O BNDES não retornou as oito taxas TFB oficiais válidas.");
  }
  return snapshot;
}

function toRow(snapshot: TfbSnapshot) {
  return {
    tfb36_30: snapshot.taxas30.tfb36,
    tfb60_30: snapshot.taxas30.tfb60,
    tfb84_30: snapshot.taxas30.tfb84,
    tfb120_30: snapshot.taxas30.tfb120,
    tfb36_90: snapshot.taxas90.tfb36,
    tfb60_90: snapshot.taxas90.tfb60,
    tfb84_90: snapshot.taxas90.tfb84,
    tfb120_90: snapshot.taxas90.tfb120,
    quoteDate: snapshot.quoteDate,
    sourceUrl: snapshot.sourceUrl,
    synchronizedAt: new Date(snapshot.synchronizedAt),
    selicRate: snapshot.selicRate,
    selicQuoteDate: snapshot.selicQuoteDate,
    selicSourceUrl: snapshot.selicSourceUrl,
  };
}

export async function getCachedTfb(): Promise<TfbRates | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(tfbRates).orderBy(desc(tfbRates.synchronizedAt)).limit(1);
  return rows[0] ?? null;
}

export async function syncOfficialTfb(): Promise<TfbRates> {
  const snapshot = await fetchOfficialTfb();
  const row = toRow(snapshot);
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível para armazenar a TFB oficial.");
  const current = await getCachedTfb();
  if (current) {
    await db.update(tfbRates).set(row).where(eq(tfbRates.id, current.id));
    return { ...current, ...row };
  }
  const inserted = await db.insert(tfbRates).values(row);
  const insertedId = Number(inserted[0].insertId);
  const created = await db.select().from(tfbRates).where(eq(tfbRates.id, insertedId)).limit(1);
  if (!created[0]) throw new Error("Não foi possível ler o cache TFB após a gravação.");
  return created[0];
}

export function cacheToApi(row: TfbRates | null) {
  if (!row) return null;
  return {
    taxas30: { tfb36: row.tfb36_30, tfb60: row.tfb60_30, tfb84: row.tfb84_30, tfb120: row.tfb120_30 },
    taxas90: { tfb36: row.tfb36_90, tfb60: row.tfb60_90, tfb84: row.tfb84_90, tfb120: row.tfb120_90 },
    quoteDate: row.quoteDate,
    sourceUrl: row.sourceUrl,
    synchronizedAt: row.synchronizedAt.toISOString(),
    selicRate: row.selicRate,
    selicQuoteDate: row.selicQuoteDate,
    selicSourceUrl: row.selicSourceUrl,
    isSynchronizedToday: isCacheFromToday(row),
  };
}

export function isCacheFromToday(row: TfbRates | null) {
  if (!row || !Number.isFinite(row.selicRate) || row.selicRate <= 0 || !row.selicSourceUrl) return false;
  const today = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return row.synchronizedAt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) === today;
}
