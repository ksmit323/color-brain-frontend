/**
 * Top-level client orchestrator for the 3-step re-dye cost calculator funnel.
 * Connects header currency switching, FX rate loading, hero/progress state,
 * step panels, result rendering, and lead form submission.
 */

import {
  REDYE_LOCALE_META,
  type RedyeLocale,
  type RedyeMessages,
} from "../../i18n/redye/index.ts";
import {
  COST_BREAKDOWN_DEFAULTS_USD,
  DEFAULT_AVG_COST_PER_KG_USD,
  DEFAULT_FX_FALLBACK,
  DEFAULT_KG_PER_DAY,
  DEFAULT_RFT_PERCENT,
  calculateRedyeResult,
  formatKg,
  formatRedyeMoney,
  formatRftPercent,
  type CurrencyCode,
  type FxRate,
} from "./model.ts";
import { initRedyeHeader } from "./header.ts";
import {
  bindLeadForms,
  loadOptionalFxRate,
  pushRedyeEvent,
  type MillSnapshot,
} from "./forms.ts";
import {
  bindStep1,
  bindStep2,
  bindStep3,
  buildCostBasis,
  isMillRole,
  isRecordsAnswer,
  isSpectroAnswer,
  syncStep2CostUi,
  type RedyeWizardState,
  type WizardView,
} from "./steps.ts";

export interface RedyeBootstrapConfig {
  readonly locale: RedyeLocale;
  readonly messages: RedyeMessages;
  readonly leadEndpoint: string;
  readonly fxUrl: string;
}

function fillTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] != null ? String(vars[key]) : "",
  );
}

function fxCaptionFor(
  fxRate: FxRate,
  currency: CurrencyCode,
  m: RedyeMessages,
): string {
  if (currency !== "VND") return "";
  const tpl =
    fxRate.source === "fallback"
      ? m.header.fxFallbackCaptionTemplate
      : m.header.fxRateCaptionTemplate;
  return fillTemplate(tpl, { date: fxRate.date });
}

function setOutText(root: HTMLElement, sel: string, value: string): void {
  const el = root.querySelector<HTMLElement>(sel);
  if (el) el.textContent = value;
}

function syncFxCaptions(
  root: HTMLElement,
  state: RedyeWizardState,
  m: RedyeMessages,
): void {
  const caption = fxCaptionFor(state.fxRate, state.currency, m);
  root.querySelectorAll<HTMLElement>("[data-fx-caption]").forEach((el) => {
    el.textContent = caption;
    el.hidden = state.currency !== "VND";
  });
}

function syncCurrencyAffixes(root: HTMLElement, currency: CurrencyCode): void {
  const isVnd = currency === "VND";
  root.querySelectorAll<HTMLElement>("[data-currency-prefix]").forEach((el) => {
    el.hidden = isVnd;
  });
  root.querySelectorAll<HTMLElement>("[data-currency-suffix]").forEach((el) => {
    el.hidden = !isVnd;
  });
}

function renderResultView(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
): void {
  const res = calculateRedyeResult({
    kgPerDay: state.kgPerDay,
    rftPercent: state.rftPercent,
    costBasis: buildCostBasis(state),
  });
  const intl = REDYE_LOCALE_META[locale].intlLocale;
  const kgFmt = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 }).format(
    Math.round(res.kgPerDay),
  );
  const summaryText = fillTemplate(m.result.inputsSummaryTemplate, {
    kgPerDay: kgFmt,
    rft: formatRftPercent(res.rftPercent, locale),
    costPerKg: formatRedyeMoney({
      amountUsd: res.avgCostPerKgUsd,
      currency: state.currency,
      locale,
      style: "unit",
      fxRate: state.fxRate,
    }),
  });
  const fmtMoney = (amountUsd: number, style: "full" | "compact"): string =>
    formatRedyeMoney({
      amountUsd,
      currency: state.currency,
      locale,
      style,
      fxRate: state.fxRate,
    });

  setOutText(root, "[data-out-inputs-summary]", summaryText);
  setOutText(root, "[data-out-annual-cost]", fmtMoney(res.annualRedyeCostUsd, "full"));
  setOutText(root, "[data-out-annual-kg]", formatKg(res.annualRedyedKg, locale));
  setOutText(root, "[data-out-savings-low]", fmtMoney(res.savings.low.savedUsd, "compact"));
  setOutText(root, "[data-out-savings-expected]", fmtMoney(res.savings.expected.savedUsd, "compact"));
  setOutText(root, "[data-out-savings-high]", fmtMoney(res.savings.high.savedUsd, "compact"));
  syncFxCaptions(root, state, m);
}

function syncProgressBar(
  root: HTMLElement,
  state: RedyeWizardState,
  m: RedyeMessages,
): void {
  const box = root.querySelector<HTMLElement>("[data-redye-progress]");
  const show = state.view !== "result" && !state.partnerActive;
  if (box) box.hidden = !show;
  if (!show || state.view === "result") return;

  const stepNum = Number(state.view);
  const counter = fillTemplate(m.wizard.stepCounterTemplate, { current: stepNum, total: 3 });
  const label =
    stepNum === 1
      ? m.step1.progressLabel
      : stepNum === 2
        ? m.step2.progressLabel
        : m.step3.progressLabel;

  setOutText(root, "[data-progress-counter]", counter);
  setOutText(root, "[data-progress-label]", label);
  const bar = root.querySelector<HTMLElement>("[data-progress-bar]");
  if (bar) {
    bar.setAttribute("aria-valuenow", String(stepNum));
    bar.setAttribute("aria-label", counter);
  }
  const fill = root.querySelector<HTMLElement>("[data-progress-fill]");
  if (fill) fill.style.width = `${(stepNum / 3) * 100}%`;
}

