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
  formatValuePerPoint,
  rftRankingMarkerPercent,
  type CurrencyCode,
  type FxRate,
  type MoneyFormatStyle,
  type RedyeCalcResult,
} from "./model.ts";
import { initRedyeHeader } from "./header.ts";
import {
  REDYE_CALCULATOR_FINISHED_SEND_TO,
  bindLeadForms,
  fireGoogleAdsConversion,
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
import {
  HERO_EXPAND_OVERLAP_MS,
  clearAnimClasses,
  crossfadeElements,
  prefersReducedMotion,
  setHeroChrome,
} from "./transitions.ts";
import { bindRedyeIntroVideo, pauseRedyeIntroVideo } from "./video.ts";
import { captureUtmParams } from "./utm.ts";
import { syncSectionTarget } from "./sections.ts";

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

function renderRftRanking(
  root: HTMLElement,
  res: RedyeCalcResult,
  ranking: RedyeMessages["result"]["ranking"],
  value: string,
): void {
  const rank = root.querySelector<HTMLElement>("[data-rft-rank-band]");
  if (!rank) return;
  rank.dataset.rftRankBand = res.rftRankingBand;
  rank.style.setProperty("--rft-marker", `${rftRankingMarkerPercent(res.rftPercent)}%`);
  setOutText(rank, "[data-out-rft-rank-copy]", ranking.bands[res.rftRankingBand]);

  const line = rank.querySelector<HTMLElement>("[data-out-rft-rank-value]");
  if (!line) return;
  line.hidden = res.rftRankingBand === "top" || res.annualRedyeCostUsd <= 0;
  line.textContent = line.hidden ? "" : fillTemplate(ranking.valueLineTemplate, { value });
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
  const money = { currency: state.currency, locale, fxRate: state.fxRate };
  const fmtMoney = (amountUsd: number, style: MoneyFormatStyle): string =>
    formatRedyeMoney({ ...money, amountUsd, style });
  const summaryText = fillTemplate(m.result.inputsSummaryTemplate, {
    kgPerDay: kgFmt,
    rft: formatRftPercent(res.rftPercent, locale),
    costPerKg: fmtMoney(res.avgCostPerKgUsd, "unit"),
  });

  setOutText(root, "[data-out-inputs-summary]", summaryText);
  setOutText(root, "[data-out-annual-cost]", fmtMoney(res.annualRedyeCostUsd, "full"));
  const pointValue = formatValuePerPoint({ ...money, amountUsd: res.valuePerPointUsd });
  renderRftRanking(root, res, m.result.ranking, pointValue);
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
  root.querySelectorAll<HTMLElement>("[data-progress-seg]").forEach((seg) => {
    const segIndex = Number(seg.getAttribute("data-progress-seg"));
    seg.classList.toggle("is-done", segIndex < stepNum);
    seg.classList.toggle("is-active", segIndex === stepNum);
  });
}

function setStepPanelsInstant(root: HTMLElement, activeStep: "1" | "2" | "3"): void {
  for (const step of ["1", "2", "3"] as const) {
    const panel = root.querySelector<HTMLElement>(`[data-step-panel="${step}"]`);
    if (!panel) continue;
    const active = step === activeStep;
    clearAnimClasses(panel);
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
    panel.setAttribute("aria-hidden", active ? "false" : "true");
  }
}

function applyInstantView(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  next: WizardView,
  prevView: WizardView,
): void {
  state.view = next;
  setHeroChrome(root, next, { prevView, instant: true });
  const isResult = next === "result";
  const stepCard = root.querySelector<HTMLElement>("[data-redye-step-card]");
  const resultPanel = root.querySelector<HTMLElement>('[data-step-panel="result"]');
  const stage = root.querySelector<HTMLElement>("[data-redye-stage]");
  const wizard = root.querySelector<HTMLElement>("[data-redye-wizard]");
  if (stage) {
    stage.classList.remove("is-transitioning");
    stage.style.height = "";
  }
  if (wizard) {
    wizard.classList.remove("is-transitioning");
    wizard.style.height = "";
  }
  if (stepCard) {
    clearAnimClasses(stepCard);
    stepCard.classList.toggle("is-active", !isResult);
    stepCard.hidden = isResult;
    stepCard.setAttribute("aria-hidden", isResult ? "true" : "false");
  }
  if (resultPanel) {
    clearAnimClasses(resultPanel);
    resultPanel.classList.toggle("is-active", isResult);
    resultPanel.hidden = !isResult;
    resultPanel.setAttribute("aria-hidden", isResult ? "false" : "true");
  }
  if (!isResult) setStepPanelsInstant(root, next);
  syncProgressBar(root, state, m);
  if (isResult) renderResultView(root, state, locale, m);
}

function focusStep2Rft(root: HTMLElement): void {
  const rftInput = root.querySelector<HTMLInputElement>("[data-rft-input]");
  if (!rftInput) return;
  rftInput.focus({ preventScroll: true });
  rftInput.select();
}

async function swapWizardPanels(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  prevView: WizardView,
  next: WizardView,
  forward: boolean,
): Promise<void> {
  const stage = root.querySelector<HTMLElement>("[data-redye-stage]");
  if (prevView !== "result" && next !== "result" && stage) {
    const prevPanel = root.querySelector<HTMLElement>(`[data-step-panel="${prevView}"]`);
    const nextPanel = root.querySelector<HTMLElement>(`[data-step-panel="${next}"]`);
    if (prevPanel && nextPanel) {
      await crossfadeElements(stage, prevPanel, nextPanel, forward);
      return;
    }
  }

  const wizard = root.querySelector<HTMLElement>("[data-redye-wizard]");
  const stepCard = root.querySelector<HTMLElement>("[data-redye-step-card]");
  const resultPanel = root.querySelector<HTMLElement>('[data-step-panel="result"]');
  if (wizard && stepCard && resultPanel) {
    if (next === "result") {
      await crossfadeElements(wizard, stepCard, resultPanel, forward);
      syncProgressBar(root, state, m);
      return;
    }
    setStepPanelsInstant(root, next);
    await crossfadeElements(wizard, resultPanel, stepCard, forward);
    return;
  }

  applyInstantView(root, state, locale, m, next, prevView);
}

async function transitionWizardView(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  next: WizardView,
  dir: "forward" | "back" | "instant",
): Promise<void> {
  const prevView = state.view;
  if (dir !== "instant" && prevView === next) return;
  if (next !== "1") pauseRedyeIntroVideo(root);

  if (dir === "instant" || prefersReducedMotion()) {
    applyInstantView(root, state, locale, m, next, prevView);
    if (dir !== "instant" && next === "2") focusStep2Rft(root);
    return;
  }

  const forward = dir === "forward";
  const deferHeroExpand = next === "1" && prevView !== "1";
  state.view = next;
  if (next !== "result") syncProgressBar(root, state, m);
  if (next === "result") renderResultView(root, state, locale, m);

  if (deferHeroExpand) {
    root.dataset.view = prevView;
    window.setTimeout(() => {
      if (state.view === "1") {
        setHeroChrome(root, "1", { prevView, instant: false });
      }
    }, HERO_EXPAND_OVERLAP_MS);
  } else {
    setHeroChrome(root, next, { prevView, instant: false });
  }

  await swapWizardPanels(root, state, locale, m, prevView, next, forward);
  if (next === "2") focusStep2Rft(root);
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

export function initRedyeController(
  root: HTMLElement,
  config: RedyeBootstrapConfig,
): void {
  captureUtmParams(window.location.search);
  const { locale, messages: m, leadEndpoint, fxUrl } = config;
  let hasTrackedFinished = false;
  let stepLock: Promise<void> = Promise.resolve();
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
    const run = (): Promise<void> =>
      transitionWizardView(root, state, locale, m, next, dir);
    stepLock = stepLock.then(run, run).catch(() => {});
  };

  const headerEl = document.querySelector<HTMLElement>("[data-redye-header]");
  if (headerEl) {
    initRedyeHeader(headerEl, {
      currencyAriaLabel: m.header.currencyAriaLabel,
      onCurrencyChange: (nextCurrency) => {
        state.currency = nextCurrency;
        syncCurrencyAffixes(root, nextCurrency);
        syncFxCaptions(root, state, m);
        syncStep2CostUi(root, state, locale, { writeAvg: true, writeLines: true });
        renderResultView(root, state, locale, m);
      },
    });
  }

  void loadOptionalFxRate(fxUrl).then((loaded) => {
    state.fxRate = loaded;
    if (state.currency !== "VND") return;
    syncFxCaptions(root, state, m);
    syncStep2CostUi(root, state, locale, { writeAvg: true, writeLines: true });
    renderResultView(root, state, locale, m);
  });

  bindStep1(root, state, locale, m, {
    onPartnerToggle: () => syncProgressBar(root, state, m),
    onNext: () => go("2", "forward"),
  });
  bindStep2(root, state, locale, m, {
    onBack: () => go("1", "back"),
    onNext: () => go("3", "forward"),
  });
  bindStep3(root, m, {
    onBack: () => go("2", "back"),
    onComplete: () => {
      if (!hasTrackedFinished) {
        hasTrackedFinished = true;
        const result = calculateRedyeResult({
          kgPerDay: state.kgPerDay,
          rftPercent: state.rftPercent,
          costBasis: buildCostBasis(state),
        });
        pushRedyeEvent("redye_calculator_finished", {
          locale,
          currency: state.currency,
          annualRedyeCostUsd: Math.round(result.annualRedyeCostUsd),
          rftBand: result.rftBand,
        });
        fireGoogleAdsConversion(REDYE_CALCULATOR_FINISHED_SEND_TO);
      }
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
  bindRedyeIntroVideo(root);

  syncCurrencyAffixes(root, state.currency);
  syncFxCaptions(root, state, m);
  syncStep2CostUi(root, state, locale, { writeAvg: true, writeLines: true });
  go("1", "instant");
  syncSectionTarget(root);
  window.addEventListener("hashchange", () => syncSectionTarget(root));
}
