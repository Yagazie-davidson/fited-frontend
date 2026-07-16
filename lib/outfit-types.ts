// Hand-mirrored outfit domain types (deviation D1 — no shared package). These
// mirror fited-api's Prisma models (Outfit, OutfitItem) and the Zod schemas in
// src/routes/outfits.ts EXACTLY. Field/enum names are byte-identical on purpose.
// If the API schema changes, change these to match — do not diverge.

import type { ItemStatus } from "./wardrobe-types";

// Member-item facts the API includes on every outfit read (outfitInclude in
// fited-api/src/modules/outfits/outfits.ts). Enough to paint a canvas tile or a
// "missing piece" placeholder when the source item was soft-deleted.
export interface OutfitItemFacts {
  id: string;
  name: string | null;
  categoryId: string;
  originalPublicId: string;
  cutoutPublicId: string | null;
  dominantHex: string | null;
  status: ItemStatus;
  deletedAt: string | null;
}

// One placed item (OutfitItem row). Coordinates are normalized 0..1,
// center-anchored, against CANVAS_ASPECT (3:4). rotation is in degrees. The API
// returns items bottom-to-top (zIndex asc) so the client paints in order.
export interface OutfitItem {
  id: string;
  outfitId: string;
  itemId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
  createdAt: string;
  item: OutfitItemFacts;
}

export interface Outfit {
  id: string;
  userId: string;
  name: string | null;
  isFavorite: boolean;
  wearCount: number;
  lastWornAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OutfitItem[];
}

// POST /v1/outfits body. `id` MUST be a UUID v7 (lib/uuidv7.ts). Every placement
// itemId must be an owned, non-deleted item; 1–30 items, each itemId distinct.
export interface OutfitPlacementInput {
  itemId: string;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
}

export interface CreateOutfitInput {
  id?: string;
  name?: string;
  items: OutfitPlacementInput[];
}

// PATCH /v1/outfits/:id body — all optional. `items`, when present, FULLY
// REPLACES the layout (deviation 60). `name: null` clears the name.
export interface UpdateOutfitInput {
  name?: string | null;
  isFavorite?: boolean;
  items?: OutfitPlacementInput[];
}

export interface ListOutfitsResult {
  outfits: Outfit[];
  nextCursor: string | null;
}

// Mirrors the API's OUTFIT_SORTS exactly.
export type OutfitSort = "newest" | "oldest" | "most_worn" | "recently_worn";
export const OUTFIT_SORTS: readonly OutfitSort[] = ["newest", "oldest", "most_worn", "recently_worn"];

// GET /v1/outfits query params. `favorite` narrows to favourites; empty/undefined
// means the facet is inactive and is omitted from the request.
export interface OutfitFilters {
  favorite?: boolean;
  sort?: OutfitSort;
}
