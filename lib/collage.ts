// Display-only archive numbers, hashed from the item id so a tile shows the
// same number on every render and every visit. Typographic data texture, not
// an identifier: not stored, uniqueness not guaranteed.

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function itemNo(id: string): string {
  return String(hashString(`no:${id}`) % 1000).padStart(3, "0");
}
