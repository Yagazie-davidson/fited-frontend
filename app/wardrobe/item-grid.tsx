"use client";

import { useMemo } from "react";
import { GridTile } from "@/components/ui/grid-tile";
import type { Category, ClothingItem } from "@/lib/wardrobe-types";

// A grid entry is a real item plus, for optimistic cards, its local preview and
// live upload progress.
export interface GridEntry {
  item: ClothingItem;
  previewUrl?: string;
  uploadPercent?: number;
}

function statusWord(item: ClothingItem): string {
  if (item.status === "PROCESSING") return "processing";
  if (item.status === "FAILED") return "needs attention";
  return "ready";
}

function tileLabel(categoryName: string, entry: GridEntry): string {
  const name = entry.item.name ?? "item";
  return `${categoryName}: ${name}, ${statusWord(entry.item)}`;
}

// Uniform dense grid — the archive look. Reading order is real (unlike the
// rejected masonry pass), so sorting reads correctly.
const GRID_CLASS = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4";

/**
 * Default (grouped) mode: entries under their category headers, ordered by
 * category sortOrder, empty categories omitted (spec §7). Flat mode
 * (grouped={false}) preserves the server's order in one run — used while
 * filtering/sorting, where category grouping would hide the chosen sort.
 */
export function ItemGrid({
  entries,
  categories,
  grouped = true,
  onOpen,
  onRetry,
  onToggleFavorite,
}: {
  entries: GridEntry[];
  categories: Category[];
  grouped?: boolean;
  onOpen: (item: ClothingItem) => void;
  onRetry: (item: ClothingItem) => void;
  onToggleFavorite?: (item: ClothingItem) => void;
}) {
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const groups = useMemo(() => {
    if (!grouped) return null;
    const byCategory = new Map<string, GridEntry[]>();
    for (const entry of entries) {
      const list = byCategory.get(entry.item.categoryId);
      if (list) list.push(entry);
      else byCategory.set(entry.item.categoryId, [entry]);
    }
    return [...categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => ({
        category,
        entries: byCategory.get(category.id) ?? [],
      }))
      .filter((group) => group.entries.length > 0);
  }, [grouped, entries, categories]);

  const renderTile = (entry: GridEntry, categoryName: string) => (
    <li key={entry.item.id}>
      <GridTile
        item={entry.item}
        caption={categoryName}
        {...(entry.previewUrl !== undefined
          ? { previewUrl: entry.previewUrl }
          : {})}
        {...(entry.uploadPercent !== undefined
          ? { uploadPercent: entry.uploadPercent }
          : {})}
        label={tileLabel(categoryName, entry)}
        onOpen={() => onOpen(entry.item)}
        onRetry={() => onRetry(entry.item)}
        {...(onToggleFavorite
          ? { onToggleFavorite: () => onToggleFavorite(entry.item) }
          : {})}
      />
    </li>
  );

  if (!groups) {
    return (
      <ul className={GRID_CLASS}>
        {entries.map((entry) =>
          renderTile(entry, categoryNames.get(entry.item.categoryId) ?? "Item"),
        )}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {groups.map(({ category, entries: groupEntries }) => (
        <section key={category.id} aria-labelledby={`cat-${category.id}`}>
          <h2
            id={`cat-${category.id}`}
            className="mb-2 border-b border-border-hairline pb-1.5 font-sans text-caption uppercase text-text-secondary"
          >
            {category.name} ({groupEntries.length})
          </h2>
          <ul className={GRID_CLASS}>
            {groupEntries.map((entry) => renderTile(entry, category.name))}
          </ul>
        </section>
      ))}
    </div>
  );
}
