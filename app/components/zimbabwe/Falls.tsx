//
//  iamngoni.dev
//  Falls.tsx
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The end of the home page: Victoria Falls. The water comes down as the page is scrolled, and the bird leaves in the smoke. */
import big from "~/pencil/zimbabwe/falls.json?url";
import small from "~/pencil/zimbabwe/falls-small.json?url";
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { Perch } from "../pencil/Perch";
import { Title } from "../pencil/Title";
import { Contact } from "../shell/Contact";

const FILM = "https://commons.wikimedia.org/wiki/File:Elephant_rise_on_hind_legs.webm";
const LICENCE = "https://creativecommons.org/licenses/by/3.0/";

/** On a wide page the whole width of the falls, on a phone the place where the smoke climbs out of the gorge. */
function fit({ width, height }: Place) {
  const scale = height / (width < 900 ? 800 : 860);
  const file = width < 560 ? small : big;
  return width < 900
    ? { file, sheet: "falls", scale, thin: 0.8, x: width / 2 - 995 * scale, y: -60 * scale }
    : { file, sheet: "falls", scale, x: 0, y: 0 };
}

export function Falls() {
  return (
    <Drawing as="footer" className="pb-[52px] pt-20 lg:pt-[calc(150*var(--u))]" aria-labelledby="write">
      <div className="relative">
        <div className="relative z-[1] px-edge lg:pt-[calc(6*var(--fall))]">
          <Title id="write" big={76} small={45} look="dark" lasts={0.8} perch={[0, 0.74]}>
            Write to me
          </Title>
          <p className="mt-2.5 max-w-[340px] lg:mt-3 lg:max-w-[440px]">
            The bird has crossed the country. This is <span className="whitespace-nowrap">Mosi-oa-Tunya</span>, the smoke that thunders, and the end of the page.
          </p>
        </div>
        <Art
          className="mt-6 h-[calc(800*var(--fall))] lg:absolute lg:inset-x-0 lg:top-[calc(-60*var(--fall))] lg:mt-0 lg:h-[calc(860*var(--fall))]"
          label="A pencil drawing of Victoria Falls. The water drops between dark rock, spray climbs out of the gorge on the right, and a rainbow stands in it."
          pieces={[{ part: "drawn", options: fit, seed: 1, lasts: 3, scroll: [0.6, 0.02] }]}
        >
          {/* In the thickest spray, where nothing behind it can be seen */}
          <Perch kind="smoke" className="left-[77%] top-[58%] lg:left-[83%] lg:top-[57%]" />
        </Art>
        <Contact className="relative mt-6 lg:mt-0 lg:pt-[calc(590*var(--fall))]" />
        <p className="relative mt-9 px-edge text-[15px] leading-[1.45] text-soft">
          The falls and the balancing rocks are drawn after photos by lumoplank, the elephant after{" "}
          <a href={FILM} className="link ring-focus !font-normal">
            a film by Lennart Hessel
          </a>{" "}
          (
          <a href={LICENCE} className="link ring-focus !font-normal">
            CC BY 3.0
          </a>
          ), and the map after Natural Earth.
        </p>
      </div>
    </Drawing>
  );
}
