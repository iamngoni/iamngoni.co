//
//  iamngoni.dev
//  answer.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Answers programs that would rather read a page than look at it. They get it as Markdown when their Accept
 * header asks for that, or when they add .md to its address. Whatever is not known here goes on to the drawn
 * site, which also says what is missing. The poem that is not public is never known here.
 */
import { today } from "~/lib/dates";
import { isFilter, projectOf } from "~/lib/projects";
import { listForPrograms } from "~/lib/site";
import { wantsMarkdown } from "./accept";
import type { Page } from "./pages";

const MARKDOWN = "text/markdown; charset=utf-8";
/** "/blog.md", and "/blog/index.md" for programs that look for the file in a folder. */
const FILE = /(\/index(\.html)?)?\.md$/;

/** What is asked for, as far as it matters here. */
interface Asked {
  readonly method: string;
  /** With what follows the question mark. */
  readonly path: string;
  readonly headers: Headers;
}

const splitAddress = (path: string) => {
  const [address, query = ""] = path.split("?", 2);
  return { address, query };
};

const asksForMarkdown = ({ path, headers }: Pick<Asked, "path" | "headers">) =>
  FILE.test(splitAddress(path).address) || wantsMarkdown(headers.get("accept"));

export async function answerInMarkdown(asked: Asked): Promise<Response | undefined> {
  if (asked.method !== "GET" && asked.method !== "HEAD") return undefined;
  const { address, query } = splitAddress(asked.path);
  if (address === new URL(listForPrograms).pathname) return allPages();
  if (!asksForMarkdown(asked)) return undefined;
  const page = await pageAt(address.replace(FILE, ""), new URLSearchParams(query));
  if (!page) return undefined;
  const { addressOf, write } = await import("./pages");
  return new Response(write(page), {
    headers: {
      "Content-Type": MARKDOWN,
      // Search engines keep the drawn page, and not both
      Link: `<${addressOf(page.path)}>; rel="canonical"`,
      Vary: "Accept",
    },
  });
}

/** For an address where nothing is, when the site has said so. */
export async function missingInMarkdown(request: Request, headers: Headers): Promise<Response | undefined> {
  const { pathname } = new URL(request.url);
  if (!asksForMarkdown({ path: pathname, headers: request.headers })) return undefined;
  headers.set("Content-Type", MARKDOWN);
  return new Response((await import("./pages")).missing, { status: 404, headers });
}

async function allPages(): Promise<Response> {
  const [{ listOfAll }, { postCards }, { poemCards }] = await Promise.all([
    import("./pages"),
    import("~/lib/blog"),
    import("~/lib/poetry"),
  ]);
  const text = listOfAll({ today: today(), posts: postCards(), poems: poemCards() });
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/** The page at an address, found the way the routes find it. */
async function pageAt(address: string, query: URLSearchParams): Promise<Page | undefined> {
  const [section = "", name, ...more] = address.split("/").filter(Boolean);
  if (more.length) return undefined;
  const pages = await import("./pages");
  switch (section.toLowerCase()) {
    case "":
      return home();
    case "code": {
      const type = query.get("type");
      if (name === undefined) return pages.codePage(isFilter(type) ? type : "all");
      const project = projectOf(name);
      return project && pages.projectPage(project);
    }
    case "experience":
      return name === undefined ? pages.experience(today()) : undefined;
    case "blog": {
      const { postCalled, postCards, textOf } = await import("~/lib/blog");
      if (name === undefined) return pages.writing(postCards());
      const post = postCalled(name);
      return post && pages.postPage(post, textOf(post));
    }
    case "thoughts": {
      const { poemCalled, poemCards } = await import("~/lib/poetry");
      if (name === undefined) return pages.thoughts(poemCards());
      const poem = poemCalled(name);
      return poem && !poem.locked ? pages.poemPage(poem) : undefined;
    }
    default:
      return undefined;
  }
}

async function home(): Promise<Page> {
  const [pages, { lastYear }, { postCards }, { poemCards }] = await Promise.all([
    import("./pages"),
    import("~/lib/contributions"),
    import("~/lib/blog"),
    import("~/lib/poetry"),
  ]);
  const [posts, poems] = [postCards().slice(0, 4), poemCards().slice(0, 4)];
  return pages.home({ today: today(), year: await lastYear(), posts, poems });
}
