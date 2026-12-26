//
//  iamngoni.dev
//  runners.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The rock paintings at the head of the build log: who runs there, and where everybody is while the page is scrolled. */
import places from "~/pencil/zimbabwe/paintings-places.json";

export type Kind = keyof typeof places.kinds;

export interface Runner {
  kind: Kind;
  /** Where it stands at first, by the ground below its middle, and how big it is. */
  x: number;
  y: number;
  size: number;
  /** How far it gets until the paintings have left the window. */
  way: number;
  /** One of them is only sketched so far, in blue. */
  sketch?: true;
}

/** A width and a height, and everybody on it from the back to the front. */
export interface Frieze {
  width: number;
  height: number;
  runners: readonly Runner[];
}

const runner = (kind: Kind, x: number, y: number, size: number, way: number, sketch?: true): Runner => ({ kind, x, y, size, way, sketch });
const byDepth = (runners: Runner[]) => runners.sort((a, b) => a.y - b.y);

/** Giraffes walk, all others run. Some are still outside on the left, and come in when there is room. */
export const WIDE: Frieze = {
  width: places.wide[0],
  height: places.wide[1],
  runners: byDepth([
    runner("giraffe", 1186, 402, 1.04, 250),
    runner("giraffe", 1010, 384, 0.8, 262),
    runner("zebra", 838, 405, 0.98, 520),
    runner("zebra", 694, 391, 0.8, 540),
    runner("hunter", 552, 401, 1.06, 560),
    runner("hunter", 420, 386, 0.96, 590),
    runner("hunter", 262, 404, 1.04, 575, true),
    runner("kudu", 852, 263, 0.8, 500),
    runner("kudu", 708, 240, 0.62, 515),
    runner("hunter", 566, 270, 0.9, 555),
    runner("hunter", 446, 247, 0.82, 600),
    runner("hunter", 318, 265, 0.88, 570),
    runner("kudu", -110, 256, 0.78, 560),
    runner("zebra", -90, 400, 0.9, 600),
    runner("hunter", -300, 402, 1.02, 640),
    runner("hunter", -270, 262, 0.88, 650),
    runner("hunter", -430, 244, 0.82, 660),
  ]),
};

export const NARROW: Frieze = {
  width: places.narrow[0],
  height: places.narrow[1],
  runners: byDepth([
    runner("giraffe", 488, 344, 0.98, 210),
    runner("zebra", 306, 347, 0.9, 500),
    runner("kudu", 330, 214, 0.76, 470),
    runner("hunter", 170, 345, 1.04, 540),
    runner("hunter", 198, 219, 0.88, 520),
    runner("hunter", 52, 348, 1.02, 560, true),
    runner("hunter", 88, 208, 0.82, 540),
    runner("kudu", -130, 214, 0.76, 560),
    runner("zebra", -120, 346, 0.9, 590),
    runner("hunter", -270, 345, 1.02, 640),
    runner("hunter", -260, 216, 0.86, 620),
  ]),
};

export interface Pose {
  x: number;
  /** Which drawing of its legs, and how its body lies on them: higher by `up`, and turned by `turn` degrees. */
  legs: number;
  up: number;
  turn: number;
}

/** Where a runner is, and how its legs are, when so much of the way is done. Everybody begins in another moment of a stride. */
export function poseOf({ kind, x, size, way }: Runner, share: number): Pose {
  const { frames, stride, half, lay } = places.kinds[kind];
  const now = x + way * share;
  // Left and right look the same, so half a stride is enough where they take turns
  const strides = (now / (stride * size)) * (half ? 2 : 1);
  const legs = Math.floor((((strides % 1) + 1) % 1) * frames) % frames;
  const [up, turn] = lay[legs];
  return { x: now, legs, up, turn };
}

/** The point that a body turns around. */
export const aboutOf = (kind: Kind) => places.kinds[kind].about as [number, number];

/** The names of the drawings of a runner, for its legs and its body. */
export const drawingsOf = ({ kind, sketch }: Pick<Runner, "kind" | "sketch">, legs: number) => {
  const name = sketch ? "sketch" : kind;
  return [`${name}-legs${legs}`, `${name}-body`] as const;
};

/** Everything that has to be ready before somebody can run. */
export function allDrawings({ runners }: Frieze): string[] {
  const names = new Set<string>();
  for (const it of runners) for (let i = 0; i < places.kinds[it.kind].frames; i++) for (const name of drawingsOf(it, i)) names.add(name);
  return [...names];
}
