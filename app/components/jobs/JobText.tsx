//
//  iamngoni.dev
//  JobText.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** One job in words: where, as what, how long, and what came out of it. */
import { lengthOf, monthsOf, periodOf, type Job } from "~/lib/jobs";

export function JobText({ job, today }: { job: Job; today: string }) {
  const { id, company, title, type, location, description, highlights, skills } = job;
  return (
    <section id={id} aria-labelledby={`${id}-name`} className="scroll-mt-7 xl:scroll-mt-10">
      <h2 id={`${id}-name`} className="text-[25px] font-bold leading-[1.2] [text-wrap:balance] lg:text-[28px]">
        {company}
      </h2>
      <p className="mt-1.5 text-[18px] font-semibold leading-[1.3] lg:text-[19px]">{title}</p>
      <p className="mt-1 text-[15.5px] leading-[1.45] text-soft lg:text-[16px]">
        {periodOf(job)}, {lengthOf(monthsOf(job, today))}. {type}. {location}.
      </p>
      <p className="mt-[18px]">{description}</p>
      <ul className="chevrons mt-5 space-y-3">
        {highlights.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
      <p className="mt-[18px] text-[15.5px] leading-[1.45] text-soft lg:text-[16px]">{skills.join(", ")}</p>
    </section>
  );
}
