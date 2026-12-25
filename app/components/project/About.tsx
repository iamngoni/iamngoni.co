//
//  iamngoni.dev
//  About.tsx
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The top of a project's page: its name and what it is, and beside it the thing itself. That is a running
 * app, a picture on a laptop, a terminal, a few lines of code, or else its place in the wall.
 */
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { typographic } from "~/lib/files";
import { pictureOf } from "~/lib/pictures";
import { linksOf, stateOf, type Project } from "~/lib/projects";
import { titleSize } from "~/lib/titles";
import { Copy } from "../Copy";
import { Drawing } from "../pencil/Drawing";
import { Title } from "../pencil/Title";
import { Demo } from "./Demo";
import { Laptop } from "./Laptop";
import { Links } from "./Links";
import { PlaceInWall } from "./PlaceInWall";
import { Window } from "./Window";

export function About({ project }: { project: Project }) {
  return (
    <Drawing className="px-edge pt-[90px] lg:pt-[max(104px,calc(116*var(--u)))]" aria-labelledby="project">
      <div className="lg:grid lg:grid-cols-[calc(576*var(--u))_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <Beside project={project}>
          <Words project={project} />
        </Beside>
      </div>
    </Drawing>
  );
}

function Words({ project }: { project: Project }) {
  const { title, description, pullRequest } = project;
  const { big, small } = titleSize(title);
  return (
    <>
      <Link to="/code" activeOptions={{ exact: true }} className="link reach ring-focus text-[17px]">
        All projects
      </Link>
      <Title
        as="h1"
        id="project"
        big={big}
        small={small}
        look="dark"
        className="mt-[calc((20-0.26*var(--small))*var(--p))] lg:mt-[calc((28-0.28*var(--big))*var(--u))] lg:max-w-[calc(530*var(--u))]"
      >
        {title}
      </Title>
      <p className="mt-2 text-[16px] text-soft lg:mt-[9px] lg:text-[17px]">{stateOf(project)}</p>
      <p className="mt-2.5 max-w-[560px] lg:mt-2 lg:max-w-[min(470px,calc(480*var(--u)))] lg:text-[19px]">
        {typographic(description)}
      </p>
      {pullRequest && (
        <p className="mt-3 max-w-[560px] text-[16px] text-soft lg:max-w-[470px]">
          Pull request {pullRequest.number}, {pullRequest.status}: “{pullRequest.title}”
        </p>
      )}
    </>
  );
}

/** What stands to the right of the words, and where the buttons go. */
function Beside({ project, children }: { project: Project; children: ReactNode }) {
  const { id, title, terminal, usage } = project;
  const links = linksOf(project);
  const picture = pictureOf(id);
  const right = "lg:col-start-2 lg:row-start-1 lg:row-span-2";

  if (project.demo) return <Demo project={project}>{children}</Demo>;
  if (picture) {
    // On a phone the picture comes before the buttons
    return (
      <>
        <div>{children}</div>
        <Laptop
          picture={picture}
          title={title}
          className={`mt-[calc(42*var(--p))] lg:mt-[calc(44*var(--u))] ${right}`}
        />
        <Links links={links} className="mt-[calc(58*var(--p))] lg:mt-[30px]" />
      </>
    );
  }
  return (
    <>
      <div>
        {children}
        <Links links={links} className="mt-7 lg:mt-[30px]" />
        <Install project={project} />
      </div>
      <div className={right}>
        {terminal ? (
          <Window title="Terminal" lines={terminal} waits className="mt-11 lg:mt-[calc(60*var(--u))]" />
        ) : usage ? (
          <Window title="How to use it" lines={usage.split("\n")} className="mt-11 lg:mt-[calc(60*var(--u))]" />
        ) : (
          <PlaceInWall project={project} className="mt-12 lg:mt-[calc(66*var(--u))]" />
        )}
      </div>
    </>
  );
}

function Install({ project: { install, terminal } }: { project: Project }) {
  if (!install || terminal) return null;
  return (
    <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
      <code className="font-mono text-[15px] [overflow-wrap:anywhere] lg:text-[16px]">{install}</code>
      <Copy text={install} what="the command that installs it" />
    </p>
  );
}