function applyWizardView(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  next: WizardView,
  dir: "forward" | "back" | "instant",
): void {
  state.view = next;
  root.dataset.view = next;
  const hideHero = next !== "1";
  for (const sel of ["[data-redye-hero]", "[data-redye-hero-slot]"]) {
    const el = root.querySelector<HTMLElement>(sel);
    if (!el) continue;
    el.setAttribute("aria-hidden", hideHero ? "true" : "false");
    if (hideHero) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }
  const isResult = next === "result";
  const stepCard = root.querySelector<HTMLElement>("[data-redye-step-card]");
  if (stepCard) stepCard.hidden = isResult;
  root.querySelectorAll<HTMLElement>("[data-step-panel]").forEach((panel) => {
    const active = panel.getAttribute("data-step-panel") === next;
    panel.hidden = !active;
    panel.setAttribute("aria-hidden", active ? "false" : "true");
    panel.classList.remove("is-enter-forward", "is-enter-back", "is-active");
    if (!active) return;
    panel.classList.add("is-active");
    if (dir === "forward") panel.classList.add("is-enter-forward");
    if (dir === "back") panel.classList.add("is-enter-back");
  });
  syncProgressBar(root, state, m);
  if (isResult) renderResultView(root, state, locale, m);
  if (dir !== "instant") window.scrollTo({ top: 0, behavior: "instant" });
}

function readMillSnapshot(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
): MillSnapshot | null {
  const sp = root.querySelector<HTMLSelectElement>("[data-spectro-select]")?.value ?? "";
  const rc = root.querySelector<HTMLSelectElement>("[data-records-select]")?.value ?? "";
  const rl = root.querySelector<HTMLSelectElement>("[data-role-select]")?.value ?? "";
  if (!isSpectroAnswer(sp) || !isRecordsAnswer(rc) || !isMillRole(rl)) return null;
  return {
    locale,
    currency: state.currency,
    fxRate: state.fxRate,
    inputs: {
      kgPerDay: state.kgPerDay,
      rftPercent: state.rftPercent,
      costBasis: buildCostBasis(state),
    },
    mainMaterials: [...state.mainMaterials],
    otherMaterialText: root.querySelector<HTMLInputElement>("#redye-other-material")?.value ?? "",
    spectrophotometer: sp,
    recordsKeeping: rc,
    role: rl,
    otherRoleText: root.querySelector<HTMLInputElement>("#redye-other-role")?.value ?? "",
  };
}

/**
 * Mounts all interactive behavior for `/redye-cost-calculator` and `/vi/redye-cost-calculator`.
 *
 * @example
 * initRedyeController(rootEl, bootstrapConfig)
 */
export function initRedyeController(
  root: HTMLElement,
  config: RedyeBootstrapConfig,
): void {
  const { locale, messages: m, leadEndpoint, fxUrl } = config;
  const state: RedyeWizardState = {
    view: "1",
    partnerActive: false,
    currency: "USD",
    fxRate: DEFAULT_FX_FALLBACK,
    kgPerDay: DEFAULT_KG_PER_DAY,
    rftPercent: DEFAULT_RFT_PERCENT,
    costMode: "breakdown",
    breakdownUsd: { ...COST_BREAKDOWN_DEFAULTS_USD },
    overrideUsd: DEFAULT_AVG_COST_PER_KG_USD,
    mainMaterials: [],
  };

  const go = (next: WizardView, dir: "forward" | "back" | "instant"): void => {
    applyWizardView(root, state, locale, m, next, dir);
  };

  const headerEl = document.querySelector<HTMLElement>("[data-redye-header]");
  if (headerEl) {
    initRedyeHeader(headerEl, {
      currencyAriaLabel: m.header.currencyAriaLabel,
      onCurrencyChange: (nextCurrency) => {
        state.currency = nextCurrency;
        syncCurrencyAffixes(root, nextCurrency);
        syncFxCaptions(root, state, m);
        syncStep2CostUi(root, state, { writeAvg: true, writeLines: true });
        renderResultView(root, state, locale, m);
      },
    });
  }

  void loadOptionalFxRate(fxUrl).then((loaded) => {
    state.fxRate = loaded;
    if (state.currency !== "VND") return;
    syncFxCaptions(root, state, m);
    syncStep2CostUi(root, state, { writeAvg: true, writeLines: true });
    renderResultView(root, state, locale, m);
  });

  bindStep1(root, state, m, {
    onPartnerToggle: () => syncProgressBar(root, state, m),
    onNext: () => go("2", "forward"),
  });
  bindStep2(root, state, m, {
    onBack: () => go("1", "back"),
    onNext: () => go("3", "forward"),
  });
  bindStep3(root, m, {
    onBack: () => go("2", "back"),
    onComplete: () => {
      const result = calculateRedyeResult({
        kgPerDay: state.kgPerDay,
        rftPercent: state.rftPercent,
        costBasis: buildCostBasis(state),
      });
      pushRedyeEvent("redye_calculator_completed", {
        locale,
        currency: state.currency,
        annualRedyeCostUsd: Math.round(result.annualRedyeCostUsd),
        rftBand: result.rftBand,
      });
      go("result", "forward");
    },
  });

  root
    .querySelector<HTMLButtonElement>('[data-action="edit-numbers"]')
    ?.addEventListener("click", () => go("1", "back"));

  bindLeadForms({
    root,
    locale,
    messages: m,
    leadEndpoint,
    getCurrencyState: () => ({ currency: state.currency, fxRate: state.fxRate }),
    getMillSnapshot: () => readMillSnapshot(root, state, locale),
  });

  syncCurrencyAffixes(root, state.currency);
  syncFxCaptions(root, state, m);
  syncStep2CostUi(root, state, { writeAvg: true, writeLines: true });
  go("1", "instant");
}
