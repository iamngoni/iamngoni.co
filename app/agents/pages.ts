//
//  iamngoni.dev
//  pages.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Every page of the site as Markdown, from the same texts and numbers as the drawn one. This module looks
 * for nothing by itself: the posts and poems are handed to it, so none that is not public can slip in.
 */
import { amount, sum, weekStart, weeksOf, type Year } from "~/lib/activity";
import type { Post, PostCard } from "~/lib/blog";
import { dayAndMonth, longDate } from "~/lib/dates";
import { demos } from "~/lib/demos";
import { plainText, shorten, typographic } from "~/lib/files";
import { jobs, lengthOf, monthsOf, periodOf } from "~/lib/jobs";
import type { Poem, PoemCard } from "~/lib/poetry";
import { rowsOfProducts } from "~/lib/products";
import {
  aboutProjects,
  filters,
  inFilter,
  kindOf,
  linksOf,
  liveCount,
  periodsOf,
  projects,
  stateOf,
  type Filter,
  type Project,
} from "~/lib/projects";
import {
  about,
  builtWith,
  elsewhere,
  github,
  homeDescription,
  introduction,
  listForPrograms,
  mail,
  markdownAddress,
  pages,
  role,
  siteName,
  siteUrl,
} from "~/lib/site";
import { machines, steps, type Tool } from "~/lib/steps";

export interface Page {
  /** Where the drawn one is: "/blog/the-map-is-not-the-territory" */
  path: string;
  title: string;
  description: string;
  date?: string;
  tags?: readonly string[];
  /** Everything below the title. */
  text: string;
}

type Part = string | false | null | undefined | 0;

const blocks = (...parts: readonly Part[]) => parts.filter(Boolean).join("\n\n");
const list = (items: readonly string[]) => items.map((item) => `- ${item}`).join("\n");
const code = (text: string) => `\`\`\`\n${text}\n\`\`\``;
export const addressOf = (path: string) => (path === "/" ? siteUrl : `${siteUrl}${path}`);
const link = (name: string, path: string) => `[${name}](${path.startsWith("/") ? addressOf(path) : path})`;

/** The top of the file says what it is, in the form that posts have on GitHub. A text in JSON is one in YAML too. */
const topOf = ({ path, title, description, date, tags }: Page) =>
  [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `url: ${addressOf(path)}`,
    date && `date: ${date}`,
    `author: ${siteName}`,
    tags?.length && `tags: ${JSON.stringify(tags)}`,
    "---",
  ]
    .filter(Boolean)
    .join("\n");

const HOW = "Every page of this site is also Markdown: add `.md` to its address, or send `Accept: text/markdown`.";

const foot = blocks(
  "---",
  `${[["Home", "/"], ...pages.map(({ label, to }) => [label, to])].map(([label, to]) => link(label, to)).join(", ")}`,
  `${HOW} All of them are in ${listForPrograms}.`,
);

/** The whole file. */
export const write = (page: Page): string => `${blocks(topOf(page), `# ${page.title}`, page.text, foot)}\n`;

/** For an address where nothing is. */
export const missing = `${blocks("# Not found", "Nothing is at this address. It may be mistyped, or the page has moved.", foot)}\n`;

/** What a project is, on one line. */
const inShort = ({ say, description }: Project) => say ?? shorten(plainText(typographic(description)), 160);
const toProject = (project: Project) => link(project.title, `/code/${project.id}`);
const minutes = (post: PostCard) => `${longDate(post.date)}, ${post.minutes} minutes`;

const tool = ({ name, does, own }: Tool) => `${own ? link(name, `/code/${own}`) : name} (${does})`;

export interface Home {
  today: string;
  year: Year;
  posts: readonly PostCard[];
  poems: readonly PoemCard[];
}

export const home = ({ today, year, posts, poems }: Home): Page => ({
  path: "/",
  title: siteName,
  description: homeDescription(today),
  text: blocks(
    `${role}. Talk is cheap. Show me the code.`,
    introduction(today),
    `I build with ${builtWith.join(", ")}. ${amount(sum(year.counts))} contributions on ${link("GitHub", github)} in the last year.`,
    "## Nine products",
    list(
      rowsOfProducts.flat().map(({ project }) => {
        const links = linksOf(project).map(({ label, href }) => link(label, href));
        return `${toProject(project)}: ${inShort(project)} (${links.join(", ")})`;
      }),
    ),
    link(`All ${projects.length} projects`, "/code"),
    "## How I work",
    "Six steps from a note to a release, with the tools I use every day. The linked ones I built myself.",
    steps.map(({ title, tools }, i) => `${i + 1}. ${title}: ${tools.map(tool).join(", ")}`).join("\n"),
    `The machines: ${machines.map(({ name, does }) => `${name} (${does})`).join(", ")}`,
    "## Eight apps that run in the browser",
    "Flutter apps, compiled for the browser. There’s nothing to install.",
    list(demos.map((project) => `${toProject(project)}: ${inShort(project)}`)),
    "## Seven jobs since 2020",
    list(jobs.map((job) => `${job.title}, ${job.company}. ${periodOf(job)}.`)),
    link("Read about all seven", "/experience"),
    "## Notes from the build log",
    list(posts.map((post) => `${link(post.title, `/blog/${post.slug}`)}, ${minutes(post)}`)),
    link("All notes", "/blog"),
    "## Verses from the quiet hours",
    list(poems.map(({ slug, title, date }) => `${link(title, `/thoughts/${slug}`)}, ${longDate(date)}`)),
    link("All verses", "/thoughts"),
    "## Contact",
    list([link(mail, `mailto:${mail}`), ...elsewhere.map(({ label, href }) => link(label, href))]),
  ),
});

