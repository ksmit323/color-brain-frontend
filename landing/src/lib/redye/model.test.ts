import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COST_BREAKDOWN_DEFAULTS_USD,
  DEFAULT_FX_FALLBACK,
  DEFAULT_KG_PER_DAY,
  DEFAULT_RFT_PERCENT,
  HIGH_COST_PER_KG_THRESHOLD_USD,
  SAVINGS_GAP_SHARES,
  WORKING_DAYS_PER_YEAR,
  calculateRedyeResult,
  currencyToUsd,
  deriveLeadTags,
  formatEditableCurrency,
  formatKg,
  formatRedyeMoney,
  formatRftPercent,
  formatValuePerPoint,
  isHighCostPerKg,
  rftRankingMarkerPercent,
  scaleBreakdownToTotal,
  usdToCurrency,
  type CostBreakdownLines,
  type FxRate,
} from "./model.ts";
import {
  CURRENT_PRIVACY_VERSION,
  PARTNER_COMPANY_TYPE_OPTIONS,
  buildMillLeadPayload,
  buildPartnerLeadPayload,
  extractUtmParams,
  type RedyeLeadPayload,
} from "./payload.ts";
import { en as redyeEn } from "../../i18n/redye/en.ts";
import { en as marketingEn } from "../../i18n/messages/en.ts";
import { parseDecimalInput } from "./forms.ts";
import {
  EMPTY_UTM_PARAMS,
  REDYE_UTM_STORAGE_KEY,
  captureUtmParams,
  hasAnyUtmParams,
  resetCapturedUtmSnapshot,
  resolveUtmParams,
  serializeUtmParams,
  type UtmStorage,
} from "./utm.ts";
import { REDYE_SECTION_IDS, resolveSectionTarget } from "./sections.ts";

