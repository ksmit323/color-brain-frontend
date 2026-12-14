import {
  DEFAULT_REDYE_LOCALE,
  REDYE_LOCALE_META,
  type RedyeLocale,
} from "../../i18n/redye/locales.ts";
import {
  clampRftPercent,
  classifyRftBand,
  classifyRftRankingBand,
  type RftBand,
  type RftRankingBand,
} from "./rft.ts";

export { classifyRftRankingBand, type RftBand, type RftRankingBand };
export { DEFAULT_RFT_PERCENT, rftRankingMarkerPercent } from "./rft.ts";

export const WORKING_DAYS_PER_YEAR = 300;
export const DEFAULT_KG_PER_DAY = 5000;
export const HIGH_COST_PER_KG_THRESHOLD_USD = 20;

export type CurrencyCode = "USD" | "VND";
export type FxSource = "vietcombank" | "cached" | "fallback";

export interface FxRate {
  readonly usdSellVnd: number;
  readonly date: string;
  readonly source: FxSource;
}

export const DEFAULT_FX_FALLBACK = {
  usdSellVnd: 25_450,
  date: "2026-12-07",
  source: "fallback" as const,
} as const satisfies FxRate;

export const COST_BREAKDOWN_KEYS = [
  "material",
  "dye",
  "chemicals",
  "machineTime",
  "water",
  "energy",
  "labor",
] as const;

export type CostBreakdownKey = (typeof COST_BREAKDOWN_KEYS)[number];

export interface CostBreakdownLines {
  readonly material: number;
  readonly dye: number;
  readonly chemicals: number;
  readonly machineTime: number;
  readonly water: number;
  readonly energy: number;
  readonly labor: number;
}

export const COST_BREAKDOWN_DEFAULTS_USD = {
  material: 0.6,
  dye: 0.25,
  chemicals: 0.15,
  machineTime: 0.15,
  water: 0.1,
  energy: 0.15,
  labor: 0.1,
} as const satisfies CostBreakdownLines;

function sumBreakdownLines(lines: CostBreakdownLines): number {
  return (
    lines.material +
    lines.dye +
    lines.chemicals +
    lines.machineTime +
    lines.water +
    lines.energy +
    lines.labor
  );
}

export const DEFAULT_AVG_COST_PER_KG_USD = sumBreakdownLines(
  COST_BREAKDOWN_DEFAULTS_USD,
);

export const SAVINGS_GAP_SHARES = {
  low: 0.25,
  expected: 1 / 3,
  high: 0.42,
} as const;

export type SavingsScenario = keyof typeof SAVINGS_GAP_SHARES;

export type CostBasis =
  | { readonly mode: "breakdown"; readonly linesUsd: CostBreakdownLines }
  | { readonly mode: "override"; readonly totalPerKgUsd: number };

export interface SavingsScenarioEstimate {
  readonly rftGainPts: number;
  readonly targetRftPercent: number;
  readonly savedKg: number;
  readonly savedUsd: number;
}

export interface AnnualBreakdownUsd {
  readonly lines: CostBreakdownLines;
  readonly isEstimatedSplit: boolean;
}

export interface RedyeCalcInputs {
  readonly kgPerDay: number;
  readonly rftPercent: number;
  readonly costBasis: CostBasis;
}

export interface RedyeCalcResult {
  readonly kgPerDay: number;
  readonly rftPercent: number;
  readonly annualDyedKg: number;
  readonly redyeRate: number;
  readonly annualRedyedKg: number;
  readonly avgCostPerKgUsd: number;
  readonly annualRedyeCostUsd: number;
  readonly monthlyRedyeCostUsd: number;
  readonly dailyRedyeCostUsd: number;
  readonly machineDaysLost: number;
  readonly rftBand: RftBand;
  readonly rftRankingBand: RftRankingBand;
  readonly valuePerPointUsd: number;
  readonly savings: Readonly<Record<SavingsScenario, SavingsScenarioEstimate>>;
  readonly annualBreakdownUsd: AnnualBreakdownUsd;
}

export type RecordsKeepingAnswer = "yes_all" | "some" | "no";
export type LeadTag = "partner lead" | "data tracking upsell";

export type LeadTagInput =
  | { readonly leadType: "partner" }
  | {
      readonly leadType: "mill";
      readonly recordsKeeping: RecordsKeepingAnswer;
    };

export type MoneyFormatStyle = "full" | "compact" | "unit";

