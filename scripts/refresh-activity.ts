//
//  iamngoni.dev
//  refresh-activity.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Brings content/activity up to date: the contributions of the last 365 days, and the commits of the last
 * 52 full weeks for every project that has a repository in content/activity/repositories.local.json. That
 * list is not in the repository, because it says where the code of each project lives:
 *
 *   { "mine": ["part of a name, login or address"], "projects": { "kanso": "owner/name" } }
 *
 * Commits are read with the `gh` command of the person who runs this, from the default branch. When one
 * project cannot be read, nothing is written.
 *
 *   npx pnpm run activity
 */
import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { addDays, daysBetween, today } from "../app/lib/dates";
import { projects } from "../app/lib/projects";
import { yearFrom } from "../app/lib/year";

const WEEKS = 52;
const SERVICE = "https://github-contributions-api.jogruber.de/v4/iamngoni?y=last";
const folder = new URL("../content/activity/", import.meta.url);
const run = promisify(execFile);

interface List {
  mine: string[];
  projects: Record<string, string>;
}

async function daysOfCommits(repository: string, mine: readonly string[], since: string): Promise<string[]> {
  const { stdout } = await run(
    "gh",
    [
      "api",
      "--paginate",
      `repos/${repository}/commits?per_page=100&since=${addDays(since, -1)}T00:00:00Z`,
      "--jq",
      ".[] | [.commit.author.date, .author.login, .commit.author.name, .commit.author.email] | @tsv",
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  return stdout
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .filter(([, ...who]) => mine.some((part) => who.join(" ").toLowerCase().includes(part.toLowerCase())))
    .map(([moment]) => today(Date.parse(moment)));
}

async function commits(): Promise<string> {
  const { mine, projects: repositories }: List = JSON.parse(
    await readFile(new URL("repositories.local.json", folder), "utf8"),
  );
  const unknown = Object.keys(repositories).filter((id) => !projects.some((project) => project.id === id));
  if (unknown.length) throw new Error(`No such project on the site: ${unknown.join(", ")}`);

  const start = addDays(today(), -7 * WEEKS);
  const rows = await Promise.all(
    Object.entries(repositories).map(async ([id, repository]) => {
      const weeks = Array<number>(WEEKS).fill(0);
      for (const day of await daysOfCommits(repository, mine, start)) {
        const week = Math.floor(daysBetween(start, day) / 7);
        if (week >= 0 && week < WEEKS) weeks[week]++;
      }
      console.log(`${id}: ${weeks.reduce((a, b) => a + b, 0)} commits`);
      return `    ${JSON.stringify(id)}: ${JSON.stringify(weeks)}`;
    }),
  );
  return `{\n  "start": "${start}",\n  "weeks": {\n${rows.join(",\n")}\n  }\n}\n`;
}

async function contributions(): Promise<string> {
  const answer = await fetch(SERVICE);
  const year = answer.ok && yearFrom(await answer.json());
  if (!year) throw new Error(`The service that counts contributions answered ${answer.status}`);
  console.log(`${year.counts.reduce((a, b) => a + b, 0)} contributions since ${year.start}`);
  return `{ "start": "${year.start}", "counts": ${JSON.stringify(year.counts)} }\n`;
}

const [weeks, days] = await Promise.all([commits(), contributions()]);
await writeFile(new URL("commits.json", folder), weeks);
await writeFile(new URL("contributions.json", folder), days);