export function codePage(filter: Filter = "all"): Page {
  const shown = projects.filter((project) => inFilter(project, filter));
  const types = filters.filter(({ id }) => id !== "all").map(({ id, count }) => `${id} (${count})`);
  return {
    path: "/code",
    title: "Code",
    description: aboutProjects,
    text: blocks(
      `${projects.length} projects, ${liveCount} of them live or in stores. The newest come first.`,
      filter === "all"
        ? `To see only some of them, add ?type= and one of these to the address: ${types.join(", ")}`
        : `Only ${filters.find(({ id }) => id === filter)?.label}: ${shown.length} of ${projects.length}`,
      ...periodsOf(shown).flatMap(({ label, courses }) => [
        `## ${label}`,
        list(courses.flat().map((project) => `${toProject(project)} (${kindOf(project)}, ${project.date}): ${inShort(project)}`)),
      ]),
    ),
  };
}

export function projectPage(project: Project): Page {
  const { id, title, description, demo, install, terminal, usage, highlights, stack, pullRequest } = project;
  const weeks = weeksOf(id);
  const links = linksOf(project).map(({ label, href }) => link(label, href));
  return {
    path: `/code/${id}`,
    title,
    description: shorten(typographic(plainText(description)), 200),
    text: blocks(
      stateOf(project),
      typographic(description),
      pullRequest && `Pull request ${pullRequest.number}, ${pullRequest.status}: “${pullRequest.title}”`,
      list(demo ? [link("Open the app in the browser", `/apps/${demo}/`), ...links] : links),
      install && !terminal && `## Install\n\n${code(install)}`,
      (terminal || usage) && `## How to use it\n\n${code(terminal?.join("\n") ?? usage ?? "")}`,
      highlights?.length && `## What it does\n\n${list(highlights)}`,
      stack?.length && `## Built with\n\n${stack.join(", ")}`,
      weeks && `## The last 52 weeks\n\n${weeksInWords(weeks)}`,
    ),
  };
}

function weeksInWords(weeks: readonly number[]): string {
  const most = Math.max(...weeks);
  return `${amount(sum(weeks))} commits. The busiest week began on ${dayAndMonth(weekStart(weeks.indexOf(most)))}, with ${amount(most)}.`;
}

export const experience = (today: string): Page => ({
  path: "/experience",
  title: "Experience",
  description: about.experience,
  text: blocks(
    "Seven jobs since 2020, the newest first.",
    ...jobs.flatMap((job) => [
      `## ${job.company}`,
      `${job.title}. ${periodOf(job)}, ${lengthOf(monthsOf(job, today))}. ${job.type}. ${job.location}.`,
      job.description,
      list(job.highlights),
      `Skills: ${job.skills.join(", ")}`,
    ]),
  ),
});

export const writing = (posts: readonly PostCard[]): Page => ({
  path: "/blog",
  title: "Writing",
  description: about.blog,
  text: blocks(
    about.blog,
    list(posts.map((post) => `${link(post.title, `/blog/${post.slug}`)}, ${minutes(post)}. ${post.intro}`)),
  ),
});

/** The text of a post is Markdown already. Only its links to other pages of the site need the whole address. */
export const postPage = (post: Post, body: string): Page => ({
  path: `/blog/${post.slug}`,
  title: post.title,
  description: post.description,
  date: post.date,
  tags: post.tags,
  text: blocks(minutes(post), body.replaceAll("](/", `](${siteUrl}/`)),
});

export const thoughts = (poems: readonly PoemCard[]): Page => ({
  path: "/thoughts",
  title: "Intrusive Thoughts",
  description: about.thoughts,
  text: blocks(
    about.thoughts,
    list(poems.map(({ slug, title, date, opening }) => `${link(title, `/thoughts/${slug}`)}, ${longDate(date)}. ${opening.join(" / ")}`)),
  ),
});

/** Two spaces at the end of a line keep the next one from running into it. */
export const poemPage = ({ slug, title, date, description, verses }: Poem): Page => ({
  path: `/thoughts/${slug}`,
  title,
  description,
  date,
  text: blocks(`${longDate(date)}, ${verses.flat().length} lines`, ...verses.map((verse) => verse.join("  \n"))),
});

/** The list of all pages, in the form that llmstxt.org describes. */
export function listOfAll({ today, posts, poems }: Omit<Home, "year">): string {
  const entry = (name: string, path: string, says: string) => `[${name}](${markdownAddress(path)}): ${says}`;
  const product = new Set(rowsOfProducts.flat().map(({ project }) => project));
  const entries = (own: readonly Project[]) => list(own.map((project) => entry(project.title, `/code/${project.id}`, inShort(project))));
  return `${blocks(
    `# ${siteName}`,
    `> ${homeDescription(today)}`,
    `${HOW} To reach me, write to ${mail}.`,
    "## Pages",
    list([
      entry("Home", "/", "Who I am, nine products, how I work, and where to find me"),
      entry("Code", "/code", aboutProjects),
      entry("Experience", "/experience", about.experience),
      entry("Writing", "/blog", about.blog),
      entry("Intrusive Thoughts", "/thoughts", about.thoughts),
    ]),
    "## Products",
    entries([...product]),
    "## Writing",
    list(posts.map(({ slug, title, intro }) => entry(title, `/blog/${slug}`, intro))),
    "## Poems",
    list(poems.map(({ slug, title, opening }) => entry(title, `/thoughts/${slug}`, opening.join(" / ")))),
    "## Optional",
    entries(projects.filter((project) => !product.has(project))),
  )}\n`;
}
