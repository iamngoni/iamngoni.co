//
//  iamngoni.dev
//  progress.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Turns the few steps in which something loads into one steady movement. */
import { useCallback, useEffect, useRef } from "react";

/** How far it goes on by itself while nothing new arrives, and how many milliseconds that takes. */
const CREEP = 0.1;
const CREEPING = 5000;
/** How many milliseconds it needs for most of a step. */
const STEP = 240;

/** Where it stands `passed` milliseconds later, on its way to `goal`, which was set `since` milliseconds ago. */
export function glide(shown: number, goal: number, since: number, passed: number): number {
  const end = goal < 1 ? Math.min(0.99, goal + CREEP * (1 - Math.exp(-since / CREEPING))) : 1;
  const next = shown + (end - shown) * (1 - Math.exp(-passed / STEP));
  return goal === 1 && next > 0.995 ? 1 : Math.max(shown, next);
}

/**
 * `show` is called in every frame in which something moved. Gives a function that sets the next goal,
 * from 0 to 1. At 0 it goes back to the start and rests there.
 */
export function useProgress(show: (share: number) => void): (goal: number) => void {
  const latest = useRef(show);
  const at = useRef({ shown: 0, goal: 0, set: 0, last: 0, frame: 0 });
  useEffect(() => {
    latest.current = show;
  });
  useEffect(() => {
    const own = at.current;
    return () => cancelAnimationFrame(own.frame);
  }, []);

  return useCallback((goal: number) => {
    const own = at.current;
    const now = performance.now();
    cancelAnimationFrame(own.frame);
    Object.assign(own, { goal, set: now, last: now });
    if (goal === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      own.shown = goal;
      latest.current(goal);
      return;
    }
    const step = (time: number) => {
      const next = glide(own.shown, own.goal, time - own.set, Math.max(0, time - own.last));
      own.last = time;
      own.shown = next;
      latest.current(next);
      if (next < 1) own.frame = requestAnimationFrame(step);
    };
    own.frame = requestAnimationFrame(step);
  }, []);
}
