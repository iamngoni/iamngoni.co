//
//  iamngoni.dev
//  through.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Moves things with the page: how far an element has come through the window, and how wide it is. Only in the browser. */
import { useEffect, useRef, useState, type RefObject } from "react";
import { clamp } from "~/pencil/field";
import { builtAt } from "~/pencil/measure";

/** A wheel moves the page in steps. What moves along catches up in about this many seconds. */
const LAG = 0.09;

type Where = readonly [begins: number, ends: number] | ((element: HTMLElement) => number);

/** How much of the way a part of the page has gone that holds still inside of a longer one, while the page is scrolled. */
export function held(room: HTMLElement): number {
  const part = room.firstElementChild!.getBoundingClientRect();
  const { top, height } = room.getBoundingClientRect();
  return height > part.height + 1 ? clamp((part.top - top) / (height - part.height)) : 0;
}

/** For the head of a page: 0 until the page is moved, and 1 when that part of it has left the window. */
export function gone(part: HTMLElement): number {
  const { bottom } = part.getBoundingClientRect();
  return clamp(scrollY / Math.max(1, bottom + scrollY));
}

/**
 * `move` gets 0 while the upper edge of the element is lower than the first share of the window, 1 when it is
 * higher than the second, and everything between. A function finds the share out by itself. Where nothing may move
 * it gets `still`, and gets it again only when the element has another size.
 */
export function useThrough(
  at: RefObject<HTMLElement | null>,
  where: Where,
  move: (share: number, element: HTMLElement) => void,
  still: number | ((element: HTMLElement) => number) = 1,
): void {
  const latest = useRef({ where, move, still });
  useEffect(() => {
    latest.current = { where, move, still };
  });
  useEffect(() => {
    const element = at.current;
    if (!element) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const watch = new ResizeObserver(() => {
        const { move, still } = latest.current;
        move(typeof still === "function" ? still(element) : still, element);
      });
      watch.observe(element);
      return () => watch.disconnect();
    }
    let now: number | undefined;
    let frame = 0;
    let last = 0;
    const look = (time: number) => {
      frame = 0;
      const { where } = latest.current;
      const to = typeof where === "function" ? where(element) : builtAt(element.getBoundingClientRect().top / innerHeight, where);
      const passed = Math.min(0.064, Math.max(0, time - last) / 1000);
      last = time;
      if (now === to) return;
      now = now === undefined ? to : now + (to - now) * (1 - Math.exp(-passed / LAG));
      if (Math.abs(to - now) < 0.0004) now = to;
      latest.current.move(now, element);
      if (now !== to) frame = requestAnimationFrame(look);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(look);
    };
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
    };
  }, [at]);
}

/** The width of an element in pixels, and 0 until the browser has laid it out. */
export function useWidth(at: RefObject<HTMLElement | null>): number {
  const [width, set] = useState(0);
  useEffect(() => {
    if (!at.current) return;
    const watch = new ResizeObserver(([{ contentRect }]) => set(Math.round(contentRect.width)));
    watch.observe(at.current);
    return () => watch.disconnect();
  }, [at]);
  return width;
}
