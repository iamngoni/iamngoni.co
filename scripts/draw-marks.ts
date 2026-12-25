//
//  iamngoni.dev
//  draw-marks.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Draws the small marks that the style sheet uses: the line under a link, the box of a button, the
 * edge of a field. They come from the same pencil as the big drawings, but as pictures, so that
 * everything that can be pressed is there before any script runs.
 *
 *   node --import ./scripts/typescript.mjs scripts/draw-marks.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { rub, tooth } from "../app/pencil/lead";
import { BLUE, GREY, type Lead } from "../app/pencil/leads";
import { rim } from "../app/pencil/masonry";
import { box } from "../app/pencil/shape";
import { Sheet } from "../app/pencil/sheet";

/** Points for one unit: three for what has to be sharp, two for what only fills. */
const SHARP = 3;
const SOFT = 2;
const papers = new Map([SHARP, SOFT].map((ratio) => [ratio, tooth(ratio)]));
const folder = new URL("../app/marks/", import.meta.url);

const GRAPHITE = [38, 38, 42];
const SKY = [58, 146, 220];
/** For lines that say "press me": they need more contrast than a guide line. */
const DEEP = [27, 107, 176];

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

/** A PNG with one colour and at most 16 steps from clear to full. */
function png(alpha: Uint8Array, width: number, height: number, color: readonly number[], few: boolean): Buffer {
  const wide = Math.ceil(width / 2);
  const rows = Buffer.alloc((wide + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const full = Math.round(alpha[y * width + x] / 17);
      const step = few ? full & 14 : full;
      rows[y * (wide + 1) + 1 + (x >> 1)] |= x & 1 ? step : step << 4;
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([4, 3, 0, 0, 0], 8);
  const steps = Array.from({ length: 16 }, (_, i) => i);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("PLTE", Buffer.from(steps.flatMap(() => [...color]))),
    chunk("tRNS", Buffer.from(steps.map((i) => i * 17))),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

interface Mark {
  name: string;
  width: number;
  height: number;
  color: readonly number[];
  /** Makes the lead a little stronger than a single stroke is. */
  force?: number;
  ratio?: number;
  /** Only fills: fewer steps will do. */
  soft?: boolean;
  draw: (sheet: Sheet) => void;
}

function save({ name, width, height, color, force = 1, soft = false, ratio = soft ? SOFT : SHARP, draw }: Mark): void {
  const sheet = new Sheet([...name].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) >>> 0);
  draw(sheet);
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  const picture = rub(sheet.pack(), { ratio, x: 0, y: 0 }, w, h, papers.get(ratio) as Uint8Array);
  const alpha = new Uint8Array(w * h);
  let sum = 0;
  let core = 0;
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = Math.min(255, picture[4 * i + 3] * force);
    if (alpha[i] > 40) {
      sum += alpha[i];
      core += 1;
    }
  }
  const file = png(alpha, w, h, color, soft);
  writeFileSync(new URL(`${name}.png`, folder), file);
  console.log(name.padEnd(14), `${w}x${h}`, `${file.length} bytes`, `cover ${(sum / Math.max(1, core) / 255).toFixed(2)}`);
}

/** Lines under words are this long. The style sheet keeps their ends and shows as much of the middle as fits. */
const LINE = 480;
/** The blue pencil under something that can be pressed: once along, and lightly back. */
const under = (s: Sheet, y: number, press: number) => {
  s.line([1, y, LINE * 0.5, y + 0.9, LINE - 1, y + 0.1], {
    width: 1.9, press, wobble: 0.5, rise: 0.008, fall: 0.02, least: 0.5,
  });
  s.line([LINE - 3, y + 2.2, 5, y + 2.9], {
    width: 1.4, press: press * 0.62, wobble: 0.5, rise: 0.01, fall: 0.03,
  });
};

/** A box that a hand draws with four lines, twice. */
const frame = (s: Sheet, x: number, y: number, w: number, h: number, lead: Lead) => {
  const j = () => s.random.normal(0, 0.8);
  let c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [a + j(), b + j()]);
  for (let t = 0; t < 2; t++) {
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4];
      s.line([...a, (a[0] + b[0]) / 2 + s.random.normal(0, 0.7), (a[1] + b[1]) / 2 + s.random.normal(0, 0.7), ...b], {
        width: 2 - 0.5 * t, press: 0.9 - 0.34 * t, lead, wobble: 0.5, over: 3, rise: 0.04, fall: 0.1, least: 0.5,
      });
    });
    c = c.map(([a, b]) => [a + j(), b + j()]);
  }
};

const ring = (s: Sheet, place: [number, number, number, number], width: number, press: number, rough: number) => {
  const edge = rim(s.random, place, rough);
  s.line([...edge, edge[0], edge[1]], {
    width, press, wobble: 0.35, rise: 0.05, fall: 0.1, least: 0.5, step: 4, over: 2,
  });
};