function sumLines(lines: CostBreakdownLines): number {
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

describe("redye model constants", () => {
  it("matches brief defaults and fallback FX rate", () => {
    assert.equal(WORKING_DAYS_PER_YEAR, 300);
    assert.equal(DEFAULT_KG_PER_DAY, 5000);
    assert.equal(DEFAULT_RFT_PERCENT, 85);
    assert.equal(HIGH_COST_PER_KG_THRESHOLD_USD, 20);
    assert.equal(sumLines(COST_BREAKDOWN_DEFAULTS_USD), 1.5);
    assert.deepEqual(SAVINGS_GAP_SHARES, {
      low: 0.25,
      expected: 1 / 3,
      high: 0.42,
    });
    assert.deepEqual(DEFAULT_FX_FALLBACK, {
      usdSellVnd: 25450,
      date: "2026-12-07",
      source: "fallback",
    });
  });
});

describe("calculateRedyeResult", () => {
  it("reproduces the brief and report copy golden example exactly", () => {
    const result = calculateRedyeResult({
      kgPerDay: DEFAULT_KG_PER_DAY,
      rftPercent: DEFAULT_RFT_PERCENT,
      costBasis: { mode: "breakdown", linesUsd: COST_BREAKDOWN_DEFAULTS_USD },
    });

    assert.equal(result.annualDyedKg, 1_500_000);
    assert.equal(result.redyeRate, 0.15);
    assert.equal(result.annualRedyedKg, 225_000);
    assert.equal(result.avgCostPerKgUsd, 1.5);
    assert.equal(result.annualRedyeCostUsd, 337_500);
    assert.equal(result.valuePerPointUsd, 22_500);
    assert.equal(result.monthlyRedyeCostUsd, 28_125);
    assert.equal(result.dailyRedyeCostUsd, 1_125);
    assert.equal(result.machineDaysLost, 45);
    assert.equal(result.rftBand, "mid_85_to_95");

    assert.equal(result.annualBreakdownUsd.isEstimatedSplit, false);
    assert.deepEqual(result.annualBreakdownUsd.lines, {
      material: 135_000,
      dye: 56_250,
      chemicals: 33_750,
      machineTime: 33_750,
      water: 22_500,
      energy: 33_750,
      labor: 22_500,
    });

    assert.deepEqual(result.savings.low, {
      rftGainPts: 3.75,
      targetRftPercent: 88.75,
      savedKg: 56_250,
      savedUsd: 84_375,
    });
    assert.deepEqual(result.savings.expected, {
      rftGainPts: 5,
      targetRftPercent: 90,
      savedKg: 75_000,
      savedUsd: 112_500,
    });
    assert.deepEqual(result.savings.high, {
      rftGainPts: 6.3,
      targetRftPercent: 91.3,
      savedKg: 94_500,
      savedUsd: 141_750,
    });
  });

  it("classifies RFT bands and computes +1 pt expected gain at 97% RFT", () => {
    const highMill = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 97,
      costBasis: { mode: "breakdown", linesUsd: COST_BREAKDOWN_DEFAULTS_USD },
    });
    assert.equal(highMill.rftBand, "above_95");
    assert.equal(highMill.savings.expected.rftGainPts, 1);
    assert.equal(highMill.savings.expected.targetRftPercent, 98);

    const upperMidBoundary = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 95,
      costBasis: { mode: "breakdown", linesUsd: COST_BREAKDOWN_DEFAULTS_USD },
    });
    assert.equal(upperMidBoundary.rftBand, "mid_85_to_95");

    const lowMill = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 84.9,
      costBasis: { mode: "breakdown", linesUsd: COST_BREAKDOWN_DEFAULTS_USD },
    });
    assert.equal(lowMill.rftBand, "below_85");
  });

  it("uses exact breakdown lines in breakdown mode and proportional split in override mode", () => {
    const customLines: CostBreakdownLines = {
      ...COST_BREAKDOWN_DEFAULTS_USD,
      material: 0.9,
    };
    const breakdownResult = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 85,
      costBasis: { mode: "breakdown", linesUsd: customLines },
    });
    assert.ok(Math.abs(breakdownResult.avgCostPerKgUsd - 1.8) < 1e-9);
    assert.equal(breakdownResult.annualBreakdownUsd.isEstimatedSplit, false);
    assert.equal(breakdownResult.annualBreakdownUsd.lines.material, 202_500);
    assert.ok(
      Math.abs(
        sumLines(breakdownResult.annualBreakdownUsd.lines) -
          breakdownResult.annualRedyeCostUsd,
      ) < 1e-6,
    );

    const overrideResult = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 85,
      costBasis: { mode: "override", totalPerKgUsd: 3.0 },
    });
    assert.equal(overrideResult.avgCostPerKgUsd, 3.0);
    assert.equal(overrideResult.annualRedyeCostUsd, 675_000);
    assert.equal(overrideResult.annualBreakdownUsd.isEstimatedSplit, true);
    assert.deepEqual(overrideResult.annualBreakdownUsd.lines, {
      material: 270_000,
      dye: 112_500,
      chemicals: 67_500,
      machineTime: 67_500,
      water: 45_000,
      energy: 67_500,
      labor: 45_000,
    });
    assert.ok(
      Math.abs(
        sumLines(overrideResult.annualBreakdownUsd.lines) -
          overrideResult.annualRedyeCostUsd,
      ) < 1e-6,
    );
  });

  it("clamps RFT to [1, 100] and guards negative or non-finite values", () => {
    const tooLowRft = calculateRedyeResult({
      kgPerDay: 1000,
      rftPercent: -10,
      costBasis: { mode: "override", totalPerKgUsd: 2 },
    });
    assert.equal(tooLowRft.rftPercent, 1);
    assert.equal(tooLowRft.redyeRate, 0.99);

    const perfectRft = calculateRedyeResult({
      kgPerDay: 5000,
      rftPercent: 120,
      costBasis: { mode: "override", totalPerKgUsd: 1.5 },
    });
    assert.equal(perfectRft.rftPercent, 100);
    assert.equal(perfectRft.annualRedyedKg, 0);
    assert.equal(perfectRft.annualRedyeCostUsd, 0);
    assert.equal(perfectRft.machineDaysLost, 0);
    assert.equal(perfectRft.savings.expected.savedUsd, 0);

    const negativeInputs = calculateRedyeResult({
      kgPerDay: -500,
      rftPercent: Number.NaN,
      costBasis: { mode: "override", totalPerKgUsd: -4 },
    });
    assert.equal(negativeInputs.kgPerDay, 0);
    assert.equal(negativeInputs.rftPercent, DEFAULT_RFT_PERCENT);
    assert.equal(negativeInputs.avgCostPerKgUsd, 0);
    assert.equal(negativeInputs.annualRedyeCostUsd, 0);
  });
});

