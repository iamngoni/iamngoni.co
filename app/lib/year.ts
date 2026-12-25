//
//  iamngoni.dev
//  year.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Turns the answer of the service that counts GitHub contributions into a year of 365 numbers.
 * Whatever does not look like that gives nothing, and the last good year stays in use.
 */
import { sum, type Year } from "./activity";

const DAYS = 365;

interface Day {
  date: string;
  count: number;
}

const isDay = (value: unknown): value is Day => {
  const { date, count } = (value ?? {}) as Partial<Day>;
  return (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    typeof count === "number" &&
    Number.isInteger(count) &&
    count >= 0
  );
};

export function yearFrom(answer: unknown): Year | undefined {
  const days = (answer as { contributions?: unknown } | null)?.contributions;
  if (!Array.isArray(days) || days.length < DAYS || !days.every(isDay)) return undefined;
  const last = [...(days as Day[])].sort((a, b) => a.date.localeCompare(b.date)).slice(-DAYS);
  return { start: last[0].date, counts: last.map(({ count }) => count) };
}

/** Which of two years is the later one. A day that is not over yet still grows, so more of the same days is later. */
export function newerOf(a: Year, b: Year | undefined): Year {
  if (!b || b.start < a.start) return a;
  return b.start > a.start || sum(b.counts) > sum(a.counts) ? b : a;
}
