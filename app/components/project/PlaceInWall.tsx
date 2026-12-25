//
//  iamngoni.dev
//  PlaceInWall.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * For a project without a picture: the piece of the wall where its stone lies, in blue. The stones around
 * it lead to their projects.
 */
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { aroundIt, kindOf, nameOf, projects, spareIn, type Project } from "~/lib/projects";
import type { Place } from "~/pencil/stage";
import { Attach } from "../pencil/Drawing";
import { usePointed, useStone } from "../pencil/Stone";

/** Blue lines above and below the course of the stone. */
const guides = ({ element, width, room, boxOf }: Place) => {
  const own = element.querySelector("[data-own]");
  if (!own || room < 900) return null;
  const [, top, , bottom] = boxOf(own);
  return { lines: [top, bottom].map((y) => [-46, y, width + 46, y]) };
};

export function PlaceInWall({ project, className = "" }: { project: Project; className?: string }) {
  const list = useRef<HTMLUListElement>(null);
  return (
    <nav aria-label="Around it in the wall" className={className}>
      <ul ref={list}>
        <Attach to={list} pieces={[{ part: "leads", options: guides, seed: 41, from: 0.2, lasts: 0.4 }]} />
        {aroundIt(project).map((course, i) => (
          <li key={course[0].id}>
            <ul className="flex">
              {course.map((stone) => (
                <Neighbour
                  key={stone.id}
                  project={stone}
                  own={stone === project}
                  spare={stone === spareIn(course, project)}
                  from={0.8 - 0.2 * i}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[16px] text-soft">Its place among the {projects.length} projects.</p>
    </nav>
  );
}

interface NeighbourProps {
  project: Project;
  own: boolean;
  /** Phones and small laptops have only room for two. */
  spare: boolean;
  from: number;
}

function Neighbour({ project, own, spare, from }: NeighbourProps) {
  const ref = useRef<HTMLLIElement>(null);
  const [pointed, pointing] = usePointed();
  const n = projects.indexOf(project);
  useStone(ref, { seed: n + 1, tone: 0.16 + 0.07 * (n % 6), from }, own || pointed);
  const words = (
    <>
      <span className="text-[16.5px] font-semibold lg:text-[17px]">{nameOf(project)}</span>
      <span className="text-[15px] text-soft">{kindOf(project)}</span>
    </>
  );
  const box = "relative flex h-full flex-col justify-center whitespace-nowrap px-3.5 leading-[1.3] outline-none max-[339px]:px-2.5 lg:px-4";
  return (
    <li
      ref={ref}
      data-own={own || undefined}
      className={`h-16 lg:h-[78px] ${spare ? "max-[1239px]:hidden" : ""}`}
      style={{ flexGrow: 1 + ((n * 7) % 5) / 5 }}
      {...(own ? {} : pointing)}
    >
      {own ? (
        <span className={box} aria-current="page">
          {words}
        </span>
      ) : (
        <Link to="/code/$id" params={{ id: project.id }} className={`ring-focus ${box}`}>
          {words}
        </Link>
      )}
    </li>
  );
}