describe("RFT ranking", () => {
  const costBasis = { mode: "override", totalPerKgUsd: 2.25 } as const;

  it("ranks factories independently of the analytics bands", () => {
    const cases = [
      [75, "bottom"], [80, "middle"], [85, "middle"], [94.5, "middle"],
      [95, "top"], [96, "top"], [100, "top"],
    ] as const;
    for (const [rftPercent, band] of cases) {
      const result = calculateRedyeResult({ kgPerDay: 5000, rftPercent, costBasis });
      assert.equal(result.rftRankingBand, band, `${rftPercent}% RFT`);
    }
  });

  it("values one point of the full re-dye gap, including perfect RFT", () => {
    const inputs = { kgPerDay: 5000, rftPercent: 85, costBasis };
    const result = calculateRedyeResult(inputs);
    assert.equal(result.annualRedyeCostUsd, 506_250);
    assert.equal(result.valuePerPointUsd, 33_750);
    const perfect = calculateRedyeResult({ ...inputs, rftPercent: 100 });
    assert.equal(perfect.valuePerPointUsd, 0);
  });

  it("places the marker linearly in each zone with inset endpoints", () => {
    const positions = [
      [1, 4], [60, 4], [70, 18.665], [80, 33.33], [87.5, 50],
      [95, 66.67], [97.5, 81.335], [100, 96], [110, 96],
    ] as const;
    for (const [rft, expected] of positions) {
      assert.ok(Math.abs(rftRankingMarkerPercent(rft) - expected) < 1e-9, `${rft}% RFT`);
    }
  });

  it("rounds to the nearest $250 and keeps small USD values", () => {
    const usd = { currency: "USD" } as const;
    assert.equal(formatValuePerPoint({ ...usd, amountUsd: 33_624 }), "$33,500");
    assert.equal(formatValuePerPoint({ ...usd, amountUsd: 33_625 }), "$33,750");
    assert.equal(formatValuePerPoint({ ...usd, amountUsd: 33_750, locale: "vi" }), "$33.750");
    assert.equal(formatValuePerPoint({ ...usd, amountUsd: 12.6 }), "$13");
    assert.equal(formatValuePerPoint({ ...usd, amountUsd: 0.2 }), "$1");
  });

  it("converts before rounding to millions of VND and keeps small values", () => {
    const fxRate = { ...DEFAULT_FX_FALLBACK, usdSellVnd: 26_160 };
    const vnd = { currency: "VND", fxRate, amountUsd: 33_750 } as const;
    assert.equal(formatValuePerPoint(vnd), "883,000,000 ₫");
    assert.equal(formatValuePerPoint({ ...vnd, locale: "vi" }), "883.000.000 ₫");
    assert.equal(formatValuePerPoint({ ...vnd, amountUsd: 1000 }), "26,000,000 ₫");
    assert.equal(formatValuePerPoint({ ...vnd, amountUsd: 1.5 }), "39,240 ₫");
    assert.equal(formatValuePerPoint({ ...vnd, amountUsd: 0.00001 }), "1 ₫");
  });
});

