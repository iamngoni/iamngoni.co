//
//  iamngoni.dev
//  Rocks.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The balancing rocks at Epworth with a product on each. They fall on the pile one by one while the page is scrolled,
 * wobble when somebody touches them, and lead to the product when they are pressed.
 */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { rowsOfProducts } from "~/lib/products";
import { carries, GROUND, HEIGHT, Pile, rocks, TOP, wantedAt, WIDTH, type Rock } from "~/lib/rocks";
import { goTo } from "~/lib/scroll";
import { useWidth } from "~/lib/through";
import type { Place } from "~/pencil/stage";
import big from "~/pencil/zimbabwe/rocks.json?url";
import small from "~/pencil/zimbabwe/rocks-small.json?url";
import { Cutout } from "../pencil/Cutout";
import { Art } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";

const NAMES = new Map(rowsOfProducts.flat().map(({ project }) => [project.id, project.title]));
/** The three biggest ones have room for bigger names. */
const BIG = 3;
const LAST = rocks.length - 1;
/** After a finger has touched a rock it wobbles for so long before the page goes on. */
const LINGER = 420;
/** Below this size there is a drawing with fewer strokes. */
const SMALL = 0.62;

const unit = (n: number) => `calc(${n} * var(--rock))`;
const fileFor = (scale: number) => (scale < SMALL ? small : big);
const thinFor = (scale: number) => (scale < SMALL ? 0.72 : undefined);

const fit = ({ width }: Place) => {
  const scale = width / WIDTH;
  return { file: fileFor(scale), sheet: "back", scale, thin: thinFor(scale), x: 0, y: 0 };
};

export function Rocks({ className = "" }: { className?: string }) {
  const scene = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const perch = useRef<HTMLElement>(null);
  const wake = useRef<() => void>(() => {});
  const [pile] = useState(() => new Pile());
  const scale = useWidth(scene) / WIDTH;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    let all = false;
    const at = scene.current!;
    const heading = at.closest("section")?.querySelector("h2") ?? at;
    const wanted = () => {
      const { top, width } = at.getBoundingClientRect();
      const down = top + (GROUND * width) / WIDTH;
      return all ? rocks.length : wantedAt(down, innerHeight, down - heading.getBoundingClientRect().top);
    };
    const show = () => {
      const k = at.clientWidth / WIDTH;
      pile.places.forEach(({ x, y, turn, seen }, i) => {
        const { style } = items.current[i]!;
        const [dx, dy] = [(x - rocks[i].x) * k, (y - rocks[i].y) * k];
        style.transform = dx || dy || turn ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${turn.toFixed(3)}deg)` : "";
        style.opacity = seen < 1 ? seen.toFixed(2) : "";
      });
      // Nothing can sit on a rock that is not there
      perch.current!.hidden = pile.laid < rocks.length;
    };
    const look = (now: number) => {
      frame = 0;
      pile.go(Math.min(0.034, Math.max(0.001, (now - last) / 1000)), wanted());
      last = now;
      show();
      if (!pile.rests || pile.laid !== wanted()) frame = requestAnimationFrame(look);
    };
    wake.current = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(look);
    };
    const soon = () => wake.current();
    // Whoever comes by the keyboard finds every one of them
    const found = () => {
      all = true;
      soon();
    };
    pile.lay(wanted());
    show();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    at.addEventListener("focusin", found);
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      removeEventListener("scroll", soon);
      removeEventListener("resize", soon);
      at.removeEventListener("focusin", found);
    };
  }, [pile]);

  const touch = (i: number, side: number) => {
    pile.touch(i, side);
    wake.current();
    // The bird does not stay on a rock that moves
    if (i === LAST || carries(i, LAST)) perch.current?.dispatchEvent(new CustomEvent("startle", { bubbles: true, detail: side }));
  };

  return (
    <div className={`relative overflow-x-clip print:hidden ${className}`}>
      <div ref={scene} className="relative left-1/2 ml-[calc(-791*var(--rock))] w-[calc(1200*var(--rock))] lg:ml-[calc(-600*var(--rock))]">
        <Art
          className="h-[calc(906*var(--rock))]"
          label="A pencil drawing of the Balancing Rocks at Epworth: boulders that lie on top of each other, with one of the nine products on each."
          pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 1.6, scroll: [0.9, 0.3] }]}
        />
        <ul aria-label="The nine products" className="pointer-events-none absolute inset-0">
          {rocks.map((rock, i) => (
            <li key={rock.id} ref={(it) => void (items.current[i] = it)} className="absolute h-0 w-0" style={{ left: unit(rock.x), top: unit(rock.y) }}>
              <Cutout file={fileFor(scale)} sheet={rock.id} scale={scale} thin={thinFor(scale)} />
              <Way rock={rock} big={i < BIG} touch={(side) => touch(i, side)} />
              {i === LAST && <Perch ref={perch} style={{ left: unit(TOP[0]), top: unit(TOP[1]) }} />}
            </li>
          ))}
        </ul>
        <Cutout file={fileFor(scale)} sheet="front" scale={scale} thin={thinFor(scale)} className="pointer-events-none left-0 top-0" />
      </div>
    </div>
  );
}

/** The name on a rock. The whole rock can be pressed, exactly up to its outline. */
function Way({ rock: { id, words, lean, shape }, big: large, touch }: { rock: Rock; big: boolean; touch: (side: number) => void }) {
  const [xs, ys] = [0, 1].map((n) => shape.filter((_, i) => i % 2 === n));
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const finger = useRef(false);

  // It gives way to the side it is pushed to
  const pushed = (event: PointerEvent<HTMLElement>) => {
    const { left: x, width: wide } = event.currentTarget.querySelector("path")!.getBoundingClientRect();
    touch(event.clientX < x + wide / 2 ? 1 : -1);
  };
  const go = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setTimeout(() => goTo(`product-${id}`), finger.current ? LINGER : 0);
  };

  return (
    <a
      href={`#product-${id}`}
      className="boulder absolute left-0 top-0 [outline:none]"
      onPointerEnter={(event) => event.pointerType === "mouse" && pushed(event)}
      onPointerDown={(event) => {
        finger.current = event.pointerType !== "mouse";
        if (finger.current) pushed(event);
      }}
      onKeyDown={() => (finger.current = false)}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && touch(1)}
      onClick={go}
    >
      <svg
        aria-hidden="true"
        viewBox={`${left} ${top} ${width} ${height}`}
        className="absolute max-w-none"
        style={{ left: unit(left), top: unit(top), width: unit(width), height: unit(height) }}
      >
        <path d={`M${shape.join(" ")}Z`} fill="none" pointerEvents="all" />
      </svg>
      <span
        className="absolute w-max -translate-x-1/2 -translate-y-1/2 rotate-[--lean] whitespace-nowrap text-center font-semibold leading-[1.1]"
        style={{ left: unit(words[0]), top: unit(words[1]), "--lean": `${lean}deg` } as CSSProperties}
      >
        <span
          className={`opens relative ${large ? "text-[max(18px,calc(29*var(--rock)))]" : "text-[max(min(14.5px,3.9vw),calc(23*var(--rock)))]"}`}
        >
          {NAMES.get(id)}
        </span>
      </span>
    </a>
  );
}
