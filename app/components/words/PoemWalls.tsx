//
//  iamngoni.dev
//  PoemWalls.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** All poems as dry stone walls, as many side by side as fit. The moon stands behind the longest one. */
import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties } from "react";
import { shortDate } from "~/lib/dates";
import type { PoemCard } from "~/lib/poetry";
import { layPoem, type PoemMeasure } from "~/pencil/measure";
import type { Piece, Place } from "~/pencil/stage";
import { Art, Attach } from "../pencil/Drawing";
import { groundsIn } from "../pencil/grounds";

/** The stone of a line. A long poem gets smaller ones on a phone, and its wall is as wide as the text. */
const STONE: PoemMeasure = { long: 17.5, high: 11.5 };
const PHONE: PoemMeasure = { long: 14.4, high: 9.5, wide: 358 };
/** A wall and the words below it take at least this much room, and the longest one a little more. */
const LEAST = 258;
const BESIDE_MOON = 40;

const isPhone = ({ room }: Place) => room < 600;

/** One line from side to side for every row of walls. */
const grounds = (place: Place) => {
  const past = isPhone(place) ? 14 : Math.min(76, place.room * 0.05);
  return { lines: groundsIn(place).map(({ y }) => [-past, y, place.width + past, y]) };
};

interface WallProps {
  poem: PoemCard;
  /** Whether the moon stands behind it. */
  moon: boolean;
  /** On a phone, whether an aloe stands beside it when there is room. */
  aloe: boolean;
  seed: number;
  /** Its place where two walls stand side by side. */
  order: number;
}

function Wall({ poem: { slug, title, date, lengths, opening }, moon, aloe, seed, order }: WallProps) {
  const big = { measure: STONE, ...layPoem(lengths, STONE) };
  const small = big.width > 358 ? { measure: PHONE, ...layPoem(lengths, PHONE) } : big;
  /** The wall as it is on this screen, and how much bigger or smaller than it was planned. */
  const own = (place: Place) => {
    const wall = isPhone(place) ? small : big;
    return { ...wall, k: place.width / wall.width };
  };

  const stones = (place: Place) => {
    const { measure, k } = own(place);
    const { long, high, wide } = measure;
    return { lengths: [...lengths], long: long * k, high: high * k, wide: wide && wide * k };
  };
  const night = (place: Place) => {
    const { width, height } = place;
    const { k } = own(place);
    const lean = width * 0.0909;
    return isPhone(place)
      ? {
          x: 284 * k,
          y: -40,
          radius: 34,
          width: 240,
          height: 176,
          before: [-90, 0, width + 90, 0, width + 90, height, -90, height],
        }
      : {
          x: width + 66 * k,
          y: 14 * k,
          radius: 40 * k,
          width: 330 * k,
          height: 250 * k,
          before: [0, height, lean, 0, width - lean, 0, width, height],
        };
  };
  const plants = (place: Place) => {
    const { width, height } = place;
    const { k } = own(place);
    if (isPhone(place)) {
      const room = aloe && width < 250 && place.room > 379;
      return room ? { plants: [{ x: 310, y: height, high: 92, turn: 0.3 }] } : null;
    }
    if (!moon) return null;
    return {
      plants: [
        { x: width + 62 * k, y: height, high: 112 * k, turn: 0.3, ink: 0.9 },
        { x: width + 27 * k, y: height, high: 76 * k, turn: -0.4, ink: 0.9 },
      ],
    };
  };
  const pieces: (Piece | false)[] = [
    moon && { part: "night", options: night, from: 0.5, lasts: 1.6 },
    { part: "poemWall", options: stones, lasts: moon ? 2 : 1.2, seed },
    (moon || aloe) && { part: "aloes", options: plants, wait: 0.6, lasts: 0.8, seed },
  ];

  const size = {
    "--w": big.width,
    "--h": big.height,
    "--small-w": small.width,
    "--small-h": small.height,
    "--room": Math.max(LEAST, big.width + (moon ? BESIDE_MOON : 0)),
    "--order": order,
  } as CSSProperties;
  return (
    <li
      className={`relative sm:w-[calc(var(--room)*var(--k))] sm:max-xl:order-[--order] ${moon ? "max-sm:pt-[90px] sm:pt-9" : ""}`}
      style={size}
    >
      <Art
        ground
        className="w-[min(100%,calc(var(--small-w)*1px))] [aspect-ratio:var(--small-w)/var(--small-h)] sm:w-[calc(var(--w)*var(--k))] sm:[aspect-ratio:var(--w)/var(--h)]"
        pieces={pieces}
      />
      <h2 className="mt-[18px] text-[20px] font-bold leading-[1.3] sm:mt-6 sm:max-w-[292px]">
        <Link to="/thoughts/$slug" params={{ slug }} className="opens whole ring-focus">
          {title}
        </Link>
      </h2>
      <p className="mt-1 text-[15px] text-soft">
        {shortDate(date)}, {lengths.length} lines
      </p>
      <p className="mt-1.5 text-[16px] leading-[1.42] sm:max-w-[292px]">
        {opening.map((line, i) => (
          <span key={i} className="block">
            {line}
          </span>
        ))}
      </p>
    </li>
  );
}

/** Two aloes at the end of the last row, where it leaves enough room. */
const last = ({ width, height }: Place) =>
  width < 130
    ? null
    : {
        plants: [
          { x: width - 68, y: height, high: 118, turn: -0.3, ink: 0.9 },
          { x: width - 20, y: height, high: 82, turn: 0.4, ink: 0.9 },
        ],
      };

export function PoemWalls({ poems }: { poems: readonly PoemCard[] }) {
  const list = useRef<HTMLUListElement>(null);
  const longest = Math.max(...poems.map(({ lengths }) => lengths.length));
  const moonAt = poems.findIndex(({ lengths }) => lengths.length === longest);
  /** The longest wall takes a whole row. When the one before it is only half full, the next poem goes there. */
  const orderOf = (i: number) => (i === moonAt && moonAt % 2 ? 2 * i + 3 : 2 * i);
  return (
    <ul
      ref={list}
      className="mt-9 space-y-12 pb-2 sm:mt-[72px] sm:flex sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-[34px] sm:gap-y-[88px] sm:space-y-0 sm:[--k:min(1px,calc((100vw-2*var(--edge))/560))] xl:[--k:var(--u)]"
    >
      <Attach to={list} pieces={[{ part: "leads", options: grounds, lasts: 0.8 }]} />
      {poems.map((poem, i) => (
        <Wall
          key={poem.slug}
          poem={poem}
          moon={poem.lengths.length === longest}
          aloe={i % 3 === 1}
          seed={poem.lengths.length}
          order={orderOf(i)}
        />
      ))}
      <li aria-hidden="true" className="order-last hidden min-w-0 flex-1 basis-0 sm:block">
        <Art className="h-[120px]" pieces={[{ part: "aloes", options: last, wait: 0.6, lasts: 0.8, seed: 31 }]} />
        {/* As high as a title, so that both stand on the same ground */}
        <p className="mt-6 text-[20px] leading-[1.3]">&nbsp;</p>
      </li>
    </ul>
  );
}