describe("currency conversion, threshold, and formatting", () => {
  const customFx: FxRate = {
    usdSellVnd: 25_450,
    date: "2026-12-07",
    source: "vietcombank",
  };

  it("triggers high cost per kg strictly above $20 and preserves VND round-trip", () => {
    assert.equal(isHighCostPerKg(20), false);
    assert.equal(isHighCostPerKg(20.01), true);
    assert.equal(isHighCostPerKg(Number.NaN), false);

    assert.equal(usdToCurrency(42, "USD", customFx), 42);
    assert.equal(currencyToUsd(42, "USD", customFx), 42);

    const vndAtThreshold = usdToCurrency(20, "VND", customFx);
    assert.equal(vndAtThreshold, 509_000);
    assert.equal(
      isHighCostPerKg(currencyToUsd(vndAtThreshold, "VND", customFx)),
      false,
    );

    const vndAboveThreshold = usdToCurrency(20.01, "VND", customFx);
    assert.ok(
      Math.abs(currencyToUsd(vndAboveThreshold, "VND", customFx) - 20.01) <
        1e-9,
    );
    assert.equal(
      isHighCostPerKg(currencyToUsd(vndAboveThreshold, "VND", customFx)),
      true,
    );
  });

  it("rejects non-positive FX rates when converting VND", () => {
    const badFx: FxRate = {
      usdSellVnd: 0,
      date: "2026-12-07",
      source: "fallback",
    };
    assert.throws(
      () => usdToCurrency(10, "VND", badFx),
      /usdSellVnd.*0/i,
    );
    assert.throws(
      () => currencyToUsd(1000, "VND", badFx),
      /usdSellVnd.*0/i,
    );
  });

  it("formats USD and VND in full, compact, and unit styles", () => {
    const usdCases = [
      [{ amountUsd: 337_500, currency: "USD" as const, locale: "en" as const }, "$337,500"],
      [{ amountUsd: 1.5, currency: "USD" as const, locale: "en" as const, style: "unit" as const }, "$1.50"],
      [{ amountUsd: 84_375, currency: "USD" as const, locale: "en" as const, style: "compact" as const }, "$84k"],
      [{ amountUsd: 112_500, currency: "USD" as const, locale: "en" as const, style: "compact" as const }, "$113k"],
      [{ amountUsd: 141_750, currency: "USD" as const, locale: "en" as const, style: "compact" as const }, "$142k"],
      [{ amountUsd: 1_250_000, currency: "USD" as const, locale: "en" as const, style: "compact" as const }, "$1.3M"],
    ] as const;
    for (const [opts, expected] of usdCases) {
      assert.equal(formatRedyeMoney(opts), expected);
    }

    const vndCases = [
      [{ amountUsd: 337_500, currency: "VND" as const, locale: "en" as const, fxRate: customFx }, "8,589,375,000 ₫"],
      [{ amountUsd: 337_500, currency: "VND" as const, locale: "vi" as const, fxRate: customFx }, "8.589.375.000 ₫"],
      [{ amountUsd: 1.5, currency: "VND" as const, locale: "vi" as const, style: "unit" as const, fxRate: customFx }, "38.175 ₫"],
      [{ amountUsd: 112_500, currency: "VND" as const, locale: "en" as const, style: "compact" as const, fxRate: customFx }, "2.9B ₫"],
      [{ amountUsd: 112_500, currency: "VND" as const, locale: "vi" as const, style: "compact" as const, fxRate: customFx }, "2,9 tỷ ₫"],
      [{ amountUsd: 10_000, currency: "VND" as const, locale: "vi" as const, style: "compact" as const, fxRate: customFx }, "255 tr ₫"],
    ] as const;
    for (const [opts, expected] of vndCases) {
      assert.equal(formatRedyeMoney(opts), expected);
    }
  });

  it("formats editable currency inputs per locale and currency", () => {
    assert.equal(formatEditableCurrency(1.5, "USD", DEFAULT_FX_FALLBACK, "en"), "1.50");
    assert.equal(formatEditableCurrency(0.6, "USD", DEFAULT_FX_FALLBACK, "en"), "0.60");
    assert.equal(formatEditableCurrency(2.25, "USD", DEFAULT_FX_FALLBACK, "en"), "2.25");

    assert.equal(formatEditableCurrency(1.5, "USD", DEFAULT_FX_FALLBACK, "vi"), "1,50");
    assert.equal(formatEditableCurrency(0.6, "USD", DEFAULT_FX_FALLBACK, "vi"), "0,60");
    assert.equal(formatEditableCurrency(2.25, "USD", DEFAULT_FX_FALLBACK, "vi"), "2,25");

    assert.equal(formatEditableCurrency(1.5, "VND", DEFAULT_FX_FALLBACK, "en"), "38175");
    assert.equal(formatEditableCurrency(1.5, "VND", DEFAULT_FX_FALLBACK, "vi"), "38175");
    assert.equal(formatEditableCurrency(0.6, "VND", DEFAULT_FX_FALLBACK, "en"), "15270");
    assert.equal(formatEditableCurrency(0.6, "VND", DEFAULT_FX_FALLBACK, "vi"), "15270");
  });

  it("formats kg and RFT percentages per locale", () => {
    assert.equal(formatKg(225_000, "en"), "225,000 kg");
    assert.equal(formatKg(225_000, "vi"), "225.000 kg");
    assert.equal(formatRftPercent(85, "en"), "85%");
    assert.equal(formatRftPercent(88.75, "en"), "88.8%");
    assert.equal(formatRftPercent(91.3, "vi"), "91,3%");
  });
});

describe("deriveLeadTags", () => {
  it("tags partner leads and mill leads with partial or no records", () => {
    assert.deepEqual(deriveLeadTags({ leadType: "partner" }), ["partner lead"]);
    assert.deepEqual(
      deriveLeadTags({ leadType: "mill", recordsKeeping: "some" }),
      ["data tracking upsell"],
    );
    assert.deepEqual(
      deriveLeadTags({ leadType: "mill", recordsKeeping: "no" }),
      ["data tracking upsell"],
    );
    assert.deepEqual(
      deriveLeadTags({ leadType: "mill", recordsKeeping: "yes_all" }),
      [],
    );
  });
});

