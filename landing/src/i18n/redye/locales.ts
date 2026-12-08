export const REDYE_LOCALES = ["en", "vi"] as const;

export type RedyeLocale = (typeof REDYE_LOCALES)[number];

export const DEFAULT_REDYE_LOCALE: RedyeLocale = "en";

export type RedyeFlagCode = "US" | "VN";

export interface RedyeLocaleMeta {
  readonly code: RedyeLocale;
  readonly headerBadgeCode: string;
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
    headerBadgeCode: "EN",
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
    headerBadgeCode: "VN",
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

export function isRedyeLocale(
  value: string | undefined | null,
): value is RedyeLocale {
  if (value == null) return false;
  return REDYE_LOCALES.some((code) => code === value);
}

export function parseRedyeLocale(
  value: string | undefined | null,
): RedyeLocale {
  return isRedyeLocale(value) ? value : DEFAULT_REDYE_LOCALE;
}
