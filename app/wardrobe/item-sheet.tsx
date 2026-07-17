"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import {
  COLOR_FAMILIES,
  OCCASIONS,
  PATTERNS,
  SEASONS,
  type ClothingItem,
  type ColorFamily,
  type Occasion,
  type Pattern,
  type Season,
  type UpdateItemColorInput,
  type UpdateItemInput,
} from "@/lib/wardrobe-types";
import { useItem, useMarkWorn, useReprocessItem, useToggleFavorite, useUpdateItem } from "./queries";
import { CompatibleRail } from "./compatible-rail";

interface ColorRow {
  hex: string;
  colorFamily: ColorFamily | "";
  isPrimary: boolean;
}

function toColorRows(item: ClothingItem): ColorRow[] {
  return (item.colors ?? []).map((c) => ({
    hex: c.hex.startsWith("#") ? c.hex : `#${c.hex}`,
    colorFamily: c.colorFamily,
    isPrimary: c.isPrimary,
  }));
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-caption font-medium capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        active
          ? "border-accent bg-accent text-white"
          : "border-border-hairline text-text-secondary"
      }`}
    >
      {children}
    </button>
  );
}

// The item detail: fetches the full item (with colors), lets the user edit
// every M2 field, reprocess a FAILED item, or soft-delete it. `colors` is sent
// as a FULL REPLACE on save (never a diff) with exactly one primary, matching
// the API's replace semantics.
export function ItemSheet({
  itemId,
  onClose,
  onDeleted,
  onSelectItem,
}: {
  itemId: string | null;
  onClose: () => void;
  onDeleted: (item: ClothingItem) => void;
  /** M5 rail: swap the open sheet to another item (tap on a "Goes well with" tile). */
  onSelectItem: (id: string) => void;
}) {
  const { data: item, isLoading } = useItem(itemId);

  return (
    <Sheet open={itemId !== null} onClose={onClose} title={item?.name ?? "Item"}>
      {isLoading || !item ? (
        <p className="py-10 text-center text-small text-text-secondary">Loading…</p>
      ) : (
        <ItemEditor key={item.id} item={item} onClose={onClose} onDeleted={onDeleted} onSelectItem={onSelectItem} />
      )}
    </Sheet>
  );
}

function ItemEditor({
  item,
  onClose,
  onDeleted,
  onSelectItem,
}: {
  item: ClothingItem;
  onClose: () => void;
  onDeleted: (item: ClothingItem) => void;
  onSelectItem: (id: string) => void;
}) {
  const update = useUpdateItem(item.id);
  const reprocess = useReprocessItem(item.id);
  const toggleFavorite = useToggleFavorite();
  const markWorn = useMarkWorn();

  const [name, setName] = useState(item.name ?? "");
  const [brand, setBrand] = useState(item.brand ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  const [seasons, setSeasons] = useState<Season[]>(item.seasons);
  const [occasions, setOccasions] = useState<Occasion[]>(item.occasions);
  const [formality, setFormality] = useState(item.formality);
  const [pattern, setPattern] = useState<Pattern>(item.pattern);
  const [colors, setColors] = useState<ColorRow[]>(toColorRows(item));
  // ItemSheet mounts this editor with key={item.id}, so switching to a
  // different item remounts and re-seeds all state from the fresh item — no
  // sync effect needed. Mid-item refetches (e.g. the cutout swapping in) keep
  // the user's in-progress edits, which is the correct behaviour.

  function toggle<T>(value: T, list: T[], set: (next: T[]) => void) {
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  function setPrimary(index: number) {
    setColors((rows) => rows.map((row, i) => ({ ...row, isPrimary: i === index })));
  }

  function updateColor(index: number, patch: Partial<ColorRow>) {
    setColors((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addColor() {
    setColors((rows) => [
      ...rows,
      { hex: "#888888", colorFamily: "", isPrimary: rows.length === 0 },
    ]);
  }

  function removeColor(index: number) {
    setColors((rows) => {
      const next = rows.filter((_, i) => i !== index);
      // Guarantee exactly one primary survives a removal.
      if (next.length > 0 && !next.some((r) => r.isPrimary)) next[0].isPrimary = true;
      return next;
    });
  }

  function handleSave() {
    const payload: UpdateItemInput = {
      name: name.trim() ? name.trim() : null,
      brand: brand.trim() ? brand.trim() : null,
      notes: notes.trim() ? notes.trim() : null,
      seasons,
      occasions,
      formality,
      pattern,
    };
    // colors is a full replace; only send it when there's a valid one-primary
    // list, otherwise omit it and leave existing colours untouched.
    if (colors.length > 0) {
      const withPrimary = colors.some((c) => c.isPrimary)
        ? colors
        : colors.map((c, i) => ({ ...c, isPrimary: i === 0 }));
      payload.colors = withPrimary.map<UpdateItemColorInput>((c) => ({
        hex: c.hex,
        isPrimary: c.isPrimary,
        ...(c.colorFamily ? { colorFamily: c.colorFamily } : {}),
      }));
    }
    update.mutate(payload, { onSuccess: onClose });
  }

  const wornSummary =
    item.wearCount === 0
      ? "Not worn yet"
      : `Worn ${item.wearCount}×${
          item.lastWornAt
            ? ` · last worn ${new Date(item.lastWornAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}`
            : ""
        }`;

  return (
    <div className="flex flex-col gap-5">
      {/* M3: favourite + wear tracking, above the edit form — the two
          one-tap actions, per "Organizing Clothing" (favourites, recently worn). */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite.mutate({ id: item.id, favorite: !item.isFavorite })}
            aria-pressed={item.isFavorite}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              item.isFavorite ? "border-accent bg-accent text-white" : "border-border-hairline text-text-secondary"
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 20.3 4.7 13a4.8 4.8 0 0 1 0-6.8 4.8 4.8 0 0 1 6.8 0l.5.5.5-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.3z"
                fill={item.isFavorite ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            {item.isFavorite ? "Favourited" : "Favourite"}
          </button>
          <button
            type="button"
            onClick={() => markWorn.mutate(item.id)}
            disabled={markWorn.isPending}
            className="rounded-full border border-border-hairline px-3 py-1.5 text-caption font-medium text-text-primary disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {markWorn.isPending ? "Marking…" : "Mark as worn"}
          </button>
        </div>
        <p className="text-caption text-text-secondary">{wornSummary}</p>
      </div>

      {item.status === "FAILED" && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-surface px-3 py-2.5">
          <p className="text-caption text-text-secondary">
            We couldn&rsquo;t finish processing this photo.
          </p>
          <button
            type="button"
            onClick={() => reprocess.mutate()}
            disabled={reprocess.isPending}
            className="rounded-full border border-accent px-3 py-1 text-caption font-semibold text-accent disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {reprocess.isPending ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}

      <Field label="Name" htmlFor="edit-name">
        <input
          id="edit-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
        />
      </Field>

      <Field label="Brand" htmlFor="edit-brand">
        <input
          id="edit-brand"
          type="text"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="w-full rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
        />
      </Field>

      <Field label="Notes" htmlFor="edit-notes">
        <textarea
          id="edit-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body text-text-primary"
        />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-small font-medium text-text-secondary">Seasons</legend>
        <div className="flex flex-wrap gap-2">
          {SEASONS.map((season) => (
            <Chip
              key={season}
              active={seasons.includes(season)}
              onClick={() => toggle(season, seasons, setSeasons)}
            >
              {season.toLowerCase()}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-small font-medium text-text-secondary">Occasions</legend>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((occasion) => (
            <Chip
              key={occasion}
              active={occasions.includes(occasion)}
              onClick={() => toggle(occasion, occasions, setOccasions)}
            >
              {occasion.toLowerCase()}
            </Chip>
          ))}
        </div>
      </fieldset>

      <Field label={`Formality: ${formality}`} htmlFor="edit-formality">
        <input
          id="edit-formality"
          type="range"
          min={1}
          max={5}
          step={1}
          value={formality}
          onChange={(e) => setFormality(Number(e.target.value))}
          className="w-full accent-accent"
        />
      </Field>

      <Field label="Pattern" htmlFor="edit-pattern">
        <select
          id="edit-pattern"
          value={pattern}
          onChange={(e) => setPattern(e.target.value as Pattern)}
          className="w-full rounded-md border border-border-hairline bg-surface-elevated px-3 py-2.5 text-body capitalize text-text-primary"
        >
          {PATTERNS.map((p) => (
            <option key={p} value={p}>
              {p.toLowerCase()}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-small font-medium text-text-secondary">Colours</legend>
        <div className="flex flex-col gap-2">
          {colors.map((color, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="color"
                aria-label={`Colour ${index + 1} hex`}
                value={color.hex}
                onChange={(e) => updateColor(index, { hex: e.target.value })}
                className="h-9 w-9 rounded-md border border-border-hairline bg-transparent"
              />
              <select
                aria-label={`Colour ${index + 1} family`}
                value={color.colorFamily}
                onChange={(e) => updateColor(index, { colorFamily: e.target.value as ColorFamily | "" })}
                className="flex-1 rounded-md border border-border-hairline bg-surface-elevated px-2 py-1.5 text-caption capitalize text-text-primary"
              >
                <option value="">Auto</option>
                {COLOR_FAMILIES.map((family) => (
                  <option key={family} value={family}>
                    {family.toLowerCase().replace("_", " ")}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-caption text-text-secondary">
                <input
                  type="radio"
                  name="primary-color"
                  checked={color.isPrimary}
                  onChange={() => setPrimary(index)}
                  className="accent-accent"
                />
                Primary
              </label>
              <button
                type="button"
                onClick={() => removeColor(index)}
                aria-label={`Remove colour ${index + 1}`}
                className="rounded-sm px-1.5 text-caption text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addColor}
            className="self-start text-caption font-medium text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            + Add colour
          </button>
        </div>
      </fieldset>

      {update.isError && (
        <p role="alert" className="text-small text-danger">
          Couldn&rsquo;t save your changes. Please try again.
        </p>
      )}

      <div className="mt-2 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={update.isPending}
          className="rounded-full bg-accent px-6 py-3 text-body font-semibold text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {update.isPending ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={() => {
            onDeleted(item);
            onClose();
          }}
          className="text-small font-medium text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Delete item
        </button>
      </div>

      {item.status === "READY" && <CompatibleRail itemId={item.id} onSelectItem={onSelectItem} />}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-small font-medium text-text-secondary">
        {label}
      </label>
      {children}
    </div>
  );
}
