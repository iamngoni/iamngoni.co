//
//  iamngoni.dev
//  dates.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Days are texts such as "2026-12-25". They are never turned into a moment of somebody's own time zone,
 * so the server and every browser write the same date.
 */
const MONTHS =
  "January February March April May June July August September October November December".split(" ");
const DAY = 86_400_000;

const partsOf = (day: string) => day.split("-").map(Number);

/** "25 December 2026" */
export const longDate = (day: string) => {
  const [year, month, date] = partsOf(day);
  return `${date} ${MONTHS[month - 1]} ${year}`;
};

/** "25 Dec 2026" */
export const shortDate = (day: string) => {
  const [year, month, date] = partsOf(day);
  return `${date} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
};

/** "25 December" */
export const dayAndMonth = (day: string) => longDate(day).replace(/ \d+$/, "");

export const addDays = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);

/** "4 to 10 May", or "30 Aug to 5 Sep" */
export function weekFrom(day: string): string {
  const [, m0, d0] = partsOf(day);
  const [, m1, d1] = partsOf(addDays(day, 6));
  const name = (month: number) => MONTHS[month - 1].slice(0, 3);
  return m0 === m1 ? `${d0} to ${d1} ${name(m1)}` : `${d0} ${name(m0)} to ${d1} ${name(m1)}`;
}

/** Today in Harare, where the days of this site begin. */
export const today = (now = Date.now()) => new Date(now + 2 * 3_600_000).toISOString().slice(0, 10);
