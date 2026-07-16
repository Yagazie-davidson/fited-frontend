// Hand-duplicated wardrobe domain types (F14). fited-web and fited-api are
// separate repos with no shared package (accepted deviation D1), so these
// mirror the API's Prisma enums and Zod schemas EXACTLY. Field and enum names
// are byte-identical to the API's on purpose: M3's filter vocabulary and M5's
// rule engine will reuse this same vocabulary, so any drift here becomes a bug
// there. If the API's schema changes, change these to match — do not diverge.

export type LayerSlot =
  | "TOP"
  | "BOTTOM"
  | "FULL_BODY"
  | "OUTERWEAR"
  | "FOOTWEAR"
  | "HEADWEAR"
  | "ACCESSORY";

export type Season = "SPRING" | "SUMMER" | "AUTUMN" | "WINTER";

export type Occasion = "CASUAL" | "WORK" | "FORMAL" | "SPORT" | "PARTY" | "LOUNGE";

export type Pattern =
  | "SOLID"
  | "STRIPED"
  | "CHECKED"
  | "FLORAL"
  | "GRAPHIC"
  | "DOTTED"
  | "ANIMAL"
  | "TEXTURED";

export type ItemStatus = "PROCESSING" | "READY" | "FAILED";

export type ColorFamily =
  | "BLACK"
  | "WHITE"
  | "GREY"
  | "CREAM"
  | "BEIGE"
  | "BROWN"
  | "NAVY"
  | "BLUE"
  | "LIGHT_BLUE"
  | "GREEN"
  | "OLIVE"
  | "YELLOW"
  | "ORANGE"
  | "RED"
  | "BURGUNDY"
  | "PINK"
  | "PURPLE"
  | "METALLIC"
  | "MULTI";

export const SEASONS: readonly Season[] = ["SPRING", "SUMMER", "AUTUMN", "WINTER"];
export const OCCASIONS: readonly Occasion[] = [
  "CASUAL",
  "WORK",
  "FORMAL",
  "SPORT",
  "PARTY",
  "LOUNGE",
];
export const PATTERNS: readonly Pattern[] = [
  "SOLID",
  "STRIPED",
  "CHECKED",
  "FLORAL",
  "GRAPHIC",
  "DOTTED",
  "ANIMAL",
  "TEXTURED",
];
export const COLOR_FAMILIES: readonly ColorFamily[] = [
  "BLACK",
  "WHITE",
  "GREY",
  "CREAM",
  "BEIGE",
  "BROWN",
  "NAVY",
  "BLUE",
  "LIGHT_BLUE",
  "GREEN",
  "OLIVE",
  "YELLOW",
  "ORANGE",
  "RED",
  "BURGUNDY",
  "PINK",
  "PURPLE",
  "METALLIC",
  "MULTI",
];

export interface Category {
  id: string;
  slug: string;
  name: string;
  layerSlot: LayerSlot;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ItemColor {
  id: string;
  itemId: string;
  hex: string;
  colorFamily: ColorFamily;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClothingItem {
  id: string;
  userId: string;
  categoryId: string;
  name: string | null;
  brand: string | null;
  notes: string | null;
  seasons: Season[];
  occasions: Occasion[];
  formality: number;
  pattern: Pattern;
  isFavorite: boolean;
  wearCount: number;
  lastWornAt: string | null;
  status: ItemStatus;
  processingError: string | null;
  originalPublicId: string;
  cutoutPublicId: string | null;
  dominantHex: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  // Only the detail endpoint (GET /v1/items/:id) includes colors; the list
  // endpoint omits the relation, so treat this as possibly-absent off a list row.
  colors?: ItemColor[];
}

// Signed direct-upload params from POST /v1/media/upload-signature. Every field
// except apiKey/cloudName is covered by `signature`; the client must upload with
// EXACTLY these params or Cloudinary rejects the signature (F4).
export interface UploadSignature {
  signature: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  apiKey: string;
  cloudName: string;
}

// POST /v1/items body. `id` MUST be a UUID v7 (see lib/uuidv7.ts, F11).
export interface CreateItemInput {
  id?: string;
  uploadPublicId: string;
  categoryId: string;
  name?: string;
  brand?: string;
  notes?: string;
  seasons?: Season[];
  occasions?: Occasion[];
  formality?: number;
  pattern?: Pattern;
}

// PATCH /v1/items/:id body — all optional. `colors` is a FULL REPLACE, not a
// merge: send the complete desired list, with exactly one isPrimary: true.
// Nullable string fields accept explicit null to clear.
export interface UpdateItemColorInput {
  hex: string;
  colorFamily?: ColorFamily;
  isPrimary: boolean;
}

export interface UpdateItemInput {
  categoryId?: string;
  name?: string | null;
  brand?: string | null;
  notes?: string | null;
  seasons?: Season[];
  occasions?: Occasion[];
  formality?: number;
  pattern?: Pattern;
  isFavorite?: boolean;
  colors?: UpdateItemColorInput[];
}

export interface ListItemsResult {
  items: ClothingItem[];
  nextCursor: string | null;
}

// M3 GET /v1/items sort vocabulary — mirrors the API's ITEM_SORTS exactly.
export type ItemSort = "newest" | "oldest" | "recently_worn" | "most_worn";

export const ITEM_SORTS: readonly ItemSort[] = ["newest", "oldest", "recently_worn", "most_worn"];

// M3 GET /v1/items query params. Multi-value facets are sent as comma-separated
// lists on the wire (color=NAVY,BLUE); brand is free text and never CSV-joined.
// Empty arrays mean "facet not active" and are omitted from the request.
export interface ItemFilters {
  categoryId?: string;
  colorFamilies?: ColorFamily[];
  brand?: string;
  seasons?: Season[];
  occasions?: Occasion[];
  formality?: number[];
  favorite?: boolean;
  q?: string;
  sort?: ItemSort;
}
