//
//  iamngoni.dev
//  png.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Writes small PNG files with a palette, for the scripts that draw with the site's pencil. */
import { deflateSync } from "node:zlib";

const table = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = table[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (name: string, body: Uint8Array) => {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  out.write(name, 4, "latin1");
  out.set(body, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
};

/** Red, green and blue, and how solid it is when that is not completely. */
export type Color = readonly [number, number, number, number?];

/** `points` has the number of a colour for every point, row by row. There can be 256 colours. */
export function png(points: Uint8Array, width: number, height: number, colors: readonly Color[]): Buffer {
  const bits = colors.length > 16 ? 8 : 4;
  const wide = Math.ceil((width * bits) / 8);
  const rows = Buffer.alloc((wide + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * (wide + 1) + 1;
      const point = points[y * width + x];
      if (bits === 8) rows[at + x] = point;
      else rows[at + (x >> 1)] |= x & 1 ? point : point << 4;
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([bits, 3, 0, 0, 0], 8);
  const seeThrough = colors.some(([, , , solid]) => solid !== undefined);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("PLTE", Buffer.from(colors.flatMap(([r, g, b]) => [r, g, b]))),
    ...(seeThrough ? [chunk("tRNS", Buffer.from(colors.map(([, , , solid = 255]) => solid)))] : []),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