describe("scaleBreakdownToTotal", () => {
  it("scales default weights to $2.25 using largest-remainder rounding", () => {
    const scaled = scaleBreakdownToTotal(2.25, COST_BREAKDOWN_DEFAULTS_USD, 2);
    assert.equal(scaled.material, 0.9);
    assert.deepEqual(scaled, {
      material: 0.9,
      dye: 0.38,
      chemicals: 0.23,
      machineTime: 0.22,
      water: 0.15,
      energy: 0.22,
      labor: 0.15,
    });
    assert.equal(Math.round(sumLines(scaled) * 100) / 100, 2.25);
  });

  it("handles zero, negative, NaN, and all-zero weight fallback", () => {
    const zeros = {
      material: 0,
      dye: 0,
      chemicals: 0,
      machineTime: 0,
      water: 0,
      energy: 0,
      labor: 0,
    };
    assert.deepEqual(scaleBreakdownToTotal(0, COST_BREAKDOWN_DEFAULTS_USD, 2), zeros);
    assert.deepEqual(scaleBreakdownToTotal(-5, COST_BREAKDOWN_DEFAULTS_USD, 2), zeros);
    assert.deepEqual(scaleBreakdownToTotal(Number.NaN, COST_BREAKDOWN_DEFAULTS_USD, 2), zeros);

    const fromZeros = scaleBreakdownToTotal(3, zeros, 2);
    assert.equal(fromZeros.material, 1.2);
    assert.equal(fromZeros.dye, 0.5);
    assert.equal(Math.round(sumLines(fromZeros) * 100) / 100, 3);
  });

  it("produces exact integer VND lines summing to target when decimals is 0", () => {
    const vnd = scaleBreakdownToTotal(50_000, COST_BREAKDOWN_DEFAULTS_USD, 0);
    for (const val of Object.values(vnd)) {
      assert.equal(Number.isInteger(val), true);
    }
    assert.equal(sumLines(vnd), 50_000);
  });
});

