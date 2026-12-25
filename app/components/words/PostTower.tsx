//
//  iamngoni.dev
//  PostTower.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A post as a finished tower: a row of stones for every fifty words, a zigzag where a new part begins. */
import type { CSSProperties } from "react";
import type { Length } from "~/lib/reading";
import type { TowerPlan } from "~/pencil/measure";
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";

export interface TowerSize {
  /** How wide its element is, where its middle stands, half its width at the foot, and its height. */
  wide: number;
  x: number;
  base: number;
  high: number;
  ink?: number;
  /** Drawn this much larger first, so that a small tower has fine lines. */
  fine?: number;
}

export const planOf = ({ courses, parts }: Length, measure: Omit<TowerPlan, "courses" | "marks">): TowerPlan => ({
  ...measure,
  courses,
  marks: parts.map(({ course }) => course),
});

interface PostTowerProps {
  post: Length;
  /** On a wide screen and on a phone, in units of the design. The ground is the lower edge of the element. */
  big: TowerSize;
  small: TowerSize;
  className: string;
  from?: number;
}

export function PostTower({ post, big, small, className, from }: PostTowerProps) {
  const options = ({ width, height, room }: Place) => {
    const { wide, x, base, high, ink, fine } = room < 900 ? small : big;
    const unit = width / wide;
    return { plan: planOf(post, { x: x * unit, ground: height, high: high * unit, base: base * unit }), ink, fine };
  };
  return (
    <Art
      className={className}
      style={{ "--big": big.high, "--small": small.high } as CSSProperties}
      pieces={[{ part: "tower", options, from, lasts: 1.4, seed: 17 }]}
    />
  );
}
