// Pure coordinate math for the outfit canvas. No React, no DOM — every function
// is a plain transform so the builder's gesture handlers stay unit-testable.
// The canvas is a fixed 3:4 portrait; coordinates are normalized 0..1,
// center-anchored, matching the API's OutfitItem columns exactly.

export const CANVAS_ASPECT = { width: 3, height: 4 } as const;

// Placement bounds — mirror the Zod schema in fited-api/src/routes/outfits.ts.
export const POS_MIN = -0.5;
export const POS_MAX = 1.5;
export const SCALE_MIN = 0.1;
export const SCALE_MAX = 5;

// A placed item's on-canvas width at scale 1, as a fraction of canvas width.
export const ITEM_BASE_WIDTH_RATIO = 0.4;

export interface Box {
  width: number;
  height: number;
}
export interface Point {
  x: number;
  y: number;
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}
export const clampPos = (v: number): number => clamp(v, POS_MIN, POS_MAX);
export const clampScale = (v: number): number => clamp(v, SCALE_MIN, SCALE_MAX);

/** Wrap any degree value into the half-open range (-180, 180]. */
export function normalizeRotation(deg: number): number {
  const wrapped = ((deg % 360) + 360) % 360; // [0, 360)
  return wrapped > 180 ? wrapped - 360 : wrapped;
}

/** Normalized center → pixel point within a box (top-left origin). */
export function centerToPixel(p: Point, box: Box): Point {
  return { x: p.x * box.width, y: p.y * box.height };
}

/** Pixel point within a box → normalized center (unclamped). */
export function pixelToCenter(px: Point, box: Box): Point {
  return { x: px.x / box.width, y: px.y / box.height };
}

/** Pixel drag delta → normalized delta (unclamped). */
export function deltaToCenter(dx: number, dy: number, box: Box): Point {
  return { x: dx / box.width, y: dy / box.height };
}

/** An item's base (scale-1) width in pixels for this canvas. */
export function itemBaseWidthPx(box: Box): number {
  return box.width * ITEM_BASE_WIDTH_RATIO;
}

/** Half the diagonal of a square base item — the reference length for resize. */
export function itemBaseHalfDiagPx(box: Box): number {
  return (itemBaseWidthPx(box) * Math.SQRT2) / 2;
}

/**
 * Scale from a resize-handle drag: the pointer's distance from the item centre
 * divided by the scale-1 half-diagonal, clamped to bounds. Passing the reference
 * half-diagonal keeps this a pure function of geometry.
 */
export function scaleFromHandle(center: Point, pointer: Point, baseHalfDiagPx: number): number {
  const dist = Math.hypot(pointer.x - center.x, pointer.y - center.y);
  return clampScale(dist / baseHalfDiagPx);
}

/**
 * Rotation (degrees) from a rotate-handle drag. The handle rests directly below
 * the item centre at 0°, so a pointer straight down yields 0 and to the left 90.
 */
export function rotationFromHandle(center: Point, pointer: Point): number {
  const dx = pointer.x - center.x;
  const dy = pointer.y - center.y;
  return normalizeRotation((Math.atan2(dx, dy) * 180) / Math.PI);
}
