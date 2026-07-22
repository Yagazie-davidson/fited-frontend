"use client";

import { useMemo } from "react";
import qrcode from "qrcode-generator";

// A 4-module quiet zone around the code, baked into the viewBox so a wrapping
// element doesn't have to reserve it. Error-correction level "M" is the
// standard middle ground — plenty for a short origin URL scanned at arm's
// length.
const QUIET_ZONE = 4;

export function QrCode({ value, size = 200 }: { value: string; size?: number }) {
  const { path, extent } = useMemo(() => {
    const qr = qrcode(0, "M"); // typeNumber 0 = auto-fit to the data length
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) {
          d += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
        }
      }
    }
    return { path: d, extent: count + QUIET_ZONE * 2 };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${extent} ${extent}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR code — open this app on your phone"
      className="text-text-primary"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
