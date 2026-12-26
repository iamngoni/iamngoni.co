//
//  iamngoni.dev
//  Paintings.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The head of the build log: hunters, zebras, kudus and giraffes on a wall of granite, in the manner of the San
 * paintings in the Matobo hills. Somebody paints them when the page opens, and they run while it is scrolled.
 */
import { useEffect, useRef } from "react";
import { aboutOf, allDrawings, drawingsOf, NARROW, poseOf, WIDE, type Runner } from "~/lib/runners";
import { gone, useThrough, useWidth } from "~/lib/through";
import { clamp } from "~/pencil/field";
import { ratioNow, theStage, type Picture, type Place } from "~/pencil/stage";
import big from "~/pencil/zimbabwe/paintings.json?url";
import small from "~/pencil/zimbabwe/paintings-small.json?url";
import { Art, Drawing } from "../pencil/Drawing";

const friezeFor = (width: number) => (width < 600 ? { ...NARROW, file: small } : { ...WIDE, file: big });
/** The biggest of them, so that nobody is drawn too coarsely. */
const LARGEST = 1.06;
/** Where they are on a page on which nothing may move. */
const REST = 0.05;
/** They are painted one after the other, each from its tail to its nose, in seconds. */
const NEXT = 0.13;
const TAKES = 0.45;
/** How far a figure reaches to its left and to its right. */
const REACH = [-105, 135] as const;

const fit = ({ width }: Place) => {
  const { file, width: units } = friezeFor(width);
  return { file, sheet: "rock", scale: width / units, x: 0, y: 0 };
};

/** All drawings of the runners, as big as they are needed. */
async function cast(width: number): Promise<Map<string, Picture>> {
  const frieze = friezeFor(width);
  const scale = (width / frieze.width) * LARGEST;
  const ready = new Map<string, Picture>();
  await Promise.all(
    allDrawings(frieze).map(async (sheet) => {
      const options = { file: frieze.file, sheet, scale, x: 0, y: 0 };
      const picture = await theStage().picture({ part: "drawn", width: 0, height: 0, seed: 1, options }, true);
      if (picture) ready.set(sheet, picture);
    }),
  );
  return ready;
}

export function Paintings({ className = "" }: { className?: string }) {
  const band = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const share = useRef(0);
  const paint = useRef<() => void>(undefined);
  const width = useWidth(band);

  useThrough(
    band,
    gone,
    (now) => {
      share.current = now;
      paint.current?.();
    },
    REST,
  );

  useEffect(() => {
    const paper = canvas.current;
    if (!paper || !width) return;
    const frieze = friezeFor(width);
    const unit = width / frieze.width;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ended = false;
    let frame = 0;

    void cast(width).then((pictures) => {
      if (ended || !pictures.size) return;
      const ratio = ratioNow();
      paper.width = Math.round(width * ratio);
      paper.height = Math.round(frieze.height * unit * ratio);
      const pen = paper.getContext("2d");
      if (!pen) return;
      const began = paint.current || calm || theStage().hurry ? -Infinity : performance.now();
      const turns = [...frieze.runners].sort((a, b) => a.x - b.x).filter(({ x }) => x > 0);

      const lay = (sheet: string) => {
        const it = pictures.get(sheet);
        if (it) pen.drawImage(it.canvas, it.x, it.y, it.width, it.height);
      };
      const draw = (runner: Runner, seconds: number) => {
        const painted = clamp((seconds - NEXT * turns.indexOf(runner)) / TAKES);
        const { x, legs, up, turn } = poseOf(runner, share.current);
        const [below, body] = drawingsOf(runner, legs);
        const k = (runner.size * ratio) / LARGEST;
        const [ax, ay] = aboutOf(runner.kind).map((v) => v * unit * LARGEST);
        if (painted <= 0 || x + REACH[1] < 0 || x + REACH[0] > frieze.width) return;
        pen.save();
        pen.setTransform(k, 0, 0, k, x * unit * ratio, runner.y * unit * ratio);
        if (painted < 1) {
          const [left, right] = REACH.map((v) => v * unit * LARGEST);
          pen.beginPath();
          pen.rect(left, -paper.height, (right - left) * painted, 2 * paper.height);
          pen.clip();
        }
        lay(below);
        pen.translate(ax, ay - up * unit * LARGEST);
        pen.rotate((turn * Math.PI) / 180);
        pen.translate(-ax, -ay);
        lay(body);
        pen.restore();
      };
      const show = () => {
        const seconds = (performance.now() - began) / 1000;
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.clearRect(0, 0, paper.width, paper.height);
        for (const runner of frieze.runners) draw(runner, seconds);
        return seconds < NEXT * turns.length + TAKES;
      };
      const go = () => {
        if (show() && !ended) frame = requestAnimationFrame(go);
      };
      paint.current = () => void show();
      go();
    });
    return () => {
      ended = true;
      cancelAnimationFrame(frame);
    };
  }, [width]);

  return (
    <Drawing
      as="div"
      className={`pointer-events-none overflow-x-clip [--cave:calc(100vw/620)] sm:[--cave:calc(100vw/1440)] ${className}`}
      bleed={{ top: 24 }}
    >
      <div ref={band}>
        <Art
          className="relative h-[calc(372*var(--cave))] sm:h-[calc(440*var(--cave))]"
          label="Rock paintings in pencil: hunters with bows run after zebras and kudus under an overhang of granite, and two giraffes walk ahead of them."
          pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 1.5 }]}
        >
          <canvas ref={canvas} aria-hidden="true" width={0} height={0} className="absolute left-0 top-0 h-full w-full" />
        </Art>
      </div>
      <p className="mt-1 px-edge text-[15px] text-soft lg:text-right">After the San paintings in the Matobo hills.</p>
    </Drawing>
  );
}