describe("extractUtmParams and lead payload builders", () => {
  it("extracts UTM parameters and gclid from query strings cleanly", () => {
    const emptyUtm = {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      utm_term: null,
      gclid: null,
    };

    assert.deepEqual(
      extractUtmParams(
        "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=en-ad1&gclid=test-click-1&ignored=1",
      ),
      {
        ...emptyUtm,
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "redye-test-dec26",
        utm_content: "en-ad1",
        gclid: "test-click-1",
      },
    );

    assert.deepEqual(extractUtmParams(""), emptyUtm);

    assert.deepEqual(
      extractUtmParams(
        "https://colorbrain.co/vi/redye-cost-calculator?utm_source=chatgpt&utm_content=%20",
      ),
      { ...emptyUtm, utm_source: "chatgpt" },
    );

    assert.deepEqual(
      extractUtmParams("?utm_source=google&utm_content=en-ad1#result-section"),
      { ...emptyUtm, utm_source: "google", utm_content: "en-ad1" },
    );
  });

  it("parses decimal inputs using locale-specific thousands and decimal rules", () => {
    assert.equal(parseDecimalInput("1.500", "en"), 1.5);
    assert.equal(parseDecimalInput("5,000", "en"), 5000);
    assert.equal(parseDecimalInput("1,250.50", "en"), 1250.5);
    assert.equal(parseDecimalInput("1,234.56", "en"), 1234.56);
    assert.equal(parseDecimalInput("0.60", "en"), 0.6);
    assert.equal(parseDecimalInput("2,25", "en"), 2.25);
    assert.equal(parseDecimalInput("1,5", "en"), 1.5);
    assert.equal(parseDecimalInput("0,60", "en"), 0.6);
    assert.equal(parseDecimalInput(",5", "en"), 0.5);
    assert.equal(parseDecimalInput("", "en"), null);
    assert.equal(parseDecimalInput("abc", "en"), null);
    assert.equal(parseDecimalInput("1,2345", "en"), null);

    assert.equal(parseDecimalInput("1.500", "vi"), 1500);
    assert.equal(parseDecimalInput("5.000", "vi"), 5000);
    assert.equal(parseDecimalInput("1.500,25", "vi"), 1500.25);
    assert.equal(parseDecimalInput("1,50", "vi"), 1.5);
    assert.equal(parseDecimalInput("88,8", "vi"), 88.8);
    assert.equal(parseDecimalInput("1.50", "vi"), 1.5);
    assert.equal(parseDecimalInput("0.60", "vi"), 0.6);
    assert.equal(parseDecimalInput("", "vi"), null);
    assert.equal(parseDecimalInput("abc", "vi"), null);
  });

  it("builds a complete MillLeadPayload with Other values, derived tags, and consent", () => {
    const payload: RedyeLeadPayload = buildMillLeadPayload({
      locale: "en",
      currency: "USD",
      fxRate: DEFAULT_FX_FALLBACK,
      utm: extractUtmParams("?utm_source=google&utm_campaign=redye-test-dec26"),
      inputs: {
        kgPerDay: 5000,
        rftPercent: 85,
        costBasis: { mode: "breakdown", linesUsd: COST_BREAKDOWN_DEFAULTS_USD },
      },
      mainMaterials: ["polyester", "other"],
      otherMaterialText: "  Bamboo viscose  ",
      spectrophotometer: "planning_to_buy",
      recordsKeeping: "some",
      role: "other",
      otherRoleText: "  Dyeing director  ",
      contact: {
        name: "  Minh Nguyen ",
        company: "  Saigon Dyeing Co. ",
        email: " minh@example.com ",
        mobileNumber: " +84 90 123 4567 ",
      },
      referralSource: "other",
      otherReferralSourceText: "  Industry event ",
      consent: {
        agreed: true,
        privacyVersion: CURRENT_PRIVACY_VERSION,
        timestampIso: "2026-12-07T07:00:00.000Z",
      },
    });

    assert.equal(payload.kind, "mill");
    assert.equal(payload.dyesInHouse, "yes");
    assert.equal(payload.otherMaterialText, "Bamboo viscose");
    assert.equal(payload.otherRoleText, "Dyeing director");
    assert.equal(payload.otherReferralSourceText, "Industry event");
    assert.equal(payload.result.annualRedyeCostUsd, 337_500);
    assert.deepEqual(payload.tags, ["data tracking upsell"]);
    assert.deepEqual(payload.consent, {
      agreed: true,
      privacyVersion: CURRENT_PRIVACY_VERSION,
      timestampIso: "2026-12-07T07:00:00.000Z",
    });
    assert.equal(payload.contact.email, "minh@example.com");
    assert.equal(payload.contact.mobileNumber, "+84 90 123 4567");
  });

  const basePartner = {
    locale: "en" as const,
    currency: "USD" as const,
    fxRate: DEFAULT_FX_FALLBACK,
    utm: extractUtmParams(""),
    partnerCompanyType: "trading_company" as const,
    contact: { name: "Alex", company: "Mill Trade", email: "alex@example.com", mobileNumber: "" },
    referralSource: "google" as const,
    consent: { agreed: true, timestampIso: "2026-12-07T07:05:00.000Z" },
  };

  it("drops stale Other text when Other is not selected and builds PartnerLeadPayload", () => {
    const partner = buildPartnerLeadPayload({
      ...basePartner,
      locale: "vi",
      currency: "VND",
      partnerCompanyType: "brand",
      otherPartnerCompanyTypeText: "Should be ignored",
      referralSource: "linkedin",
      otherReferralSourceText: "Should be ignored",
    });

    assert.equal(partner.kind, "partner");
    assert.equal(partner.dyesInHouse, "no");
    assert.equal(partner.otherPartnerCompanyTypeText, null);
    assert.equal(partner.otherReferralSourceText, null);
    assert.equal(partner.contact.mobileNumber, null);
    assert.deepEqual(partner.tags, ["partner lead"]);
    assert.equal(partner.consent.agreed, true);
    assert.equal(partner.consent.privacyVersion, CURRENT_PRIVACY_VERSION);

    const otherPartner = buildPartnerLeadPayload({
      ...basePartner,
      contact: { name: "Alex", company: "Mill Trade", email: "alex@example.com" },
      partnerCompanyType: "other",
      otherPartnerCompanyTypeText: "  Textile consultant  ",
    });
    assert.equal(otherPartner.otherPartnerCompanyTypeText, "Textile consultant");
    assert.equal(otherPartner.contact.mobileNumber, null);

    const fullRecordsMill = buildMillLeadPayload({
      locale: "en",
      currency: "USD",
      fxRate: DEFAULT_FX_FALLBACK,
      utm: extractUtmParams(""),
      inputs: { kgPerDay: 5000, rftPercent: 90, costBasis: { mode: "override", totalPerKgUsd: 2.0 } },
      mainMaterials: ["cotton"],
      otherMaterialText: "Stale text",
      spectrophotometer: "yes",
      recordsKeeping: "yes_all",
      role: "owner",
      otherRoleText: "Stale role",
      contact: basePartner.contact,
      referralSource: "website",
      otherReferralSourceText: "Stale ref",
      consent: basePartner.consent,
    });
    assert.deepEqual(fullRecordsMill.tags, []);
    assert.equal(fullRecordsMill.otherMaterialText, null);
    assert.equal(fullRecordsMill.otherRoleText, null);
    assert.equal(fullRecordsMill.otherReferralSourceText, null);
  });

  it("rejects lead payloads without explicit consent or required email", () => {
    assert.throws(
      () => buildPartnerLeadPayload({ ...basePartner, consent: { agreed: false } }),
      /consent\.agreed.*false/i,
    );
    assert.throws(
      () => buildPartnerLeadPayload({ ...basePartner, contact: { ...basePartner.contact, email: "   " } }),
      /contact\.email/i,
    );
  });

  it("includes tier1_factory in partner options and builds a Tier-1 factory partner payload", () => {
    assert.deepEqual(PARTNER_COMPANY_TYPE_OPTIONS, [
      "agent_or_sourcing",
      "brand",
      "trading_company",
      "tier1_factory",
      "other",
    ]);

    const tier1Partner = buildPartnerLeadPayload({
      ...basePartner,
      partnerCompanyType: "tier1_factory",
      otherPartnerCompanyTypeText: "Should be ignored",
    });

    assert.equal(tier1Partner.kind, "partner");
    assert.equal(tier1Partner.dyesInHouse, "no");
    assert.equal(tier1Partner.partnerCompanyType, "tier1_factory");
    assert.equal(tier1Partner.otherPartnerCompanyTypeText, null);
    assert.deepEqual(tier1Partner.tags, ["partner lead"]);
  });
});

