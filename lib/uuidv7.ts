// RFC 9562 UUID v7 generator (F11). The wardrobe API rejects any client-
// supplied item id that is not v7, because item ids double as the cursor-
// pagination key (ORDER BY id DESC) and only v7's leading 48-bit millisecond
// timestamp makes ids time-ordered. `crypto.randomUUID()` is v4 (random) and
// would be rejected — this is the only id source for the optimistic-create path.
//
// Layout (128 bits): 48-bit unix-ms timestamp | version(0111) | 12 random bits
// | variant(10) | 62 random bits. A monotonic counter in the low random bits
// keeps ids generated within the same millisecond both unique and ordered.

let lastTimestamp = -1;
let counter = 0;

export function uuidv7(): string {
  const bytes = new Uint8Array(16);

  const now = Date.now();
  if (now === lastTimestamp) {
    counter += 1;
  } else {
    lastTimestamp = now;
    counter = 0;
  }

  // 48-bit millisecond timestamp, big-endian, in bytes 0..5.
  const ts = now;
  bytes[0] = Math.floor(ts / 2 ** 40) & 0xff;
  bytes[1] = Math.floor(ts / 2 ** 32) & 0xff;
  bytes[2] = Math.floor(ts / 2 ** 24) & 0xff;
  bytes[3] = Math.floor(ts / 2 ** 16) & 0xff;
  bytes[4] = Math.floor(ts / 2 ** 8) & 0xff;
  bytes[5] = ts & 0xff;

  // Fill the remaining 10 bytes with randomness, then overlay the version,
  // variant, and the intra-millisecond counter for uniqueness + ordering.
  const rand = new Uint8Array(10);
  crypto.getRandomValues(rand);
  bytes.set(rand, 6);

  // rand_a (12 bits, bytes 6-7) carries the counter so same-ms ids stay ordered.
  bytes[6] = 0x70 | ((counter >> 8) & 0x0f); // version 7 in the high nibble
  bytes[7] = counter & 0xff;

  // Variant 10xx in the top two bits of byte 8.
  bytes[8] = 0x80 | (bytes[8] & 0x3f);

  return formatUuid(bytes);
}

const HEX: string[] = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));

function formatUuid(b: Uint8Array): string {
  return (
    HEX[b[0]] + HEX[b[1]] + HEX[b[2]] + HEX[b[3]] + "-" +
    HEX[b[4]] + HEX[b[5]] + "-" +
    HEX[b[6]] + HEX[b[7]] + "-" +
    HEX[b[8]] + HEX[b[9]] + "-" +
    HEX[b[10]] + HEX[b[11]] + HEX[b[12]] + HEX[b[13]] + HEX[b[14]] + HEX[b[15]]
  );
}
