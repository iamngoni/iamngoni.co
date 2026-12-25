//
//  iamngoni.dev
//  draw-shares.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Draws the pictures that other places show beside a link to this site, with the same pencil as the
 * pages: every project on its stone, every post beside its tower, every poem beside its wall. Posts
 * and poems that bring a picture of their own keep it. A new project, post or poem needs one:
 *
 *   npx pnpm@10.11.0 run shares [name]...
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { birdOf } from "../app/lib/demos";
import { readFile, typographic, type ContentFile } from "../app/lib/files";
import { planOf } from "../app/lib/jobs";
import { nameOf, projects, type Project } from "../app/lib/projects";
import { lengthOf, versesOf } from "../app/lib/reading";
import { rub, tooth } from "../app/pencil/lead";
import { BLUE } from "../app/pencil/leads";
import { make, type Job, type PartName, type Parts } from "../app/pencil/makers/index";
import type { LetterRow, LetterStyle } from "../app/pencil/makers/letters";
import { fitPoem } from "../app/pencil/measure";
import { Random } from "../app/pencil/random";
import type { Box } from "../app/pencil/shape";
import font from "./letter-widths.json";
import { png, type Color } from "./png";

/** A picture is drawn on a sheet of this size, three times as fine, and saved with 1200 by 630 points. */
const WIDTH = 800;
const HEIGHT = 420;
const FINE = 3;
const paper = tooth(FINE);
const folder = new URL("../public/share/", import.meta.url);

// ---- Letters

const widths = font.widths as Record<string, number>;
const pairs = font.pairs as Record<string, number>;
/** Headings of the site stand this much closer than the font says. */
const CLOSER = -0.012;

/** How far each letter of a text is from its beginning, for letters one unit high, and how long it is. */
function set(text: string): { char: string; x: number; width: number }[] {
  let x = 0;
  return [...text].map((char, i, all) => {
    const width = widths[char] / 1000;
    if (!(width >= 0)) throw new Error(`The width of "${char}" is not known`);
    const own = { char, x, width };
    x += width + (pairs[char + (all[i + 1] ?? "")] ?? 0) / 1000 + CLOSER;
    return own;
  });
}
const longOf = (text: string) => {
  const last = set(text).at(-1);
  return last ? last.x + last.width : 0;
};

/** Breaks a text into as few rows as it needs, all about as long as each other. */
function rowsOf(text: string, most: number): string[] {
  const words = text.split(" ");
  const broken = (long: number) => {
    const rows = [words[0]];
    for (const word of words.slice(1)) {
      const longer = `${rows.at(-1)} ${word}`;
      if (longOf(longer) <= long) rows[rows.length - 1] = longer;
      else rows.push(word);
    }
    return rows;
  };
  const rows = broken(most).length;
  let long = most;
  while (long > 1 && broken(long - 0.1).length === rows) long -= 0.1;
  return broken(long);
}

interface Heading {
  rows: readonly string[];
  size: number;
  x: number;
  /** The line that the first row stands on, and the distance to the next one. */
  y: number;
  gap?: number;
  look?: LetterStyle | readonly LetterStyle[];
}

function heading({ rows, size, x, y, gap = 1.14, look = "plain" }: Heading): Layer[] {
  return rows.map((text, i) => {
    const letters = set(text)
      .filter(({ char }) => char !== " ")
      .map((letter) => ({ ...letter, x: letter.x * size, width: letter.width * size }));
    const row: LetterRow = { baseline: size, letters };
    return layer(
      "letters",
      { size, rows: [row], look: typeof look === "string" ? look : look[i], past: [14, 18] },
      { x, y: y - size + i * size * gap, seed: 3 + i },
    );
  });
}

// ---- Pictures

/** One part of the site's drawings, and where its element would begin. */
interface Layer {
  job: Job;
  x: number;
  y: number;
}

const layer = <K extends PartName>(
  part: K,
  options: Parts[K],
  { x = 0, y = 0, width = WIDTH, height = HEIGHT, seed = 1 } = {},
): Layer => ({ job: { part, options, width, height, seed } as Job, x, y });