export interface FormatRedyeMoneyOptions {
  readonly amountUsd: number;
  readonly currency: CurrencyCode;
  readonly locale?: RedyeLocale;
  readonly style?: MoneyFormatStyle;
  readonly fxRate?: FxRate;
}

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function mapBreakdownLines(
  lines: CostBreakdownLines,
  transform: (value: number) => number,
): CostBreakdownLines {
  return {
    material: transform(lines.material),
    dye: transform(lines.dye),
    chemicals: transform(lines.chemicals),
    machineTime: transform(lines.machineTime),
    water: transform(lines.water),
    energy: transform(lines.energy),
    labor: transform(lines.labor),
  };
}

function sanitizeBreakdownLines(lines: CostBreakdownLines): CostBreakdownLines {
  return mapBreakdownLines(lines, sanitizeNonNegative);
}

const ZERO_BREAKDOWN_LINES: CostBreakdownLines = {
  material: 0,
  dye: 0,
  chemicals: 0,
  machineTime: 0,
  water: 0,
  energy: 0,
  labor: 0,
};

function resolveScalingWeights(weights: CostBreakdownLines): {
  readonly active: CostBreakdownLines;
  readonly sum: number;
} {
  const safe = sanitizeBreakdownLines(weights);
  const sum = sumBreakdownLines(safe);
  if (sum > 0) return { active: safe, sum };
  return { active: COST_BREAKDOWN_DEFAULTS_USD, sum: DEFAULT_AVG_COST_PER_KG_USD };
}

export function scaleBreakdownToTotal(
  targetTotal: number,
  weights: CostBreakdownLines = COST_BREAKDOWN_DEFAULTS_USD,
  decimals = 2,
): CostBreakdownLines {
  const safeTarget = sanitizeNonNegative(targetTotal);
  const safeDecimals = Number.isFinite(decimals) ? Math.max(0, Math.trunc(decimals)) : 2;
  const factor = 10 ** safeDecimals;
  const targetUnits = Math.round(safeTarget * factor);
  if (targetUnits <= 0) return { ...ZERO_BREAKDOWN_LINES };

  const { active, sum } = resolveScalingWeights(weights);
  const entries = COST_BREAKDOWN_KEYS.map((key, index) => {
    const raw = (active[key] * targetUnits) / sum;
    const snapped = Math.abs(raw - Math.round(raw)) < 1e-9 ? Math.round(raw) : raw;
    const floor = Math.floor(snapped);
    return { key, index, floor, remainder: snapped - floor };
  });

  const leftover = targetUnits - entries.reduce((acc, e) => acc + e.floor, 0);
  const byRemainder = [...entries].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index,
  );
  const bonus = new Set(byRemainder.slice(0, Math.max(0, leftover)).map((e) => e.key));
  const units = (key: CostBreakdownKey): number => {
    const entry = entries.find((e) => e.key === key);
    return ((entry?.floor ?? 0) + (bonus.has(key) ? 1 : 0)) / factor;
  };
  return {
    material: units("material"),
    dye: units("dye"),
    chemicals: units("chemicals"),
    machineTime: units("machineTime"),
    water: units("water"),
    energy: units("energy"),
    labor: units("labor"),
  };
}

function buildScenarioEstimate(
  rftPercent: number,
  annualRedyedKg: number,
  annualRedyeCostUsd: number,
  gapShare: number,
): SavingsScenarioEstimate {
  const rftGainPts = (100 - rftPercent) * gapShare;
  return {
    rftGainPts,
    targetRftPercent: rftPercent + rftGainPts,
    savedKg: annualRedyedKg * gapShare,
    savedUsd: annualRedyeCostUsd * gapShare,
  };
}

function buildAnnualBreakdown(
  costBasis: CostBasis,
  annualRedyedKg: number,
  annualRedyeCostUsd: number,
): AnnualBreakdownUsd {
  switch (costBasis.mode) {
    case "breakdown": {
      const safe = sanitizeBreakdownLines(costBasis.linesUsd);
      return {
        isEstimatedSplit: false,
        lines: mapBreakdownLines(safe, (line) => line * annualRedyedKg),
      };
    }
    case "override":
      // Multiply before dividing by DEFAULT_AVG_COST_PER_KG_USD to avoid
      // repeating-fraction rounding drift on exact totals.
      return {
        isEstimatedSplit: true,
        lines: mapBreakdownLines(
          COST_BREAKDOWN_DEFAULTS_USD,
          (line) => (line * annualRedyeCostUsd) / DEFAULT_AVG_COST_PER_KG_USD,
        ),
      };
    default: {
      const _exhaustive: never = costBasis;
      return _exhaustive;
    }
  }
}