/** Slanting strokes that go on without a seam when the picture is repeated from side to side. */
const HATCH = 256;
const strokes = (s: Sheet, high: number, gap: number, press: number) => {
  const slope = 1 / Math.tan((56 * Math.PI) / 180);
  const count = Math.round((HATCH * Math.sin((56 * Math.PI) / 180)) / gap);
  const own = new Sheet(s.random.integer(1, 1e6));
  for (let i = 0; i < count; i++) {
    const x = (HATCH * (i + own.random.uniform(-0.3, 0.3))) / count;
    const [low, top] = [high + own.random.uniform(0, 6), -own.random.uniform(0, 6)];
    own.line([x, low, x + (low - top) * slope, top], {
      width: 2, press: press * own.random.uniform(0.8, 1.2), wobble: 0.4, rise: 0.1, fall: 0.2, bow: own.random.normal(0, 0.6),
    });
  }
  for (const x of [-HATCH, 0, HATCH]) s.join(own, { x });
};

/** A chevron from the wall, to begin a line of a list with. */
const chevron = (s: Sheet) => {
  s.line([1.5, 12, 7.5, 1.7, 13.5, 12], { width: 1.7, press: 0.85, wobble: 0.2, rise: 0.08, fall: 0.12, least: 0.5, step: 2.5 });
  s.line([4.1, 12.3, 7.8, 6.5, 11.5, 12.2], { width: 1.1, press: 0.42, wobble: 0.2, step: 2.5 });
};

const MARKS: Mark[] = [
  { name: "link", width: LINE, height: 8, color: DEEP, force: 1.15, ratio: SOFT, draw: (s) => under(s, 2.2, 0.86) },
  {
    name: "link-on", width: LINE, height: 8, color: DEEP, force: 1.15, ratio: SOFT,
    draw: (s) => {
      under(s, 1.6, 0.95);
      under(s, 3.2, 0.95);
    },
  },
  {
    name: "title", width: LINE, height: 8, color: DEEP, force: 1.15, ratio: SOFT,
    draw: (s) =>
      s.line([1, 3.6, LINE / 2, 4.3, LINE - 1, 3.6], { width: 1.5, press: 0.84, wobble: 0.4, rise: 0.008, fall: 0.02, least: 0.5 }),
  },
  { name: "button", width: 240, height: 66, color: SKY, draw: (s) => frame(s, 7, 6, 226, 54, BLUE) },
  { name: "hatch", width: HATCH, height: 66, color: SKY, soft: true, draw: (s) => strokes(s, 66, 4.6, 0.34) },
  {
    name: "hatch-on", width: HATCH, height: 66, color: SKY, soft: true,
    draw: (s) => {
      strokes(s, 66, 4.6, 0.34);
      strokes(s, 66, 3.8, 0.5);
    },
  },
  {
    name: "waiting", width: 78, height: 78, color: SKY,
    draw: (s) => {
      for (const [ax, ay, bx, by] of [[1.5, 1.5, 76.5, 1.5], [76.5, 1.5, 76.5, 76.5], [76.5, 76.5, 1.5, 76.5], [1.5, 76.5, 1.5, 1.5]]) {
        for (let i = 0; i < 6; i++) {
          const at = (t: number) => [ax + ((bx - ax) * (i + t)) / 6, ay + ((by - ay) * (i + t)) / 6];
          s.line([...at(0.2), ...at(0.8)], { width: 1.7, press: 0.8, wobble: 0.2, rise: 0.1, fall: 0.2, least: 0.5, step: 2.5 });
        }
      }
    },
  },
  { name: "ring", width: 240, height: 66, color: SKY, draw: (s) => ring(s, [3, 3, 237, 63], 1.9, 0.95, 0.7) },
  {
    name: "wrong", width: 240, height: 66, color: GRAPHITE,
    draw: (s) => {
      ring(s, [2.5, 2.5, 237.5, 63.5], 2, 0.95, 1);
      ring(s, [4.5, 4.5, 235, 61], 1.7, 0.95, 1);
    },
  },
  {
    name: "foot", width: 300, height: 7, color: SKY,
    draw: (s) => s.hatch(box(-10, 0.5, 310, 6.5), { angle: -56, gap: 4, press: 0.36, width: 1.4, inset: 0 }),
  },
  {
    name: "rule", width: 480, height: 5, color: GRAPHITE,
    draw: (s) => s.line([1, 2.2, 240, 2.8, 479, 2.2], { width: 1.4, press: 0.5, lead: GREY, wobble: 0.5, rise: 0.02, fall: 0.05 }),
  },
  {
    name: "guide", width: 480, height: 5, color: SKY,
    draw: (s) => s.line([1, 2.3, 479, 2.3], { width: 1.45, press: 0.5, wobble: 0.6, rise: 0.04, fall: 0.1, least: 0.35 }),
  },
  {
    name: "margin", width: 5, height: 40, color: DEEP,
    draw: (s) => s.line([2.3, 1.5, 2.9, 20, 2.3, 38.5], { width: 2.4, press: 0.95, wobble: 0.3, rise: 0.06, fall: 0.1, least: 0.6, step: 4 }),
  },
  { name: "chevron", width: 15, height: 14, color: GRAPHITE, draw: chevron },
  { name: "chevron-here", width: 15, height: 14, color: DEEP, draw: chevron },
];

mkdirSync(folder, { recursive: true });
MARKS.forEach(save);
