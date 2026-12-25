//
//  iamngoni.dev
//  useReading.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Follows somebody through a post: how much of its tower stands, and which part they are in. */
import { useState, type RefObject } from "react";
import { coursesAbove, type Length } from "~/lib/reading";
import { useScroll } from "~/lib/scroll";

export interface Reading {
  /** Rows of stones that are laid. They stay when somebody goes back up. */
  laid: number;
  /** The part that is being read, -1 before the first one. */
  part: number;
}

/** So many rows are there from the start. */
const START = 3;

export function useReading(text: RefObject<HTMLElement | null>, { courses, parts }: Length): Reading {
  const [reading, set] = useState<Reading>({ laid: START, part: -1 });
  useScroll(() => {
    if (!text.current) return;
    const { top, bottom } = text.current.getBoundingClientRect();
    // Read is what has passed a line that moves from the upper to the lower edge of the window
    const way = bottom - top - innerHeight;
    const line = innerHeight * (way > 0 ? Math.min(1, Math.max(0, -top / way)) : top < 0 ? 1 : 0);
    const read = coursesAbove(
      [
        { top, course: 0 },
        ...parts.map(({ anchor, course }) => ({
          top: document.getElementById(anchor)?.getBoundingClientRect().top ?? Infinity,
          course,
        })),
        { top: bottom - 1, course: courses },
      ],
      line,
    );
    set((old) => {
      const laid = Math.max(old.laid, Math.min(courses, Math.floor(read)));
      const part = read > 0 ? parts.filter(({ course }) => course <= read).length - 1 : -1;
      return laid === old.laid && part === old.part ? old : { laid, part };
    });
  });
  return reading;
}