const PAPER = [248, 248, 246] as const;
const GRAPHITE = [38, 38, 42] as const;
const SKY = [58, 146, 220] as const;
/** Paper that gets darker, and paper that gets bluer. Sixteen colours make small files. */
const STEPS = 8;
const COLORS: Color[] = [GRAPHITE, SKY].flatMap((lead) =>
  Array.from({ length: STEPS }, (_, i): Color => {
    const mix = (c: 0 | 1 | 2) => Math.round(PAPER[c] + ((lead[c] - PAPER[c]) * i) / (STEPS - 1));
    return [mix(0), mix(1), mix(2)];
  }),
);

/** The number of the colour that comes closest. Pale grey is as close to pale blue, but stays grey. */
function closest(r: number, g: number, b: number): number {
  let best = 0;
  let near = Infinity;
  for (let i = 0; i < (b - r > 11 ? 2 : 1) * STEPS; i++) {
    const [cr, cg, cb] = COLORS[i];
    const far = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (far < near) {
      near = far;
      best = i;
    }
  }
  return best;
}

function picture(layers: readonly Layer[]): Buffer {
  const [w, h] = [WIDTH * FINE, HEIGHT * FINE];
  const sheet = new Float32Array(w * h * 3);
  for (let i = 0; i < sheet.length; i++) sheet[i] = PAPER[i % 3];
  for (const { job, x, y } of layers) {
    const drawn = rub(make(job).strokes, { ratio: FINE, x, y }, w, h, paper);
    for (let i = 0; i < w * h; i++) {
      const solid = drawn[4 * i + 3] / 255;
      if (!solid) continue;
      for (let c = 0; c < 3; c++) sheet[3 * i + c] += (drawn[4 * i + c] - sheet[3 * i + c]) * solid;
    }
  }
  const points = new Uint8Array((w * h) / 4);
  for (let y = 0; y < h / 2; y++) {
    for (let x = 0; x < w / 2; x++) {
      const mean = [0, 1, 2].map((c) => {
        const at = 3 * (2 * y * w + 2 * x) + c;
        return (sheet[at] + sheet[at + 3] + sheet[at + 3 * w] + sheet[at + 3 * w + 3]) / 4;
      });
      points[(y * w) / 2 + x] = closest(mean[0], mean[1], mean[2]);
    }
  }
  return png(points, w / 2, h / 2, COLORS);
}

// ---- What is on them

const ground = (y = 392) => layer("ground", { y, grass: 5, past: 30, from: 0, to: WIDTH }, { seed: 21 });

const home = (): Layer[] => [
  layer("scene", { name: "opening", scale: 0.44, thin: 0.66, x: 58, y: 2 }),
  ...heading({ rows: ["Talk is cheap.", "Show me the code."], size: 47, x: 40, y: 80, look: ["outline", "dark"] }),
];

/** Rows of blank stones from edge to edge. `until` lets the uppermost one end early. */
function courses(from: number, high: number, count: number, until: number, seed: number): Layer[] {
  const random = new Random(seed);
  const out: Layer[] = [];
  for (let c = 0; c < count; c++) {
    let x = -random.uniform(10, 90);
    const end = c ? WIDTH : until;
    while (x < end) {
      const width = random.uniform(120, 250);
      const place = { x, y: from + c * (high + 3), width, height: high, seed: random.integer(1, 1e6) };
      out.push(layer("slab", { tone: random.uniform(0.1, 0.85), at: 0 }, place));
      x += width + 3;
    }
    if (!c) out.push(layer("slab", { tone: 0.2, at: 0, lead: BLUE }, { x, y: from, width: 132, height: high, seed: 5 }));
  }
  return out;
}

const code = (): Layer[] => [
  ...heading({ rows: ["Show me the code"], size: 68, x: 40, y: 122, look: "dark" }),
  ...courses(182, 78, 4, 420, 8),
];

