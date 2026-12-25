//
//  iamngoni.dev
//  WeekBand.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * A project's last 52 weeks as a band of chevrons, and the names of the months below it. Whoever points
 * at a tooth gets to know its week.
 */
import { useState, type CSSProperties } from "react";
import { amount, monthsOnBand, sum, weekInWords, weeksOf, weekStart } from "~/lib/activity";
import { weekFrom } from "~/lib/dates";
import { toothHeight, WEEK } from "~/pencil/measure";
import type { Piece, Place } from "~/pencil/stage";
import { Art } from "./Drawing";
import { Pointing, type Pointed } from "./Pointing";

interface BandProps {
  project: string;
  name: string;
  /** Its size and its place. */
  className: string;
  style?: CSSProperties;
  from?: number;
  lasts?: number;
  /** Where on the window it is drawn when it is drawn by scrolling. */
  scroll?: Piece["scroll"];
  seed?: number;
  /** How much higher than usual the teeth are, on a wide screen and on a phone. */
  high?: readonly [number, number];
  /** What a click on a week opens, and what that does, as in "open Kanso". */
  way?: (week?: number) => string | undefined;
  does?: string;
}

export function WeekBand(props: BandProps) {
  const { project, name, className, style, from, lasts = 1.1, scroll, seed = 66, high = [1, 1], way, does } = props;
  const [pointed, point] = useState<Pointed>();
  const weeks = weeksOf(project);
  if (!weeks) return null;

  /** How much larger the pattern gets on this band, along it and up. */
  const sizeOf = (width: number, room: number) => {
    const scale = width / (weeks.length * WEEK);
    return { scale, up: Math.max(0.62, Math.min(1, scale ** 0.54)) * high[room < 900 ? 1 : 0] };
  };
  const band = ({ width, height, room }: Place) => {
    const { scale, up } = sizeOf(width, room);
    const thin = scale < 1 ? Math.max(0.6, scale ** 0.58) : Math.min(1.25, 1 + 0.16 * (scale - 1));
    return { weeks, ground: height, high: up, thin };
  };
  const tooth = (week: number, width: number, ground: number, room: number) => ({
    x: (week * width) / weeks.length,
    width: width / weeks.length,
    high: toothHeight(weeks[week]) * sizeOf(width, room).up,
    ground,
  });

  return (
    <div data-band className={`relative ${className}`} style={style}>
      <Art
        className="absolute inset-0"
        label={`${name}: ${amount(sum(weeks))} commits in the last 52 weeks, at most ${amount(Math.max(...weeks))} in one.`}
        pieces={[
          { part: "chevrons", options: band, from, lasts, scroll, seed },
          pointed && {
            part: "week",
            layer: "over",
            lasts: 0.22,
            options: ({ width, height, room }) => tooth(pointed.index, width, height, room),
          },
        ]}
      />
      <Pointing
        label={`${name}, week by week`}
        range={[0, weeks.length - 1]}
        at={(x, _y, { width }) => Math.min(weeks.length - 1, Math.max(0, Math.floor((x / width) * weeks.length)))}
        placeOf={(week, { width, height }) => {
          const own = tooth(week, width, height, document.documentElement.clientWidth);
          return [own.x, height - own.high, own.x + own.width, height];
        }}
        tell={(week) => [weekFrom(weekStart(week)), weekInWords(weeks[week], name)]}
        way={way}
        does={does}
        pointed={pointed}
        onPoint={point}
      />
    </div>
  );
}

const MONTHS = monthsOnBand();

/** On a phone only every third month has its name. */
export function Months({ className = "" }: { className?: string }) {
  const ticks = ({ width, room }: Place) => ({
    lines: MONTHS.filter((_, i) => room >= 900 || i % 3 === 0).map(({ share }) => [
      share * width,
      13,
      share * width,
      24,
    ]),
  });
  return (
    <div className={`relative h-[46px] text-[14px] text-soft ${className}`} aria-hidden="true">
      <Art className="absolute inset-0" pieces={[{ part: "leads", options: ticks, from: 0.6, lasts: 0.4 }]} />
      {MONTHS.map(({ name, share }, i) => (
        <span
          key={name}
          className={`absolute top-[21px] pl-1 ${i % 3 ? "hidden lg:block" : ""}`}
          style={{ left: `${share * 100}%` }}
        >
          {name}
        </span>
      ))}
    </div>
  );
}
