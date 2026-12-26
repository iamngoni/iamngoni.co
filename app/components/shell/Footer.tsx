//
//  iamngoni.dev
//  Footer.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The foot of the inner pages: a low piece of the wall that is still being built, a flame lily, and where to write to. */
import type { Place } from "~/pencil/stage";
import { Art, Drawing } from "../pencil/Drawing";
import { Lily } from "../zimbabwe/Lily";
import { Contact } from "./Contact";

const foot = ({ width }: Place) => ({ laid: width < 900 ? 0.6 : 0.52 });

interface FooterProps {
  seed?: number;
  className?: string;
  /** Without the wall there is only a line above the addresses. */
  wall?: boolean;
}

export function Footer({ seed = 7, className = "mt-[78px] lg:mt-[90px]", wall = true }: FooterProps) {
  if (!wall) {
    return (
      <footer className={`pb-[52px] ${className}`}>
        <div className="guide mx-edge h-[5px]" />
        <Contact className="mt-[42px]" />
      </footer>
    );
  }
  return (
    <Drawing as="footer" className={`relative overflow-x-clip pb-[52px] pt-[42px] xl:pt-10 ${className}`} bleed={{ top: 110 }}>
      <Art className="h-[104px]" pieces={[{ part: "foot", seed, options: foot, lasts: 1.6 }]} />
      <Lily />
      <Contact className="relative" />
    </Drawing>
  );
}
