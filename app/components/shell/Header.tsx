//
//  iamngoni.dev
//  Header.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The name, the role and the way to every page. It lies over the top of the page, on the drawing. */
import { Link } from "@tanstack/react-router";
import { mail, pages } from "~/lib/site";
import { Menu } from "./Menu";
import { Name } from "./Name";

export function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-10">
      <a
        href="#page"
        className="button ring-focus sr-only focus:not-sr-only focus:!absolute focus:left-edge focus:top-3 focus:z-30 focus:!h-[54px] focus:!min-w-[222px] focus:!bg-paper focus:!px-7"
      >
        Skip to the page
      </a>
      <div className="mx-auto flex items-start justify-between px-edge pt-[18px] lg:pt-7">
        <Name />
        <nav aria-label="Pages" className="hidden items-baseline gap-[22px] pt-0.5 text-[17px] min-[1000px]:gap-[30px] lg:flex">
          {pages.map(({ label, to }) => (
            <Link key={to} to={to} className="place ring-focus" activeOptions={{ includeSearch: false }}>
              {label}
            </Link>
          ))}
          <a href={`mailto:${mail}`} className="place ring-focus !font-bold">
            Email me
          </a>
        </nav>
        <Menu />
      </div>
    </header>
  );
}
