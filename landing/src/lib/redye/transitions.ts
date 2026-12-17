import type { WizardView } from "./steps.ts";

export const PANEL_TRANSITION_MS = 340;
export const HERO_EXPAND_OVERLAP_MS = 140;
const SENT_FORM_EXIT_MS = 220;
const SENT_CARD_RESIZE_MS = 520;

const ANIM_CLASSES = [
  "is-exit",
  "is-enter",
  "is-exit-forward",
  "is-exit-back",
  "is-enter-forward",
  "is-enter-back",
] as const;

export function clearAnimClasses(el: HTMLElement): void {
  el.classList.remove(...ANIM_CLASSES);
}

/** Apply final panel visibility without animation, e.g. `setPanelActive(millFields, true)`. */
export function setPanelActive(panel: HTMLElement, active: boolean): void {
  clearAnimClasses(panel);
  panel.classList.toggle("is-active", active);
  panel.hidden = !active;
  panel.setAttribute("aria-hidden", String(!active));
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setHeroChrome(
  root: HTMLElement,
  view: WizardView,
  opts: { prevView: WizardView; instant: boolean },
): void {
  root.dataset.view = view;
  const hideHero = view !== "1";
  for (const sel of ["[data-redye-hero]", "[data-redye-hero-slot]"]) {
    const el = root.querySelector<HTMLElement>(sel);
    if (!el) continue;
    el.setAttribute("aria-hidden", hideHero ? "true" : "false");
    if (hideHero) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }

  if (opts.instant || prefersReducedMotion()) return;
  if (opts.prevView === "1" && view !== "1") return;

  window.requestAnimationFrame(() => {
    if (view === "1") {
      const hero = root.querySelector<HTMLElement>("[data-redye-hero]");
      (hero ?? root).scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const wizard = root.querySelector<HTMLElement>("[data-redye-wizard]");
    if (!wizard) return;
    if (wizard.getBoundingClientRect().top < 84) {
      wizard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

function measureHiddenHeight(el: HTMLElement): number {
  el.hidden = false;
  el.setAttribute("aria-hidden", "false");
  clearAnimClasses(el);
  el.classList.add("is-enter");
  el.style.visibility = "hidden";
  el.style.position = "absolute";
  el.style.inset = "0 auto auto 0";
  el.style.width = "100%";
  const height = el.offsetHeight;
  el.style.visibility = "";
  el.style.position = "";
  el.style.inset = "";
  el.style.width = "";
  return height;
}

export async function crossfadeElements(
  container: HTMLElement,
  prev: HTMLElement,
  next: HTMLElement,
  forward: boolean,
): Promise<void> {
  const fromH = prev.offsetHeight;
  const toH = measureHiddenHeight(next);

  container.classList.add("is-transitioning");
  container.style.height = `${fromH}px`;
  void container.offsetHeight;
  container.style.height = `${toH}px`;

  clearAnimClasses(prev);
  prev.classList.remove("is-active");
  prev.classList.add("is-exit", forward ? "is-exit-forward" : "is-exit-back");
  prev.setAttribute("aria-hidden", "true");

  clearAnimClasses(next);
  next.classList.add(
    "is-active",
    "is-enter",
    forward ? "is-enter-forward" : "is-enter-back",
  );

  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, PANEL_TRANSITION_MS);
  });

  prev.hidden = true;
  clearAnimClasses(prev);
  clearAnimClasses(next);
  next.classList.add("is-active");
  container.classList.remove("is-transitioning");
  container.style.height = "";
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function applyExitingOverlay(
  formView: HTMLElement,
  pad: { top: string; left: string; right: string },
): void {
  formView.hidden = false;
  formView.classList.add("is-form-exiting");
  formView.style.top = pad.top;
  formView.style.left = pad.left;
  formView.style.right = pad.right;
}

function clearExitingOverlay(formView: HTMLElement): void {
  formView.hidden = true;
  formView.classList.remove("is-form-exiting");
  formView.style.top = "";
  formView.style.left = "";
  formView.style.right = "";
}

function revealSubmittedInstant(
  cardEl: HTMLElement | null,
  formView: HTMLElement | null,
  sentView: HTMLElement | null,
): void {
  if (formView) formView.hidden = true;
  if (sentView) sentView.hidden = false;
  if (!cardEl) return;
  cardEl.classList.add("is-sent");
  cardEl.scrollIntoView({ behavior: "auto", block: "nearest" });
}

export async function revealSubmittedCard(
  cardEl: HTMLElement | null,
  formView: HTMLElement | null,
  sentView: HTMLElement | null,
): Promise<void> {
  if (!cardEl || !formView || !sentView || prefersReducedMotion()) {
    revealSubmittedInstant(cardEl, formView, sentView);
    return;
  }

  const fromH = cardEl.offsetHeight;
  const cs = window.getComputedStyle(cardEl);
  const pad = { top: cs.paddingTop, left: cs.paddingLeft, right: cs.paddingRight };

  formView.hidden = true;
  sentView.hidden = false;
  cardEl.classList.add("is-sent");
  const toH = cardEl.offsetHeight;

  applyExitingOverlay(formView, pad);
  cardEl.classList.add("is-sent-resizing", "is-sent-celebrating");
  cardEl.style.height = `${fromH}px`;
  void cardEl.offsetHeight;
  cardEl.style.height = `${toH}px`;

  window.requestAnimationFrame(() => {
    cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  await waitMs(SENT_FORM_EXIT_MS);
  clearExitingOverlay(formView);

  await waitMs(SENT_CARD_RESIZE_MS - SENT_FORM_EXIT_MS);
  cardEl.classList.remove("is-sent-resizing");
  cardEl.style.height = "";
}
