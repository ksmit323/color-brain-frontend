/**
 * Lead submission payload contracts, UTM extraction, and pure payload builders
 * for the re-dye cost calculator ad funnel (mill and partner branches).
 */

import type { RedyeLocale } from "../../i18n/redye/locales.ts";
import {
  calculateRedyeResult,
  deriveLeadTags,
  type CurrencyCode,
  type FxRate,
  type LeadTag,
  type RecordsKeepingAnswer,
  type RedyeCalcInputs,
  type RedyeCalcResult,
} from "./model.ts";

export const CURRENT_PRIVACY_VERSION = "2026-12-07" as const;

export const MATERIAL_OPTIONS = [
  "polyester",
  "recycled_polyester",
  "nylon",
  "polyester_spandex",
  "nylon_spandex",
  "cotton",
  "poly_cotton_blend",
  "other",
] as const;

export type MaterialOption = (typeof MATERIAL_OPTIONS)[number];

export const SPECTROPHOTOMETER_OPTIONS = [
  "yes",
  "no",
  "planning_to_buy",
] as const;

export type SpectrophotometerAnswer =
  (typeof SPECTROPHOTOMETER_OPTIONS)[number];

export const MILL_ROLE_OPTIONS = [
  "owner",
  "gm",
  "operations",
  "color_technician",
  "sales",
  "other",
] as const;

export type MillRoleOption = (typeof MILL_ROLE_OPTIONS)[number];

export const PARTNER_COMPANY_TYPE_OPTIONS = [
  "agent_or_sourcing",
  "brand",
  "trading_company",
  "other",
] as const;

export type PartnerCompanyTypeOption =
  (typeof PARTNER_COMPANY_TYPE_OPTIONS)[number];

export const REFERRAL_SOURCE_OPTIONS = [
  "google",
  "ai_assistant",
  "linkedin",
  "website",
  "referral",
  "other",
] as const;

export type ReferralSourceOption = (typeof REFERRAL_SOURCE_OPTIONS)[number];

export interface UtmParams {
  readonly utm_source: string | null;
  readonly utm_medium: string | null;
  readonly utm_campaign: string | null;
  readonly utm_content: string | null;
  readonly utm_term: string | null;
  readonly gclid: string | null;
}

export interface LeadContact {
  readonly name: string;
  readonly company: string;
  readonly email: string;
  /** Stored separately from email for WhatsApp/Zalo follow-up; empty string if omitted. */
  readonly mobileNumber: string;
}

export interface LeadConsent {
  readonly agreed: true;
  readonly privacyVersion: string;
  readonly timestampIso: string;
}

export interface LeadConsentInput {
  readonly agreed: boolean;
  readonly privacyVersion?: string;
  readonly timestampIso?: string;
}

interface LeadPayloadBase {
  readonly locale: RedyeLocale;
  readonly currency: CurrencyCode;
  readonly fxRate: FxRate;
  readonly contact: LeadContact;
  readonly referralSource: ReferralSourceOption;
  readonly otherReferralSourceText: string | null;
  readonly consent: LeadConsent;
  readonly utm: UtmParams;
  readonly tags: readonly LeadTag[];
}

export interface MillLeadPayload extends LeadPayloadBase {
  readonly kind: "mill";
  readonly dyesInHouse: "yes";
  readonly inputs: RedyeCalcInputs;
  readonly result: RedyeCalcResult;
  readonly mainMaterials: readonly MaterialOption[];
  readonly otherMaterialText: string | null;
  readonly spectrophotometer: SpectrophotometerAnswer;
  readonly recordsKeeping: RecordsKeepingAnswer;
  readonly role: MillRoleOption;
  readonly otherRoleText: string | null;
}

export interface PartnerLeadPayload extends LeadPayloadBase {
  readonly kind: "partner";
  readonly dyesInHouse: "no";
  readonly partnerCompanyType: PartnerCompanyTypeOption;
  readonly otherPartnerCompanyTypeText: string | null;
}

export type RedyeLeadPayload = MillLeadPayload | PartnerLeadPayload;

export interface MillLeadPayloadInput {
  readonly locale: RedyeLocale;
  readonly currency: CurrencyCode;
  readonly fxRate: FxRate;
  readonly utm: UtmParams;
  readonly inputs: RedyeCalcInputs;
  readonly mainMaterials: readonly MaterialOption[];
  readonly otherMaterialText?: string | null;
  readonly spectrophotometer: SpectrophotometerAnswer;
  readonly recordsKeeping: RecordsKeepingAnswer;
  readonly role: MillRoleOption;
  readonly otherRoleText?: string | null;
  readonly contact: LeadContact;
  readonly referralSource: ReferralSourceOption;
  readonly otherReferralSourceText?: string | null;
  readonly consent: LeadConsentInput;
}

