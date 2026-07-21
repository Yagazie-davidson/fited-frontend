"use client";

import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import {
  COLOR_FAMILIES,
  ITEM_SORTS,
  OCCASIONS,
  SEASONS,
  type Category,
  type ColorFamily,
  type ItemFilters,
  type ItemSort,
  type Occasion,
  type Season,
} from "@/lib/wardrobe-types";
import { normalizeFilters, useBrands } from "./queries";

export const SEARCH_DEBOUNCE_MS = 250;

const SORT_LABELS: Record<ItemSort, string> = {
  newest: "Newest",
  oldest: "Oldest",
  recently_worn: "Recently worn",
  most_worn: "Most worn",
};

// Representative swatch per colour family — the colour facet is chosen by eye,
// not by reading enum names.
const COLOR_SWATCHES: Record<ColorFamily, string> = {
  BLACK: "#1d1d1f",
  WHITE: "#f7f5f2",
  GREY: "#98928c",
  CREAM: "#f0e7d6",
  BEIGE: "#d8c5a5",
  BROWN: "#7a5230",
  NAVY: "#22314e",
  BLUE: "#3565b0",
  LIGHT_BLUE: "#8fb6dd",
  GREEN: "#3e7a4d",
  OLIVE: "#6f7042",
  YELLOW: "#e5c04b",
  ORANGE: "#d97c2b",
  RED: "#c23b3b",
  BURGUNDY: "#742938",
  PINK: "#e39cb3",
  PURPLE: "#7a4e94",
  METALLIC: "#b8bcc4",
  MULTI: "#b5622f",
};

function familyLabel(family: ColorFamily): string {
  return family.toLowerCase().replace("_", " ");
}

function toggleValue<T>(value: T, list: T[] | undefined): T[] {
  const current = list ?? [];
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
}

/**
 * Facets active beyond search/category/favourites — what the Filters badge
 * counts. Sort counts too once it's non-default: Sort has no top-level
 * control of its own (it lives inside this sheet, see `FilterSheetBody`), so
 * the badge is the only signal that a non-default sort is applied.
 */
export function sheetFacetCount(filters: ItemFilters): number {
  const normalized = normalizeFilters(filters);
  return [
    normalized.colorFamilies,
    normalized.seasons,
    normalized.occasions,
    normalized.formality,
    normalized.brand,
    normalized.sort,
  ].filter((facet) => facet !== undefined).length;
}

/**
 * `shape="pill"` is the floating header-capsule chrome (rounded-full, to
 * match the tab bar). The default `"sharp"` is the flat archive look used
 * everywhere else, including the facet chips inside the (non-floating)
 * Filters sheet — the rounded treatment is scoped to floating chrome only.
 */
