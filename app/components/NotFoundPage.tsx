//
//  iamngoni.dev
//  NotFoundPage.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What a visitor sees at an address where nothing is: a pillar whose bird has flown. The route that shows
 * it answers with a real 404.
 */
import { Link } from "@tanstack/react-router";
import { pages } from "~/lib/site";
import type { Piece, Place } from "~/pencil/stage";
import { Art, Drawing } from "./pencil/Drawing";
import { Title } from "./pencil/Title";
import { Footer } from "./shell/Footer";

/** The picture on a wide screen and on a phone. The ground is its lower edge. */
const BIG = { wide: 580, pillar: { x: 250, scale: 1.62 }, feather: { x: 360, up: 160, long: 96 }, eagle: { x: 476, up: 592, size: 120 } };
const SMALL = { wide: 390, pillar: { x: 152, scale: 1.12 }, feather: { x: 244, up: 130, long: 74 }, eagle: { x: 300, up: 330, size: 74 } };

const picture = ({ width, room }: Place) => {
  const own = room < 900 ? SMALL : BIG;
  return { ...own, unit: width / own.wide };
};

const pieces: Piece[] = [
  {
    part: "ground",
    options: ({ width, height, room }) => ({ y: height, grass: room < 900 ? 3 : 3.8, tall: [6, 19], past: 3, press: 0.55, from: 0, to: width }),
    seed: 211,
    lasts: 0.6,
  },
  {
    part: "pillar",
    options: (place) => {
      const { pillar, unit } = picture(place);
      return { index: 6, x: pillar.x * unit, ground: place.height, scale: pillar.scale * unit };
    },
    seed: 212,
    from: 0.2,
    lasts: 1.6,
  },
  {
    part: "feather",
    options: (place) => {
      const { feather, unit } = picture(place);
      return { x: feather.x * unit, y: place.height - feather.up * unit, long: feather.long * unit, turn: 1.05 };
    },
    seed: 213,
    from: 2,
    lasts: 0.5,
  },
  {
    part: "eagle",
    options: (place) => {
      const { eagle, unit } = picture(place);
      const pose = { yaw: 31, pitch: 8, bank: 3, lift: 34, bend: -8, fold: 10 };
      return { x: eagle.x * unit, y: place.height - eagle.up * unit, size: eagle.size * unit, ...pose };
    },
    seed: 214,
    from: 1.5,
    lasts: 0.7,
  },
];

export function NotFoundPage() {
  return (
    <>
      <main id="page">
        <Drawing
          as="div"
          className="px-edge pt-[calc(107*var(--p))] lg:flex lg:justify-between lg:pt-[calc(96*var(--u))]"
          bleed={{ left: 40, right: 60, bottom: 30 }}
        >
          <div className="lg:pt-[calc(96*var(--u))]">
            <Title as="h1" big={110} small={68}>
              Not found
            </Title>
            <p className="mt-2.5 max-w-[350px] text-[17.5px] lg:mt-6 lg:max-w-[440px] lg:text-[19px]">
              Whatever stood here has flown. The address may be mistyped, or the page has moved.
            </p>
            <div className="mt-6 flex max-w-[380px] flex-wrap items-baseline gap-x-[26px] gap-y-[22px] lg:mt-8 lg:max-w-none lg:gap-x-[30px]">
              <Link to="/" className="button ring-focus max-lg:w-[140px]">
                Go home
              </Link>
              {pages.map(({ label, to }) => (
                <Link key={to} to={to} className="link reach ring-focus">
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <Art
            className="mt-5 h-[calc(440*var(--p))] w-[calc(390*var(--p))] max-lg:-ml-3.5 lg:-mr-[calc(36*var(--u))] lg:mt-0 lg:h-[calc(704*var(--u))] lg:w-[calc(580*var(--u))] lg:shrink-0"
            label="A pencil drawing of a stone pillar. The bird that stood on it is only a dashed outline, and an eagle flies away."
            pieces={pieces}
          />
        </Drawing>
      </main>
      <Footer className="mt-[80px] lg:mt-[120px]" />
    </>
  );
}
