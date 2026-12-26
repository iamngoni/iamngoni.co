//
//  iamngoni.dev
//  scroll.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Tells a page which part of it is being read. Runs only in the browser. */
import { useEffect, useRef, useState } from "react";

/** Calls back while the page is scrolled or changes its size, at most once a frame, and once at the start. */
export function useScroll(look: () => void): void {
  const latest = useRef(look);
  useEffect(() => {
    latest.current = look;
  });
  useEffect(() => {
    let frame = 0;
    const soon = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        latest.current();
      });
    };
    soon();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", soon);
      removeEventListener("resize", soon);
    };
  }, []);
}

/** Takes somebody to another part of the page, and the keyboard with them. */
export function goTo(id: string): void {
  const goal = document.getElementById(id);
  if (!goal) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  goal.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  const next = goal.querySelector<HTMLElement>("a") ?? goal;
  // Nobody can choose a heading with the keyboard, but this is where the keyboard has to go on from
  if (next.tabIndex < 0) next.tabIndex = -1;
  next.focus({ preventScroll: true });
}

/**
 * How far down in the window somebody reads. It moves from the upper edge, when the page begins, to the
 * lower one when it ends, so the last part of a page gets its turn as well.
 */
export function readingLine(): number {
  const way = document.documentElement.scrollHeight - innerHeight;
  const share = way > 0 ? Math.min(1, Math.max(0, scrollY / way)) : 0;
  return Math.max(60, share * innerHeight);
}

/** Which of these elements is being read, by its place in the list. */
export function useRead(ids: readonly string[]): number {
  const [at, set] = useState(0);
  useScroll(() => {
    const line = readingLine();
    set(
      ids.reduce((found, id, i) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
        return top <= line ? i : found;
      }, 0),
    );
  });
  return at;
}