function Chip({
  active,
  onClick,
  children,
  ariaLabel,
  shape = "sharp",
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  ariaLabel?: string;
  shape?: "sharp" | "pill";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
      className={`dw-focus shrink-0 border px-3 py-1.5 text-caption font-medium uppercase transition-[color,background-color,border-color,transform] duration-150 active:scale-95 ${
        shape === "pill" ? "rounded-full" : "rounded-sm"
      } ${
        active
          ? "border-accent bg-accent text-white"
          : "border-border-hairline bg-surface-elevated text-text-secondary"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * The M3 browse controls (spec "Organizing Clothing"): search, category chips,
 * favourites, and a bottom sheet for the deeper facets (sort, colour, season,
 * occasion, formality, brand). Stateless over `filters` — the wardrobe view
 * owns the single filter state; the search box is uncontrolled (the DOM owns
 * the text) so typing stays instant while the query is debounced.
 *
 * Renders as a sticky floating glass capsule (`.dw-glass`), the same floating
 * chrome language as the bottom tab bar — the grid scrolls underneath it
 * rather than it scrolling away with the page.
 */
export function FilterBar({
  filters,
  onChange,
  categories,
  addControl,
}: {
  filters: ItemFilters;
  onChange: (filters: ItemFilters) => void;
  categories: Category[];
  /** The compact icon-only add-item trigger, rendered next to search. */
  addControl?: React.ReactNode;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  // Latest-value refs so the debounce timer merges q over the filters as they
  // are when it FIRES — not a stale closure from the keystroke's render (e.g.
  // typing then immediately tapping a category chip must keep the chip).
  const onChangeRef = useRef(onChange);
  const filtersRef = useRef(filters);
  useEffect(() => {
    onChangeRef.current = onChange;
    filtersRef.current = filters;
  });

  const searchRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(debounceRef.current), []);

  function handleSearchInput(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const trimmed = raw.trim();
      const current = filtersRef.current;
      if ((current.q ?? "") === trimmed) return;
      onChangeRef.current({ ...current, q: trimmed || undefined });
    }, SEARCH_DEBOUNCE_MS);
  }

  // Clear filters (or back/forward cache restores) resets the box too — the
  // uncontrolled input is synced imperatively, like any external system.
  useEffect(() => {
    if (filters.q === undefined && searchRef.current && searchRef.current.value !== "") {
      searchRef.current.value = "";
    }
  }, [filters.q]);

  const facetCount = sheetFacetCount(filters);

  return (
    <div
      className="dw-glass sticky top-[calc(env(safe-area-inset-top)+12px)] z-30 mb-6 flex flex-col gap-3 rounded-[var(--radius-xl)] p-3 shadow-float"
    >
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
          >
            <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" />
            <path d="m13.5 13.5 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            defaultValue={filters.q ?? ""}
            onChange={handleSearchInput}
            placeholder="Search your wardrobe"
            aria-label="Search your wardrobe"
            className="dw-focus w-full rounded-full border border-border-hairline bg-surface-elevated py-2.5 pl-11 pr-4 text-base sm:text-small text-text-primary placeholder:text-text-secondary"
          />
        </div>
        {addControl}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">
          <Chip
            shape="pill"
            active={filters.categoryId === undefined}
            onClick={() => onChange({ ...filters, categoryId: undefined })}
          >
            All
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.id}
              shape="pill"
              active={filters.categoryId === category.id}
              onClick={() =>
                onChange({
                  ...filters,
                  categoryId: filters.categoryId === category.id ? undefined : category.id,
                })
              }
            >
              {category.name}
            </Chip>
          ))}
          <Chip
            shape="pill"
            ariaLabel="Favourites"
            active={filters.favorite === true}
            onClick={() => onChange({ ...filters, favorite: filters.favorite ? undefined : true })}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 20.3 4.7 13a4.8 4.8 0 0 1 0-6.8 4.8 4.8 0 0 1 6.8 0l.5.5.5-.5a4.8 4.8 0 0 1 6.8 6.8L12 20.3z"
                fill={filters.favorite ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </Chip>
        </div>

        <Chip shape="pill" active={facetCount > 0} onClick={() => setSheetOpen(true)}>
          <span className="flex items-center gap-1.5">
            Filters
            {facetCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[11px] font-semibold text-text-primary">
                {facetCount}
              </span>
            )}
          </span>
        </Chip>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Filters">
        <FilterSheetBody filters={filters} onChange={onChange} onClose={() => setSheetOpen(false)} />
      </Sheet>
    </div>
  );
}

function FacetSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="font-mono text-caption uppercase text-text-secondary">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function FilterSheetBody({
  filters,
  onChange,
  onClose,
}: {
  filters: ItemFilters;
  onChange: (filters: ItemFilters) => void;
  onClose: () => void;
}) {
  // Mounted only while the sheet is open, so brands are refetched per opening
  // and stay in step with recently added items.
  const { data: brands } = useBrands();

  const clearAll = () =>
    onChange({
      ...filters,
      colorFamilies: undefined,
      seasons: undefined,
      occasions: undefined,
      formality: undefined,
      brand: undefined,
    });

  return (
    <div className="flex flex-col gap-5 pt-2">
      <FacetSection label="Sort">
        {ITEM_SORTS.map((sort) => (
          <Chip
            key={sort}
            active={(filters.sort ?? "newest") === sort}
            onClick={() => onChange({ ...filters, sort })}
          >
            {SORT_LABELS[sort]}
          </Chip>
        ))}
      </FacetSection>

      <FacetSection label="Colour">
        {COLOR_FAMILIES.map((family) => {
          const active = filters.colorFamilies?.includes(family) ?? false;
          return (
            <Chip
              key={family}
              active={active}
              onClick={() =>
                onChange({ ...filters, colorFamilies: toggleValue(family, filters.colorFamilies) })
              }
            >
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full border border-black/10"
                  style={{ backgroundColor: COLOR_SWATCHES[family] }}
                />
                {familyLabel(family)}
              </span>
            </Chip>
          );
        })}
      </FacetSection>

      <FacetSection label="Season">
        {SEASONS.map((season: Season) => (
          <Chip
            key={season}
            active={filters.seasons?.includes(season) ?? false}
            onClick={() => onChange({ ...filters, seasons: toggleValue(season, filters.seasons) })}
          >
            {season.toLowerCase()}
          </Chip>
        ))}
      </FacetSection>

      <FacetSection label="Occasion">
        {OCCASIONS.map((occasion: Occasion) => (
          <Chip
            key={occasion}
            active={filters.occasions?.includes(occasion) ?? false}
            onClick={() => onChange({ ...filters, occasions: toggleValue(occasion, filters.occasions) })}
          >
            {occasion.toLowerCase()}
          </Chip>
        ))}
      </FacetSection>

      <FacetSection label="Formality">
        {[1, 2, 3, 4, 5].map((level) => (
          <Chip
            key={level}
            active={filters.formality?.includes(level) ?? false}
            onClick={() => onChange({ ...filters, formality: toggleValue(level, filters.formality) })}
            ariaLabel={`Formality ${level}`}
          >
            {level}
          </Chip>
        ))}
        <p className="w-full text-caption text-text-secondary">1 is lounge, 5 is black-tie</p>
      </FacetSection>

      {brands && brands.length > 0 && (
        <FacetSection label="Brand">
          {brands.map((brand) => (
            <Chip
              key={brand}
              active={filters.brand === brand}
              onClick={() =>
                onChange({ ...filters, brand: filters.brand === brand ? undefined : brand })
              }
            >
              {brand}
            </Chip>
          ))}
        </FacetSection>
      )}

      <div className="mt-1 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="dw-focus flex-1 rounded-sm bg-accent px-6 py-3 text-caption font-medium uppercase tracking-wide text-white"
        >
          Show items
        </button>
        <button
          type="button"
          onClick={clearAll}
          className="dw-focus rounded-sm px-4 py-3 text-caption font-medium uppercase text-text-secondary underline underline-offset-2"
        >
          Clear all
        </button>
      </div>
    </div>
  );
}
