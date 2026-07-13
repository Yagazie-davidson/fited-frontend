"use client";
export function OutfitDetail({ outfitId, onClose }: { outfitId: string | null; onClose: () => void }) {
  void onClose;
  return outfitId ? null : null;
}
