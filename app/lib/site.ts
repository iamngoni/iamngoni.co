//
//  iamngoni.dev
//  site.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Names, addresses and links that more than one page uses. scripts/generate-sitemap.mjs reads siteUrl from here. */
export const siteUrl = "https://iamngoni.dev";
export const siteName = "Ngonidzashe Mangudya";
export const role = "Backend & Mobile Developer";
export const defaultTitle = `${siteName} | ${role}`;
export const defaultOgImage = `${siteUrl}/share/home.png`;
export const twitterCreator = "@iamngoni";

export const pageTitle = (title: string) => `${title} | ${siteName}`;

/** Where the same page is as Markdown, and the list of all of them, for programs that read the site. */
export const markdownAddress = (path: string) => `${siteUrl}${path === "/" ? "/index" : path}.md`;
export const listForPrograms = `${siteUrl}/llms.txt`;

export const mail = "ngmangudya@codecraftsolutions.co.za";
export const apps = "https://apps.iamngoni.dev";
export const github = "https://github.com/iamngoni";

/** Everywhere else I can be found. */
export const elsewhere = [
  { label: "GitHub", href: github },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/ngonidzashe-mangudya-ba084a174/" },
  { label: "X", href: "https://x.com/iamngoni" },
  { label: "My apps", href: apps },
] as const;

export const pages = [
  { label: "Code", to: "/code" },
  { label: "Experience", to: "/experience" },
  { label: "Writing", to: "/blog" },
  { label: "Intrusive Thoughts", to: "/thoughts" },
] as const;

/** What there is on the pages: under their titles, for search engines, and in their Markdown. */
export const about = {
  experience:
    "Seven jobs since 2020, from software for city councils in Zimbabwe to government identity platforms: what I built, with what, and for how long.",
  blog: "Engineering notes, shipped experiments, architecture decisions, and the parts of software work that are easier to explain after the code exists.",
  thoughts:
    "Poems written in the margins of code — on mortality, memory, and the small, strange weather of being alive.",
} as const;

const FIRST_YEAR = 2019;
/** "7+" */
export const yearsOfWork = (today: string) => `${Number(today.slice(0, 4)) - FIRST_YEAR}+`;

export const introduction = (today: string) =>
  `${yearsOfWork(today)} years building high-performance mobile apps, architecting backend systems, and shipping production-ready products across multiple stacks. I work across Flutter, Rust, Python, and TypeScript — designing systems that are scalable, reliable, and intentionally engineered.`;

export const builtWith = ["Flutter", "Rust", "Python", "TypeScript", "React", "PostgreSQL", "Redis", "Docker"] as const;

export const homeDescription = (today = new Date().toISOString()) =>
  `${siteName} - ${role} with ${yearsOfWork(today)} years of mobile and backend experience. Building scalable backends and beautiful mobile apps. Talk is cheap. Show me the code.`;
