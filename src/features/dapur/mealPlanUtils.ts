import type { MealPlanEntry, PantryItem, ShoppingItem } from '@/db/types';

/**
 * Given this week's MealPlanEntries, existing PantryItems, and existing ShoppingItems,
 * return ingredient names that are missing from pantry (or marked empty) and not already on the shopping list.
 */
export function computeMissingShoppingCandidates(
  mealPlans: MealPlanEntry[],
  pantryItems: PantryItem[],
  existingShopping: ShoppingItem[]
): Array<{ name: string; source: 'meal_plan' | 'pantry' }> {
  const availablePantry = new Set(
    pantryItems
      .filter((p) => p.deletedAt === null && p.fraction !== 'empty')
      .map((p) => p.name.trim().toLowerCase())
  );

  const alreadyQueued = new Set(
    existingShopping
      .filter((s) => s.deletedAt === null && !s.checked)
      .map((s) => s.name.trim().toLowerCase())
  );

  const added = new Set<string>();
  const results: Array<{ name: string; source: 'meal_plan' | 'pantry' }> = [];

  for (const plan of mealPlans) {
    if (plan.deletedAt !== null) continue;
    for (const rawIng of plan.ingredients) {
      const clean = rawIng.trim();
      const key = clean.toLowerCase();
      if (!clean || added.has(key) || alreadyQueued.has(key)) continue;
      // Match if any available pantry item name contains or is contained by this ingredient
      const inStock = Array.from(availablePantry).some(
        (p) => p.includes(key) || key.includes(p)
      );
      if (!inStock) {
        added.add(key);
        results.push({ name: clean, source: 'meal_plan' });
      }
    }
  }

  for (const p of pantryItems) {
    if (p.deletedAt !== null || p.fraction !== 'empty') continue;
    const clean = p.name.trim();
    const key = clean.toLowerCase();
    if (!clean || added.has(key) || alreadyQueued.has(key)) continue;
    added.add(key);
    results.push({ name: clean, source: 'pantry' });
  }

  return results;
}
