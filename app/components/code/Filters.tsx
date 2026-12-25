//
//  iamngoni.dev
//  Filters.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What the wall can be looked through for. Each is an address of its own; the chosen one is ringed in blue. */
import { Link } from "@tanstack/react-router";
import { filters, type Filter } from "~/lib/projects";
import { Art } from "../pencil/Drawing";

export function Filters({ chosen }: { chosen: Filter }) {
  return (
    <nav aria-label="Kinds of projects">
      <ul className="flex flex-wrap gap-x-6 gap-y-[21px] text-[17px] lg:gap-x-[26px] lg:gap-y-4">
        {filters.map(({ id, label, count }) => (
          <li key={id}>
            <Link
              to="/code"
              search={id === "all" ? {} : { type: id }}
              resetScroll={false}
              replace
              aria-current={id === chosen ? "true" : undefined}
              className={`reach ring-focus relative block whitespace-nowrap hover:text-deep ${id === chosen ? "font-bold" : "font-semibold"}`}
            >
              {id === chosen && (
                <Art
                  className="absolute -inset-x-[14px] -inset-y-[9px]"
                  pieces={[{ part: "loop", options: {}, from: 0.5, lasts: 0.4 }]}
                />
              )}
              {label} <span className="font-normal text-soft">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
