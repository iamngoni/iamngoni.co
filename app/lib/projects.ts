//
//  iamngoni.dev
//  projects.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Every project on the site, from content/projects.json. The file is in the order in which the wall is
 * read: the newest course first, each course from left to right. A new project goes to the top with
 * the number of the highest course, or one more for a new course.
 */
import list from "../../content/projects.json";
import { widthOf } from "./titles";

export const KINDS = {
  desktop: { one: "Desktop", many: "Desktop" },
  service: { one: "Service", many: "Services" },
  mobile: { one: "Mobile", many: "Mobile" },
  web: { one: "Web", many: "Web" },
  cli: { one: "CLI", many: "CLI" },
  library: { one: "Library", many: "Libraries" },
  tablet: { one: "Tablet", many: "Tablet" },
  contribution: { one: "Open source", many: "Open source" },
} as const;
export type Kind = keyof typeof KINDS;

export interface Project {
  id: string;
  title: string;
  /** Its name on a stone, when the whole one is too long. */
  short?: string;
  /** What it is in a few words. Every featured project has one. */
  say?: string;
  /** Which course of the wall it lies in, counted from the ground. */
  course: number;
  /** "2026", "Apr 2023" or "2021-2024". */
  date: string;
  type: Kind;
  featured?: boolean;
  status?: string;
  description: string;
  stack?: string[];
  highlights?: string[];
  /** Its public page, and a client's site that only shows the work. */
  live?: string;
  site?: string;
  /** A page that may be shown in a frame. */
  preview?: string;
  appStore?: string;
  playStore?: string;
  releases?: string;
  package?: string;
  github?: string;
  /** The folder in public/apps of a Flutter app that runs in the browser. */
  demo?: string;
  install?: string;
  /** What a tool for the command line shows. */
  terminal?: string[];
  usage?: string;
  pullRequest?: { number: number; status: "merged" | "open" | "closed"; title: string };
}

export const projects = list as Project[];

export const projectOf = (id: string) => projects.find((project) => project.id === id);
export const nameOf = (project: Project) => project.short ?? project.title;
export const kindOf = (project: Project) => KINDS[project.type].one;

/** The stone that lies next to it in the wall. After the last one the wall begins again. */
export const nextTo = (project: Project) => projects[(projects.indexOf(project) + 1) % projects.length];

export const liveCount = projects.filter(({ live, playStore, appStore }) => live || playStore || appStore).length;
export const aboutProjects = `${projects.length} projects by Ngonidzashe Mangudya: apps, services, tools and libraries in Rust, Flutter, Swift and TypeScript, ${liveCount} of them live or in stores.`;

export type Filter = "all" | "featured" | Kind;

const passes = (filter: Filter) => (project: Project) =>
  filter === "all" || (filter === "featured" ? project.featured === true : project.type === filter);

export const inFilter = (project: Project, filter: Filter) => passes(filter)(project);

/** The filters that have something to show, with how many. */
export const filters: { id: Filter; label: string; count: number }[] = (
  [
    ["all", "All"],
    ["featured", "Featured"],
    ...Object.entries(KINDS).map(([id, { many }]) => [id, many]),
  ] as [Filter, string][]
)
  .map(([id, label]) => ({ id, label, count: projects.filter(passes(id)).length }))
  .filter(({ count }) => count > 0);

export const isFilter = (value: unknown): value is Filter => filters.some(({ id }) => id === value);

/** The last year in a project's date. */
export const yearOf = ({ date }: Project) => Number(date.match(/\d{4}/g)?.at(-1) ?? 0);

export interface Period {
  label: string;
  /** From the top of the wall down. */
  courses: Project[][];
}

