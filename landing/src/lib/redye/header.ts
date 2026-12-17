import type { CurrencyCode } from "./model.ts";
import type { UtmParams } from "./payload.ts";
import { captureUtmParams, serializeUtmParams } from "./utm.ts";

export interface RedyeHeaderOptions {
  readonly currencyAriaLabel?: string;
  readonly onCurrencyChange?: (currency: CurrencyCode) => void;
}

function isCurrencyCode(value: string | null): value is CurrencyCode {
  return value === "USD" || value === "VND";
}

function bindDropdown(
  root: HTMLElement,
  triggerSel: string,
  menuSel: string,
): { setOpen: (open: boolean) => void } | null {
  const trigger = root.querySelector<HTMLElement>(triggerSel);
  const menu = root.querySelector<HTMLElement>(menuSel);
  if (!trigger || !menu) return null;

  const setOpen = (open: boolean): void => {
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    menu.hidden = !open;
    root.classList.toggle("is-open", open);
  };

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(menu.hidden);
  });

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof Node && !root.contains(target)) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  return { setOpen };
}

function bindLocaleQueryPreservation(
  header: HTMLElement,
  utm: UtmParams,
): void {
  const search =
    window.location.search.length > 1
      ? window.location.search
      : serializeUtmParams(utm);
  const hash = window.location.hash;
  if (!search && !hash) return;
  for (const link of header.querySelectorAll<HTMLAnchorElement>(
    "[data-redye-locale-link]",
  )) {
    const baseHref = link.getAttribute("href");
    if (!baseHref || baseHref.includes("?") || baseHref.includes("#")) continue;
    link.setAttribute("href", `${baseHref}${search}${hash}`);
  }
}

function bindCurrencyMenu(
  root: HTMLElement,
  options: RedyeHeaderOptions,
): void {
  const control = bindDropdown(
    root,
    "[data-redye-currency-trigger]",
    "[data-redye-currency-menu]",
  );
  if (!control) return;

  const trigger = root.querySelector<HTMLElement>("[data-redye-currency-trigger]");
  const label = root.querySelector<HTMLElement>("[data-redye-currency-label]");
  const opts = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-currency-option]"),
  );
  const ariaPrefix = options.currencyAriaLabel ?? "Currency";

  for (const btn of opts) {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-currency-option");
      if (!isCurrencyCode(next)) return;
      if (label) label.textContent = next;
      trigger?.setAttribute("aria-label", `${ariaPrefix}: ${next}`);
      for (const item of opts) {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", active ? "true" : "false");
      }
      control.setOpen(false);
      options.onCurrencyChange?.(next);
    });
  }
}

export function initRedyeHeader(
  header: HTMLElement,
  options: RedyeHeaderOptions = {},
): void {
  const utm = captureUtmParams(window.location.search);
  bindLocaleQueryPreservation(header, utm);

  const langRoot = header.querySelector<HTMLElement>("[data-redye-lang-root]");
  if (langRoot) {
    bindDropdown(langRoot, "[data-redye-lang-trigger]", "[data-redye-lang-menu]");
  }

  const currencyRoot = header.querySelector<HTMLElement>(
    "[data-redye-currency-root]",
  );
  if (currencyRoot) bindCurrencyMenu(currencyRoot, options);
}
