/**
 * Pure input parsers, dataLayer analytics, optional FX fetching, and form
 * submission controllers for the mill report form and partner branch form.
 */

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
  extractUtmParams,
  type MaterialOption,
  type MillRoleOption,
  type PartnerCompanyTypeOption,
  type RedyeLeadPayload,
  type ReferralSourceOption,
  type SpectrophotometerAnswer,
} from "./payload.ts";

interface DataLayerWindow extends Window {
  dataLayer?: Record<string, unknown>[];
}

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

/**
 * Parses numeric text entered on desktop or mobile keypads, tolerating commas
 * as thousands separators (`5,000`) or Vietnamese decimal commas (`1,50`).
 *
 * @example
 * parseDecimalInput("5,000") // => 5000
 */
export function parseDecimalInput(raw: string): number | null {
  const compact = raw.replace(/\s+/g, "").trim();
  if (compact.length === 0) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(compact)) {
    const n = Number(compact.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(compact)) {
    const n = Number(compact.replace(/\./g, ""));
    return Number.isFinite(n) ? n : null;
  }
  const normalized = compact.includes(",") && !compact.includes(".")
    ? compact.replace(",", ".")
    : compact.replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

/**
 * Pushes a structured analytics event onto `window.dataLayer`.
 *
 * @example
 * pushRedyeEvent("redye_booking_clicked", { locale: "en" })
 */
export function pushRedyeEvent(
  event: string,
  detail: Record<string, unknown> = {},
): void {
  const w: DataLayerWindow = window;
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push({ event, ...detail });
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

/**
 * Loads live Vietcombank FX JSON only when an explicit URL is configured.
 * Returns `DEFAULT_FX_FALLBACK` with zero network calls when `fxUrl` is empty.
 *
 * @example
 * await loadOptionalFxRate("") // => DEFAULT_FX_FALLBACK
 */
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
    if (!consent.checked) return;
    const common = readContactAndReferral(form, "data-report-field-error", opts.messages);
    const snap = opts.getMillSnapshot();
    if (!common || !snap) return;

    if (errorBox) errorBox.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = opts.messages.reportForm.submittingButton;

    const payload = buildMillLeadPayload({
      ...snap,
      utm: extractUtmParams(window.location.search),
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

    pushRedyeEvent("redye_report_unlocked", {
      locale: opts.locale,
      currency: payload.currency,
      annualRedyeCostUsd: Math.round(payload.result.annualRedyeCostUsd),
      tags: payload.tags,
    });

    const ok = await submitLeadJson(opts.leadEndpoint, payload);
    if (ok) {
      if (formView) formView.hidden = true;
      if (sentView) sentView.hidden = false;
      opts.root
        .querySelector<HTMLElement>("[data-report-card]")
        ?.scrollIntoView({ behavior: "instant", block: "start" });
      return;
    }
    if (errorBox) {
      errorBox.textContent = opts.messages.reportForm.submitError;
      errorBox.hidden = false;
    }
    submitBtn.textContent = opts.messages.reportForm.submitButton;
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
    if (!consent.checked) return;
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
    submitBtn.textContent = opts.messages.partner.submittingButton;

    const { currency, fxRate } = opts.getCurrencyState();
    const payload = buildPartnerLeadPayload({
      locale: opts.locale,
      currency,
      fxRate,
      utm: extractUtmParams(window.location.search),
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

    pushRedyeEvent("redye_partner_submitted", {
      locale: opts.locale,
      partnerCompanyType: payload.partnerCompanyType,
      tags: payload.tags,
    });

    const ok = await submitLeadJson(opts.leadEndpoint, payload);
    if (ok) {
      if (formView) formView.hidden = true;
      if (sentView) sentView.hidden = false;
      opts.root
        .querySelector<HTMLElement>("[data-partner-branch]")
        ?.scrollIntoView({ behavior: "instant", block: "start" });
      return;
    }
    if (errorBox) {
      errorBox.textContent = opts.messages.reportForm.submitError;
      errorBox.hidden = false;
    }
    submitBtn.textContent = opts.messages.partner.submitButton;
    submitBtn.disabled = !consent.checked;
  });
}

/**
 * Wires both lead forms and booking link analytics inside the re-dye funnel.
 *
 * @example
 * bindLeadForms({ root, locale, messages, leadEndpoint, getMillSnapshot, getCurrencyState })
 */
export function bindLeadForms(opts: BindLeadFormsOptions): void {
  bindMillReportForm(opts);
  bindPartnerForm(opts);
  const bookingLink = opts.root.querySelector<HTMLAnchorElement>("[data-booking-link]");
  bookingLink?.addEventListener("click", () => {
    pushRedyeEvent("redye_booking_clicked", { locale: opts.locale });
  });
}