function buildAllSavings(
  rftPercent: number,
  annualRedyedKg: number,
  annualRedyeCostUsd: number,
): Readonly<Record<SavingsScenario, SavingsScenarioEstimate>> {
  const estimate = (share: number): SavingsScenarioEstimate =>
    buildScenarioEstimate(rftPercent, annualRedyedKg, annualRedyeCostUsd, share);
  return {
    low: estimate(SAVINGS_GAP_SHARES.low),
    expected: estimate(SAVINGS_GAP_SHARES.expected),
    high: estimate(SAVINGS_GAP_SHARES.high),
  };
}

function resolveAvgCostPerKgUsd(costBasis: CostBasis): number {
  switch (costBasis.mode) {
    case "breakdown":
      return sumBreakdownLines(sanitizeBreakdownLines(costBasis.linesUsd));
    case "override":
      return sanitizeNonNegative(costBasis.totalPerKgUsd);
    default: {
      const _exhaustive: never = costBasis;
      return _exhaustive;
    }
  }
}

export function calculateRedyeResult(inputs: RedyeCalcInputs): RedyeCalcResult {
  const kgPerDay = sanitizeNonNegative(inputs.kgPerDay);
  const rftPercent = clampRftPercent(inputs.rftPercent);
  const annualDyedKg = kgPerDay * WORKING_DAYS_PER_YEAR;
  const redyeRate = (100 - rftPercent) / 100;
  const annualRedyedKg = annualDyedKg * redyeRate;
  const avgCostPerKgUsd = resolveAvgCostPerKgUsd(inputs.costBasis);
  const annualRedyeCostUsd = annualRedyedKg * avgCostPerKgUsd;

  return {
    kgPerDay,
    rftPercent,
    annualDyedKg,
    redyeRate,
    annualRedyedKg,
    avgCostPerKgUsd,
    annualRedyeCostUsd,
    monthlyRedyeCostUsd: annualRedyeCostUsd / 12,
    dailyRedyeCostUsd: annualRedyeCostUsd / WORKING_DAYS_PER_YEAR,
    machineDaysLost: WORKING_DAYS_PER_YEAR * redyeRate,
    rftBand: classifyRftBand(rftPercent),
    rftRankingBand: classifyRftRankingBand(rftPercent),
    valuePerPointUsd: rftPercent < 100 ? annualRedyeCostUsd / (100 - rftPercent) : 0,
    savings: buildAllSavings(rftPercent, annualRedyedKg, annualRedyeCostUsd),
    annualBreakdownUsd: buildAnnualBreakdown(
      inputs.costBasis,
      annualRedyedKg,
      annualRedyeCostUsd,
    ),
  };
}

function assertPositiveFxRate(fxRate: FxRate): number {
  if (!Number.isFinite(fxRate.usdSellVnd) || fxRate.usdSellVnd <= 0) {
    throw new RangeError(
      `Invalid fxRate.usdSellVnd: ${String(fxRate.usdSellVnd)}. Expected a finite positive number.`,
    );
  }
  return fxRate.usdSellVnd;
}

export function usdToCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  fxRate: FxRate = DEFAULT_FX_FALLBACK,
): number {
  if (currency === "USD") return amountUsd;
  return amountUsd * assertPositiveFxRate(fxRate);
}

export function currencyToUsd(
  amount: number,
  currency: CurrencyCode,
  fxRate: FxRate = DEFAULT_FX_FALLBACK,
): number {
  if (currency === "USD") return amount;
  return amount / assertPositiveFxRate(fxRate);
}

export function formatEditableCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  fxRate: FxRate = DEFAULT_FX_FALLBACK,
  locale: RedyeLocale = DEFAULT_REDYE_LOCALE,
): string {
  const val = usdToCurrency(sanitizeNonNegative(amountUsd), currency, fxRate);
  if (currency === "VND") return String(Math.round(val));
  const fixed = val.toFixed(2);
  return locale === "vi" ? fixed.replace(".", ",") : fixed;
}

export function isHighCostPerKg(avgCostPerKgUsd: number): boolean {
  return (
    Number.isFinite(avgCostPerKgUsd) &&
    avgCostPerKgUsd > HIGH_COST_PER_KG_THRESHOLD_USD
  );
}

