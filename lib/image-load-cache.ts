// Tracks which Cloudinary public ids have successfully painted once this tab
// session (module-scoped, not persisted). next/image always mounts fresh on
// route change — with no history here it would replay the blur placeholder's
// cross-fade every single revisit, even though the byte is already sitting in
// the browser's HTTP cache (Cloudinary serves `max-age=2592000`). That replay
// is what reads as the image "reloading" when switching between wardrobe and
// outfits. Once a public id has loaded once, skip the blur step.
const loaded = new Set<string>();

export function hasLoadedOnce(publicId: string): boolean {
  return loaded.has(publicId);
}

export function markLoaded(publicId: string): void {
  loaded.add(publicId);
}

// Test-only: the Set is module state, so it leaks across tests in the same
// file/process without this.
export function resetImageLoadCache(): void {
  loaded.clear();
}
