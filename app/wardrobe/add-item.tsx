"use client";

import { useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { MAX_UPLOAD_BYTES } from "@/lib/image-prep";
import type { Category } from "@/lib/wardrobe-types";

export interface AddItemDraft {
  file: File;
  previewUrl: string;
  categoryId: string;
  name?: string;
  brand?: string;
}

// The add-item entry point: a single primary button that opens the camera/photo
// picker, then a lightweight sheet to pick a category (+ optional name/brand)
// over an instant local preview. The ≤10MB guard runs here, on selection, so an
// oversized file is rejected with a clear message BEFORE any preview, optimistic
// card, or network call. Committing hands a draft up to the parent, which owns
// the optimistic-card + upload orchestration.
export function AddItem({
  categories,
  onCommit,
}: {
  categories: Category[];
  onCommit: (draft: AddItemDraft) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draftFile, setDraftFile] = useState<{ file: File; previewUrl: string } | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [sizeError, setSizeError] = useState<string | null>(null);

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  function reset() {
    if (draftFile) URL.revokeObjectURL(draftFile.previewUrl);
    setDraftFile(null);
    setCategoryId("");
    setName("");
    setBrand("");
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset the input so re-picking the same file still fires a change event.
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      setSizeError("That image is over 10MB. Please choose a smaller photo.");
      return;
    }
    setSizeError(null);
    setDraftFile({ file, previewUrl: URL.createObjectURL(file) });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!draftFile || !categoryId) return;
    onCommit({
      file: draftFile.file,
      previewUrl: draftFile.previewUrl,
      categoryId,
      ...(name.trim() ? { name: name.trim() } : {}),
      ...(brand.trim() ? { brand: brand.trim() } : {}),
    });
    // The previewUrl now belongs to the parent's optimistic card; don't revoke.
    setDraftFile(null);
    setCategoryId("");
    setName("");
    setBrand("");
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        data-testid="add-item-input"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="rounded-full bg-accent px-6 py-3 text-body font-semibold text-white shadow-sm transition-transform active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        Add item
      </button>

      {sizeError && (
        <p role="alert" className="mt-2 text-small text-danger">
          {sizeError}
        </p>
      )}

      <Sheet open={draftFile !== null} onClose={reset} title="New item">
        {draftFile && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="mx-auto aspect-square w-40 overflow-hidden rounded-md bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={draftFile.previewUrl} alt="Selected photo preview" className="h-full w-full object-cover" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-category" className="text-small font-medium text-text-secondary">
                Category
              </label>
              <select
                id="add-category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {sortedCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-name" className="text-small font-medium text-text-secondary">
                Name <span className="text-text-secondary/60">(optional)</span>
              </label>
              <input
                id="add-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Blue oxford shirt"
                className="rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="add-brand" className="text-small font-medium text-text-secondary">
                Brand <span className="text-text-secondary/60">(optional)</span>
              </label>
              <input
                id="add-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
              />
            </div>

            <button
              type="submit"
              disabled={!categoryId}
              className="mt-1 rounded-full bg-accent px-6 py-3 text-body font-semibold text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Add to wardrobe
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}
