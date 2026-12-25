//
//  iamngoni.dev
//  frames.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Every drawing of the living bird, by name. It flies to the right in all of them; the page turns them round. */
import { beat, type EaglePose } from "../pencil/makers/eagle";
import type { PerchPose } from "../pencil/makers/perch";

/** How many drawings one beat of its wings has. */
export const BEATS = 8;

type Flying = Omit<EaglePose, "x" | "y" | "size" | "head">;
type Sitting = Omit<PerchPose, "x" | "y" | "size" | "head">;
type Pose = { flies: Flying } | { sits: Sitting };

const flies = (pose: Flying): Pose => ({ flies: { yaw: 34, pitch: 22, ...pose } });

const POSES = {
  sit: { sits: {} },
  back: { sits: { back: true } },
  crouch: { sits: { crouch: 1 } },
  bow: { sits: { crouch: 0.45 } },
  beat0: flies(beat(0)),
  beat1: flies(beat(1 / 8)),
  beat2: flies(beat(2 / 8)),
  beat3: flies(beat(3 / 8)),
  beat4: flies(beat(4 / 8)),
  beat5: flies(beat(5 / 8)),
  beat6: flies(beat(6 / 8)),
  beat7: flies(beat(7 / 8)),
  glide0: flies({ yaw: 37, pitch: 30, bank: -10, lift: 12, bend: -4, fold: 6 }),
  glide1: flies({ yaw: 37, pitch: 30, bank: -10, lift: 14, bend: -5, fold: 7 }),
  glide2: flies({ yaw: 37, pitch: 30, bank: -10, lift: 13, bend: -3, fold: 5 }),
  turn0: flies({ yaw: 55, pitch: 28, bank: 14, lift: 14, bend: -5 }),
  turn1: flies({ yaw: 74, pitch: 28, bank: 10, lift: 14, bend: -5 }),
  turn2: flies({ yaw: 90, pitch: 28, lift: 16, bend: -6 }),
  dive0: flies({ pitch: 20, lift: 30, bend: -44, fold: 44 }),
  dive1: flies({ pitch: 20, lift: 27, bend: -40, fold: 47 }),
  flare0: flies({ yaw: 31, pitch: 20, tilt: 24, lift: 38, bend: -6, fold: 0, legs: 0.5, fan: 1.6 }),
  flare1: flies({ yaw: 31, pitch: 8, tilt: 50, lift: 60, bend: -20, fold: 24, legs: 1, fan: 1.3 }),
  flare2: flies({ yaw: 31, pitch: 14, tilt: 46, lift: 66, bend: -40, fold: 40, legs: 0.8, fan: 1.2 }),
} as const satisfies Record<string, Pose>;

export type Frame = keyof typeof POSES;
export const poseOf = (frame: Frame): Pose => POSES[frame];

/** In the order in which they are needed: it sits first, and takes off before it can turn or land. */
export const FRAMES = [
  "sit",
  "crouch",
  ...Array.from({ length: BEATS }, (_, i) => `beat${i}` as Frame),
  "glide0",
  "flare0",
  "flare1",
  "bow",
  "glide1",
  "turn0",
  "turn1",
  "turn2",
  "flare2",
  "dive0",
  "glide2",
  "dive1",
  "back",
] as const satisfies readonly Frame[];

/** While it sits, its feet are this far below the middle of the drawing, as a share of its height. */
export const FEET = 0.47;
/** Half its wingspan, as a share of its height when it sits. */
export const SPAN = 1.04;
