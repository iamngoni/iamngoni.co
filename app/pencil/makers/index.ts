//
//  iamngoni.dev
//  index.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Every part of a page that can be drawn, by name. A job is plain data, so the same call works in the
 * worker and on the main thread. All places are measured from the top left corner of the element that
 * the part belongs to, in units of the page.
 */
import { FEET, poseOf, SPAN, type Frame } from "../../bird/frames";
import type { PlanShape, Wall } from "../enclosure";
import { fileOf, read } from "../files";
import { BLUE } from "../leads";
import { fillAround, mark, slab, trace, type SlabStyle } from "../masonry";
import { layPoem, WEEK, type PoemMeasure, type TowerPlan } from "../measure";
import type { PictureFile } from "../picture";
import { holds, outline, type Box } from "../shape";
import { Sheet, type Placement } from "../sheet";
import { aloe, ring, type Stones } from "../stones";
import type { PackedStrokes } from "../strokes";
import { drawApp } from "./app";
import { drawBaobab, drawChosen, type BaobabPlan } from "./baobab";
import { drawBird, drawFeather, emptyPillar, perchedBird } from "./birds";
import { drawChevrons, drawWeek } from "./chevrons";
import { makeClosing } from "./closing";
import { cornerOf, drawHandset, drawLaptop, drawWindow } from "./devices";
import { coverOf, sheetOf, type DrawnFile } from "./drawn";
import { drawEagle, type EaglePose } from "./eagle";
import {
  drawFoot,
  drawGround,
  drawLeads,
  drawLoop,
  drawPath,
  drawPathRest,
  type GroundStyle,
  type PathPlan,
} from "./ground";
import { drawCorridor } from "./corridor";
import { drawFaces } from "./faces";
import { canWrite, drawLetters, type Lettering } from "./letters";
import { makeOpening, type StoneDrawing } from "./opening";
import { drawMachine, type Machine } from "./machines";
import { makePassage } from "./passage";
import {
  drawBreach,
  drawClosed,
  drawDoorway,
  drawNight,
  drawThrough,
  type Breach,
  type Doorway,
} from "./places";
import { drawPerched } from "./perch";
import { drawPlan, drawWall, type PlanStyle } from "./plan";
import { drawPoemLine, drawPoemRest, drawPoemStones, drawPoemWall } from "./poem";
import { drawPortrait, type PortraitFile } from "./portrait";
import { drawRuin, type RuinPlan } from "./ruin";
import { drawStairs, type StairsPlan } from "./stairs";
import { drawRest, drawTower } from "./tower";

/** How a big drawing is made to fit: its size, how thick its lines get, and where it begins. */
export interface Fit {
  scale: number;
  thin?: number;
  x: number;
  y: number;
}

/** The two drawings that carry the year. The closing one goes on with `laid` stones. */
export type SceneName = { name: "opening" } | { name: "closing"; laid: number };

export interface Parts {
  letters: Lettering;
  scene: SceneName & Fit;
  /** The stones of one day in blue: from the first up to, but not with, the last. */
  day: SceneName & Fit & { from: number; to: number };
  slab: SlabStyle;
  trace: Record<never, never>;
  /** What is pointed at: blue around its name, and a blue outline. */
  pick: { words: Box };
  loop: Record<never, never>;
  leads: { lines: number[][] };
  ground: GroundStyle & { y: number };
  foot: { laid: number };
  chevrons: { weeks: number[]; ground: number; high?: number; thin?: number };
  week: { x: number; width: number; high: number; ground: number };
  bird: { index: number; x: number; ground: number; scale?: number; thin?: number };
  perched: { index: number; x: number; ground: number; scale?: number };
  pillar: { index: number; x: number; ground: number; scale?: number };
  feather: { x: number; y: number; long: number; turn: number };
  eagle: EaglePose;
  /** One drawing of the living bird, with its middle at 0. `size` is its height when it sits. */
  living: { frame: Frame; size: number };
  plan: PlanStyle & { shape: PlanShape; walls: Wall[] };
  /** The sides of all walls, rolled out flat. */
  faces: { shape: PlanShape; walls: Wall[]; high: number };
  wall: { shape: PlanShape; wall: Wall; stone?: number };
  passage: Fit;
  /** The same passage rolled out flat, to walk through it. */
  corridor: Record<never, never>;
  portrait: { file: string; scale: number; x: number; y: number };
  tower: { plan: TowerPlan; ink?: number; /** Drawn this much larger first, for fine lines. */ fine?: number };
  towerRest: { plan: TowerPlan; laid: number };
  poemWall: PoemMeasure & { lengths: number[]; x?: number; top?: number };
  poemStones: PoemMeasure & { lengths: number[]; x?: number; top?: number };
  poemRest: PoemMeasure & { lengths: number[]; x?: number; top?: number; read: number };
  poemLine: PoemMeasure & { lengths: number[]; x?: number; top?: number; line: number };
  path: PathPlan & { x: number };
  pathRest: PathPlan & { x: number; read: number };
  night: { x: number; y: number; radius: number; width: number; height: number; before?: number[] };
  aloes: { plants: { x: number; y: number; high: number; turn?: number; ink?: number }[] };
  /** A wall with a doorway, the stones that close it, and what is seen when it is open. */
  doorway: Doorway & { scale?: number };
  closed: Doorway & { scale?: number };
  through: Doorway & { scale?: number };
  breach: Breach & { scale?: number };
  /** A piece of wall that something stands on. */
  ruin: RuinPlan;
  /** Steps of a stair, from the side or from the front, and an opening in a wall. */
  stairs: StairsPlan;
  /** A computer that stands on something. */
  machine: { machine: Machine; scale: number; x: number; ground: number };
  laptop: { screen: Box };
  /** `bare` leaves the grass at its feet out. */
  handset: { screen: Box; tablet?: boolean; bare?: boolean };
  /** What an app shows first, drawn onto its screen. `corner` is how round that is, if it is no phone or tablet. */
  app: { file: string; screen: Box; tablet?: boolean; corner?: number };
  window: { frame: Box };
  /** A tree with a branch for everything, and some of its branches once more in blue, see tree.ts. */
  baobab: BaobabPlan & { scale: number; thin?: number };
  branches: { counts: readonly number[]; chosen: readonly number[]; scale: number; thin?: number };
  /** One sheet of a drawing that was made beforehand, see drawn.ts. `blue` draws all of it with the other pencil. */
  drawn: Fit & { file: string; sheet: string; blue?: boolean };
}

