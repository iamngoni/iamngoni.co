//
//  iamngoni.dev
//  JobRows.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The jobs as a list with their time, for screens where the names do not fit on the plan itself. */
import { jobs, shortPeriodOf } from "~/lib/jobs";
import { Choice } from "../shell/Choice";

/** What is written in the middle of a small plan: the job whose wall is blue. */
export function JobInside({ index }: { index: number }) {
  const job = jobs[index];
  return (
    <p
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-[62%] text-center text-[15px] leading-[1.4] xl:hidden"
      aria-hidden="true"
    >
      <span className="block text-[18px] font-bold">{job.name}</span>
      <span className="block">{job.title}</span>
      <span className="block text-soft">{shortPeriodOf(job)}</span>
    </p>
  );
}

export function JobRows({ picked, className = "" }: { picked: number; className?: string }) {
  return (
    <ul className={`xl:hidden ${className}`}>
      {jobs.map((job, i) => (
        <li key={job.id} className="flex items-baseline justify-between gap-3 py-[11px] leading-[1.42]">
          <Choice
            to="/experience"
            hash={job.id}
            current={i === picked && "true"}
            className="reach ring-focus relative pb-[0.16em] [text-wrap:balance]"
          >
            <span className={i === picked ? "here font-bold" : "opens font-semibold"}>{job.name}</span>
          </Choice>
          <span className="whitespace-nowrap text-[15px] text-soft">{shortPeriodOf(job)}</span>
        </li>
      ))}
    </ul>
  );
}
