import type { RedyeLocale, RedyeMessages } from "../../i18n/redye/index.ts";
import {
  COST_BREAKDOWN_DEFAULTS_USD,
  COST_BREAKDOWN_KEYS,
  currencyToUsd,
  formatEditableCurrency,
  isHighCostPerKg,
  scaleBreakdownToTotal,
  type CostBasis,
  type CostBreakdownKey,
  type CurrencyCode,
  type FxRate,
  type RecordsKeepingAnswer,
} from "./model.ts";

export { formatEditableCurrency };
import {
  MATERIAL_OPTIONS,
  MILL_ROLE_OPTIONS,
  SPECTROPHOTOMETER_OPTIONS,
  type MaterialOption,
  type MillRoleOption,
  type SpectrophotometerAnswer,
} from "./payload.ts";
import { bindOtherSelect, parseDecimalInput } from "./forms.ts";
import { crossfadeElements, prefersReducedMotion, setPanelActive } from "./transitions.ts";

export type WizardView = "1" | "2" | "3" | "result";

export interface RedyeWizardState {
  view: WizardView;
  partnerActive: boolean;
  currency: CurrencyCode;
  fxRate: FxRate;
  kgPerDay: number;
  rftPercent: number;
  costMode: "breakdown" | "override";
  breakdownUsd: Record<CostBreakdownKey, number>;
  overrideUsd: number;
  mainMaterials: MaterialOption[];
}

export function isMaterialOption(val: string): val is MaterialOption {
  return MATERIAL_OPTIONS.some((opt) => opt === val);
}

export function isSpectroAnswer(val: string): val is SpectrophotometerAnswer {
  return SPECTROPHOTOMETER_OPTIONS.some((opt) => opt === val);
}

export function isRecordsAnswer(val: string): val is RecordsKeepingAnswer {
  return val === "yes_all" || val === "some" || val === "no";
}

export function isMillRole(val: string): val is MillRoleOption {
  return MILL_ROLE_OPTIONS.some((opt) => opt === val);
}

export function sumBreakdown(lines: Record<CostBreakdownKey, number>): number {
  return COST_BREAKDOWN_KEYS.reduce((sum, key) => sum + lines[key], 0);
}

export function buildCostBasis(state: RedyeWizardState): CostBasis {
  if (state.costMode === "override") {
    return { mode: "override", totalPerKgUsd: state.overrideUsd };
  }
  return { mode: "breakdown", linesUsd: { ...state.breakdownUsd } };
}

export function currentAvgCostUsd(state: RedyeWizardState): number {
  return state.costMode === "override"
    ? state.overrideUsd
    : sumBreakdown(state.breakdownUsd);
}

export function setStepError(
  root: HTMLElement,
  key: string,
  message: string | null,
): void {
  const errEl = root.querySelector<HTMLElement>(`[data-error="${key}"]`);
  const groupEl = root.querySelector<HTMLElement>(`[data-group="${key}"]`);
  if (errEl) {
    errEl.textContent = message ?? "";
    errEl.hidden = message == null;
  }
  if (groupEl) groupEl.setAttribute("data-invalid", message ? "true" : "false");
}

export function syncStep2CostUi(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  opts: { writeAvg: boolean; writeLines: boolean },
): void {
  const overridden = state.costMode === "override";
  const avgUsd = currentAvgCostUsd(state);
  const avgInput = root.querySelector<HTMLInputElement>("[data-avg-cost-input]");
  if (opts.writeAvg && avgInput) {
    avgInput.value = formatEditableCurrency(avgUsd, state.currency, state.fxRate, locale);
  }
  if (opts.writeLines) {
    for (const key of COST_BREAKDOWN_KEYS) {
      const el = root.querySelector<HTMLInputElement>(`[data-breakdown-input="${key}"]`);
      if (el) {
        el.value = formatEditableCurrency(
          state.breakdownUsd[key],
          state.currency,
          state.fxRate,
          locale,
        );
      }
    }
  }
  const nudge = root.querySelector<HTMLElement>("[data-high-cost-nudge]");
  if (nudge) nudge.hidden = !isHighCostPerKg(avgUsd);
  const banner = root.querySelector<HTMLElement>("[data-override-banner]");
  if (banner) banner.hidden = !overridden;
  const list = root.querySelector<HTMLElement>("[data-breakdown-list]");
  if (list) list.classList.toggle("is-overridden", overridden);
  for (const key of COST_BREAKDOWN_KEYS) {
    const el = root.querySelector<HTMLInputElement>(`[data-breakdown-input="${key}"]`);
    if (el) el.disabled = overridden;
  }
}

