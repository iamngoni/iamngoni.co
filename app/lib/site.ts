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
export const defaultOgImage = `${siteUrl}/images/banner.png`;
export const twitterCreator = "@iamngoni";

export const pageTitle = (title: string) => `${title} | ${siteName}`;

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

const FIRST_YEAR = 2019;
/** "7+" */
export const yearsOfWork = (today: string) => `${Number(today.slice(0, 4)) - FIRST_YEAR}+`;

export const homeDescription = (today = new Date().toISOString()) =>
  `${siteName} - ${role} with ${yearsOfWork(today)} years of mobile and backend experience. Building scalable backends and beautiful mobile apps. Talk is cheap. Show me the code.`;
