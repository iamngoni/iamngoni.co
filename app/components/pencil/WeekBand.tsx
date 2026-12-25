//
//  iamngoni.dev
//  WeekBand.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** A project's last 52 weeks as a band of chevrons, and the names of the months below it. */
import { amount, monthsOnBand, sum, weeksOf } from "~/lib/activity";
import type { Place } from "~/pencil/stage";
import { WEEK } from "~/pencil/makers/chevrons";
import { Art } from "./Drawing";

interface BandProps {
  project: string;
  name: string;
  className: string;
  from?: number;
  lasts?: number;
  seed?: number;
  /** How much higher than usual the teeth are, on a wide screen and on a phone. */
  high?: readonly [number, number];
}

export function WeekBand({ project, name, className, from, lasts = 1.1, seed = 66, high = [1, 1] }: BandProps) {
  const weeks = weeksOf(project);
  if (!weeks) return null;
  const options = ({ width, height, room }: Place) => {
    const scale = width / (weeks.length * WEEK);
    const [wide, small] = high;
    return {
      weeks,
      ground: height,
      high: Math.max(0.62, Math.min(1, scale ** 0.54)) * (room < 900 ? small : wide),
      thin: scale < 1 ? Math.max(0.6, scale ** 0.58) : Math.min(1.25, 1 + 0.16 * (scale - 1)),
    };
  };
  return (
    <Art
      className={className}
      label={`${name}: ${amount(sum(weeks))} commits in the last 52 weeks, at most ${amount(Math.max(...weeks))} in one.`}
      pieces={[{ part: "chevrons", options, from, lasts, seed }]}
    />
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