export type PartName = keyof Parts;

/** What the page asks for. `width` and `height` are those of the element the part belongs to. */
export interface Job<K extends PartName = PartName> {
  part: K;
  width: number;
  height: number;
  seed: number;
  options: Parts[K];
}

export interface Made {
  strokes: PackedStrokes;
  /** Where the stones of a scene lie (x, y, x, y ...), in the order of the year. */
  marks?: Float32Array;
  /** Some letters are not known to the pencil. The page shows its own type instead. */
  unable?: boolean;
  /** The outlines (x, y, x, y ...) of what nothing behind it can be seen through. */
  cover?: Float32Array[];
}

/** Reads the file that a part is drawn from, if it has one. */
export async function prepare({ options }: Job): Promise<void> {
  if ("file" in options) await read(options.file);
}

const scenes = new Map<string, StoneDrawing>();
/** The big scenes are kept: a day of the year is found in them again. */
function sceneOf(scene: SceneName): StoneDrawing {
  const key = scene.name === "opening" ? scene.name : `${scene.name} ${scene.laid}`;
  let found = scenes.get(key);
  if (!found) {
    found = scene.name === "opening" ? makeOpening() : makeClosing(scene.laid);
    scenes.set(key, found);
  }
  return found;
}

function dayOf(stones: Stones, from: number, to: number): Sheet {
  const sheet = new Sheet(47);
  const last = Math.min(to, stones.count);
  for (let i = Math.max(0, from); i < last; i++) {
    const rim = [...stones.rim(i)];
    const at = (0.6 * (i - from)) / Math.max(1, last - from);
    ring(sheet, rim, { press: 0.95, width: 1.9, at, lasts: 0.2 });
    sheet.hatch(outline(rim), {
      angle: -56,
      gap: 2.6,
      press: 0.62,
      width: 1.6,
      inset: 0.3,
      when: at + 0.15,
      lasts: 0.1,
      miss: 0,
    });
  }
  sheet.tint(0);
  return sheet;
}

type Maker<K extends PartName> = (
  sheet: Sheet,
  options: Parts[K],
  size: { width: number; height: number; seed: number },
) => unknown;

/** A stone keeps this distance to the edge of its element, so that neighbours do not touch. */
const inside = (width: number, height: number, by = 1): Box => [by, by, width - by, height - by];

/** Draws on a sheet of its own first, and brings it to its place. */
const placed = (sheet: Sheet, seed: number, place: Placement, draw: (own: Sheet) => void) => {
  const own = new Sheet(seed);
  draw(own);
  sheet.join(own, place);
};

const door = (
  sheet: Sheet,
  { scale = 1, ...own }: Doorway & { scale?: number },
  seed: number,
  draw: (sheet: Sheet, door: Doorway) => void,
) => placed(sheet, seed, { scale, x: own.x, y: own.ground }, (big) => draw(big, { ...own, x: 0, ground: 0 }));

