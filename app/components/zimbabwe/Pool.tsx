//
//  iamngoni.dev
//  Pool.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The head of the poems: the Sleeping Pool of the Chinhoyi Caves, the one place on the site where blue is a colour.
 * Whoever touches the water leaves rings on it. The first drop falls by itself when the drawing is finished.
 */
import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { FLAT, GONE, ringsAfter } from "~/lib/rings";
import { Random } from "~/pencil/random";
import { holds, outline } from "~/pencil/shape";
import { ratioNow, type Place } from "~/pencil/stage";
import places from "~/pencil/zimbabwe/pool-places.json";
import big from "~/pencil/zimbabwe/pool.json?url";
import small from "~/pencil/zimbabwe/pool-small.json?url";
import { Art, Drawing } from "../pencil/Drawing";

const poolFor = (width: number) => (width < 600 ? { ...places.narrow, file: small } : { ...places.wide, file: big });

const fit = ({ width }: Place) => {
  const { file, size } = poolFor(width);
  return { file, sheet: "pool", scale: width / size[0], x: 0, y: 0 };
};

interface Drop {
  x: number;
  y: number;
  at: number;
  /** How hard it fell. */
  force: number;
}

/** A mouse that moves over the water touches it every so many units. */
const TRAIL = 120;
const LIGHT = "#f8f8f6";
const DARK = "#1b6bb0";

/** One ring in two or three pulls of a rubber, each with a blue line below it. */
function ring(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, left: number, seed: number): void {
  const random = new Random(seed);
  const pulls = 3;
  const start = random.uniform(0, 6.28);
  for (let i = 0; i < pulls; i++) {
    const from = start + ((i + random.uniform(0, 0.16)) * 6.28) / pulls;
    const to = start + ((i + random.uniform(0.78, 0.98)) * 6.28) / pulls;
    for (const [color, down, width, alpha] of [[DARK, 3, 2.6, 0.9], [LIGHT, 0, 4, 1]] as const) {
      pen.globalAlpha = alpha * Math.sqrt(left);
      pen.strokeStyle = color;
      pen.lineWidth = width * (0.45 + 0.55 * left);
      pen.beginPath();
      pen.ellipse(x, y + down, radius, radius * FLAT, 0, from, to);
      pen.stroke();
    }
  }
}

export function Pool({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drops = useRef<Drop[]>([]);
  const frame = useRef(0);
  const last = useRef<readonly [number, number] | null>(null);

  const show = useCallback(() => {
    frame.current = 0;
    const paper = canvas.current;
    const pen = paper?.getContext("2d");
    if (!paper || !pen) return;
    const wide = paper.clientWidth;
    const { size, water } = poolFor(wide);
    const ratio = Math.min(2, ratioNow());
    const [w, h] = [Math.round(wide * ratio), Math.round(paper.clientHeight * ratio)];
    if (paper.width !== w || paper.height !== h) [paper.width, paper.height] = [w, h];
    const now = performance.now() / 1000;
    drops.current = drops.current.filter(({ at }) => now - at < GONE);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, w, h);
    const k = w / size[0];
    pen.setTransform(k, 0, 0, k, 0, 0);
    pen.lineCap = "round";
    pen.save();
    pen.beginPath();
    for (let i = 0; i < water.length; i += 2) pen.lineTo(water[i], water[i + 1]);
    pen.clip();
    for (const { x, y, at, force } of drops.current) {
      ringsAfter(now - at).forEach(({ radius, left }, i) => ring(pen, x, y, radius * force, left * force, Math.round(at * 1000) + i));
    }
    pen.restore();
    if (drops.current.length) frame.current = requestAnimationFrame(show);
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const fall = useCallback(
    (x: number, y: number, force: number) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      drops.current = [...drops.current.slice(-9), { x, y, at: performance.now() / 1000, force }];
      frame.current ||= requestAnimationFrame(show);
    },
    [show],
  );

  /** The point of the drawing below the pointer, if that is water. */
  const waterAt = ({ clientX, clientY, currentTarget }: MouseEvent<HTMLElement>) => {
    const { left, top, width } = currentTarget.getBoundingClientRect();
    const { size, water } = poolFor(width);
    const k = size[0] / width;
    const [x, y] = [(clientX - left) * k, (clientY - top) * k];
    return holds(outline(water), x, y) ? ([x, y] as const) : null;
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    const at = waterAt(event);
    if (at) fall(...at, 1);
  };
  const trail = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const at = waterAt(event);
    if (at && last.current && Math.hypot(at[0] - last.current[0], (at[1] - last.current[1]) / FLAT) < TRAIL) return;
    last.current = at;
    if (at) fall(...at, 0.6);
  };
  /** The first drop, when everything is drawn. */
  const first = () => {
    const wide = canvas.current?.clientWidth;
    if (wide) fall(poolFor(wide).drop[0], poolFor(wide).drop[1], 1);
  };

  return (
    <Drawing
      as="div"
      className={`overflow-x-clip [--cave:calc(100vw/620)] sm:[--cave:calc(100vw/1440)] ${className}`}
      bleed={{ top: 16, bottom: 16 }}
    >
      <Art
        className="relative h-[calc(424*var(--cave))] sm:h-[calc(452*var(--cave))]"
        label="A pencil drawing out of a dark cave onto a pool of deep blue water, with sunlight on the rock behind it."
        pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 2.6, onDone: first }]}
      >
        <canvas ref={canvas} aria-hidden="true" width={0} height={0} className="absolute left-0 top-0 h-full w-full" onClick={press} onPointerMove={trail} />
      </Art>
      <p className="mt-1.5 px-edge text-[15px] text-soft lg:text-right">The Sleeping Pool in the Chinhoyi Caves. Touch the water.</p>
    </Drawing>
  );
}