function collectStrings(node: unknown, path = "en"): Array<{ path: string; value: string }> {
  if (typeof node === "string") return [{ path, value: node }];
  if (Array.isArray(node)) {
    return node.flatMap((item, idx) => collectStrings(item, `${path}[${idx}]`));
  }
  if (node && typeof node === "object") {
    return Object.entries(node).flatMap(([key, val]) =>
      collectStrings(val, `${path}.${key}`),
    );
  }
  return [];
}

describe("EN copy", () => {
  it("uses factory instead of mill across redye, privacy, and marketing/forecast copy", () => {
    const matches = [
      ...collectStrings(redyeEn, "redyeEn"),
      ...collectStrings(marketingEn, "marketingEn"),
    ].filter(({ value }) => /\bmill(s)?\b/i.test(value));
    assert.deepEqual(matches, []);
  });
});

function createMemoryStorage(initial: Record<string, string> = {}): UtmStorage & {
  readonly entries: Map<string, string>;
} {
  const entries = new Map<string, string>(Object.entries(initial));
  return {
    entries,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

describe("UTM & gclid session persistence", () => {
  it("detects populated UTM or gclid fields with hasAnyUtmParams", () => {
    assert.equal(hasAnyUtmParams(EMPTY_UTM_PARAMS), false);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, utm_source: "google" }), true);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, utm_medium: "cpc" }), true);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, utm_campaign: "redye-test-dec26" }), true);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, utm_content: "a-en" }), true);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, utm_term: "redye cost" }), true);
    assert.equal(hasAnyUtmParams({ ...EMPTY_UTM_PARAMS, gclid: "test-1" }), true);
  });

  it("captures UTMs into storage and falls back to storage on empty search", () => {
    resetCapturedUtmSnapshot();
    const storage = createMemoryStorage();
    const captured = captureUtmParams(
      "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=a-en&gclid=test-1#assessment",
      storage,
    );
    const expected = {
      ...EMPTY_UTM_PARAMS,
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "redye-test-dec26",
      utm_content: "a-en",
      gclid: "test-1",
    };

    assert.deepEqual(captured, expected);
    assert.equal(storage.entries.has(REDYE_UTM_STORAGE_KEY), true);
    assert.deepEqual(
      JSON.parse(storage.entries.get(REDYE_UTM_STORAGE_KEY) ?? "{}"),
      expected,
    );

    // Simulate a subsequent page load without query params in the same browser tab.
    resetCapturedUtmSnapshot();
    assert.deepEqual(captureUtmParams("", storage), expected);
    assert.deepEqual(resolveUtmParams("", storage), expected);
    assert.equal(
      serializeUtmParams(expected),
      "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=a-en&gclid=test-1",
    );
    assert.equal(serializeUtmParams(EMPTY_UTM_PARAMS), "");
  });

  it("overwrites stored UTMs completely on a new ad link with no stale gclid leak", () => {
    resetCapturedUtmSnapshot();
    const storage = createMemoryStorage();
    captureUtmParams(
      "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=a-en&utm_term=dye-loss&gclid=stale-gclid-1",
      storage,
    );

    const secondVisit = captureUtmParams(
      "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=b-en",
      storage,
    );
    const expectedSecond = {
      ...EMPTY_UTM_PARAMS,
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "redye-test-dec26",
      utm_content: "b-en",
      utm_term: null,
      gclid: null,
    };

    assert.deepEqual(secondVisit, expectedSecond);
    assert.deepEqual(
      JSON.parse(storage.entries.get(REDYE_UTM_STORAGE_KEY) ?? "{}"),
      expectedSecond,
    );

    resetCapturedUtmSnapshot();
    assert.deepEqual(resolveUtmParams("", storage), expectedSecond);
  });

  it("handles malformed storage JSON and throwing storage gracefully with in-memory fallback", () => {
    const malformedPayloads = [
      "{not-valid-json",
      "null",
      "42",
      "[]",
      "{}",
      JSON.stringify({ utm_source: 123, utm_content: "   ", gclid: true }),
    ];
    for (const bad of malformedPayloads) {
      resetCapturedUtmSnapshot();
      const storage = createMemoryStorage({ [REDYE_UTM_STORAGE_KEY]: bad });
      assert.deepEqual(captureUtmParams("", storage), EMPTY_UTM_PARAMS);
      assert.deepEqual(resolveUtmParams("", storage), EMPTY_UTM_PARAMS);
    }

    const throwingStorage: UtmStorage = {
      getItem: () => {
        throw new Error("SecurityError: sessionStorage blocked");
      },
      setItem: () => {
        throw new Error("QuotaExceededError: sessionStorage blocked");
      },
    };

    resetCapturedUtmSnapshot();
    assert.deepEqual(captureUtmParams("", throwingStorage), EMPTY_UTM_PARAMS);
    assert.deepEqual(resolveUtmParams("", throwingStorage), EMPTY_UTM_PARAMS);

    const captured = captureUtmParams(
      "?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=c-vi&gclid=mem-only-1",
      throwingStorage,
    );
    const expected = {
      ...EMPTY_UTM_PARAMS,
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "redye-test-dec26",
      utm_content: "c-vi",
      gclid: "mem-only-1",
    };
    assert.deepEqual(captured, expected);
    assert.deepEqual(resolveUtmParams("", throwingStorage), expected);
    assert.deepEqual(captureUtmParams("", throwingStorage), expected);
  });

  it("preserves all 6 ad content tags and all 8 sitelink content tags", () => {
    const adContents = ["a-en", "a-vi", "b-en", "b-vi", "c-en", "c-vi"] as const;
    const sitelinkContents = [
      "sl-report-en",
      "sl-how-en",
      "sl-assessment-en",
      "sl-contact-en",
      "sl-report-vi",
      "sl-how-vi",
      "sl-assessment-vi",
      "sl-contact-vi",
    ] as const;

    for (const content of [...adContents, ...sitelinkContents]) {
      resetCapturedUtmSnapshot();
      const storage = createMemoryStorage();
      const hash = content.includes("assessment") ? "#assessment" : "";
      const query = `?utm_source=google&utm_medium=cpc&utm_campaign=redye-test-dec26&utm_content=${content}&gclid=g-${content}${hash}`;

      const captured = captureUtmParams(query, storage);
      assert.equal(captured.utm_content, content);
      assert.equal(captured.gclid, `g-${content}`);

      resetCapturedUtmSnapshot();
      const resolved = resolveUtmParams("", storage);
      assert.deepEqual(resolved, captured);
      assert.deepEqual(extractUtmParams(serializeUtmParams(resolved)), captured);
    }
  });
});

