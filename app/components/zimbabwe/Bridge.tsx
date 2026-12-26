//
//  iamngoni.dev
//  Bridge.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * After the six steps of a release it leaves: a train with a coach for each step goes over the bridge at Victoria
 * Falls while the page is scrolled. On a phone the picture is wider than the window and goes along with the coaches.
 */
import { useRef } from "react";
import { steps } from "~/lib/steps";
import { useThrough, useWidth } from "~/lib/through";
import { asideFor, onRail, puffs, restIn, trainAt, UNITS } from "~/lib/train";
import type { Place } from "~/pencil/stage";
import { ASCENT } from "~/pencil/type";
import bridge from "~/pencil/zimbabwe/bridge.json?url";
import train from "~/pencil/zimbabwe/train.json?url";
import { Cutout } from "../pencil/Cutout";
import { Art, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";

const PHASES = [0, 1, 2, 3];
/** So many clouds of steam are in the air at the same time. */
const STEAM = [...Array(10).keys()];

const fit = ({ width }: Place) => {
  const scale = width / UNITS;
  return { file: bridge, sheet: "bridge", scale, thin: scale < 0.8 ? 0.8 : undefined, x: 0, y: 0 };
};

export function Bridge() {
  const window_ = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const cars = useRef<(HTMLElement | null)[]>([]);
  const names = useRef<(HTMLElement | null)[]>([]);
  const wheels = useRef<(HTMLElement | null)[]>([]);
  const steam = useRef<(HTMLElement | null)[]>([]);
  const scale = useWidth(scene) / UNITS;

  useThrough(
    window_,
    [0.8, -0.35],
    (share, { clientWidth }) => {
      const wide = scene.current!.clientWidth;
      const unit = wide / UNITS;
      const { places, phase, at } = trainAt(share);
      places.forEach((place, i) => {
        const { x, y, size } = onRail(place);
        cars.current[i]!.style.transform = `translate(${x * unit}px, ${y * unit}px) scale(${size})`;
        if (i) names.current[i - 1]!.style.transform = `translate(${x * unit}px, ${(y - 52 * size) * unit}px) translate(-50%, -100%)`;
      });
      wheels.current.forEach((engine, i) => (engine!.style.visibility = i === phase ? "" : "hidden"));
      puffs(at, STEAM.length).forEach(({ x, y, size, left }, i) => {
        const { style } = steam.current[i]!;
        style.transform = `translate(${x * unit}px, ${y * unit}px) scale(${size})`;
        style.opacity = `${left}`;
      });
      const aside = asideFor(places, clientWidth, wide);
      scene.current!.style.transform = aside ? `translateX(${aside}px)` : "";
    },
    ({ clientWidth }) => restIn(clientWidth, scene.current!.clientWidth),
  );

  return (
    <section aria-labelledby="train" className="pt-16 print:hidden lg:pt-[calc(90*var(--u))]">
      <p id="train" className="max-w-[440px] px-edge lg:max-w-none">
        Then it leaves{" "}
        <span className="relative">
          over
          {/* On a phone the names on the coaches need all the room above the rails */}
          <Perch faces="right" className="left-[88%] lg:hidden" style={{ top: `${ASCENT - 0.6}em` }} />
        </span>{" "}
        the bridge at Victoria Falls: six coaches, one for each step.
      </p>
      <div ref={window_} className="relative overflow-x-clip">
        <div ref={scene} className="w-[calc(1440*var(--fall))]">
          <Drawing as="div">
            <Art
              className="relative h-[calc(800*var(--fall))]"
              label="A pencil drawing of the steel arch of the Victoria Falls Bridge over its gorge, with a steam train on it."
              pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 2, scroll: [0.96, 0.4] }]}
            >
              <div aria-hidden="true" className="absolute inset-0">
                {STEAM.map((i) => (
                  <Cutout key={i} ref={(it) => void (steam.current[i] = it)} file={train} sheet={`puff${i % 3}`} scale={scale} />
                ))}
                <div ref={(it) => void (cars.current[0] = it)} className="absolute h-0 w-0">
                  {PHASES.map((i) => (
                    <Cutout key={i} ref={(it) => void (wheels.current[i] = it)} file={train} sheet={`engine${i}`} scale={scale} />
                  ))}
                </div>
                {steps.map(({ title }, i) => (
                  <Cutout key={title} ref={(it) => void (cars.current[i + 1] = it)} file={train} sheet={`coach${i % 2}`} scale={scale} />
                ))}
                {steps.map(({ title }, i) => (
                  <span
                    key={title}
                    ref={(it) => void (names.current[i] = it)}
                    className="absolute whitespace-nowrap text-[14px] font-semibold leading-none lg:text-[max(14px,calc(16*var(--u)))]"
                  >
                    {title.split(" ")[0]}
                  </span>
                ))}
              </div>
              <Perch className="left-[95.5%] top-[21%] max-lg:hidden" />
            </Art>
          </Drawing>
        </div>
      </div>
    </section>
  );
}
