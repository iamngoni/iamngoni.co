//
//  iamngoni.dev
//  Stone.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A stone of a wall with words on it. When it can be pressed, blue strokes fill it under the pointer. */
import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { BLUE } from "~/pencil/leads";
import type { Place } from "~/pencil/stage";
import { wordsIn } from "~/pencil/type";
import { usePiece } from "./Drawing";

export interface StoneLook {
  /** From light to dark granite, 0 to 1. */
  tone?: number;
  seed?: number;
  from?: number;
  wait?: number;
  /** It is laid by scrolling, see stage.ts. */
  scroll?: readonly [number, number];
  /** Its whole face is shaded, under the words as well. */
  full?: boolean;
  /** Only a trace of it is left, because a filter leaves it out. */
  gone?: boolean;
  /** It is not there yet, only drawn in blue. */
  next?: boolean;
}

/** Draws the stone around an element. `picked` fills it with blue. */
export function useStone(
  ref: RefObject<HTMLElement | null>,
  { tone = 0.3, seed = 1, from, wait, scroll, full, gone = false, next = false }: StoneLook,
  picked = false,
): void {
  usePiece(
    ref,
    gone
      ? { part: "trace", options: {}, seed, lasts: 0.4 }
      : {
          part: "slab",
          options: (place: Place) => ({
            tone,
            words: wordsIn(place),
            full,
            at: 0,
            lasts: 0.75,
            ...(next && { lead: BLUE }),
          }),
          seed,
          from,
          wait,
          scroll,
          lasts: 0.45,
        },
  );
  usePiece(
    ref,
    picked && !gone
      ? {
          part: "pick",
          layer: "over",
          seed,
          lasts: 0.22,
          options: (place: Place) => {
            const words = wordsIn(place);
            return words ? { words } : null;
          },
        }
      : null,
  );
}

/** What an element needs to know whether it is pointed at or chosen with the keyboard. */
export function usePointed() {
  const [on, set] = useState(false);
  return [
    on,
    {
      onPointerEnter: (event: { pointerType: string }) => event.pointerType === "mouse" && set(true),
      onPointerLeave: () => set(false),
      onFocus: (event: { target: Element }) => event.target.matches(":focus-visible") && set(true),
      onBlur: () => set(false),
    },
  ] as const;
}

/** A stone that only carries a name. */
export function Stone({
  children,
  className,
  style,
  ...look
}: StoneLook & { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLLIElement>(null);
  useStone(ref, look);
  return (
    <li ref={ref} className={className} style={style}>
      {children}
    </li>
  );
}
