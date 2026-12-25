//
//  iamngoni.dev
//  PoemWall.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The wall of the poem that is open: one stone for each of its lines. On a wide screen it stands beside
 * the poem and is laid while somebody reads. On a phone it stands finished at the end.
 */
import { useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useScroll } from "~/lib/scroll";
import { fitPoem, lineDoneAt } from "~/pencil/measure";
import type { Place } from "~/pencil/stage";
import { Art, Attach, Drawing } from "../pencil/Drawing";

/** How wide it is, how high it may get, and the stone of a line with thirty letters. */
const BIG = { wide: 430, most: 500, long: 66, high: 34, chars: 30 };
const SMALL = { wide: 358, most: 340, long: 48, high: 25, chars: 30 };

function wallOf(lengths: readonly number[], { most, ...measure }: typeof BIG) {
  const { height, measure: own } = fitPoem(lengths, measure, most);
  const stones = ({ width }: Place) => {
    const k = width / measure.wide;
    return { lengths: [...lengths], chars: own.chars, long: own.long * k, high: own.high * k, wide: width };
  };
  return { height, stones };
}

/** The line under the eye, and how many are laid. Those stay when somebody goes back up. */
interface Read {
  line: number;
  laid: number;
}

/** At the top of the page people read this far down in the window, at its end at the lower edge. */
const EYE = 0.42;

function useLines(poem: RefObject<HTMLElement | null>, count: number): Read {
  const [read, set] = useState<Read>({ line: -1, laid: 0 });
  const marked = useRef<HTMLElement | null>(null);
  useScroll(() => {
    if (!poem.current) return;
    const lines = poem.current.getElementsByClassName("verse-line") as HTMLCollectionOf<HTMLElement>;
    const way = document.documentElement.scrollHeight - innerHeight;
    const share = way > 0 ? Math.min(1, Math.max(0, scrollY / way)) : 1;
    const eye = innerHeight * (EYE + (1 - EYE) * share);
    // Lines stand in order, so only a few of them have to be looked at
    let above = 0;
    let below = lines.length;
    while (above < below) {
      const middle = (above + below) >> 1;
      if (lines[middle].getBoundingClientRect().top < eye) above = middle + 1;
      else below = middle;
    }
    const finished = above === count && lines[count - 1].getBoundingClientRect().bottom + 60 < eye;
    const line = finished ? -1 : above - 1;
    if (marked.current !== lines[line]) {
      marked.current?.removeAttribute("data-here");
      lines[line]?.setAttribute("data-here", "");
      marked.current = lines[line] ?? null;
    }
    set((old) => {
      const laid = Math.max(old.laid, above);
      return line === old.line && laid === old.laid ? old : { line, laid };
    });
  });
  return read;
}

export function GrowingWall({ lengths, poem }: { lengths: readonly number[]; poem: RefObject<HTMLElement | null> }) {
  const place = useRef<HTMLDivElement>(null);
  const { height, stones } = useMemo(() => wallOf(lengths, BIG), [lengths]);
  const count = lengths.length;
  const { line, laid } = useLines(poem, count);
  return (
    <Drawing
      as="aside"
      aria-hidden="true"
      className="growing sticky hidden self-start pb-[60px] lg:block"
      style={{ "--shape": height / BIG.wide } as CSSProperties}
      bleed={{ top: 12, left: 70, right: 100 }}
    >
      <div ref={place} className="h-[var(--high)] [aspect-ratio:1/var(--shape)]">
        <Attach
          to={place}
          pieces={[
            {
              part: "ground",
              options: ({ width, height: y }) => ({
                y,
                grass: 4,
                tall: [6, 18],
                past: 62,
                from: width * -0.07,
                to: width * 1.09,
                press: 0.55,
              }),
              seed: 7,
              lasts: 0.8,
            },
            {
              part: "poemStones",
              options: stones,
              until: laid ? lineDoneAt(laid - 1, count) : 0.0001,
              seed: 5,
              lasts: Math.min(6, count * 0.14),
            },
            laid < count && {
              part: "poemRest",
              layer: "over",
              still: true,
              options: (own) => ({ ...stones(own), read: laid }),
              seed: 6,
              from: 0.3,
              lasts: 1,
            },
            line >= 0 && {
              part: "poemLine",
              layer: "over",
              options: (own) => ({ ...stones(own), line }),
              seed: 8,
              lasts: 0.35,
            },
          ]}
        />
      </div>
      <p className="mt-[22px] text-[16px] text-soft">Every line you read lays its stone.</p>
    </Drawing>
  );
}

export function FinishedWall({ lengths }: { lengths: readonly number[] }) {
  const { height, stones } = useMemo(() => wallOf(lengths, SMALL), [lengths]);
  const count = lengths.length;
  return (
    <Drawing as="div" className="mt-14 lg:hidden" bleed={{ top: 6, left: 20, right: 20 }}>
      <Art
        className="w-[min(100%,440px)]"
        style={{ aspectRatio: `${SMALL.wide} / ${height}` }}
        pieces={[
          { part: "ground", options: ({ height: y }) => ({ y, grass: 3.8, past: 16 }), seed: 7, lasts: 0.8 },
          { part: "poemStones", options: stones, seed: 5, lasts: Math.min(3, count * 0.07) },
        ]}
      />
      <p className="mt-[18px] text-[16px] text-soft">
        {count} lines, {count} stones.
      </p>
    </Drawing>
  );
}
