/**
 * Locale registry for the re-dye cost calculator ad funnel.
 *
 * Intentionally decoupled from `src/i18n/locales.ts` so new funnel languages
 * (such as Mandarin or Korean) can be added independently of the main site.
 */

export const REDYE_LOCALES = ["en", "vi"] as const;

export type RedyeLocale = (typeof REDYE_LOCALES)[number];

export const DEFAULT_REDYE_LOCALE: RedyeLocale = "en";

export type RedyeFlagCode = "US" | "VN";

export interface RedyeLocaleMeta {
  readonly code: RedyeLocale;
  /** Short badge code displayed next to the flag in the header control. */
  readonly displayCode: string;
  readonly flagEmoji: string;
  readonly flagCode: RedyeFlagCode;
  readonly nativeName: string;
  readonly htmlLang: string;
  readonly hreflang: string;
  readonly intlLocale: string;
  readonly calculatorPath: string;
  readonly privacyPath: string;
}

export const REDYE_LOCALE_META = {
  en: {
    code: "en",
    displayCode: "EN",
    flagEmoji: "🇺🇸",
    flagCode: "US",
    nativeName: "English",
    htmlLang: "en",
    hreflang: "en",
    intlLocale: "en-US",
    calculatorPath: "/redye-cost-calculator",
    privacyPath: "/privacy",
  },
  vi: {
    code: "vi",
    displayCode: "VN",
    flagEmoji: "🇻🇳",
    flagCode: "VN",
    nativeName: "Tiếng Việt",
    htmlLang: "vi",
    hreflang: "vi",
    intlLocale: "vi-VN",
    calculatorPath: "/vi/redye-cost-calculator",
    privacyPath: "/vi/privacy",
  },
} as const satisfies Readonly<Record<RedyeLocale, RedyeLocaleMeta>>;

/**
 * Type guard checking whether an unknown string is a supported funnel locale.
 *
 * @example
 * isRedyeLocale("vi") // => true
 */
export function isRedyeLocale(
  value: string | undefined | null,
): value is RedyeLocale {
  if (value == null) return false;
  return REDYE_LOCALES.some((code) => code === value);
}

/**
 * Normalizes a locale candidate, falling back to English (`"en"`).
 *
 * @example
 * parseRedyeLocale("fr") // => "en"
 */
export function parseRedyeLocale(
  value: string | undefined | null,
): RedyeLocale {
  return isRedyeLocale(value) ? value : DEFAULT_REDYE_LOCALE;
}