const MAKERS: { [K in PartName]: Maker<K> } = {
  letters: (sheet, options) => drawLetters(sheet, options),
  scene: (sheet, options, { width, height }) => {
    const { scale, thin, x, y } = options;
    sheet.join(sceneOf(options).sheet, { scale, thin, x, y, within: [-8, -8, width + 8, height + 8] });
  },
  day: (sheet, options, { width, height }) => {
    const { scale, thin, x, y, from, to } = options;
    const day = dayOf(sceneOf(options).stones, from, to);
    sheet.join(day, { scale, thin, x, y, shortest: 0, within: [0, 0, width, height] });
  },
  slab: (sheet, options, { width, height }) => slab(sheet, inside(width, height), options),
  trace: (sheet, _options, { width, height }) => trace(sheet, inside(width, height, 2)),
  pick: (sheet, { words }, { width, height }) => {
    fillAround(sheet, inside(width, height, 3), words);
    mark(sheet, inside(width, height));
  },
  loop: (sheet, _options, { width, height }) => drawLoop(sheet, width, height),
  leads: (sheet, { lines }) => drawLeads(sheet, lines),
  ground: (sheet, { y, ...style }, { width }) => drawGround(sheet, width, y, style),
  foot: (sheet, { laid }, { width }) => drawFoot(sheet, width, laid),
  chevrons: (sheet, { weeks, ground, high = 1, thin }, { width, seed }) =>
    placed(
      sheet,
      seed,
      { scale: width / (weeks.length * WEEK), scaleY: high, thin, y: ground, shortest: 0 },
      (own) => drawChevrons(own, weeks),
    ),
  week: (sheet, { x, width, high, ground }) => drawWeek(sheet, x, width, high, ground),
  bird: (sheet, { index, x, ground, scale = 1, thin }, { seed }) =>
    placed(sheet, seed, { scale, thin, x, y: ground }, (own) => drawBird(own, index)),
  perched: (sheet, { index, x, ground, scale = 1 }, { seed }) =>
    sheet.join(perchedBird(index, seed), { scale, x, y: ground }),
  pillar: (sheet, { index, x, ground, scale = 1 }, { seed }) =>
    sheet.join(emptyPillar(index, seed), { scale, x, y: ground }),
  feather: (sheet, { x, y, long, turn }) => drawFeather(sheet, x, y, long, turn),
  eagle: (sheet, options) => drawEagle(sheet, options),
  living: (sheet, { frame, size }) => {
    const pose = poseOf(frame);
    return "flies" in pose
      ? drawEagle(sheet, { x: 0, y: 0, size: SPAN * size, ...pose.flies })
      : drawPerched(sheet, { x: 0, y: FEET * size, size, ...pose.sits });
  },
  plan: (sheet, { shape, walls, ...style }) => drawPlan(sheet, shape, walls, style),
  faces: (sheet, { shape, walls, high }) => drawFaces(sheet, shape, walls, high),
  wall: (sheet, { shape, wall, stone }) => drawWall(sheet, shape, wall, { stone, lead: BLUE }),
  passage: (sheet, { scale, thin, x, y }, { width, height }) =>
    sheet.join(makePassage(), { scale, thin, x, y, within: [-8, -8, width + 8, height + 8] }),
  corridor: (sheet) => drawCorridor(sheet),
  portrait: (sheet, { file, scale, x, y }, { seed }) =>
    placed(sheet, seed, { scale, thin: scale, x, y, shortest: 0 }, (own) =>
      drawPortrait(own, fileOf<PortraitFile>(file), scale),
    ),
  tower: (sheet, { plan, ink, fine = 1 }, { seed }) => {
    if (fine === 1) {
      drawTower(sheet, plan, ink);
      return;
    }
    const { x, ground, high, base } = plan;
    const large = { ...plan, x: 0, ground: 0, high: high * fine, base: base * fine };
    placed(sheet, seed, { scale: 1 / fine, thin: 0.72, x, y: ground }, (own) => drawTower(own, large, ink));
  },
  towerRest: (sheet, { plan, laid }) => drawRest(sheet, plan, laid),
  poemWall: (sheet, { lengths, x = 0, top = 0, ...measure }, { seed }) =>
    placed(sheet, seed, { x, y: top }, (own) => drawPoemWall(own, layPoem(lengths, measure))),
  poemStones: (sheet, { lengths, x = 0, top = 0, ...measure }, { seed }) =>
    placed(sheet, seed, { x, y: top }, (own) => drawPoemStones(own, layPoem(lengths, measure))),
  poemRest: (sheet, { lengths, x = 0, top = 0, read, ...measure }, { seed }) =>
    placed(sheet, seed, { x, y: top }, (own) => drawPoemRest(own, layPoem(lengths, measure), read)),
  poemLine: (sheet, { lengths, x = 0, top = 0, line, ...measure }, { seed }) =>
    placed(sheet, seed, { x, y: top }, (own) => drawPoemLine(own, layPoem(lengths, measure), line)),
  path: (sheet, { x, ...path }, { seed }) => placed(sheet, seed, { x }, (own) => drawPath(own, path)),
  pathRest: (sheet, { x, read, ...path }, { seed }) =>
    placed(sheet, seed, { x }, (own) => drawPathRest(own, path, read)),
  night: (sheet, { x, y, radius, width, height, before }) => {
    const wall = before && outline(before);
    drawNight(sheet, { x, y, radius }, width, height, wall && ((px, py) => holds(wall, px, py)));
  },
  aloes: (sheet, { plants }) => {
    for (const { x, y, high, turn, ink } of plants) aloe(sheet, x, y, high, 0.3 + 0.6 * sheet.random.next(), turn, ink);
  },
  doorway: (sheet, options, { seed }) => door(sheet, options, seed, drawDoorway),
  closed: (sheet, options, { seed }) => door(sheet, options, seed, drawClosed),
  through: (sheet, options, { seed }) => door(sheet, options, seed, drawThrough),
  breach: (sheet, { scale = 1, ...own }, { seed }) =>
    placed(sheet, seed, { scale, y: own.ground }, (big) => drawBreach(big, { ...own, ground: 0 })),
  laptop: (sheet, { screen }) => drawLaptop(sheet, screen),
  ruin: (sheet, options) => drawRuin(sheet, options),
  stairs: (sheet, options) => drawStairs(sheet, options),
  machine: (sheet, { machine, scale, x, ground }, { seed }) =>
    placed(sheet, seed, { scale, thin: Math.max(0.5, scale ** 0.6), x, y: ground, shortest: 0 }, (own) => drawMachine(own, machine)),
  handset: (sheet, { screen, tablet, bare }) => drawHandset(sheet, screen, tablet, bare),
  app: (sheet, { file, screen: [x, y, x1], tablet, corner }, { seed }) => {
    const picture = fileOf<PictureFile>(file);
    const wide = x1 - x;
    const scale = wide / (picture.width * picture.cell);
    placed(sheet, seed, { scale, thin: scale, x, y, shortest: 0 }, (own) =>
      drawApp(own, picture, scale, corner ?? cornerOf(wide, tablet)),
    );
  },
  window: (sheet, { frame }) => drawWindow(sheet, frame),
  baobab: (sheet, { scale, thin, ...plan }, { seed }) => placed(sheet, seed, { scale, thin }, (own) => drawBaobab(own, plan)),
  branches: (sheet, { counts, chosen, scale, thin }, { seed }) =>
    placed(sheet, seed, { scale, thin }, (own) => drawChosen(own, counts, chosen)),
  drawn: (sheet, { file, sheet: name, blue, scale, thin, x, y }, { width, height }) => {
    const drawn = fileOf<DrawnFile>(file);
    const place = { scale, thin, x, y };
    // On paper of its own it has no size, so there is nothing to leave out
    const within: Box | undefined = width ? [-60, -60, width + 60, height + 60] : undefined;
    sheet.join(sheetOf(drawn, name), { ...place, within });
    if (blue) sheet.tint(0);
    return coverOf(drawn, name, place);
  },
};

