export const GAME_RULES = {
  durationSeconds: 60,
  healthyFoodPoints: 10,
  junkFoodPenalty: 5,
  minScore: 0,
};

const foodPng = (file: string) =>
  `/images/Himalaya%20Game/Product%20and%20Food/png/${encodeURIComponent(file)}`;

export type FoodItem = { id: string; file: string };

/** Bad foods (−5) — same for dog and cat. */
export const JUNK: FoodItem[] = [
  { id: "chocolate", file: foodPng("Food_01-sm.png") },
  { id: "fries", file: foodPng("Food_02-sm.png") },
  { id: "burger", file: foodPng("Food_03-sm.png") },
];

/** Good foods common to both pets (+10). */
const HEALTHY_COMMON: FoodItem[] = [
  { id: "kibble", file: foodPng("Food_04-sm.png") },
  { id: "chicken", file: foodPng("Food_05-sm.png") },
  { id: "carrot", file: foodPng("Food_06-sm.png") },
];

const HEALTHY_DOG: FoodItem = { id: "pumpkin", file: foodPng("Food_07-sm.png") };
const HEALTHY_CAT: FoodItem = { id: "milk", file: foodPng("Food_08-sm.png") };

/** All possible food textures (for preload). */
export const ALL_FOODS: FoodItem[] = [
  ...JUNK,
  ...HEALTHY_COMMON,
  HEALTHY_DOG,
  HEALTHY_CAT,
];

export function healthyForPet(pet: "dog" | "cat"): FoodItem[] {
  return [...HEALTHY_COMMON, pet === "cat" ? HEALTHY_CAT : HEALTHY_DOG];
}

/** @deprecated use healthyForPet — kept for any leftover imports */
export const HEALTHY = [...HEALTHY_COMMON, HEALTHY_DOG, HEALTHY_CAT];

export type FoodName = string;
