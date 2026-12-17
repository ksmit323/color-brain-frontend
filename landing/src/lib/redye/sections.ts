export const REDYE_SECTION_IDS = [
  "report",
  "how-it-works",
  "assessment",
  "contact",
] as const;

export type RedyeSectionId = (typeof REDYE_SECTION_IDS)[number];

const SECTION_ID_SET: ReadonlySet<string> = new Set(REDYE_SECTION_IDS);

const ASSESSMENT_SECTION_IDS: ReadonlySet<RedyeSectionId> = new Set([
  "assessment",
  "how-it-works",
  "contact",
]);

function normalizeSectionId(raw: string | null): RedyeSectionId | null {
  if (raw === null) return null;
  const candidate = raw.trim().toLowerCase();
  if (!SECTION_ID_SET.has(candidate)) return null;
  return candidate as RedyeSectionId;
}

/**
 * Resolves a supported re-dye section anchor from a URL hash or `?s=` query parameter.
 * Prefers `hash` (stripping a single leading `#`), then falls back to the `s` query param.
 *
 * Example: `resolveSectionTarget("#how-it-works", "")` -> `"how-it-works"`
 */
export function resolveSectionTarget(
  hash: string,
  search: string,
): RedyeSectionId | null {
  const fromHash = normalizeSectionId(hash.trim().replace(/^#/, ""));
  if (fromHash) return fromHash;
  const fromQuery = new URLSearchParams(search).get("s");
  return normalizeSectionId(fromQuery);
}

function setAssessmentRevealed(root: HTMLElement, revealed: boolean): void {
  const assessment = root.querySelector<HTMLElement>("#assessment");
  if (!assessment) return;
  if (revealed) {
    assessment.setAttribute("data-target-revealed", "true");
    return;
  }
  assessment.removeAttribute("data-target-revealed");
}

/**
 * Syncs Step 1 assessment visibility, opens `#how-it-works` when targeted, and scrolls
 * the resolved section cleanly below the sticky header on the next animation frame.
 *
 * Example: `syncSectionTarget(root)`
 */
export function syncSectionTarget(root: HTMLElement): void {
  const target = resolveSectionTarget(window.location.hash, window.location.search);
  setAssessmentRevealed(root, target !== null && ASSESSMENT_SECTION_IDS.has(target));
  if (!target) return;

  if (target === "how-it-works") {
    const details = root.querySelector<HTMLDetailsElement>("#how-it-works");
    if (details) details.open = true;
  }

  const targetEl = root.querySelector<HTMLElement>(`#${target}`);
  if (!targetEl) return;
  // Wait one frame so newly revealed #assessment / expanded #how-it-works layout is measured.
  window.requestAnimationFrame(() => {
    targetEl.scrollIntoView({ behavior: "auto", block: "start" });
  });
}
