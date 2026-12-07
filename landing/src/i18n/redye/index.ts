import { en } from "./en.ts";
import {
  DEFAULT_REDYE_LOCALE,
  REDYE_LOCALES,
  REDYE_LOCALE_META,
  isRedyeLocale,
  parseRedyeLocale,
  type RedyeFlagCode,
  type RedyeLocale,
  type RedyeLocaleMeta,
} from "./locales.ts";
import type {
  RedyeMessages,
  RedyePrivacySection,
  RedyeRecognitionItem,
} from "./types.ts";
import { vi } from "./vi.ts";

export const REDYE_MESSAGES = {
  en,
  vi,
} as const satisfies Readonly<Record<RedyeLocale, RedyeMessages>>;

/**
 * Returns the typed re-dye funnel message catalog for the requested locale.
 *
 * @example
 * getRedyeMessages("vi").hero.headline
 */
export function getRedyeMessages(locale: RedyeLocale): RedyeMessages {
  return REDYE_MESSAGES[locale];
}

export {
  DEFAULT_REDYE_LOCALE,
  REDYE_LOCALES,
  REDYE_LOCALE_META,
  isRedyeLocale,
  parseRedyeLocale,
};
export type {
  RedyeFlagCode,
  RedyeLocale,
  RedyeLocaleMeta,
  RedyeMessages,
  RedyePrivacySection,
  RedyeRecognitionItem,
};
