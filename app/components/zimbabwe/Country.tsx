//
//  iamngoni.dev
//  Country.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The whole site as a map of Zimbabwe: every place opens a part of it. The map holds still for a while. The bird gets
 * small here, crosses the country along its dashed line as the page is scrolled, and leaves the map at Victoria Falls.
 */
import { Link } from "@tanstack/react-router";
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { along, BEATS, spots, WIDTH, type Spot, type Words as Standing } from "~/lib/map";
import { goTo } from "~/lib/scroll";
import { held, useThrough, useWidth } from "~/lib/through";
import type { Place } from "~/pencil/stage";
import big from "~/pencil/zimbabwe/map.json?url";
import small from "~/pencil/zimbabwe/map-small.json?url";
import { Cutout } from "../pencil/Cutout";
import { Art, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Title } from "../pencil/Title";

/** Below this size there is a drawing with fewer strokes. */
const SMALL = 0.36;
const fileFor = (scale: number) => (scale < SMALL ? small : big);
/** Its lines hardly get thinner with it: they are as fine as they may be. */
const thinFor = (scale: number) => Math.max(0.66, Math.sqrt(scale) * 1.08);
/** Where the bird is on a page on which nothing may move: on its way to the caves. */
const REST = 0.3;

const fit = (sheet: string) => (place: Place) => {
  const scale = place.width / WIDTH;
  return { file: fileFor(scale), sheet, scale, thin: thinFor(scale), x: 0, y: 0 };
};

const unit = (n: number) => `calc(${n} * var(--map))`;

export function Country({ poem }: { poem?: string }) {
  const room = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const before = useRef(0);
  const bird = useRef<HTMLDivElement>(null);
  const perch = useRef<HTMLElement>(null);
  const beats = useRef<(HTMLElement | null)[]>([]);
  const scale = useWidth(sheet) / WIDTH;

  useThrough(
    room,
    held,
    (share) => {
      const k = sheet.current!.clientWidth / WIDTH;
      const { x, y, head, tilt, beat } = along(share);
      // Whoever scrolls back sees it fly back
      const back = share < before.current ? -1 : 1;
      before.current = share;
      bird.current!.style.transform = `translate(${(x * k).toFixed(1)}px, ${(y * k).toFixed(1)}px) scaleX(${head * back}) rotate(${(tilt * back).toFixed(1)}deg)`;
      beats.current.forEach((it, i) => (it!.style.visibility = i === beat ? "" : "hidden"));
      // At the end of its way it leaves the map
      perch.current!.hidden = share > 0.995;
    },
    REST,
  );

  return (
    <section
      ref={room}
      aria-labelledby="map"
      className="mt-24 print:hidden motion-safe:h-[calc(1610*var(--map)+110px+85svh)] lg:mt-[calc(130*var(--u))] motion-safe:lg:h-[calc(1610*var(--map)+100svh)]"
    >
      <Drawing
        as="div"
        className="sticky top-[calc((100svh-1610*var(--map)-110px)/2)] overflow-x-clip lg:top-[max(10px,calc((100svh-1610*var(--map))/2))]"
      >
        <div className="relative z-[1] px-edge lg:absolute lg:left-0 lg:top-0">
          <Title id="map" big={76} small={45} lasts={0.8}>
            Where to next?
          </Title>
          <p className="mt-2.5 max-w-[340px] lg:mt-3 lg:max-w-[360px]">Every place on this map opens a part of the site.</p>
        </div>
        <div ref={sheet} className="relative left-1/2 ml-[calc(-1070*var(--map))] mt-3 w-[calc(2120*var(--map))] lg:ml-[calc(-860*var(--map))] lg:mt-0">
          <Art
            className="h-[calc(1610*var(--map))]"
            label="A pencil drawing of Zimbabwe with its rivers and Lake Kariba. A dashed line leads from Great Zimbabwe over the other six places to Victoria Falls."
            pieces={[
              { part: "drawn", options: fit("map"), seed: 1, lasts: 2, scroll: [0.95, 0.42] },
              { part: "drawn", options: fit("route"), seed: 1, lasts: 1.4, scroll: [0.6, 0.36] },
            ]}
          />
          <div ref={bird} aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
            <Perch ref={perch} kind="map" />
            <div className="small-bird">
              {Array.from({ length: BEATS }, (_, i) => (
                <Cutout key={i} ref={(it) => void (beats.current[i] = it)} file={fileFor(scale)} sheet={`bird${i}`} scale={scale} thin={thinFor(scale)} />
              ))}
            </div>
          </div>
          <ul className="contents">
            {spots.map((spot) => (
              <li key={spot.name} className="contents">
                <To spot={spot} poem={poem}>
                  <Words spot={spot} />
                </To>
              </li>
            ))}
          </ul>
        </div>
      </Drawing>
    </section>
  );
}

/** The way to what a place opens. Its small drawing can be pressed as well. */
function To({ spot, poem, children }: { spot: Spot; poem?: string; children: ReactNode }) {
  const [left, top, right, bottom] = spot.box;
  const own = {
    className: "group ring-focus absolute",
    style: { left: unit(left), top: unit(top), width: unit(right - left), height: unit(bottom - top) },
    children,
  };
  const here = (id: string) => (
    <a
      {...own}
      href={`#${id}`}
      onClick={(event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        goTo(id);
      }}
    />
  );
  switch (spot.name) {
    case "Great Zimbabwe":
      return <Link {...own} to="/experience" />;
    case "Matobo":
      return <Link {...own} to="/blog" />;
    case "Epworth":
      return here("products");
    case "Chinhoyi":
      return <Link {...own} to="/thoughts" />;
    case "Mana Pools":
      return <Link {...own} to="/code/$id" params={{ id: "mana-pools" }} rel="nofollow" />;
    case "Kariba":
      return poem ? <Link {...own} to="/thoughts/$slug" params={{ slug: poem }} /> : <Link {...own} to="/thoughts" />;
    case "Baobabs":
      return <Link {...own} to="/code" />;
    case "Victoria Falls":
      return here("write");
  }
}

const SIDES = { left: ["0%", "left"], middle: ["-50%", "center"], right: ["-100%", "right"] } as const;
const WAYS = { above: "-100%", beside: "-50%", below: "0%" } as const;

/** Where the words of a place stand, as values for the classes below. `at` is "s" below 1340 pixels and "b" from there on. */
function stand([x, y, side, way]: Standing, [left, top]: Spot["box"], at: "s" | "b"): CSSProperties {
  const [across, align] = SIDES[side];
  return { [`--${at}x`]: unit(x - left), [`--${at}y`]: unit(y - top), [`--${at}way`]: `translate(${across}, ${WAYS[way]})`, [`--${at}side`]: align } as CSSProperties;
}

function Words({ spot: { name, says, box, words, small: other = words } }: { spot: Spot }) {
  return (
    <span
      className="absolute left-[--sx] top-[--sy] w-max whitespace-nowrap leading-[1.18] [text-align:var(--sside)] [transform:var(--sway)] min-[1340px]:left-[--bx] min-[1340px]:top-[--by] min-[1340px]:[text-align:var(--bside)] min-[1340px]:[transform:var(--bway)]"
      style={{ ...stand(other, box, "s"), ...stand(words, box, "b") }}
    >
      <span className="opens text-[clamp(12px,3.75vw,13.5px)] font-semibold lg:text-[max(16px,calc(36*var(--map)))]">{name}</span>
      <span className="block text-[clamp(11.5px,3.6vw,13px)] text-soft lg:mt-0.5 lg:text-[max(15px,calc(33*var(--map)))]">{says}</span>
    </span>
  );
}
