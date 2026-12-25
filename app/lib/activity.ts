//
//  iamngoni.dev
//  activity.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What was done in the last year: the contributions of every day, and the commits of every week for
 * the projects that have them. The numbers come from content/activity (scripts/refresh-activity.ts
 * fetches them); this module only reads them.
 */
import commits from "../../content/activity/commits.json";
import { addDays, dayAndMonth, daysBetween } from "./dates";

/** One number for each day, beginning with `start`. */
export interface Year {
  start: string;
  counts: number[];
}

const weeks = commits.weeks as Record<string, number[]>;

/** The commits of a project's last 52 weeks. Not every project has them. */
export const weeksOf = (project: string): number[] | undefined => weeks[project];
export const weekStart = (week: number) => addDays(commits.start, week * 7);

const words = new Intl.NumberFormat("en");
export const amount = (n: number) => words.format(n);
export const sum = (counts: readonly number[]) => counts.reduce((a, b) => a + b, 0);

/** "1,824 commits in the last 52 weeks. The highest tooth is the week of 30 October, with 746." */
export function yearInWords(counts: readonly number[]): string {
  const most = Math.max(...counts);
  const top = dayAndMonth(weekStart(counts.indexOf(most)));
  return `${amount(sum(counts))} commits in the last 52 weeks. The highest tooth is the week of ${top}, with ${amount(most)}.`;
}

/** "746 commits to Kanso" */
export const weekInWords = (count: number, name: string) =>
  `${count ? amount(count) : "No"} commit${count === 1 ? "" : "s"} to ${name}`;

/** Where the months begin on a band of weeks, as shares of its width. */
export function monthsOnBand(count = 52): { name: string; share: number }[] {
  const out: { name: string; share: number }[] = [];
  const [year, month] = commits.start.split("-").map(Number);
  for (let i = 1; i <= 12; i++) {
    const first = new Date(Date.UTC(year, month - 1 + i, 1));
    const share = daysBetween(commits.start, first.toISOString().slice(0, 10)) / 7 / count;
    if (share < 1) out.push({ name: first.toLocaleString("en", { month: "short", timeZone: "UTC" }), share });
  }
  return out;
}
