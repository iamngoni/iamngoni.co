//
//  iamngoni.dev
//  YearWall.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * One of the two big drawings of the great wall. Every stone in it is a contribution, so whoever points
 * at one sees all stones of that day in blue and how many there are. A click opens the day on GitHub.
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import type { Year } from "~/lib/activity";
import { addDays, longDate } from "~/lib/dates";
import { github } from "~/lib/site";
import { dayInWords, dayOfStone, daysOf, laidBefore, nearest, newestOf, stonesOf, type Part } from "~/lib/wall";
import type { Fit, SceneName } from "~/pencil/makers/index";
import type { Piece, Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Pointing, type Pointed } from "../pencil/Pointing";

interface YearWallProps {
  year: Year;
  part: Part;
  /** Which drawing it is, and how it is made to fit. */
  scene: (place: Place) => SceneName & Fit;
  lasts: number;
  /** The wall is built while the page is scrolled, see Piece in stage.ts. */
  scroll?: Piece["scroll"];
  label: string;
  /** Its size and its place. */
  className: string;
  /** Whatever else belongs to the picture. */
  also?: readonly Piece[];
  /** The bird may sit on the stones of the last day. */
  perch?: boolean;
  children?: ReactNode;
}

export function YearWall({
  year: { start, counts },
  part,
  scene,
  lasts,
  scroll,
  label,
  className,
  also = [],
  perch,
  children,
}: YearWallProps) {
  const laid = useMemo(() => laidBefore(counts), [counts]);
  const [pointed, point] = useState<Pointed>();
  /** Where the stones lie. Nothing can be pointed at before they are drawn. */
  const marks = useRef(new Float32Array());
  const [last, setLast] = useState<readonly [number, number]>();

  const at = (x: number, y: number, { width }: { width: number }) => {
    const stone = nearest(marks.current, x, y, width < 900 ? 18 : 15);
    return stone < 0 || stone >= part.stones ? undefined : dayOfStone(laid, part.begins + stone);
  };
  /** The place of the stone in the middle of a day, or of the next one when nothing was done on it. */
  const placeOf = (day: number) => {
    const [from, to] = stonesOf(laid, day, part);
    const stone = Math.min(part.stones - 1, (from + to) >> 1);
    const [x = 0, y = 0] = marks.current.subarray(2 * stone);
    return [x - 8, y - 8, x + 8, y + 8] as const;
  };

  return (
    <div className={className}>
      <Art
        className="absolute inset-0"
        label={label}
        pieces={[
          {
            part: "scene",
            options: scene,
            from: 0.2,
            lasts,
            scroll,
            onMarks: (found) => {
              marks.current = found;
              if (perch) setLast(newestOf(found, part.stones));
            },
          },
          ...also,
          pointed && {
            part: "day",
            layer: "over",
            lasts: 0.3,
            options: (place) => {
              const [from, to] = stonesOf(laid, pointed.index, part);
              return { ...scene(place), from, to };
            },
          },
        ]}
      />
      {part.stones > 0 && (
        <Pointing
          label="The great wall, day by day"
          range={daysOf(laid, part)}
          follows
          at={at}
          placeOf={placeOf}
          tell={(day) => {
            const [from, to] = stonesOf(laid, day, part);
            return [longDate(addDays(start, day)), dayInWords(counts[day], to - from)];
          }}
          way={(day) => {
            if (day === undefined) return undefined;
            const date = addDays(start, day);
            return `${github}?tab=overview&from=${date}&to=${date}`;
          }}
          does="see it on GitHub"
          pointed={pointed}
          onPoint={point}
        />
      )}
      {/* Always there, so that the places after it keep their numbers, see app/bird */}
      {perch && <Perch kind="best" className={last ? "" : "hidden"} style={last && { left: last[0], top: last[1] - 4 }} />}
      {children}
    </div>
  );
}
