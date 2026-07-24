// Generates the PWA/app icon set from an inline SVG. Rerun after any tweak:
//   node scripts/generate-icons.mjs
//
// Fited mark: a 2x2 grid of four rounded colour tiles on paper background —
// vector paths (no <text>, no external asset) so rasterization is exact at
// every size. Geometry mirrors the Claude Design "App Icon" component
// (padding 20%, gap 7%, tile corner-radius 24% of tile side) verified against
// its real exported PNGs (see docs/superpowers/specs — app logo update).
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const PAPER = "#F4F2EE";
const TILE_COLORS = ["#FF6B5E", "#FFB937", "#3ECF8E", "#4E8DFF"];

// padding 20% + gap 7% (of the padded content box) + tile corner-radius 24%
// (of a tile's own side) — solved once so every output size stays exact.
function mark(size) {
  const content = size * 0.6; // size - 2 * (20% padding)
  const gap = content * 0.07;
  const tile = (content - gap) / 2;
  const radius = tile * 0.24;
  const inset = size * 0.2;
  const positions = [
    [inset, inset],
    [inset + tile + gap, inset],
    [inset, inset + tile + gap],
    [inset + tile + gap, inset + tile + gap],
  ];
  const tiles = positions
    .map(
      ([x, y], i) =>
        `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="${radius}" fill="${TILE_COLORS[i]}"/>`,
    )
    .join("\n    ");
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${PAPER}"/>
    ${tiles}
  </svg>`,
  );
}

// Minimal "PNG-in-ICO" container (modern OSes/browsers accept raw PNG frames
// inside an .ico — no need for a bitmap codec or an extra npm dependency).
function buildIco(pngBuffers) {
  const count = pngBuffers.length;
  const dir = Buffer.alloc(6 + 16 * count);
  dir.writeUInt16LE(0, 0); // reserved
  dir.writeUInt16LE(1, 2); // type: icon
  dir.writeUInt16LE(count, 4);
  let offset = dir.length;
  const entries = pngBuffers.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bit count
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    return entry;
  });
  entries.forEach((entry, i) => entry.copy(dir, 6 + 16 * i));
  return Buffer.concat([dir, ...pngBuffers.map(({ buffer }) => buffer)]);
}

mkdirSync("public/icons", { recursive: true });
await sharp(mark(192)).png().toFile("public/icons/icon-192.png");
await sharp(mark(512)).png().toFile("public/icons/icon-512.png");
// Maskable: the mark's own 20% padding already sits inside Android's safe zone.
await sharp(mark(512)).png().toFile("public/icons/icon-512-maskable.png");
await sharp(mark(180)).png().toFile("public/icons/apple-touch-icon.png");

const [ico16, ico32] = await Promise.all([
  sharp(mark(16)).png().toBuffer(),
  sharp(mark(32)).png().toBuffer(),
]);
writeFileSync(
  "app/favicon.ico",
  buildIco([
    { size: 16, buffer: ico16 },
    { size: 32, buffer: ico32 },
  ]),
);

console.log("icons written to public/icons/ and app/favicon.ico");
