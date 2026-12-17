import type { RedyeLocale, RedyeMessages } from "../../i18n/redye/index.ts";
import {
  DEFAULT_FX_FALLBACK,
  type CurrencyCode,
  type FxRate,
  type RecordsKeepingAnswer,
  type RedyeCalcInputs,
} from "./model.ts";
import {
  PARTNER_COMPANY_TYPE_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  buildMillLeadPayload,
  buildPartnerLeadPayload,
  type MaterialOption,
  type MillRoleOption,
  type PartnerCompanyTypeOption,
  type RedyeLeadPayload,
  type ReferralSourceOption,
  type SpectrophotometerAnswer,
} from "./payload.ts";
import { revealSubmittedCard } from "./transitions.ts";
import { resolveUtmParams } from "./utm.ts";

interface DataLayerWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

export const REDYE_REPORT_UNLOCKED_SEND_TO =
  "AW-18605616086/dMWyCLLms8gdENbX7KdF";
export const REDYE_CALCULATOR_FINISHED_SEND_TO =
  "AW-18605616086/owWiCIe_2swdENbX7KdF";
export const REDYE_ASSESSMENT_BOOKED_SEND_TO =
  "AW-18605616086/xJGSCO6i4swdENbX7KdF";

export interface MillSnapshot {
  readonly locale: RedyeLocale;
  readonly currency: CurrencyCode;
  readonly fxRate: FxRate;
  readonly inputs: RedyeCalcInputs;
  readonly mainMaterials: readonly MaterialOption[];
  readonly otherMaterialText: string;
  readonly spectrophotometer: SpectrophotometerAnswer;
  readonly recordsKeeping: RecordsKeepingAnswer;
  readonly role: MillRoleOption;
  readonly otherRoleText: string;
}

export interface BindLeadFormsOptions {
  readonly root: HTMLElement;
  readonly locale: RedyeLocale;
  readonly messages: RedyeMessages;
  readonly leadEndpoint: string;
  readonly getMillSnapshot: () => MillSnapshot | null;
  readonly getCurrencyState: () => { currency: CurrencyCode; fxRate: FxRate };
}

const EN_THOUSANDS_DECIMAL_RE = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/;
const EN_PLAIN_DECIMAL_RE = /^-?(\d+(\.\d+)?|\.\d+)$/;
const EN_COMMA_DECIMAL_RE = /^-?(\d+,\d{1,2}|,\d{1,2})$/;
const VI_THOUSANDS_DECIMAL_RE = /^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/;
const VI_COMMA_DECIMAL_RE = /^-?(\d+(,\d+)?|,\d+)$/;
const VI_KEYPAD_DOT_DECIMAL_RE = /^-?(\d+\.\d{1,2}|0\.\d+|\.\d+)$/;

