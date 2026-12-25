//
//  iamngoni.dev
//  activity.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * What was done in the last year: the contributions of every day, and the commits of every week for
 * the projects that have them. The numbers come from content/activity (scripts/refresh-activity.mjs
 * fetches them); this module only reads them.
 */
import commits from "../../content/activity/commits.json";
import { addDays, dayAndMonth, daysBetween } from "./dates";

/** One number for each day, beginning with `start`. */
export interface Year {
  start: string;
  counts: number[];
}

/** So many stones stand in the drawing at the top of the home page. The rest are at its end. */
export const FIRST_STONES = 6115;

const weeks = commits.weeks as Record<string, number[]>;

/** The commits of a project's last 52 weeks. Not every project has them. */
export const weeksOf = (project: string): number[] | undefined => weeks[project];
export const weekStart = (week: number) => addDays(commits.start, week * 7);

const words = new Intl.NumberFormat("en");
export const amount = (n: number) => words.format(n);
export const sum = (counts: readonly number[]) => counts.reduce((a, b) => a + b, 0);

/** The stones that are laid before each day, and all of them at the end. */
export function laidBefore(counts: readonly number[]): number[] {
  const out = [0];
  for (const count of counts) out.push(out[out.length - 1] + count);
  return out;
}

/** The day whose stone this is. Every contribution is one stone, in the order of the year. */
export function dayOfStone(laid: readonly number[], stone: number): number {
  let low = 0;
  let high = laid.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (laid[middle] <= stone) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** "1,824 commits in the last 52 weeks. The highest tooth is the week of 30 October, with 746." */
export function yearInWords(counts: readonly number[]): string {
  const most = Math.max(...counts);
  const top = dayAndMonth(weekStart(counts.indexOf(most)));
  return `${amount(sum(counts))} commits in the last 52 weeks. The highest tooth is the week of ${top}, with ${amount(most)}.`;
}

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
