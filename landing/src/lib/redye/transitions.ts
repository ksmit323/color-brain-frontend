import type { WizardView } from "./steps.ts";

export const PANEL_TRANSITION_MS = 340;
export const HERO_EXPAND_OVERLAP_MS = 140;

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
