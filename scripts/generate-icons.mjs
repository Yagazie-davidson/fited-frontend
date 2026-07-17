// Generates the PWA icon set from an inline SVG. Rerun after any glyph tweak:
//   node scripts/generate-icons.mjs
//
// Archive-minimal mark: chamfered stencil "DW" as explicit vector paths (no
// <text> — rasterization must not depend on fonts available to the renderer),
// ink on gallery-white, sharp corners.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const INK = "#0a0a0a";
const PAPER = "#f4f4f2";

// Glyph box ~ x:96..416, y:176..336 in a 512 canvas. The D's curves are
// chamfers (straight 45° cuts) — the archive doesn't do friendly corners.
const glyph = `
  <path fill="${INK}" fill-rule="evenodd" d="
    M96 176 h100 l44 40 v80 l-44 40 H96 Z
    M128 208 v96 h56 l24 -22 v-52 l-24 -22 Z"/>
  <path fill="none" stroke="${INK}" stroke-width="30" stroke-miterlimit="4" d="
    M268 176 L296 336 L332 216 L368 336 L396 176"/>
`;

function svg(size, glyphScale) {
  const t = (512 * (1 - glyphScale)) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
       <rect width="512" height="512" fill="${PAPER}"/>
       <g transform="translate(${t} ${t}) scale(${glyphScale})">${glyph}</g>
     </svg>`,
  );
}

mkdirSync("public/icons", { recursive: true });
await sharp(svg(192, 1)).png().toFile("public/icons/icon-192.png");
await sharp(svg(512, 1)).png().toFile("public/icons/icon-512.png");
// Maskable: keep the glyph inside the ~80% safe zone.
await sharp(svg(512, 0.62)).png().toFile("public/icons/icon-512-maskable.png");
await sharp(svg(180, 1)).png().toFile("public/icons/apple-touch-icon.png");
console.log("icons written to public/icons/");