function formatNumber(
  value: number,
  intlLocale: string,
  minDecimals: number,
  maxDecimals: number,
): string {
  return new Intl.NumberFormat(intlLocale, {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

function formatCompactUsd(amountUsd: number, intlLocale: string): string {
  const sign = amountUsd < 0 ? "-" : "";
  const abs = Math.abs(amountUsd);
  if (abs >= 999_500_000) {
    return `${sign}$${formatNumber(abs / 1_000_000_000, intlLocale, 0, 1)}B`;
  }
  if (abs >= 999_500) {
    return `${sign}$${formatNumber(abs / 1_000_000, intlLocale, 0, 1)}M`;
  }
  if (abs >= 10_000) {
    return `${sign}$${formatNumber(abs / 1_000, intlLocale, 0, 0)}k`;
  }
  if (abs >= 1_000) {
    return `${sign}$${formatNumber(abs / 1_000, intlLocale, 0, 1)}k`;
  }
  return `${sign}$${formatNumber(abs, intlLocale, 0, 0)}`;
}

function formatCompactVnd(
  amountVnd: number,
  locale: RedyeLocale,
  intlLocale: string,
): string {
  const sign = amountVnd < 0 ? "-" : "";
  const abs = Math.abs(amountVnd);
  const billionUnit = locale === "vi" ? " tỷ" : "B";
  const millionUnit = locale === "vi" ? " tr" : "M";
  if (abs >= 999_500_000) {
    return `${sign}${formatNumber(abs / 1_000_000_000, intlLocale, 0, 1)}${billionUnit} ₫`;
  }
  if (abs >= 999_500) {
    const maxDecimals = abs >= 100_000_000 ? 0 : 1;
    return `${sign}${formatNumber(abs / 1_000_000, intlLocale, 0, maxDecimals)}${millionUnit} ₫`;
  }
  if (abs >= 1_000) {
    return `${sign}${formatNumber(abs / 1_000, intlLocale, 0, 0)}k ₫`;
  }
  return `${sign}${formatNumber(abs, intlLocale, 0, 0)} ₫`;
}

export function formatRedyeMoney(options: FormatRedyeMoneyOptions): string {
  const locale = options.locale ?? DEFAULT_REDYE_LOCALE;
  const style = options.style ?? "full";
  const fxRate = options.fxRate ?? DEFAULT_FX_FALLBACK;
  const intlLocale = REDYE_LOCALE_META[locale].intlLocale;
  const amount = usdToCurrency(options.amountUsd, options.currency, fxRate);

  if (options.currency === "VND") {
    if (style === "compact") return formatCompactVnd(amount, locale, intlLocale);
    return `${formatNumber(amount, intlLocale, 0, 0)} ₫`;
  }

  if (style === "compact") return formatCompactUsd(amount, intlLocale);
  const sign = amount < 0 ? "-" : "";
  const decimals = style === "unit" ? 2 : 0;
  return `${sign}$${formatNumber(Math.abs(amount), intlLocale, decimals, decimals)}`;
}

/** Round in the display currency. `formatValuePerPoint({ amountUsd: 640, currency: "USD" })` yields "$750". */
export function formatValuePerPoint(options: Omit<FormatRedyeMoneyOptions, "style">): string {
  const { amountUsd, currency, locale = DEFAULT_REDYE_LOCALE, fxRate } = options;
  const amount = usdToCurrency(amountUsd, currency, fxRate);
  const step = currency === "USD" ? 250 : 1_000_000;
  const rounded = Math.round(amount / step) * step;
  const value = amount > 0 && rounded === 0 ? Math.max(1, Math.round(amount)) : rounded;
  if (currency === "USD") {
    return formatRedyeMoney({ amountUsd: value, currency, locale, style: "full" });
  }
  return `${formatNumber(value, REDYE_LOCALE_META[locale].intlLocale, 0, 0)} ₫`;
}

export function formatKg(
  kg: number,
  locale: RedyeLocale = DEFAULT_REDYE_LOCALE,
): string {
  const intlLocale = REDYE_LOCALE_META[locale].intlLocale;
  return `${formatNumber(Math.round(kg), intlLocale, 0, 0)} kg`;
}

export function formatRftPercent(
  rftPercent: number,
  locale: RedyeLocale = DEFAULT_REDYE_LOCALE,
): string {
  const intlLocale = REDYE_LOCALE_META[locale].intlLocale;
  return `${formatNumber(rftPercent, intlLocale, 0, 1)}%`;
}

export function deriveLeadTags(input: LeadTagInput): readonly LeadTag[] {
  switch (input.leadType) {
    case "partner":
      return ["partner lead"];
    case "mill":
      return input.recordsKeeping === "yes_all"
        ? []
        : ["data tracking upsell"];
    default: {
      const _exhaustive: never = input;
      return _exhaustive;
    }
  }
}
