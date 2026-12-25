//
//  iamngoni.dev
//  Onward.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Where to go after a project: to the stone beside it, or to the other apps that run here. */
import { Link } from "@tanstack/react-router";
import { demos } from "~/lib/demos";
import { kindOf, nameOf, nextTo, type Project } from "~/lib/projects";
import { Birds } from "../pencil/Birds";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";

export function NextProject({ after }: { after: Project }) {
  const next = nextTo(after);
  return (
    <section
      aria-label="Another project"
      className="mt-[46px] px-edge lg:mt-[max(50px,calc(60*var(--u)))] lg:flex lg:items-end lg:justify-between"
    >
      <div>
        <p className="text-[16px] text-soft">Next to it in the wall</p>
        <p className="lg:flex lg:items-baseline lg:gap-6">
          <Link
            to="/code/$id"
            params={{ id: next.id }}
            className="link ring-focus text-[28px] !font-bold leading-[1.25] lg:text-[30px]"
          >
            {nameOf(next)}
          </Link>
          <span className="mt-2 block text-[16.5px] text-soft lg:mt-0 lg:text-[18px]">{next.say ?? kindOf(next)}</span>
        </p>
      </div>
      <Link to="/code" activeOptions={{ exact: true }} className="link reach ring-focus mt-[18px] text-[17px] lg:mt-0 lg:text-[18px]">
        All projects
      </Link>
    </section>
  );
}

export function OtherApps({ than }: { than: Project }) {
  return (
    <Drawing className="mt-[34px] px-edge lg:mt-[calc(94*var(--u))]" aria-labelledby="others">
      <Title id="others" big={64} small={45} className="max-lg:max-w-[calc(300*var(--p))]">
        Seven more run right here
      </Title>
      <Birds
        apps={demos.filter(({ id }) => id !== than.id)}
        room="lg:h-[calc(290*var(--u))]"
        className="mt-6 lg:mt-3 lg:grid-cols-7"
      />
    </Drawing>
  );
}