function bindMaterialsMultiSelect(
  root: HTMLElement,
  state: RedyeWizardState,
  m: RedyeMessages,
): { close: () => void } {
  const matRoot = root.querySelector<HTMLElement>("[data-materials-root]");
  const trigger = root.querySelector<HTMLButtonElement>("[data-materials-trigger]");
  const menu = root.querySelector<HTMLElement>("[data-materials-menu]");
  const summary = root.querySelector<HTMLElement>("[data-materials-summary]");
  const otherWrap = root.querySelector<HTMLElement>('[data-other-wrap="material"]');

  const setOpen = (open: boolean): void => {
    if (!matRoot || !trigger || !menu) return;
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    matRoot.classList.toggle("is-open", open);
  };

  trigger?.addEventListener("click", (event) => {
    event.stopPropagation();
    if (menu) setOpen(menu.hidden);
  });
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (matRoot && target instanceof Node && !matRoot.contains(target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  const boxes = Array.from(
    root.querySelectorAll<HTMLInputElement>("[data-material-checkbox]"),
  );
  for (const cb of boxes) {
    cb.addEventListener("change", () => {
      const checked = boxes
        .filter((box) => box.checked && isMaterialOption(box.value))
        .map((box) => box.value)
        .filter(isMaterialOption);
      state.mainMaterials = checked;
      if (summary) {
        const empty = checked.length === 0;
        summary.textContent = empty
          ? m.step1.mainMaterialsPlaceholder
          : checked.map((key) => m.step1.mainMaterialsOptions[key]).join(", ");
        summary.classList.toggle("is-placeholder", empty);
      }
      if (otherWrap) otherWrap.hidden = !checked.includes("other");
    });
  }

  return { close: () => setOpen(false) };
}

async function swapStep1Branch(root: HTMLElement, isNo: boolean): Promise<void> {
  const branchStage = root.querySelector<HTMLElement>("[data-step1-branch-stage]");
  const millFields = root.querySelector<HTMLElement>("[data-step1-mill-fields]");
  const partnerBranch = root.querySelector<HTMLElement>("[data-partner-branch]");
  if (!millFields || !partnerBranch) return;
  if (!branchStage || prefersReducedMotion()) {
    setPanelActive(millFields, !isNo);
    setPanelActive(partnerBranch, isNo);
    return;
  }

  const fromEl = isNo ? millFields : partnerBranch;
  const toEl = isNo ? partnerBranch : millFields;
  await crossfadeElements(branchStage, fromEl, toEl, isNo);
}

function bindDyeSelection(root: HTMLElement, state: RedyeWizardState, onPartnerToggle: () => void): void {
  const dyesSelect = root.querySelector<HTMLSelectElement>("[data-dyes-in-house]");
  if (!dyesSelect) return;
  let branchLock: Promise<void> = Promise.resolve();
  // Read the latest answer after the previous fade so stale selections never replay.
  const syncBranch = async (): Promise<void> => {
    const isNo = dyesSelect.value === "no";
    if (isNo === state.partnerActive) return;
    state.partnerActive = isNo;
    onPartnerToggle();
    await swapStep1Branch(root, isNo);
  };

  dyesSelect.addEventListener("change", (): void => {
    dyesSelect.setAttribute("aria-invalid", "false");
    setStepError(root, "dyesInHouse", null);
    branchLock = branchLock.then(syncBranch, syncBranch);
  });
}

function readMillProduction(root: HTMLElement, locale: RedyeLocale, m: RedyeMessages): number | null {
  const dyesSelect = root.querySelector<HTMLSelectElement>("[data-dyes-in-house]");
  const kgInput = root.querySelector<HTMLInputElement>("[data-kg-per-day]");
  const inHouseOk = dyesSelect?.value === "yes";
  if (!inHouseOk) {
    dyesSelect?.setAttribute("aria-invalid", "true");
    setStepError(root, "dyesInHouse", m.wizard.requiredFieldError);
  }
  const kgParsed = parseDecimalInput(kgInput?.value ?? "", locale);
  const kgOk = kgParsed != null && kgParsed > 0;
  setStepError(root, "kgPerDay", kgOk ? null : m.wizard.invalidNumberError);
  return inHouseOk && kgOk ? kgParsed : null;
}

/** Keep Step 1 inputs intact across branch changes. Example: `bindStep1(root, state, locale, m, callbacks)`. */
export function bindStep1(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  callbacks: { onPartnerToggle: () => void; onNext: () => void },
): void {
  const materials = bindMaterialsMultiSelect(root, state, m);
  bindDyeSelection(root, state, (): void => {
    if (state.partnerActive) materials.close();
    callbacks.onPartnerToggle();
  });
  root.querySelector<HTMLButtonElement>('[data-action="next-1"]')?.addEventListener("click", (): void => {
    const kgPerDay = readMillProduction(root, locale, m);
    if (kgPerDay == null) return;
    state.kgPerDay = kgPerDay;
    materials.close();
    callbacks.onNext();
  });
}

export function bindStep2(
  root: HTMLElement,
  state: RedyeWizardState,
  locale: RedyeLocale,
  m: RedyeMessages,
  callbacks: { onBack: () => void; onNext: () => void },
): void {
  const rftInput = root.querySelector<HTMLInputElement>("[data-rft-input]");
  const avgInput = root.querySelector<HTMLInputElement>("[data-avg-cost-input]");

  rftInput?.addEventListener("input", () => {
    const parsed = parseDecimalInput(rftInput.value, locale);
    if (parsed != null && parsed >= 1 && parsed <= 100) {
      state.rftPercent = parsed;
      setStepError(root, "rftPercent", null);
    }
  });

  let breakdownWeights: Record<CostBreakdownKey, number> =
    sumBreakdown(state.breakdownUsd) > 0
      ? { ...state.breakdownUsd }
      : { ...COST_BREAKDOWN_DEFAULTS_USD };

  avgInput?.addEventListener("input", () => {
    const parsed = parseDecimalInput(avgInput.value, locale);
    state.costMode = "breakdown";
    const decimals = state.currency === "VND" ? 0 : 2;
    if (parsed != null && parsed >= 0) {
      const scaledDisplay = scaleBreakdownToTotal(parsed, breakdownWeights, decimals);
      for (const key of COST_BREAKDOWN_KEYS) {
        state.breakdownUsd[key] = currencyToUsd(
          scaledDisplay[key],
          state.currency,
          state.fxRate,
        );
      }
      if (parsed > 0) setStepError(root, "avgCost", null);
    } else {
      for (const key of COST_BREAKDOWN_KEYS) {
        state.breakdownUsd[key] = 0;
      }
    }
    syncStep2CostUi(root, state, locale, { writeAvg: false, writeLines: true });
  });

  avgInput?.addEventListener("blur", () => {
    const parsed = parseDecimalInput(avgInput.value, locale);
    if (parsed == null || parsed < 0) return;
    avgInput.value = formatEditableCurrency(
      currentAvgCostUsd(state),
      state.currency,
      state.fxRate,
      locale,
    );
  });

  for (const key of COST_BREAKDOWN_KEYS) {
    const lineEl = root.querySelector<HTMLInputElement>(`[data-breakdown-input="${key}"]`);
    lineEl?.addEventListener("input", () => {
      const parsed = parseDecimalInput(lineEl.value, locale);
      const safeVal = parsed != null && parsed >= 0 ? parsed : 0;
      state.costMode = "breakdown";
      state.breakdownUsd[key] = currencyToUsd(safeVal, state.currency, state.fxRate);
      if (sumBreakdown(state.breakdownUsd) > 0) {
        breakdownWeights = { ...state.breakdownUsd };
        setStepError(root, "avgCost", null);
      }
      syncStep2CostUi(root, state, locale, { writeAvg: true, writeLines: false });
    });
    lineEl?.addEventListener("blur", () => {
      const parsed = parseDecimalInput(lineEl.value, locale);
      if (parsed == null || parsed < 0) return;
      lineEl.value = formatEditableCurrency(
        state.breakdownUsd[key],
        state.currency,
        state.fxRate,
        locale,
      );
    });
  }

  root.querySelector<HTMLButtonElement>('[data-action="use-breakdown"]')?.addEventListener("click", () => {
    state.costMode = "breakdown";
    syncStep2CostUi(root, state, locale, { writeAvg: true, writeLines: true });
    if (currentAvgCostUsd(state) > 0) setStepError(root, "avgCost", null);
  });

  const accRoot = root.querySelector<HTMLElement>("[data-advanced-accordion]");
  const accToggle = root.querySelector<HTMLButtonElement>("[data-advanced-toggle]");
  accToggle?.addEventListener("click", () => {
    if (!accRoot) return;
    const open = !accRoot.classList.contains("is-open");
    accRoot.classList.toggle("is-open", open);
    accToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  root.querySelector<HTMLButtonElement>('[data-action="back-1"]')?.addEventListener("click", callbacks.onBack);
  root.querySelector<HTMLButtonElement>('[data-action="next-2"]')?.addEventListener("click", () => {
    const rftParsed = parseDecimalInput(rftInput?.value ?? "", locale);
    const rftOk = rftParsed != null && rftParsed >= 1 && rftParsed <= 100;
    setStepError(root, "rftPercent", rftOk ? null : m.wizard.rftRangeError);
    const avgParsed = parseDecimalInput(avgInput?.value ?? "", locale);
    const avgOk =
      avgParsed != null && avgParsed > 0 && currentAvgCostUsd(state) > 0;
    setStepError(root, "avgCost", avgOk ? null : m.wizard.invalidNumberError);
    if (!rftOk || !avgOk) return;
    state.rftPercent = rftParsed;
    callbacks.onNext();
  });
}

export function bindStep3(
  root: HTMLElement,
  m: RedyeMessages,
  callbacks: { onBack: () => void; onComplete: () => void },
): void {
  const spectro = root.querySelector<HTMLSelectElement>("[data-spectro-select]");
  const records = root.querySelector<HTMLSelectElement>("[data-records-select]");
  const role = root.querySelector<HTMLSelectElement>("[data-role-select]");
  const spectroCallout = root.querySelector<HTMLElement>("[data-spectro-callout]");
  const recordsCallout = root.querySelector<HTMLElement>("[data-records-callout]");

  spectro?.addEventListener("change", () => {
    if (spectroCallout) {
      spectroCallout.hidden = spectro.value !== "no" && spectro.value !== "planning_to_buy";
    }
    spectro.setAttribute("aria-invalid", "false");
    setStepError(root, "spectro", null);
  });

  records?.addEventListener("change", () => {
    if (recordsCallout) recordsCallout.hidden = records.value !== "some" && records.value !== "no";
    records.setAttribute("aria-invalid", "false");
    setStepError(root, "records", null);
  });

  bindOtherSelect(root, "role");
  role?.addEventListener("change", () => {
    role.setAttribute("aria-invalid", "false");
    setStepError(root, "role", null);
  });

  root.querySelector<HTMLButtonElement>('[data-action="back-2"]')?.addEventListener("click", callbacks.onBack);
  root.querySelector<HTMLButtonElement>('[data-action="see-result"]')?.addEventListener("click", () => {
    const spOk = isSpectroAnswer(spectro?.value ?? "");
    const rcOk = isRecordsAnswer(records?.value ?? "");
    const rlOk = isMillRole(role?.value ?? "");
    spectro?.setAttribute("aria-invalid", spOk ? "false" : "true");
    records?.setAttribute("aria-invalid", rcOk ? "false" : "true");
    role?.setAttribute("aria-invalid", rlOk ? "false" : "true");
    setStepError(root, "spectro", spOk ? null : m.wizard.requiredFieldError);
    setStepError(root, "records", rcOk ? null : m.wizard.requiredFieldError);
    setStepError(root, "role", rlOk ? null : m.wizard.requiredFieldError);
    if (spOk && rcOk && rlOk) callbacks.onComplete();
  });
}
