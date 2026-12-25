//
//  iamngoni.dev
//  JobsPlan.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The jobs as the ground plan of the Great Enclosure, in a square of its own. Whatever is written on
 * it is placed in shares of that square, so it stays in its place at every size. The walls answer to
 * the pointer; the names of the jobs, which every page has beside them, do the same for the keyboard.
 */
import { useMemo, useRef, type MouseEvent, type ReactNode } from "react";
import { planOf } from "~/lib/jobs";
import { monthAngle, planPoint, planTower, wallAt, type PlanShape } from "~/pencil/enclosure";
import type { Place } from "~/pencil/stage";
import { Art } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";

/** The square is this much wider than the enclosure's radius. */
const ROOM = 2.4;
const shapeIn = (width: number, months: number): PlanShape => ({
  x: width / 2,
  y: width / 2,
  size: width / ROOM,
  months,
});
const share = ([x, y]: readonly [number, number]) => ({ left: `${x * 100}%`, top: `${y * 100}%` });

interface PlanProps {
  today: string;
  /** Which job is drawn in blue. */
  picked?: number;
  /** Seconds until the first blue wall is drawn over the plan. */
  from?: number;
  /** How long the stones are, more for a small plan. */
  stone?: number;
  /** What the guide lines keep clear of. */
  words?: string;
  className?: string;
  label: string;
  /** Tells which wall the pointer is on, and which one was pressed. */
  onPoint: (job: number | undefined) => void;
  onPress: (job: number, touch: boolean) => void;
  children?: ReactNode;
}

export function JobsPlan(props: PlanProps) {
  const { today, picked, from = 1.6, stone = 1, words, className = "", label, onPoint, onPress, children } = props;
  const square = useRef<HTMLDivElement>(null);
  /** Not every browser says with a click that it was a finger. */
  const touched = useRef(false);
  const { months, walls, years } = useMemo(() => planOf(today), [today]);
  const unit = shapeIn(1, months);
  const tower = planTower(unit);
  const options = ({ element, width, boxOf }: Place) => ({
    shape: shapeIn(width, months),
    walls,
    years: years.map(({ month }) => month),
    stone,
    words: words ? [...(element.parentElement?.querySelectorAll(words) ?? [])].map((word) => boxOf(word)) : [],
  });

  /** The wall under the pointer. Names have their own answer. */
  const under = ({ target, clientX, clientY }: MouseEvent) => {
    if (!square.current || (target as Element).closest("a")) return undefined;
    const box = square.current.getBoundingClientRect();
    const reach = touched.current ? 0.075 : undefined;
    const wall = wallAt(shapeIn(box.width, months), walls, clientX - box.left, clientY - box.top, reach);
    return wall < 0 ? undefined : wall;
  };

  return (
    <div
      ref={square}
      className={`relative aspect-square ${className}`}
      onPointerDown={({ pointerType }) => {
        touched.current = pointerType === "touch";
      }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || (event.target as Element).closest("a")) return;
        const wall = under(event);
        event.currentTarget.style.cursor = wall === undefined ? "" : "pointer";
        onPoint(wall);
      }}
      onPointerLeave={() => onPoint(undefined)}
      onClick={(event) => {
        const wall = under(event);
        if (wall !== undefined) onPress(wall, touched.current);
      }}
    >
      <Art
        className="absolute inset-0"
        label={label}
        pieces={[
          { part: "plan", options, lasts: 2.6 },
          picked !== undefined && {
            part: "wall",
            layer: "over",
            from,
            lasts: 0.45,
            options: ({ width }) => ({ shape: shapeIn(width, months), wall: walls[picked], stone }),
          },
        ]}
      />
      {years.map(({ year, month }) => (
        <span
          key={year}
          className="absolute -translate-x-1/2 -translate-y-1/2 text-[14px] text-soft"
          style={share(planPoint(unit, monthAngle(unit, month), 1.16))}
          aria-hidden="true"
        >
          {year}
        </span>
      ))}
      <span
        className="absolute -translate-y-1/2 pl-[calc(1.35*var(--gap))] text-[15.5px] font-bold [--gap:22px] lg:text-[17px] lg:[--gap:25px]"
        style={share([tower.x, tower.y])}
        aria-hidden="true"
      >
        Today
      </span>
      <Perch className="-ml-3" style={share([tower.x, tower.y])} />
      {children}
    </div>
  );
}