const experience = (today: string): Layer[] => {
  const { months, walls, years } = planOf(today);
  const shape = { x: 205, y: 205, size: 166, months };
  const place = { x: 385, y: 5, width: 410, height: 410 };
  return [
    ...heading({ rows: ["Seven jobs", "since 2020"], size: 60, x: 40, y: 188, look: "dark" }),
    layer("plan", { shape, walls, years: years.map(({ month }) => month) }, place),
    layer("wall", { shape, wall: walls[0] }, place),
  ];
};

const files = (name: string) =>
  readdirSync(new URL(`../content/${name}/`, import.meta.url))
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => readFile(file, readFileSync(new URL(`../content/${name}/${file}`, import.meta.url), "utf8")));

const lengthOfPost = ({ body }: ContentFile) => lengthOf(body.replace(/^\s*# .+\n+/, ""));

function tower(post: ContentFile, x: number, y: number, high: number, base: number): Layer {
  const { courses: count, parts } = lengthOfPost(post);
  const plan = { x, ground: y, high, base, courses: count, marks: parts.map(({ course }) => course) };
  return layer("tower", { plan, ink: 1.1 }, { seed: 17 });
}

const writing = (posts: readonly ContentFile[]): Layer[] => {
  const minutes = posts.map((post) => lengthOfPost(post).minutes);
  const each = 270 / Math.max(...minutes);
  return [
    ...heading({ rows: ["Notes from", "the build log"], size: 60, x: 40, y: 98 }),
    ...posts.map((post, i) => tower(post, 455 + i * 94, 384, minutes[i] * each, 40)),
    ground(384),
  ];
};

const post = (file: ContentFile): Layer[] => {
  const rows = rowsOf(typographic(file.title), 7.6);
  const size = rows.length > 3 ? 50 : 58;
  const high = Math.min(350, Math.max(230, lengthOfPost(file).minutes * 34));
  return [
    ...heading({ rows, size, x: 40, y: 210 - ((rows.length - 1) * size * 1.14) / 2 + size * 0.3 }),
    tower(file, 660, 392, high, 74),
    ground(),
  ];
};

/** A wall in front of the moon, with two aloes beside it. It fills the room that its lines need, up to `right`. */
function wall(file: ContentFile, left: number, right: number, y: number, long: number, most: number): Layer[] {
  const lengths = versesOf(file.body).flat().map((line) => line.length);
  const stone = { long, high: long * 0.64, shape: 1.8 };
  let high = most;
  while (fitPoem(lengths, stone, high).width > right - left) high *= 0.97;
  const { measure, width, height } = fitPoem(lengths, stone, high);
  const x = left + (right - left - width) * 0.6;
  const lean = width * 0.09;
  const place = { x, y: y - height, width, height };
  return [
    layer(
      "night",
      {
        x: width + 22,
        y: -30,
        radius: 42,
        width: width + 176,
        height: height * 0.8,
        before: [0, height, lean, 0, width - lean, 0, width, height],
      },
      { ...place, seed: 9 },
    ),
    layer("poemWall", { lengths, ...measure }, { ...place, seed: 4 }),
    layer(
      "aloes",
      { plants: [{ x: width + 36, y: height, high: 92, turn: 0.3 }, { x: width + 12, y: height, high: 62, turn: -0.4 }] },
      { ...place, seed: 6 },
    ),
  ];
}

const thoughts = (poems: readonly ContentFile[]): Layer[] => {
  const longest = [...poems].sort((a, b) => versesOf(b.body).flat().length - versesOf(a.body).flat().length)[0];
  return [
    ...heading({ rows: ["Verses from", "the quiet", "hours"], size: 58, x: 40, y: 152 }),
    ...wall(longest, 378, 694, 392, 34, 190),
    ground(),
  ];
};

const poem = (file: ContentFile): Layer[] => {
  const rows = rowsOf(typographic(file.title), 6.2);
  const size = rows.length > 2 ? 56 : Math.min(rows.length > 1 ? 62 : 78, 385 / Math.max(...rows.map(longOf)));
  return [
    ...heading({ rows, size, x: 40, y: 200 - ((rows.length - 1) * size * 1.14) / 2 + size * 0.3 }),
    ...wall(file, 440, 694, 392, 46, 190),
    ground(),
  ];
};

/** Its stone in the wall, in blue as when somebody points at it. The bird of an app sits on top. */
function project(own: Project): Layer[] {
  const random = new Random([...own.id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7));
  const name = nameOf(own).replace("'", "’");
  const rows = longOf(name) * 58 <= 620 ? [name] : rowsOf(name, 9);
  const size = rows.length > 1 ? 52 : Math.min(78, 620 / longOf(name));
  const bird = birdOf(own.id);
  const high = rows.length > 1 ? 168 : 146;
  const top = bird < 0 ? (HEIGHT - high) / 2 : 206;
  const long = Math.max(...rows.map(longOf)) * size;
  const width = Math.max(330, long + 96);
  const x = (WIDTH - width) / 2;

  const out: Layer[] = [];
  const stone = (left: number, wide: number, y: number, tall: number) =>
    out.push(
      layer(
        "slab",
        { tone: random.uniform(0.1, 0.85), at: 0 },
        { x: left, y, width: wide, height: tall, seed: random.integer(1, 1e6) },
      ),
    );
  const course = (y: number, tall: number) => {
    let left = -random.uniform(20, 150);
    while (left < WIDTH) {
      const wide = random.uniform(170, 330);
      stone(left, wide, y, tall);
      left += wide + 3;
    }
  };
  if (bird < 0) course(top - high + 14, high - 17);
  course(top + high + 3, high - 17);
  stone(x - 303, 300, top, high);
  stone(x + width + 3, 300, top, high);

  const words: Box = [
    (width - long) / 2,
    high / 2 - (rows.length * size * 1.04) / 2,
    (width + long) / 2,
    high / 2 + (rows.length * size * 1.04) / 2,
  ];
  const place = { x, y: top, width, height: high };
  out.push(layer("slab", { tone: 0.25, at: 0, words }, { ...place, seed: 30 }), layer("pick", { words }, { ...place, seed: 31 }));
  rows.forEach((row, i) =>
    out.push(
      ...heading({
        rows: [row],
        size,
        x: x + (width - longOf(row) * size) / 2,
        y: top + high / 2 + size * 0.33 + (i - (rows.length - 1) / 2) * size * 1.04,
        look: "dark",
      }),
    ),
  );
  if (bird >= 0) out.push(layer("perched", { index: bird, x: WIDTH * 0.5, ground: top, scale: 1.3 }, { seed: 80 + bird }));
  return out;
}

// ---- All of them, by the addresses of their pages

const posts = files("blog").sort((a, b) => b.date.localeCompare(a.date));
const poems = files("poetry").filter(({ meta }) => meta.protected !== "true" && meta.listed !== "false");
const today = new Date().toISOString().slice(0, 10);

const CARDS: Record<string, () => Layer[]> = {
  home,
  code,
  experience: () => experience(today),
  blog: () => writing(posts),
  thoughts: () => thoughts(poems),
  ...Object.fromEntries(projects.map((own) => [`code/${own.id}`, () => project(own)])),
  ...Object.fromEntries(posts.filter(({ meta }) => !meta.image).map((file) => [`blog/${file.slug}`, () => post(file)])),
  ...Object.fromEntries(poems.filter(({ meta }) => !meta.image).map((file) => [`thoughts/${file.slug}`, () => poem(file)])),
};

const asked = process.argv.slice(2);
for (const [name, draw] of Object.entries(CARDS)) {
  if (asked.length && !asked.includes(name)) continue;
  const file = new URL(`${name}.png`, folder);
  mkdirSync(dirname(fileURLToPath(file)), { recursive: true });
  const bytes = picture(draw());
  writeFileSync(file, bytes);
  console.log(name.padEnd(40), `${Math.round(bytes.length / 1024)} KB`);
}
