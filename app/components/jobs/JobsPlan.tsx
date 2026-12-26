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
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { planOf } from "~/lib/jobs";
import { monthAngle, planPoint, planTower, wallAt, type PlanShape } from "~/pencil/enclosure";
import type { Rising } from "~/pencil/rising";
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
  /** Which job is drawn in blue, or which ones. */
  picked?: number | readonly number[];
  /** Seconds until the first blue wall is drawn over the plan. */
  from?: number;
  /** How long the stones are, more for a small plan. */
  stone?: number;
  /** What the guide lines keep clear of. */
  words?: string;
  className?: string;
  /** Its walls rise from the ground while the page is scrolled, and then we look down on them. */
  rises?: boolean;
  label: string;
  /** Tells which wall the pointer is on, and which one was pressed. */
  onPoint: (job: number | undefined) => void;
  onPress: (job: number, touch: boolean) => void;
  children?: ReactNode;
}

export function JobsPlan(props: PlanProps) {
  const { today, picked, from = 1.6, stone = 1, words, className = "", rises, label, onPoint, onPress, children } = props;
  const square = useRef<HTMLDivElement>(null);
  /** Not every browser says with a click that it was a finger. */
  const touched = useRef(false);
  const { months, walls, years } = useMemo(() => planOf(today), [today]);
  const [flat, setFlat] = useState(!rises);
  const chosen = picked === undefined ? [] : typeof picked === "number" ? [picked] : picked;
  const canvas = useRef<HTMLCanvasElement>(null);
  const unit = shapeIn(1, months);
  const tower = planTower(unit);
  const styleOf = (at: HTMLElement, boxOf: Place["boxOf"]) => ({
    years: years.map(({ month }) => month),
    stone,
    words: words ? [...at.querySelectorAll(words)].map((word) => boxOf(word)) : [],
  });
  const options = ({ element, width, boxOf }: Place) => ({
    shape: shapeIn(width, months),
    walls,
    ...styleOf(element.parentElement!, boxOf),
  });

  useEffect(() => {
    const [at, on] = [square.current, canvas.current];
    if (!at || !on) return;
    const { width, left, top } = at.getBoundingClientRect();
    const boxOf: Place["boxOf"] = (other) => {
      const box = other.getBoundingClientRect();
      return [box.left - left, box.top - top, box.right - left, box.bottom - top];
    };
    const lie = () => setFlat(true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lie();
      return;
    }
    at.setAttribute("data-rising", "");
    let rising: Rising | undefined;
    let gone = false;
    const plan = { shape: shapeIn(width, months), walls, style: styleOf(at, boxOf), seed: 1 };
    void import("~/pencil/rising").then(({ Rising }) => {
      if (!gone && !on.hasAttribute("data-gone")) rising = new Rising(at, on, plan, lie);
    }, lie);
    // With another width everything stands somewhere else: then it is only the plan
    const watch = new ResizeObserver(() => {
      if (Math.abs(at.clientWidth - width) > 1) lie();
    });
    watch.observe(at);
    const faded = () => rising?.stop();
    on.addEventListener("transitionend", faded);
    return () => {
      gone = true;
      watch.disconnect();
      on.removeEventListener("transitionend", faded);
      rising?.stop();
    };
    // It rises once: whatever changes later belongs to the plan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The wall under the pointer. Names have their own answer. */
  const under = ({ target, clientX, clientY }: MouseEvent) => {
    if (!flat || !square.current || (target as Element).closest("a")) return undefined;
    const box = square.current.getBoundingClientRect();
    const reach = touched.current ? 0.075 : undefined;
    const wall = wallAt(shapeIn(box.width, months), walls, clientX - box.left, clientY - box.top, reach);
    return wall < 0 ? undefined : wall;
  };

  return (
    <div
      ref={square}
      className={`plan relative aspect-square ${className}`}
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
      // Whoever comes with the keyboard does not scroll: for them the walls are the plan at once
      onFocus={() => setFlat(true)}
      onClick={(event) => {
        const wall = under(event);
        if (wall !== undefined) onPress(wall, touched.current);
      }}
    >
      <Art
        className="absolute inset-0"
        label={label}
        pieces={[
          flat && {
            part: "plan",
            options,
            lasts: rises ? 0.01 : 2.6,
            onDone: () => {
              square.current?.removeAttribute("data-rising");
              canvas.current?.setAttribute("data-gone", "");
            },
          },
          ...walls.map(
            (_, i) =>
              flat &&
              chosen[i] !== undefined &&
              ({
                part: "wall",
                layer: "over",
                from: rises ? 0.3 : from,
                lasts: 0.45,
                options: ({ width }: Place) => ({ shape: shapeIn(width, months), wall: walls[chosen[i]], stone }),
              } as const),
          ),
        ]}
      />
      {rises && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          width={0}
          height={0}
          className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300 data-[gone]:opacity-0"
        />
      )}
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
      {/* Always there, so that the places after it keep their numbers, see app/bird */}
      <Perch className={flat ? "-ml-3 lg:-ml-6" : "hidden"} style={share([tower.x, tower.y])} />
      {children}
    </div>
  );
}
