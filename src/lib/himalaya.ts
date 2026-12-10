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

export function qualifyScore() {
  const raw = Number(process.env.NEXT_PUBLIC_QUALIFY_SCORE ?? 100);
  return Number.isFinite(raw) && raw > 0 ? raw : 100;
}

export function didQualify(score: number) {
  return Number.isFinite(score) && score >= qualifyScore();
}

export function prizeArt(score: number) {
  return himalayaAsset(didQualify(score) ? "Gold Prize.svg" : "No prize.svg");
}
