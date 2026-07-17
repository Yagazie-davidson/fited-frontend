import type { Category, ClothingItem, LayerSlot } from "./wardrobe-types";

/** itemId → layerSlot from the loaded wardrobe + categories; items whose
 * category is unknown are simply absent (the layout engine treats missing as
 * ACCESSORY). Pure so it's unit-testable. Lives in lib/ (not the builder) so
 * the For-you tab can flat-lay suggestions without importing the builder
 * bundle (M5). */
export function buildSlotMap(items: ClothingItem[], categories: Category[] | undefined): Map<string, LayerSlot> {
  const byCategory = new Map((categories ?? []).map((c) => [c.id, c.layerSlot]));
  const map = new Map<string, LayerSlot>();
  for (const item of items) {
    const slot = byCategory.get(item.categoryId);
    if (slot !== undefined) map.set(item.id, slot);
  }
  return map;
}
