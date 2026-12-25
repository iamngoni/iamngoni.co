//
//  iamngoni.dev
//  Opening.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The first thing on the site: the Conical Tower and the great wall, and the words that belong to it. */
import { Link } from "@tanstack/react-router";
import { amount } from "~/lib/activity";
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";

/** On a wide screen the tower stands to the right of the words, on a phone below them. */
function fit({ width }: Place) {
  if (width >= 900) {
    const scale = width < 1440 ? width / 1440 : Math.max(1, width / 2000);
    return { name: "opening" as const, scale, x: width / 2 - 720 * scale, y: 0 };
  }
  const scale = Math.min(0.9, width / 693);
  return { name: "opening" as const, scale, thin: 0.7, x: 0.585 * width - 1045.7 * scale, y: 0 };
}

export function Opening({ total }: { total: number }) {
  return (
    <Drawing
      className="px-edge pt-[99px] lg:h-[calc(1000*var(--scene))] lg:pt-[calc(142*var(--u))]"
      aria-labelledby="talk"
    >
      <div className="relative z-[1]">
        <Title as="h1" id="talk" big={84} small={44}>
          {[
            { text: "Talk is cheap.", look: "outline", from: 0.05, lasts: 0.36 },
            { text: "Show me the code.", look: "dark", from: 0.28, lasts: 0.58 },
          ]}
        </Title>
        <p className="mt-[18px] max-w-[374px] lg:mt-[calc(47*var(--u))]">
          Every stone in the great wall is one contribution from the last year, {amount(total)} in all. It
          starts here and goes on at the end of the page.
        </p>
        <div className="mt-5 flex items-center gap-7 max-[359px]:gap-4 lg:mt-[35px] lg:gap-8">
          <Link to="/code" className="button ring-focus">
            Show me the code
          </Link>
          <Link to="/experience" className="link reach ring-focus mt-1">
            Experience
          </Link>
        </div>
      </div>
      <Art
        className="-mx-edge mt-7 h-[calc(100vw*1.373)] max-h-[860px] lg:absolute lg:inset-0 lg:m-0 lg:h-auto lg:max-h-none"
        label="A pencil drawing of the Conical Tower and the Great Enclosure’s outer wall at Great Zimbabwe, with a tree and two aloes."
        pieces={[{ part: "scene", options: fit, from: 0.2, lasts: 3.2 }]}
      />
    </Drawing>
  );
}