/** The wall from top to bottom, in parts that were built at the same time. */
export function periodsOf(list_: readonly Project[]): Period[] {
  const byCourse = new Map<number, Project[]>();
  for (const project of list_) byCourse.set(project.course, [...(byCourse.get(project.course) ?? []), project]);
  const courses = [...byCourse].sort(([a], [b]) => b - a).map(([, course]) => course);

  const parts = courses.map((course) => {
    const last = Math.max(...course.map(yearOf));
    return { course, last, part: last >= 2025 ? 2 : last === 2024 && course[0].date === "2024" ? 1 : 0 };
  });
  return [2, 1, 0].flatMap((wanted) => {
    const own = parts.filter(({ part }) => part === wanted);
    if (!own.length) return [];
    const years = own.flatMap(({ course }) => course.flatMap(({ date }) => date.match(/\d{4}/g)?.map(Number) ?? []));
    const from = Math.min(...years);
    const to = wanted === 0 ? 2023 : Math.max(...years);
    return [{ label: from === to ? `${to}` : `${from} to ${to}`, courses: own.map(({ course }) => course) }];
  });
}

/**
 * The order in which the stones lie on a phone, where a course has room for two: every featured
 * project has a course of its own, and the others lie between them in pairs.
 */
export function mixed(list_: readonly Project[]): Project[] {
  const big = list_.filter(({ featured }) => featured);
  const rest = list_.filter(({ featured }) => !featured);
  const pairs = Math.ceil(rest.length / 2);
  const each = big.length ? Math.max(1, Math.floor(pairs / big.length)) : pairs;
  const out: Project[] = [];
  while (big.length || rest.length) {
    out.push(...big.splice(0, 1), ...rest.splice(0, 2 * (big.length ? each : pairs)));
  }
  return out;
}

/**
 * A small piece of the wall with this project in it: its course and the ones above and below, the top one
 * first, with up to three stones each.
 */
export function aroundIt(project: Project): Project[][] {
  const highest = Math.max(...projects.map(({ course }) => course));
  const lowest = Math.min(Math.max(project.course - 1, 1), highest - 2);
  const own = projects.filter(({ course }) => course === project.course);
  const share = own.indexOf(project) / Math.max(1, own.length - 1);
  return [2, 1, 0].map((above) => {
    const course = projects.filter((other) => other.course === lowest + above);
    const at = course.includes(project) ? course.indexOf(project) : Math.round(share * (course.length - 1));
    const from = Math.min(Math.max(at - 1, 0), Math.max(0, course.length - 3));
    return course.slice(from, from + 3);
  });
}

/** Roughly how wide stones with these projects are side by side, in pixels, with `beside` around the words. */
export const widthInWall = (stones: readonly Project[], beside: number) =>
  stones.reduce(
    (sum, stone) => sum + 2 * beside + Math.max(16 * widthOf(nameOf(stone)), 14 * widthOf(kindOf(stone))),
    0,
  );

/** How much room two stones have on the narrowest phone, and what is beside their words there. */
export const NARROWEST = { room: 280, beside: 10 };

/**
 * The stone that such a piece leaves out where a course has only room for two: the last one, or the first
 * when the others would be too wide without it. It is never the project itself.
 */
export function spareIn(course: readonly Project[], project: Project): Project | undefined {
  if (course.length < 3) return undefined;
  const [first, middle, last] = course;
  if (last === project) return first;
  if (first === project) return last;
  const pair = widthInWall([first, middle], NARROWEST.beside);
  return pair > NARROWEST.room && widthInWall([middle, last], NARROWEST.beside) < pair ? first : last;
}

/** Under the name on a project's own page: what state it is in, or what it is and when it was made. */
export const stateOf = (project: Project) => project.status ?? `${kindOf(project)}, ${project.date}`;

/** What a page about a project links to. The first one is the button. */
export function linksOf(project: Project): { label: string; href: string }[] {
  const { releases, live, appStore, playStore, package: package_, site, github } = project;
  return [
    { label: "Download", href: releases },
    { label: "App Store", href: appStore },
    { label: "Google Play", href: playStore },
    { label: "Package", href: package_ },
    { label: "Website", href: live },
    { label: "Visit site", href: site },
    { label: project.type === "contribution" ? "Pull request" : "Source", href: github },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));
}
