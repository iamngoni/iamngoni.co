//
//  iamngoni.dev
//  EmptyBranch.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What a visitor sees when no project has this address: a bull at Mana Pools who gets up on his hind legs for a branch.
 * First he stands there in blue, then quick sketches show how he gets up, and in the end he is drawn with the soft pencil.
 * The route that shows it answers with a real 404.
 */
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ratioNow, theStage, type Picture, type Place } from "~/pencil/stage";
import big from "~/pencil/zimbabwe/elephant.json?url";
import small from "~/pencil/zimbabwe/elephant-small.json?url";
import { Art, Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { Footer } from "../shell/Footer";

const BIG = { file: big, wide: 1080 };
const SMALL = { file: small, wide: 650 };
const pictureFor = (narrow: boolean) => (narrow ? SMALL : BIG);

const fit =
  (sheet: string) =>
  ({ width, room }: Place) => {
    const { file, wide } = pictureFor(room < 900);
    return { file, sheet, scale: width / wide, x: 0, y: 0 };
  };

/** The sketches between standing and being up, and how long each of them is to be seen, in milliseconds. */
const SKETCHES = 10;
const EACH = 85;
/** Without its sketches he is simply drawn. Nobody waits longer than this for them. */
const PATIENCE = 2500;
/** Where he stood is drawn after so many seconds, and it takes so long. */
const STOOD = { from: 0.3, lasts: 0.8 };

const FILM = "https://commons.wikimedia.org/wiki/File:Elephant_rise_on_hind_legs.webm";
const LICENCE = "https://creativecommons.org/licenses/by/3.0/";

export function EmptyBranch() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const [moment, set] = useState<"stands" | "rises" | "up" | "drawn">("stands");

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Shows the sketches one after the other. What he left behind fades meanwhile. */
  const rise = useCallback(async () => {
    const paper = canvas.current;
    const pen = paper?.getContext("2d");
    if (!paper || !pen || theStage().hurry || matchMedia("(prefers-reduced-motion: reduce)").matches) return set("up");
    const { width, height } = paper.getBoundingClientRect();
    const { file, wide } = pictureFor(document.documentElement.clientWidth < 900);
    const picture = (sheet: string) =>
      theStage().picture({ part: "drawn", width: 0, height: 0, seed: 1, options: { file, sheet, scale: width / wide, x: 0, y: 0 } }, true);
    const late = new Promise<null>((done) => setTimeout(() => done(null), PATIENCE));
    const all = Promise.all(["rest", ...Array.from({ length: SKETCHES }, (_, i) => `rise${i}`)].map(picture)).catch(() => null);
    const pictures = await Promise.race([all, late]);
    if (!pictures || pictures.some((it) => !it) || !canvas.current) return set("up");
    const [rest, ...sketches] = pictures as Picture[];
    const ratio = ratioNow();
    paper.width = Math.round(width * ratio);
    paper.height = Math.round(height * ratio);
    const lay = ({ canvas: ink, x, y, width: w, height: h }: Picture) => pen.drawImage(ink, x, y, w, h);
    const began = performance.now();
    set("rises");
    const show = (now: number) => {
      const at = Math.min(SKETCHES - 1, Math.floor(Math.max(0, now - began) / EACH));
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.globalAlpha = 1 - (at + 1) / SKETCHES;
      lay(rest);
      pen.globalAlpha = 1;
      lay(sketches[at]);
      if (at < SKETCHES - 1) frame.current = requestAnimationFrame(show);
      else set("up");
    };
    frame.current = requestAnimationFrame(show);
  }, []);

  return (
    <>
      <main id="page">
        <Drawing as="div" className="overflow-x-clip pt-[calc(107*var(--p))] lg:pt-0" bleed={{ bottom: 24 }}>
          <div className="relative z-[1] px-edge lg:absolute lg:left-0 lg:top-[calc(192*var(--u))]">
            <Title as="h1" big={92} small={56} className="lg:!leading-[1.05]">
              {[{ text: "Nothing on" }, { text: "this branch", from: 0.3 }]}
            </Title>
            <p className="mt-3 max-w-[350px] text-[17.5px] lg:mt-6 lg:max-w-[calc(420*var(--u))] lg:text-[max(17px,calc(19*var(--u)))]">
              There is no project at this address. It may be mistyped, or the project has another name now.
            </p>
            <div className="mt-6 flex flex-wrap items-baseline gap-x-[26px] gap-y-[22px] lg:mt-8 lg:gap-x-[30px]">
              <Link to="/code" className="button ring-focus">
                See all projects
              </Link>
              <Link to="/" className="link reach ring-focus">
                Go home
              </Link>
            </div>
          </div>
          <Art
            className="relative mt-6 aspect-[650/880] w-full lg:ml-auto lg:mt-0 lg:aspect-auto lg:h-[calc(724*var(--u))] lg:w-[calc(864*var(--u))] lg:translate-y-[calc(90*var(--u))]"
            label="A pencil drawing of an elephant on its hind legs, with its trunk around a branch high above. Blue lines show how it stood before."
            pieces={[
              { part: "drawn", options: fit("around"), seed: 1, lasts: 1.5 },
              { part: "drawn", options: fit("stood"), seed: 1, ...STOOD, onDone: () => void rise(), onFail: () => set("up") },
              moment === "stands" && { part: "drawn", layer: "over", options: fit("rest"), seed: 1, ...STOOD },
              (moment === "up" || moment === "drawn") && { part: "drawn", options: fit("bull"), seed: 1, lasts: 1.9, onDone: () => set("drawn") },
            ]}
          >
            <canvas
              ref={canvas}
              aria-hidden="true"
              width={0}
              height={0}
              className={`pointer-events-none absolute left-0 top-0 h-full w-full transition-opacity duration-500 ${moment === "drawn" ? "opacity-0" : ""}`}
            />
          </Art>
          <p className="mt-3 px-edge text-[15px] leading-[1.45] text-soft lg:mt-[calc(98*var(--u))] lg:text-right">
            Boswell of Mana Pools gets up on two legs for the highest branches. Drawn after{" "}
            <a href={FILM} className="link ring-focus !font-normal">
              a film by Lennart Hessel
            </a>{" "}
            (
            <a href={LICENCE} className="link ring-focus !font-normal">
              CC BY 3.0
            </a>
            ).
          </p>
        </Drawing>
      </main>
      <Footer className="mt-[72px] lg:mt-[96px]" />
    </>
  );
}
