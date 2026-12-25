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
import { monthsOnBand, sum, weekInWords, weeksOf, weekStart, yearInWords } from "../app/lib/activity";
import { addDays, dayAndMonth, daysBetween, longDate, shortDate, today, weekFrom } from "../app/lib/dates";
import { jobs, lengthOf, monthOf, monthsOf, periodOf, planOf, shortPeriodOf } from "../app/lib/jobs";
import { projects } from "../app/lib/projects";
import {
  dayInWords,
  dayOfStone,
  daysOf,
  FIRST_STONES,
  laidBefore,
  LAST_STONES,
  nearest,
  partsOf,
  stonesOf,
  wallInWords,
} from "../app/lib/wall";
import { newerOf, yearFrom } from "../app/lib/year";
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

test("both drawings together hold the newest contributions, each of them once", async () => {
  await fc.assert(
    fc.property(fc.nat(40_000), (total) => {
      const [first, last] = partsOf(total);
      assert.equal(first.begins + first.stones, last.begins);
      assert.equal(last.begins + last.stones, total);
      assert.ok(first.stones <= FIRST_STONES && last.stones <= LAST_STONES);
      // Something is only left out when both are full, and the last one is only begun when the first is full
      assert.ok(first.begins === 0 || first.stones + last.stones === FIRST_STONES + LAST_STONES);
      assert.ok(last.stones === 0 || first.stones === FIRST_STONES);
    }),
  );
});

test("the days share the stones of a drawing between them", async () => {
  await fc.assert(
    fc.property(counts, fc.nat(), fc.nat(), (own, a, b) => {
      const total = sum(own);
      fc.pre(total > 0);
      const begins = a % total;
      const part = { begins, stones: 1 + (b % (total - begins)) };
      const laid = laidBefore(own);
      const [from, to] = daysOf(laid, part);
      let next = 0;
      own.forEach((count, day) => {
        const [first, end] = stonesOf(laid, day, part);
        assert.ok(end - first >= 0 && end - first <= count);
        if (end > first) {
          assert.equal(first, next);
          assert.ok(day >= from && day <= to);
          assert.equal(dayOfStone(laid, begins + first), day);
          next = end;
        }
      });
      assert.equal(next, part.stones);
    }),
  );
});

test("the stone next to the pointer is found, and none that is too far away", async () => {
  const at = fc.integer({ min: 0, max: 60 });
  await fc.assert(
    fc.property(fc.array(fc.tuple(at, at), { maxLength: 30 }), at, at, fc.integer({ min: 1, max: 40 }), (stones, x, y, reach) => {
      const far = stones.map(([a, b]) => Math.hypot(a - x, b - y));
      const found = nearest(Float32Array.from(stones.flat()), x, y, reach);
      const least = Math.min(...far);
      if (least < reach - 1e-6) assert.ok(Math.abs(far[found] - least) < 1e-6);
      else if (least > reach + 1e-6) assert.equal(found, -1);
    }),
  );
});

test("a day and a week are told in a few words", () => {
  assert.equal(dayInWords(0, 0), "No contributions");
  assert.equal(dayInWords(1, 1), "1 contribution, 1 stone");
  assert.equal(dayInWords(180, 180), "180 contributions, 180 stones");
  assert.equal(dayInWords(1400, 1), "1,400 contributions, 1 stone here");
  assert.equal(weekInWords(0, "Otis"), "No commits to Otis");
  assert.equal(weekInWords(1, "Otis"), "1 commit to Otis");
  assert.equal(weekInWords(1746, "Kanso"), "1,746 commits to Kanso");
});

test("what is said about the wall is true in a quiet year and in a busy one", () => {
  assert.equal(
    wallInWords(12_099),
    "Every stone in the great wall is one contribution from the last year, 12,099 in all. It starts here and goes on at the end of the page.",
  );
  assert.match(wallInWords(900), /^The first 900 stones .* one for each\.$/);
  const room = (FIRST_STONES + LAST_STONES).toLocaleString("en");
  assert.ok(!wallInWords(FIRST_STONES + LAST_STONES).includes("room"));
  assert.ok(wallInWords(20_000).includes(`last year. It has room for the newest ${room} of 20,000. It starts here`));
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

test("the later of two years is shown, also when only its last day has grown", async () => {
  const year = fc.record({ start: day, counts });
  await fc.assert(
    fc.property(year, year, (a, b) => {
      const later = newerOf(a, b);
      assert.ok(later === a || later === b);
      for (const one of [a, b]) {
        assert.ok(one.start < later.start || (one.start === later.start && sum(one.counts) <= sum(later.counts)));
      }
      assert.equal(newerOf(a, undefined), a);
      const grown = { ...a, counts: [...a.counts.slice(0, -1), a.counts.at(-1)! + 1] };
      assert.equal(newerOf(a, grown), grown);
      assert.equal(newerOf(grown, a), grown);
    }),
  );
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