export interface PartnerLeadPayloadInput {
  readonly locale: RedyeLocale;
  readonly currency: CurrencyCode;
  readonly fxRate: FxRate;
  readonly utm: UtmParams;
  readonly partnerCompanyType: PartnerCompanyTypeOption;
  readonly otherPartnerCompanyTypeText?: string | null;
  readonly contact: LeadContact;
  readonly referralSource: ReferralSourceOption;
  readonly otherReferralSourceText?: string | null;
  readonly consent: LeadConsentInput;
}

function readTrimmedParam(params: URLSearchParams, key: string): string | null {
  const raw = params.get(key);
  if (raw == null) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeOptionalOtherText(
  isOtherSelected: boolean,
  rawText: string | null | undefined,
): string | null {
  if (!isOtherSelected || rawText == null) return null;
  const trimmed = rawText.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeContact(contact: LeadContact): LeadContact {
  const email = contact.email.trim();
  if (email.length === 0) {
    throw new Error(
      `Invalid contact.email: ${JSON.stringify(contact.email)}. Expected a non-empty email address.`,
    );
  }
  return {
    name: contact.name.trim(),
    company: contact.company.trim(),
    email,
    mobileNumber: contact.mobileNumber.trim(),
  };
}

function normalizeConsent(consent: LeadConsentInput): LeadConsent {
  if (consent.agreed !== true) {
    throw new Error(
      `Invalid consent.agreed: ${String(consent.agreed)}. Expected true before submitting a lead payload.`,
    );
  }
  return {
    agreed: true,
    privacyVersion: consent.privacyVersion ?? CURRENT_PRIVACY_VERSION,
    timestampIso: consent.timestampIso ?? new Date().toISOString(),
  };
}

/**
 * Extracts standard ad attribution query parameters (`utm_*` and `gclid`) from
 * a location search string or full URL, normalizing missing/blank values to null.
 *
 * @example
 * extractUtmParams("?utm_source=google&utm_medium=cpc")
 */
export function extractUtmParams(search: string): UtmParams {
  const queryStart = search.indexOf("?");
  const query = queryStart >= 0 ? search.slice(queryStart + 1) : search;
  const params = new URLSearchParams(query);
  return {
    utm_source: readTrimmedParam(params, "utm_source"),
    utm_medium: readTrimmedParam(params, "utm_medium"),
    utm_campaign: readTrimmedParam(params, "utm_campaign"),
    utm_content: readTrimmedParam(params, "utm_content"),
    utm_term: readTrimmedParam(params, "utm_term"),
    gclid: readTrimmedParam(params, "gclid"),
  };
}

/**
 * Builds a validated, self-contained mill lead payload including computed
 * calculator results, normalized Other inputs, consent proof, and derived tags.
 *
 * @example
 * buildMillLeadPayload({ ...millInput })
 */
export function buildMillLeadPayload(
  input: MillLeadPayloadInput,
): MillLeadPayload {
  const hasOtherMaterial = input.mainMaterials.includes("other");
  return {
    kind: "mill",
    dyesInHouse: "yes",
    locale: input.locale,
    currency: input.currency,
    fxRate: input.fxRate,
    inputs: input.inputs,
    result: calculateRedyeResult(input.inputs),
    mainMaterials: [...input.mainMaterials],
    otherMaterialText: normalizeOptionalOtherText(
      hasOtherMaterial,
      input.otherMaterialText,
    ),
    spectrophotometer: input.spectrophotometer,
    recordsKeeping: input.recordsKeeping,
    role: input.role,
    otherRoleText: normalizeOptionalOtherText(
      input.role === "other",
      input.otherRoleText,
    ),
    contact: normalizeContact(input.contact),
    referralSource: input.referralSource,
    otherReferralSourceText: normalizeOptionalOtherText(
      input.referralSource === "other",
      input.otherReferralSourceText,
    ),
    consent: normalizeConsent(input.consent),
    utm: input.utm,
    tags: deriveLeadTags({
      leadType: "mill",
      recordsKeeping: input.recordsKeeping,
    }),
  };
}

/**
 * Builds a validated partner lead payload when the visitor answers No to
 * in-house dyeing, always tagging the lead `"partner lead"`.
 *
 * @example
 * buildPartnerLeadPayload({ ...partnerInput })
 */
export function buildPartnerLeadPayload(
  input: PartnerLeadPayloadInput,
): PartnerLeadPayload {
  return {
    kind: "partner",
    dyesInHouse: "no",
    locale: input.locale,
    currency: input.currency,
    fxRate: input.fxRate,
    partnerCompanyType: input.partnerCompanyType,
    otherPartnerCompanyTypeText: normalizeOptionalOtherText(
      input.partnerCompanyType === "other",
      input.otherPartnerCompanyTypeText,
    ),
    contact: normalizeContact(input.contact),
    referralSource: input.referralSource,
    otherReferralSourceText: normalizeOptionalOtherText(
      input.referralSource === "other",
      input.otherReferralSourceText,
    ),
    consent: normalizeConsent(input.consent),
    utm: input.utm,
    tags: deriveLeadTags({ leadType: "partner" }),
  };
}
