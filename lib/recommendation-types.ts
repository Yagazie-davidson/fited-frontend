// Hand-mirrored M5 recommendation types (deviation D1 — no shared package).
// These mirror fited-api's src/modules/recommendations/recommendations.ts and
// src/routes/recommendations.ts EXACTLY. If the API changes, change these to
// match — do not diverge.
import type { ClothingItem } from "./wardrobe-types";

export interface CompatibleItem {
  item: ClothingItem;
  score: number;
  reasons: string[];
}

export interface CompatibleItemsResult {
  items: CompatibleItem[];
}

export interface OutfitSuggestion {
  hash: string; // sha256 of the sorted member item ids — dismiss key
  score: number;
  items: ClothingItem[];
  reasons: string[]; // top-2 fixed strings, already ordered
}

export interface SuggestionsResult {
  suggestions: OutfitSuggestion[];
}
