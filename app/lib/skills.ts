//
//  iamngoni.dev
//  skills.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What the jobs were done with, counted from content/jobs.json. Each of these has a key on the mbira, see mbira.ts. */
import { jobs, lengthOf, monthOf, type Job } from "./jobs";

export interface Skill {
  name: string;
  /** The jobs it was used in, by their place in the list. */
  jobs: number[];
  /** In how many months, whatever the number of jobs at a time. */
  months: number;
}

/** How the jobs write each of them. Where a framework is named, so is the language that it cannot be used without. */
const WRITTEN: Readonly<Record<string, readonly string[]>> = {
  Flutter: ["Flutter", "Flutter Web", "Flutter Desktop"],
  Dart: ["Dart", "Flutter", "Flutter Web", "Flutter Desktop"],
  JavaScript: ["JavaScript", "React", "React.js", "Next.js", "React Native", "Node.js"],
  React: ["React", "React.js"],
  "React Native": ["React Native"],
  "Next.js": ["Next.js"],
  "Node.js": ["Node.js"],
  Android: ["Android", "Android Studio"],
  iOS: ["iOS", "iOS Development"],
  Python: ["Python", "Django REST Framework", "FastAPI"],
  Django: ["Django REST Framework"],
  FastAPI: ["FastAPI"],
  Rust: ["Rust"],
  ".NET": [".NET", ".NET Framework", "ASP.NET Web API"],
  Java: ["Java", "Spring"],
  PHP: ["PHP", "Laravel"],
  Laravel: ["Laravel"],
  PostgreSQL: ["PostgreSQL"],
  MySQL: ["MySQL"],
  Redis: ["Redis"],
  Firebase: ["Firebase"],
  WebSocket: ["WebSocket"],
};

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** The months of a job, the first one and the one after the last. */
const span = ({ from, to }: Job, today: string) => [monthOf(from), monthOf(to ?? today) + 1] as const;

/** All of them, first those that most jobs were done with. Among equals the longest used one comes first, then the latest. */
export function skillsOf(today: string): Skill[] {
  return Object.entries(WRITTEN)
    .map(([name, written]) => {
      const used = jobs.flatMap(({ skills }, i) => (skills.some((skill) => written.includes(skill)) ? [i] : []));
      const months = new Set<number>();
      for (const i of used) {
        const [first, end] = span(jobs[i], today);
        for (let month = first; month < end; month++) months.add(month);
      }
      return { name, jobs: used, months: months.size, last: Math.max(...months) };
    })
    .sort((a, b) => b.jobs.length - a.jobs.length || b.months - a.months || b.last - a.last)
    .map(({ name, jobs, months }) => ({ name, jobs, months }));
}

/** "Six jobs, 5 years and 9 months". One or two jobs are named instead. */
export function usedIn({ jobs: used, months }: Skill): string {
  const where = used.length > 2 ? `${NUMBERS[used.length] ?? used.length} jobs` : used.map((i) => jobs[i].name).join(" and ");
  return `${where}, ${lengthOf(months)}`;
}
