/** Asset paths under public/images/Himalaya Game/ */
export function himalayaAsset(file: string) {
  return `/images/Himalaya%20Game/${encodeURIComponent(file)}`;
}

/** Product / food art under Himalaya Game/Product and Food/ */
export function himalayaProduct(file: string) {
  return `/images/Himalaya%20Game/Product%20and%20Food/${encodeURIComponent(file)}`;
}

/** Product icons for the in-game bottom marquee (pre-rasterized). */
export const MARQUEE_PRODUCTS = [
  "png/Product_01-sm.png",
  "png/Product_02-sm.png",
  "png/Product_0-sm.png",
  "png/Product_04-sm.png",
  "png/Product_05-sm.png",
  "png/Product_06-sm.png",
  "png/Product_07-sm.png",
  "png/Product_08-sm.png",
  "png/Product_09-sm.png",
  "png/Product_10-sm.png",
  "png/Product_11-sm.png",
  "png/Product_12-sm.png",
  "png/Product_13-sm.png",
] as const;

export type PetChoice = "dog" | "cat";

export type PrizeTier = "gold" | "silver" | "bronze" | "none";

function envScore(key: string, fallback: number) {
  const raw = Number(process.env[key] ?? fallback);
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/** Gold ≥ 150, Silver ≥ 120, Bronze ≥ 90 */
export function goldScore() {
  return envScore("NEXT_PUBLIC_GOLD_SCORE", 150);
}

export function silverScore() {
  return envScore("NEXT_PUBLIC_SILVER_SCORE", 120);
}

export function bronzeScore() {
  return envScore("NEXT_PUBLIC_BRONZE_SCORE", 90);
}

/** Lowest award threshold (bronze). */
export function qualifyScore() {
  return bronzeScore();
}

export function prizeTier(score: number): PrizeTier {
  if (!Number.isFinite(score)) return "none";
  if (score >= goldScore()) return "gold";
  if (score >= silverScore()) return "silver";
  if (score >= bronzeScore()) return "bronze";
  return "none";
}

export function didQualify(score: number) {
  return prizeTier(score) !== "none";
}

export function prizeArt(score: number) {
  const tier = prizeTier(score);
  if (tier === "gold") return himalayaAsset("Gold Prize.svg");
  if (tier === "silver") return himalayaAsset("Silver Prize.svg");
  if (tier === "bronze") return himalayaAsset("Bronze Prize.svg");
  return himalayaAsset("No prize.svg");
}

export function prizeLabel(score: number) {
  const tier = prizeTier(score);
  if (tier === "gold") return "Gold Prize";
  if (tier === "silver") return "Silver Prize";
  if (tier === "bronze") return "Bronze Prize";
  return "No prize";
}
