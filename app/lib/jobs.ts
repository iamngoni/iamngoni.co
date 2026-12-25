//
//  iamngoni.dev
//  jobs.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The jobs from content/jobs.json, newest first, and the time they took. A month that has begun counts
 * as a whole one, as on a payslip. Today always comes from outside, so that the server and the browser
 * show the same.
 */
import list from "../../content/jobs.json";
import type { PlanShape, Wall } from "../pencil/makers/plan";

export interface Job {
  id: string;
  /** Its name on the plan, and in full. */
  name: string;
  company: string;
  title: string;
  type: string;
  /** Year and month. Without `to` it still goes on. */
  from: string;
  to?: string;
  /** Which ring of the plan its wall stands in: 0 is the outer one. */
  ring: number;
  location: string;
  description: string;
  highlights: string[];
  skills: string[];
}

export const jobs = list as Job[];

const MONTHS =
  "January February March April May June July August September October November December".split(" ");

/** Months since the year 0. */
export const monthOf = (day: string) => {
  const [year, month] = day.split("-").map(Number);
  return year * 12 + month - 1;
};
const FIRST = Math.min(...jobs.map(({ from }) => monthOf(from)));

export const monthsOf = ({ from, to }: Job, today: string) => monthOf(to ?? today) + 1 - monthOf(from);

/** "1 year and 2 months" */
export function lengthOf(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const part = (n: number, word: string) => (n ? [`${n} ${word}${n > 1 ? "s" : ""}`] : []);
  return [...part(years, "year"), ...part(rest, "month")].join(" and ");
}

const full = (day: string) => {
  const month = monthOf(day);
  return `${MONTHS[month % 12]} ${Math.floor(month / 12)}`;
};
/** "September 2020 to October 2021", or "Since April 2024" */
export const periodOf = ({ from, to }: Job) => (to ? `${full(from)} to ${full(to)}` : `Since ${full(from)}`);

/** The same with short months, and the year only once when it is the same: "Apr to Dec 2021" */
export function shortPeriodOf({ from, to }: Job): string {
  if (!to) return `Since ${full(from)}`;
  const brief = (day: string) => MONTHS[monthOf(day) % 12].slice(0, 3);
  const [a, b] = [from, to].map((day) => day.slice(0, 4));
  return a === b ? `${brief(from)} to ${brief(to)} ${b}` : `${brief(from)} ${a} to ${brief(to)} ${b}`;
}

/** The plan of the Great Enclosure for these jobs: one wall for each, and where the years begin. */
export function planOf(today: string): { months: number; walls: Wall[]; years: { year: number; month: number }[] } {
  const now = monthOf(today);
  const months = now + 1 - FIRST;
  const walls = jobs.map((job) => ({
    from: monthOf(job.from) - FIRST,
    to: monthOf(job.to ?? today) + 1 - FIRST,
    ring: job.ring,
  }));
  const years: { year: number; month: number }[] = [];
  for (let year = Math.floor(FIRST / 12) + 1; year * 12 <= now; year++) years.push({ year, month: year * 12 - FIRST });
  return { months, walls, years };
}

export type { PlanShape, Wall };
