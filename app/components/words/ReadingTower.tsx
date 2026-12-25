//
//  iamngoni.dev
//  ReadingTower.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The tower beside a post. It grows by one row of stones for every fifty words that are read. The names
 * of the post's parts stand next to their bands of zigzag and lead to them.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { Length } from "~/lib/reading";
import { spread } from "~/lib/spread";
import { widthOf } from "~/lib/titles";
import { doneAt, radiusAt } from "~/pencil/measure";
import type { Place } from "~/pencil/stage";
import { Attach, Drawing } from "../pencil/Drawing";
import { planOf } from "./PostTower";
import type { Reading } from "./useReading";

/** Half its width at the foot, as a share of its element's width, and the usual height of that element. */
const HALF = 104 / 208;
const TALL = 500;
/** Names are set in this size, in a column of this width, with at least this much between two of them. */
const NAME = { size: 15.5, wide: 172, line: 20.5, gap: 13 };

/** Where the names go, from the first part at the foot to the last one: the middle of each from above. */
function placesOf({ courses, parts }: Length, heights: readonly number[], tall: number): number[] {
  const bands = parts.map(({ course }) => tall * (1 - (course + 1) / courses));
  // From above to below, and back again
  return spread(bands.reverse(), [...heights].reverse(), NAME.gap, 0, tall).reverse();
}

export function ReadingTower({ post, reading: { laid, part } }: { post: Length; reading: Reading }) {
  const box = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLOListElement>(null);
  const { courses, parts } = post;
  // Until they can be measured, the names stand where they probably belong
  const [places, setPlaces] = useState(() => {
    const heights = parts.map(({ name }) => NAME.line * Math.ceil((widthOf(name) * NAME.size) / NAME.wide));
    return placesOf(post, heights, TALL).map((place) => `${(place / TALL) * 100}%`);
  });

  useLayoutEffect(() => {
    const list = names.current;
    if (!list) return;
    const look = () => {
      const heights = [...list.children].map((name) => (name as HTMLElement).offsetHeight);
      if (!heights[0]) return;
      const found = placesOf(post, heights, list.offsetHeight).map((place) => `${Math.round(place)}px`);
      setPlaces((old) => (found.every((place, i) => place === old[i]) ? old : found));
    };
    const watch = new ResizeObserver(look);
    watch.observe(list);
    for (const name of list.children) watch.observe(name);
    return () => watch.disconnect();
  }, [post]);

  const plan = ({ width, height }: Place) =>
    planOf(post, { x: width / 2, ground: height, high: height, base: width * HALF });
  const leads = (place: Place) => {
    const own = plan(place);
    const lines = [...(names.current?.children ?? [])].flatMap((name, i) => {
      const [, top, right, bottom] = place.boxOf(name);
      if (bottom <= top) return [];
      const y = (top + bottom) / 2;
      const z = ((parts[i].course + 1) * own.high) / courses;
      const band = own.ground - z;
      const edge = own.x - radiusAt(own, z) - 6;
      return [
        edge - right > 56
          ? [right + 8, y, right + 22, y + (band - y) * 0.1, edge - 20, band - (band - y) * 0.1, edge, band]
          : [right + 7, y, edge, band],
      ];
    });
    return lines.length ? { lines } : null;
  };

  return (
    <Drawing
      as="aside"
      aria-label="How far you have read"
      className="reading sticky hidden self-start pb-[72px] lg:block"
      bleed={{ top: 40, right: 64, left: 40 }}
    >
      <div className="relative h-[var(--tall)]">
        <nav aria-label="Parts of this post" className="hidden xl:block">
          <ol ref={names} className="absolute inset-y-0 left-0 w-[calc(172*var(--u))] text-right text-[15.5px]">
            {parts.map(({ name, anchor, course }, i) => (
              <li
                key={anchor}
                className="group absolute right-0 -translate-y-1/2 leading-[1.32] [text-wrap:balance]"
                style={{ top: places[i] }}
              >
                <a
                  href={`#${anchor}`}
                  aria-current={i === part ? "true" : undefined}
                  className={`opens-late ring-focus relative ${i === part ? "font-bold" : course < laid ? "" : "text-soft"}`}
                >
                  {name}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div ref={box} className="absolute inset-y-0 right-[calc(10*var(--u))] w-[min(208px,calc(208*var(--u)+20px))] xl:w-[calc(208*var(--u))]">
          <Attach
            to={box}
            pieces={[
              {
                part: "ground",
                options: ({ width, height }) => ({
                  y: height,
                  grass: 5,
                  tall: [7, 18],
                  past: 40,
                  from: width * -0.12,
                  to: width * 1.2,
                }),
                seed: 9,
                lasts: 1,
              },
              {
                part: "tower",
                options: (place) => ({ plan: plan(place) }),
                until: doneAt(laid, courses),
                seed: 21,
                lasts: 5,
              },
              laid < courses && {
                part: "towerRest",
                layer: "over",
                still: true,
                options: (place) => ({ plan: plan(place), laid }),
                from: 0.6,
                lasts: 1.2,
              },
              { part: "leads", options: leads, from: 0.9, lasts: 0.5 },
            ]}
          />
          <p className="absolute left-1/2 top-[calc(100%+24px)] w-[208px] -translate-x-1/2 text-center text-[15.5px] leading-[1.4] text-soft [text-wrap:balance]">
            One row of stones for every fifty words you’ve read.
          </p>
        </div>
      </div>
    </Drawing>
  );
}