/** Draws one part. The same job always gives the same strokes. Some parts have to be prepared first. */
export function make<K extends PartName>(job: Job<K>): Made {
  const { part, options, width, height, seed } = job;
  const sheet = new Sheet(seed);
  const drawn = (MAKERS[part] as Maker<K>)(sheet, options, { width, height, seed });
  const made: Made = { strokes: sheet.pack() };
  if (part === "living" || part === "drawn") made.cover = (drawn as number[][]).map((shape) => Float32Array.from(shape));
  if (part === "scene") made.marks = marksOf(options as Parts["scene"]);
  if (part === "letters") {
    const { rows } = options as Lettering;
    made.unable = !rows.every(({ letters }) => letters.every(({ char }) => canWrite(char)));
  }
  return made;
}

function marksOf(scene: Parts["scene"]): Float32Array {
  const { stones } = sceneOf(scene);
  const marks = new Float32Array(stones.count * 2);
  for (let i = 0; i < stones.count; i++) {
    const [x, y] = stones.middle(i);
    marks[2 * i] = x * scene.scale + scene.x;
    marks[2 * i + 1] = y * scene.scale + scene.y;
  }
  return marks;
}

/** The buffers of a result, to hand them over between threads without a copy. */
export const buffersOf = ({ strokes, marks, cover = [] }: Made): ArrayBuffer[] =>
  [strokes.points, ...[strokes.first, strokes.starts, strokes.reach, strokes.boxes, ...(marks ? [marks] : []), ...cover].map(({ buffer }) => buffer)] as ArrayBuffer[];
