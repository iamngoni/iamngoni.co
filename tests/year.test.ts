//
//  iamngoni.dev
//  year.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Days, weeks and what was done in them. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { dayOfStone, FIRST_STONES, laidBefore, monthsOnBand, sum, weeksOf, weekStart, yearInWords } from "../app/lib/activity";
import { addDays, dayAndMonth, daysBetween, longDate, shortDate, today, weekFrom } from "../app/lib/dates";
import { jobs, lengthOf, monthOf, monthsOf, periodOf, planOf, shortPeriodOf } from "../app/lib/jobs";
import { projects } from "../app/lib/projects";
import { yearFrom } from "../app/lib/year";
import { fc } from "./pinned";

const kept = (name: string) =>
  JSON.parse(readFileSync(new URL(`../content/activity/${name}.json`, import.meta.url), "utf8"));
const day = fc.integer({ min: 0, max: 40_000 }).map((days) => addDays("1990-01-01", days));
const counts = fc.array(fc.nat(40), { minLength: 1, maxLength: 365 });

test("days are written in full and in short", () => {
  assert.equal(longDate("2026-12-05"), "5 December 2026");
  assert.equal(shortDate("2026-06-07"), "7 Jun 2026");
  assert.equal(dayAndMonth("2026-10-30"), "30 October");
  assert.equal(weekFrom("2026-05-04"), "4 to 10 May");
  assert.equal(weekFrom("2026-08-30"), "30 Aug to 5 Sep");
  assert.equal(weekFrom("2026-12-28"), "28 Dec to 3 Jan");
});

test("a day begins in Harare", () => {
  assert.equal(today(Date.parse("2026-12-25T21:59:59Z")), "2026-12-25");
  assert.equal(today(Date.parse("2026-12-25T22:00:00Z")), "2026-12-26");
});

test("going some days on and counting them are the same thing", async () => {
  await fc.assert(
    fc.property(day, fc.integer({ min: -4000, max: 4000 }), (from, days) => {
      assert.equal(daysBetween(from, addDays(from, days)), days);
    }),
  );
});

test("every stone belongs to the day on which it was laid", async () => {
  await fc.assert(
    fc.property(counts, fc.nat(), (own, pick) => {
      const total = sum(own);
      fc.pre(total > 0);
      const laid = laidBefore(own);
      const stone = pick % total;
      const found = dayOfStone(laid, stone);
      assert.ok(laid[found] <= stone && stone < laid[found + 1]);
      assert.equal(laid[own.length], total);
    }),
  );
});

test("a year is only taken when it is whole", async () => {
  const whole = (length: number) => ({
    contributions: Array.from({ length }, (_, i) => ({ date: addDays("2025-12-26", i), count: i % 7, level: 1 })),
  });
  const year = yearFrom(whole(366));
  assert.equal(year?.start, "2025-12-27");
  assert.equal(year?.counts.length, 365);
  assert.deepEqual(yearFrom({ contributions: whole(365).contributions.reverse() }), yearFrom(whole(365)));
  assert.equal(yearFrom(whole(364)), undefined);
  assert.equal(yearFrom({ contributions: [...whole(365).contributions, { date: "today", count: 1 }] }), undefined);
  await fc.assert(fc.property(fc.jsonValue(), (answer) => assert.equal(yearFrom(answer), undefined)));
});

test("the kept numbers are a whole year, and the wall has room for the first stones", () => {
  const { start, counts: own } = kept("contributions");
  assert.match(start, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(own.length, 365);
  assert.ok(sum(own) > FIRST_STONES);
  const { weeks } = kept("commits");
  for (const [id, row] of Object.entries<number[]>(weeks)) {
    assert.ok(projects.some((project) => project.id === id), id);
    assert.equal(row.length, 52, id);
    assert.ok(row.every((n) => Number.isInteger(n) && n >= 0) && sum(row) > 0, id);
  }
});

test("the months stand on the band in their order", () => {
  const months = monthsOnBand();
  assert.ok(months.length >= 11 && months.length <= 12);
  months.forEach(({ share }, i) => assert.ok(share > (months[i - 1]?.share ?? 0) && share < 1));
});

test("the highest week is told with its first day", () => {
  const own = weeksOf("kanso")!;
  const most = Math.max(...own);
  const says = yearInWords(own);
  assert.ok(says.includes(dayAndMonth(weekStart(own.indexOf(most)))));
  assert.ok(says.endsWith(`with ${most.toLocaleString("en")}.`));
});

test("the time of a job is told as people do", () => {
  assert.equal(lengthOf(1), "1 month");
  assert.equal(lengthOf(12), "1 year");
  assert.equal(lengthOf(33), "2 years and 9 months");
  const job = { ...jobs[0], from: "2021-04", to: "2021-12" };
  assert.equal(periodOf(job), "April 2021 to December 2021");
  assert.equal(shortPeriodOf(job), "Apr to Dec 2021");
  assert.equal(shortPeriodOf({ ...job, to: "2022-02" }), "Apr 2021 to Feb 2022");
  assert.equal(shortPeriodOf({ ...job, to: undefined }), "Since April 2021");
  assert.equal(monthsOf(job, "2026-12-25"), 9);
});

test("the plan has a wall for every job, and none leaves it", async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 0, max: 4000 }), (later) => {
      const now = addDays("2026-12-25", later);
      const { months, walls, years } = planOf(now);
      assert.equal(walls.length, jobs.length);
      for (const { from, to } of walls) assert.ok(from >= 0 && from < to && to <= months);
      assert.equal(Math.min(...walls.map(({ from }) => from)), 0);
      assert.equal(years.at(-1)!.year, Number(now.slice(0, 4)));
      for (const { month } of years) assert.ok(month > 0 && month < months);
      // Walls in the same ring never stand on each other
      walls.forEach((a, i) =>
        walls.slice(i + 1).forEach((b) => assert.ok(a.ring !== b.ring || a.to <= b.from || b.to <= a.from)),
      );
    }),
  );
  assert.equal(monthOf("2026-12-25") - monthOf("2025-12"), 12);
});
