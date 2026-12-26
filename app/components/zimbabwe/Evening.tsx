//
//  iamngoni.dev
//  Evening.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The end of a poem: evening on Lake Kariba, where the trees of the old valley still stand in the water. When the
 * drawing is finished its birds leave one after the other, until one is left on a branch.
 */
import { useEffect, useRef } from "react";
import { BEATS, birdAt, flown } from "~/lib/flock";
import { ratioNow, theStage, type Picture, type Place } from "~/pencil/stage";
import places from "~/pencil/zimbabwe/evening-places.json";
import big from "~/pencil/zimbabwe/evening.json?url";
import small from "~/pencil/zimbabwe/evening-small.json?url";
import { Art, Drawing } from "../pencil/Drawing";

const lakeFor = (width: number) => (width < 600 ? { ...places.narrow, file: small } : { ...places.wide, file: big });

const fit = ({ width }: Place) => {
  const { file, size } = lakeFor(width);
  return { file, sheet: "lake", scale: width / size[0], x: 0, y: 0 };
};

export function Evening({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const gone = useRef(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Lets the birds go, once, when the lake is finished and somebody looks at it. */
  const leave = async () => {
    const paper = canvas.current;
    if (!paper || gone.current || theStage().hurry || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gone.current = true;
    const { top, bottom, width, height } = paper.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) return;
    const { file, size, seats } = lakeFor(width);
    const unit = width / size[0];
    const picture = (sheet: string) =>
      theStage().picture({ part: "drawn", width: 0, height: 0, seed: 1, options: { file, sheet, scale: unit, x: 0, y: 0 } }, true);
    const [sitting, ...flying] = await Promise.all([picture("sitting"), ...Array.from({ length: BEATS }, (_, i) => picture(`flying${i}`))]);
    const pen = paper.getContext("2d");
    if (!sitting || !pen || flying.some((it) => !it)) return;
    const ratio = ratioNow();
    paper.width = Math.round(width * ratio);
    paper.height = Math.round(height * ratio);
    const began = performance.now();
    const show = (now: number) => {
      const seconds = Math.max(0, now - began) / 1000;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, paper.width, paper.height);
      seats.forEach((seat, i) => {
        const { x, y, wings, face, size: big_, left } = birdAt(seat, i, seconds, size[0]);
        const { canvas: ink, ...box } = (wings === null ? sitting : flying[wings]) as Picture;
        pen.globalAlpha = left;
        pen.setTransform(ratio * big_ * face, 0, 0, ratio * big_, x * unit * ratio, y * unit * ratio);
        pen.drawImage(ink, box.x, box.y, box.width, box.height);
      });
      if (seconds < flown(seats.length)) frame.current = requestAnimationFrame(show);
      else paper.width = paper.height = 0;
    };
    frame.current = requestAnimationFrame(show);
  };

  return (
    <Drawing
      as="div"
      className={`overflow-x-clip [--cave:calc(100vw/620)] sm:[--cave:calc(100vw/1440)] ${className}`}
      bleed={{ top: 20 }}
    >
      <Art
        className="relative h-[calc(520*var(--cave))] sm:h-[calc(600*var(--cave))]"
        label="A pencil drawing of an evening on a lake. Bare trees stand in the water in front of a low sun, and one bird sits on a branch."
        pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 2.4, scroll: [0.94, 0.34], onDone: () => void leave() }]}
      >
        <canvas ref={canvas} aria-hidden="true" width={0} height={0} className="pointer-events-none absolute left-0 top-0 h-full w-full" />
      </Art>
      <p className="mt-1.5 px-edge text-[15px] text-soft lg:text-right">Lake Kariba, where the trees of the old valley still stand.</p>
    </Drawing>
  );
}
