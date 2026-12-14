export const DEFAULT_RFT_PERCENT = 85;

export type RftBand = "below_85" | "mid_85_to_95" | "above_95";
export type RftRankingBand = "bottom" | "middle" | "top";

/** Normalize calculator inputs, e.g. `clampRftPercent(120)` returns 100. */
export function clampRftPercent(value: number): number {
  if (Number.isNaN(value)) return DEFAULT_RFT_PERCENT;
  if (value < 1) return 1;
  if (value > 100) return 100;
  return value;
}

/** Keep the analytics thresholds: `classifyRftBand(95)` is still mid_85_to_95. */
export function classifyRftBand(rftPercent: number): RftBand {
  if (rftPercent < 85) return "below_85";
  if (rftPercent <= 95) return "mid_85_to_95";
  return "above_95";
}

/** Compare with the factory range, e.g. `classifyRftRankingBand(95)` is top. */
export function classifyRftRankingBand(rftPercent: number): RftRankingBand {
  if (rftPercent < 80) return "bottom";
  if (rftPercent < 95) return "middle";
  return "top";
}

/** Inset the dot at both ends of the scale. `rftRankingMarkerPercent(87.5)` is 50. */
export function rftRankingMarkerPercent(rftPercent: number): number {
  const middleStart = 33.33;
  const topStart = 66.67;
  switch (classifyRftRankingBand(rftPercent)) {
    case "bottom":
      return 4 + ((Math.max(60, rftPercent) - 60) / 20) * (middleStart - 4);
    case "middle":
      return middleStart + ((rftPercent - 80) / 15) * (topStart - middleStart);
    case "top":
      return topStart + ((Math.min(100, rftPercent) - 95) / 5) * (96 - topStart);
  }
}