function parseEnglishDecimal(compact: string): number | null {
  if (EN_THOUSANDS_DECIMAL_RE.test(compact)) {
    const n = Number(compact.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  if (EN_PLAIN_DECIMAL_RE.test(compact)) {
    const n = Number(compact);
    return Number.isFinite(n) ? n : null;
  }
  if (EN_COMMA_DECIMAL_RE.test(compact)) {
    const n = Number(compact.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseVietnameseDecimal(compact: string): number | null {
  if (VI_THOUSANDS_DECIMAL_RE.test(compact)) {
    const n = Number(compact.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  if (VI_COMMA_DECIMAL_RE.test(compact)) {
    const n = Number(compact.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  if (VI_KEYPAD_DOT_DECIMAL_RE.test(compact)) {
    const n = Number(compact);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function parseDecimalInput(
  raw: string,
  locale: RedyeLocale = "en",
): number | null {
  const compact = raw.replace(/\s+/g, "").trim();
  if (compact.length === 0) return null;
  switch (locale) {
    case "en":
      return parseEnglishDecimal(compact);
    case "vi":
      return parseVietnameseDecimal(compact);
    default: {
      const _exhaustive: never = locale;
      return _exhaustive;
    }
  }
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function fireGoogleAdsConversion(sendTo: string): void {
  const w: DataLayerWindow = window;
  if (typeof w.gtag === "function") {
    w.gtag("event", "conversion", { send_to: sendTo });
  }
}

export function pushRedyeEvent(
  event: string,
  detail: Record<string, unknown> = {},
): void {
  const w: DataLayerWindow = window;
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push({ event, ...detail });
  if (typeof w.gtag === "function") {
    w.gtag("event", event, detail);
  }
}

function isValidFxPayload(value: unknown): value is {
  usdSellVnd: number;
  date: string;
  source?: string;
} {
  if (typeof value !== "object" || value === null) return false;
  const usdSellVnd = "usdSellVnd" in value ? value.usdSellVnd : null;
  const date = "date" in value ? value.date : null;
  return (
    typeof usdSellVnd === "number" &&
    Number.isFinite(usdSellVnd) &&
    usdSellVnd > 0 &&
    typeof date === "string" &&
    date.trim().length > 0
  );
}

export async function loadOptionalFxRate(fxUrl: string): Promise<FxRate> {
  const url = fxUrl.trim();
  if (url.length === 0) return DEFAULT_FX_FALLBACK;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return DEFAULT_FX_FALLBACK;
    const body: unknown = await res.json();
    if (!isValidFxPayload(body)) return DEFAULT_FX_FALLBACK;
    const source = body.source === "cached" ? "cached" : "vietcombank";
    return { usdSellVnd: body.usdSellVnd, date: body.date.trim(), source };
  } catch {
    return DEFAULT_FX_FALLBACK;
  }
}

export async function submitLeadJson(
  endpoint: string,
  payload: RedyeLeadPayload,
): Promise<boolean> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function isReferralSource(val: string): val is ReferralSourceOption {
  return REFERRAL_SOURCE_OPTIONS.some((opt) => opt === val);
}

function isPartnerCompanyType(val: string): val is PartnerCompanyTypeOption {
  return PARTNER_COMPANY_TYPE_OPTIONS.some((opt) => opt === val);
}

export function bindOtherSelect(root: ParentNode, key: string): void {
  const select = root.querySelector<HTMLSelectElement>(
    `[data-other-trigger="${key}"]`,
  );
  const wrap = root.querySelector<HTMLElement>(`[data-other-wrap="${key}"]`);
  if (!select || !wrap) return;
  const sync = (): void => {
    wrap.hidden = select.value !== "other";
  };
  select.addEventListener("change", sync);
  sync();
}

function setFieldError(
  form: HTMLFormElement,
  attr: string,
  field: string,
  message: string | null,
): void {
  const errEl = form.querySelector<HTMLElement>(`[${attr}="${field}"]`);
  const input = form.querySelector<HTMLElement>(`[name="${field}"]`);
  if (errEl) {
    errEl.textContent = message ?? "";
    errEl.hidden = message == null;
  }
  if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
}

function readContactAndReferral(
  form: HTMLFormElement,
  errAttr: string,
  m: RedyeMessages,
): {
  name: string;
  company: string;
  email: string;
  mobileNumber: string;
  referralSource: ReferralSourceOption;
  otherReferralSourceText: string;
} | null {
  const fd = new FormData(form);
  const name = String(fd.get("name") ?? "").trim();
  const company = String(fd.get("company") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim();
  const mobileNumber = String(fd.get("mobileNumber") ?? "").trim();
  const refRaw = String(fd.get("referralSource") ?? "");
  const otherRef = String(fd.get("otherReferralSourceText") ?? "");

  setFieldError(form, errAttr, "name", name ? null : m.wizard.requiredFieldError);
  setFieldError(form, errAttr, "company", company ? null : m.wizard.requiredFieldError);
  const emailErr = !email
    ? m.wizard.requiredFieldError
    : isValidEmail(email)
      ? null
      : m.reportForm.invalidEmailError;
  setFieldError(form, errAttr, "email", emailErr);
  const refValid = isReferralSource(refRaw);
  setFieldError(form, errAttr, "referralSource", refValid ? null : m.wizard.requiredFieldError);

  if (!name || !company || emailErr || !refValid) return null;
  return {
    name,
    company,
    email,
    mobileNumber,
    referralSource: refRaw,
    otherReferralSourceText: otherRef,
  };
}

function bindConsentGate(
  checkbox: HTMLInputElement | null,
  submitBtn: HTMLButtonElement | null,
): void {
  if (!checkbox || !submitBtn) return;
  const sync = (): void => {
    submitBtn.disabled = !checkbox.checked;
  };
  checkbox.addEventListener("change", sync);
  sync();
}

function setSubmittingState(
  submitBtn: HTMLButtonElement,
  label: string,
  busy: boolean,
): void {
  submitBtn.classList.toggle("is-submitting", busy);
  if (busy) submitBtn.setAttribute("aria-busy", "true");
  else submitBtn.removeAttribute("aria-busy");
  submitBtn.textContent = label;
}

function bindMillReportForm(opts: BindLeadFormsOptions): void {
  const form = opts.root.querySelector<HTMLFormElement>("[data-report-form]");
  const consent = opts.root.querySelector<HTMLInputElement>("[data-report-consent]");
  const submitBtn = opts.root.querySelector<HTMLButtonElement>("[data-report-submit]");
  const errorBox = opts.root.querySelector<HTMLElement>("[data-report-error]");
  const formView = opts.root.querySelector<HTMLElement>("[data-report-form-view]");
  const sentView = opts.root.querySelector<HTMLElement>("[data-report-sent-view]");
  if (!form || !consent || !submitBtn) return;

  bindConsentGate(consent, submitBtn);
  bindOtherSelect(form, "report-referral");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!consent.checked || submitBtn.classList.contains("is-submitting")) return;
    const common = readContactAndReferral(form, "data-report-field-error", opts.messages);
    const snap = opts.getMillSnapshot();
    if (!common || !snap) return;

    if (errorBox) errorBox.hidden = true;
    submitBtn.disabled = true;
    setSubmittingState(submitBtn, opts.messages.reportForm.submittingButton, true);

    const payload = buildMillLeadPayload({
      ...snap,
      utm: resolveUtmParams(window.location.search),
      contact: {
        name: common.name,
        company: common.company,
        email: common.email,
        mobileNumber: common.mobileNumber,
      },
      referralSource: common.referralSource,
      otherReferralSourceText: common.otherReferralSourceText,
      consent: { agreed: true },
    });

    const ok = await submitLeadJson(opts.leadEndpoint, payload);
    if (ok) {
      pushRedyeEvent("redye_report_unlocked", {
        locale: opts.locale,
        currency: payload.currency,
        annualRedyeCostUsd: Math.round(payload.result.annualRedyeCostUsd),
        tags: payload.tags,
      });
      fireGoogleAdsConversion(REDYE_REPORT_UNLOCKED_SEND_TO);
      const card = opts.root.querySelector<HTMLElement>("[data-report-card]");
      await revealSubmittedCard(card, formView, sentView);
      setSubmittingState(submitBtn, opts.messages.reportForm.submitButton, false);
      return;
    }
    if (errorBox) {
      errorBox.textContent = opts.messages.reportForm.submitError;
      errorBox.hidden = false;
    }
    setSubmittingState(submitBtn, opts.messages.reportForm.submitButton, false);
    submitBtn.disabled = !consent.checked;
  });
}

function bindPartnerForm(opts: BindLeadFormsOptions): void {
  const form = opts.root.querySelector<HTMLFormElement>("[data-partner-form]");
  const consent = opts.root.querySelector<HTMLInputElement>("[data-partner-consent]");
  const submitBtn = opts.root.querySelector<HTMLButtonElement>("[data-partner-submit]");
  const errorBox = opts.root.querySelector<HTMLElement>("[data-partner-error]");
  const formView = opts.root.querySelector<HTMLElement>("[data-partner-form-view]");
  const sentView = opts.root.querySelector<HTMLElement>("[data-partner-sent-view]");
  if (!form || !consent || !submitBtn) return;

  bindConsentGate(consent, submitBtn);
  bindOtherSelect(form, "partner-company-type");
  bindOtherSelect(form, "partner-referral");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!consent.checked || submitBtn.classList.contains("is-submitting")) return;
    const common = readContactAndReferral(form, "data-partner-field-error", opts.messages);
    const fd = new FormData(form);
    const typeRaw = String(fd.get("partnerCompanyType") ?? "");
    const typeValid = isPartnerCompanyType(typeRaw);
    setFieldError(
      form,
      "data-partner-field-error",
      "partnerCompanyType",
      typeValid ? null : opts.messages.wizard.requiredFieldError,
    );
    if (!common || !typeValid) return;

    if (errorBox) errorBox.hidden = true;
    submitBtn.disabled = true;
    setSubmittingState(submitBtn, opts.messages.partner.submittingButton, true);

    const { currency, fxRate } = opts.getCurrencyState();
    const payload = buildPartnerLeadPayload({
      locale: opts.locale,
      currency,
      fxRate,
      utm: resolveUtmParams(window.location.search),
      partnerCompanyType: typeRaw,
      otherPartnerCompanyTypeText: String(fd.get("otherPartnerCompanyTypeText") ?? ""),
      contact: {
        name: common.name,
        company: common.company,
        email: common.email,
        mobileNumber: common.mobileNumber,
      },
      referralSource: common.referralSource,
      otherReferralSourceText: common.otherReferralSourceText,
      consent: { agreed: true },
    });

    const ok = await submitLeadJson(opts.leadEndpoint, payload);
    if (ok) {
      pushRedyeEvent("redye_partner_submitted", {
        locale: opts.locale,
        partnerCompanyType: payload.partnerCompanyType,
        tags: payload.tags,
      });
      const branch = opts.root.querySelector<HTMLElement>("[data-partner-branch]");
      await revealSubmittedCard(branch, formView, sentView);
      setSubmittingState(submitBtn, opts.messages.partner.submitButton, false);
      return;
    }
    if (errorBox) {
      errorBox.textContent = opts.messages.reportForm.submitError;
      errorBox.hidden = false;
    }
    setSubmittingState(submitBtn, opts.messages.partner.submitButton, false);
    submitBtn.disabled = !consent.checked;
  });
}

export function bindLeadForms(opts: BindLeadFormsOptions): void {
  bindMillReportForm(opts);
  bindPartnerForm(opts);
  const bookingLinks = opts.root.querySelectorAll<HTMLAnchorElement>("[data-booking-link]");
  for (const link of bookingLinks) {
    link.addEventListener("click", () => {
      const source = link.dataset.bookingSource;
      pushRedyeEvent("redye_booking_clicked", {
        locale: opts.locale,
        ...(source ? { source } : {}),
      });
      fireGoogleAdsConversion(REDYE_ASSESSMENT_BOOKED_SEND_TO);
    });
  }
}
