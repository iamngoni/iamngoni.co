//
//  iamngoni.dev
//  Pointing.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Lets people point into a drawing with the mouse, with a finger, or with the arrow keys. It lies over
 * the drawing, finds out what is meant and says it on a small slip of paper. What is pointed at may
 * also open something. Whoever uses this draws the blue mark.
 */
import { Link } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent } from "react";
import { slipAt } from "~/lib/slip";
import type { Box } from "~/pencil/shape";

export interface Pointed {
  index: number;
  by: "mouse" | "touch" | "keys";
}

interface Size {
  width: number;
  height: number;
}

interface PointingProps {
  /** Names what the arrow keys go through. */
  label: string;
  /** The first and the last thing there is to point at. */
  range: readonly [number, number];
  /** What lies at a place of the drawing, if anything does. */
  at: (x: number, y: number, size: Size) => number | undefined;
  /** Where a thing lies. */
  placeOf: (index: number, size: Size) => Box;
  /** The slip goes along with the pointer. Otherwise it keeps beside the thing. */
  follows?: boolean;
  /** The two lines on the slip. */
  tell: (index: number) => readonly [string, string];
  /** Where a click leads. Nothing may be pointed at yet. */
  way?: (index?: number) => string | undefined;
  /** What a click does, as in "see it on GitHub". */
  does?: string;
  pointed?: Pointed;
  onPoint: (pointed?: Pointed) => void;
}

/** A link to a page of this site or to somewhere else. */
const Way = ({ href, ...rest }: ComponentProps<"a">) =>
  href?.startsWith("/") ? <Link to={href} {...rest} /> : <a href={href} {...rest} />;

/** What can be seen of the page, measured from a box, with a little space at its edges. */
const pageFrom = ({ left, top }: DOMRect): Box => [
  12 - left,
  8 - top,
  document.documentElement.clientWidth - 12 - left,
  innerHeight - 8 - top,
];

/** So far a finger moves sideways before it is meant to look along the drawing. */
const ALONG = 8;
/** A finger hides what is under it, so the slip keeps clear of it. An arrow points up and to the left. */
const FINGER = 24;
const ARROW = 55;

export function Pointing(props: PointingProps) {
  const { label, range, at, placeOf, follows = false, tell, way, does, pointed, onPoint } = props;
  const [first, last] = range;
  const area = useRef<HTMLAnchorElement>(null);
  const slip = useRef<HTMLDivElement>(null);
  /** Where the pointer is, and where a finger came down. */
  const here = useRef<[number, number]>([0, 0]);
  const down = useRef<{ x: number; y: number; along: boolean } | null>(null);
  const touched = useRef(false);
  /** Where the arrow keys were last. */
  const [kept, keep] = useState(last);
  const { index, by } = pointed ?? {};
  const now = by === "keys" && index !== undefined ? index : Math.min(last, Math.max(first, kept));

  /** Puts the slip where it belongs. */
  const lay = () => {
    if (!pointed || !area.current || !slip.current) return;
    const box = area.current.getBoundingClientRect();
    const [x, y] = here.current;
    let [x0, y0, x1, y1] = placeOf(pointed.index, box);
    if (follows && pointed.by !== "keys") [x0, y0, x1, y1] = [x, y - 12, x, y + 12];
    if (follows && pointed.by === "mouse") [x0, x1] = [x - 2 * ARROW, x];
    if (pointed.by === "touch") y0 = Math.min(y0, y - FINGER);
    const { offsetWidth, offsetHeight, style } = slip.current;
    const beside = !follows && document.documentElement.clientWidth >= 900;
    const [left, top] = slipAt([x0, y0, x1, y1], [offsetWidth, offsetHeight], pageFrom(box), beside);
    style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };
  useLayoutEffect(lay);

  const point = (event: MouseEvent, how: "mouse" | "touch") => {
    if (!area.current) return;
    const box = area.current.getBoundingClientRect();
    here.current = [event.clientX - box.left, event.clientY - box.top];
    const found = at(...here.current, box);
    if (found === undefined) {
      if (pointed) onPoint();
    } else if (found !== index || how !== by) {
      onPoint({ index: found, by: how });
    } else {
      lay();
    }
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return point(event, "mouse");
    const from = down.current;
    if (!from) return;
    const [dx, dy] = [Math.abs(event.clientX - from.x), Math.abs(event.clientY - from.y)];
    from.along ||= dx > ALONG && dx > dy;
    if (from.along) point(event, "touch");
  };

  // Escape puts the slip away, and so does a touch anywhere else
  useEffect(() => {
    if (!by) return;
    const away = (event: Event) => {
      const outside = !area.current?.contains(event.target as Node) && !slip.current?.contains(event.target as Node);
      if (event instanceof KeyboardEvent ? event.key === "Escape" : by === "touch" && outside) onPoint();
    };
    document.addEventListener("keydown", away);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", away);
      document.removeEventListener("pointerdown", away);
    };
  }, [by, onPoint]);

  const [title, text] = index === undefined ? [] : tell(index);
  const href = way?.(index);
  return (
    <>
      <Way
        ref={area}
        href={href}
        className="pointing"
        tabIndex={-1}
        aria-hidden="true"
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          touched.current = event.pointerType === "touch";
          down.current = { x: event.clientX, y: event.clientY, along: false };
        }}
        onPointerMove={move}
        onPointerLeave={() => by === "mouse" && onPoint()}
        onClick={(event) => {
          if (!touched.current) return;
          // A finger cannot point without pressing. So a touch only says what it is, and the slip has the link
          event.preventDefault();
          point(event, "touch");
        }}
      />
      <input
        type="range"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        min={first}
        max={last}
        value={now}
        aria-label={label}
        aria-valuetext={tell(now).join(": ")}
        onFocus={() => onPoint({ index: now, by: "keys" })}
        onChange={({ target }) => {
          keep(target.valueAsNumber);
          onPoint({ index: target.valueAsNumber, by: "keys" });
        }}
        onKeyDown={({ key }) => {
          if (key !== "Enter" || !href) return;
          touched.current = false;
          area.current?.click();
        }}
        onBlur={() => by === "keys" && onPoint()}
      />
      {pointed && (
        <div ref={slip} className={`slip left-0 top-0 ${by === "touch" ? "!pointer-events-auto" : ""}`}>
          <strong className="block text-[17px] leading-[1.35]">{title}</strong>
          <span className="block">{text}</span>
          {href && does && by === "touch" && (
            <Way href={href} className="link reach mt-1.5">
              {does[0].toUpperCase() + does.slice(1)}
            </Way>
          )}
          {href && does && by === "keys" && <span className="block text-soft">Press Enter to {does}</span>}
        </div>
      )}
    </>
  );
}