describe("resolveSectionTarget", () => {
  it("resolves all five section hashes and ?s= query params", () => {
    assert.deepEqual(REDYE_SECTION_IDS, [
      "report",
      "how-it-works",
      "assessment",
      "visit",
      "contact",
    ]);
    for (const id of REDYE_SECTION_IDS) {
      assert.equal(resolveSectionTarget(`#${id}`, ""), id);
      assert.equal(resolveSectionTarget("", `?s=${id}`), id);
      assert.equal(
        resolveSectionTarget("", `?utm_source=google&s=${id}&utm_medium=cpc`),
        id,
      );
    }
  });

  it("prefers hash over ?s= and normalizes case and whitespace", () => {
    assert.equal(resolveSectionTarget("#contact", "?s=report"), "contact");
    assert.equal(resolveSectionTarget("#report", "?s=assessment"), "report");
    assert.equal(resolveSectionTarget("#visit", "?s=how-it-works"), "visit");
    assert.equal(resolveSectionTarget("#unknown", "?s=how-it-works"), "how-it-works");
    assert.equal(resolveSectionTarget("#unknown", "?s=visit"), "visit");
    assert.equal(resolveSectionTarget("  #How-It-Works  ", ""), "how-it-works");
    assert.equal(resolveSectionTarget("#  VISIT  ", ""), "visit");
    assert.equal(resolveSectionTarget("#  CONTACT  ", ""), "contact");
    assert.equal(resolveSectionTarget("", "?s=%20Assessment%20"), "assessment");
    assert.equal(resolveSectionTarget("", "?s=%20Visit%20"), "visit");
    assert.equal(resolveSectionTarget("", "?s=REPORT"), "report");
  });

  it("returns null for empty or invalid hash and query inputs", () => {
    const invalidCases: Array<[string, string]> = [
      ["", ""],
      ["#", ""],
      ["##report", ""],
      ["#unknown", ""],
      ["", "?s="],
      ["", "?s=   "],
      ["", "?s=unknown"],
      ["", "?utm_source=google&utm_content=sl-contact-en"],
    ];
    for (const [hash, search] of invalidCases) {
      assert.equal(resolveSectionTarget(hash, search), null, `${hash} | ${search}`);
    }
  });
});
