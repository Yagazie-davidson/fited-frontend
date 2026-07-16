// Deterministic scrapbook texture: tilt, tile aspect, and display-only item
// numbers are hashed from the item id, so a card looks the same on every
// render and every visit — collage, not chaos (restyle spec §2.3).

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

const TILTS = [-1.5, -0.75, 0, 0.75, 1.5];

export function tiltDegrees(id: string): number {
  return TILTS[hashString(id) % TILTS.length] ?? 0;
}

// Fixed aspect boxes (not natural image heights): the API stores no intrinsic
// image dimensions and tiles render via next/image `fill`, so varied
// deterministic aspects give the ragged masonry silhouette without layout
// shift. Cutouts are object-contain, so nothing crops.
const ASPECTS = ["aspect-[3/4]", "aspect-square", "aspect-[4/5]"];

export function tileAspect(id: string): string {
  return ASPECTS[hashString(`aspect:${id}`) % ASPECTS.length] ?? "aspect-square";
}

// Display-only archive number ("NO. 014") — typographic texture, not an
// identifier: not stored, uniqueness not guaranteed.
export function itemNo(id: string): string {
  return String(hashString(`no:${id}`) % 1000).padStart(3, "0");
}
