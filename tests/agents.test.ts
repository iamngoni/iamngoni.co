//
//  iamngoni.dev
//  agents.test.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What programs get that read the site as Markdown: who gets it, whether all of it is there, and what never is. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { wantsMarkdown } from "../app/agents/accept";
import { answerInMarkdown, missingInMarkdown } from "../app/agents/answer";
import { addressOf, poemPage, postPage, write } from "../app/agents/pages";
import { sum } from "../app/lib/activity";
import { postCalled, postCards, textOf } from "../app/lib/blog";
import { demos } from "../app/lib/demos";
import { readFile } from "../app/lib/files";
import { jobs } from "../app/lib/jobs";
import { poemCalled, poemCards } from "../app/lib/poetry";
import { filters, inFilter, linksOf, projects } from "../app/lib/projects";
import { versesOf } from "../app/lib/reading";
import { markdownAddress, siteUrl } from "../app/lib/site";
import { fc } from "./pinned";

const root = new URL("../", import.meta.url);

/** What the programs send, as they were seen in 2026. */
const PROGRAMS = {
  "Claude Code and Copilot CLI": "text/markdown, text/html, */*",
  Cursor: "text/markdown,text/html;q=0.9,application/xhtml+xml;q=0.8,application/xml;q=0.7,image/webp;q=0.6,*/*;q=0.5",
  "Cursor, later": "text/markdown, text/plain;q=0.9, */*;q=0.8",
  OpenCode: "text/markdown;q=1.0, text/x-markdown;q=0.9, text/plain;q=0.8, text/html;q=0.7, */*;q=0.1",
  "Copilot in VS Code": "text/markdown, text/html;q=0.9, application/xhtml+xml;q=0.9, application/xml;q=0.8, */*;q=0.7",
  "nothing else": "text/markdown",
};
const EVERYBODY_ELSE = {
  Chrome:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
  Safari: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Firefox: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/png,image/svg+xml,*/*;q=0.8",
  "curl and fetch": "*/*",
  "any text": "text/*",
  "the page rather than Markdown": "text/html, text/markdown;q=0.5",
  "anything rather than Markdown": "text/markdown;q=0.2, */*;q=0.8",
  "no Markdown at all": "text/markdown;q=0, */*",
  "a number that is none": "text/markdown;q=much, text/html",
  "an empty wish": "",
};

const ask = (path: string, accept = "text/markdown", method = "GET") =>
  answerInMarkdown({ method, path, headers: new Headers({ accept }) });

async function read(path: string, accept?: string): Promise<string> {
  const answer = await ask(path, accept);
  assert.ok(answer, `${path} is not there`);
  assert.equal(answer.status, 200);
  assert.equal(answer.headers.get("content-type"), "text/markdown; charset=utf-8");
  assert.equal(answer.headers.get("vary"), "Accept");
  return answer.text();
}

/** Every page that everybody may read. */
const everyPath = [
  "/",
  "/code",
  "/experience",
  "/blog",
  "/thoughts",
  ...projects.map(({ id }) => `/code/${id}`),
  ...postCards().map(({ slug }) => `/blog/${slug}`),
  ...poemCards().map(({ slug }) => `/thoughts/${slug}`),
];

const locked = readdirSync(new URL("content/poetry/", root))
  .map((name) => readFile(name, readFileSync(new URL(`content/poetry/${name}`, root), "utf8")))
  .filter(({ meta }) => meta.protected === "true");

test("programs that name Markdown get it, and browsers never do", () => {
  for (const [who, accept] of Object.entries(PROGRAMS)) assert.equal(wantsMarkdown(accept), true, who);
  for (const [who, accept] of Object.entries(EVERYBODY_ELSE)) assert.equal(wantsMarkdown(accept), false, who);
  assert.equal(wantsMarkdown(null), false);
});

test("nobody gets Markdown who did not ask for it", async () => {
  const wish = fc.oneof(fc.string(), fc.constantFrom("text/html", "text/*", "*/*", "text/plain", "text/markdownish", "image/webp;q=0.3"));
  await fc.assert(
    fc.property(fc.array(wish, { maxLength: 8 }), (wishes) => {
      fc.pre(!wishes.some((one) => /text\/markdown\s*(;|,|$)/i.test(one)));
      assert.equal(wantsMarkdown(wishes.join(",")), false);
    }),
  );
});

test("the higher number wins, whatever the order and the spelling, and Markdown wins when both are the same", async () => {
  const weight = fc.integer({ min: 0, max: 1000 }).map((n) => n / 1000);
  await fc.assert(
    fc.property(weight, weight, fc.boolean(), fc.boolean(), fc.constantFrom("", " ", "  "), (markdown, page, first, loud, gap) => {
      const wishes = [`text/markdown;${gap}q=${markdown}`, `text/html${gap};q=${page}`, "image/webp"];
      const accept = (first ? wishes : wishes.reverse()).join(`,${gap}`);
      assert.equal(wantsMarkdown(loud ? accept.toUpperCase() : accept), markdown > 0 && markdown >= page);
    }),
  );
});

test("every page is there as Markdown, by asking for it and by its own address", async () => {
  for (const path of everyPath) {
    const text = await read(path);
    const { pathname } = new URL(markdownAddress(path));
    assert.equal(await read(pathname, "*/*"), text, pathname);
    const { meta, body } = readFile("page.md", text);
    assert.equal(meta.url, addressOf(path));
    assert.ok(meta.title && meta.description, path);
    const titles = body.replace(/^```[\s\S]*?^```/gm, "").match(/^# .+$/gm) ?? [];
    assert.deepEqual(titles, [`# ${meta.title}`], `${path} needs exactly one title`);
    assert.doesNotMatch(text, /undefined|\[object|NaN|\n{3,}/, path);
    // A program that has only this text cannot do anything with half an address
    assert.doesNotMatch(body, /\]\((?!https:\/\/|mailto:)/, path);
  }
});

test("search engines are told which form is the page", async () => {
  for (const path of everyPath) {
    const answer = await ask(new URL(markdownAddress(path)).pathname, "*/*");
    assert.equal(answer?.headers.get("link"), `<${addressOf(path)}>; rel="canonical"`);
  }
});

test("an address can be written the ways that programs try", async () => {
  const blog = await read("/blog");
  for (const path of ["/blog/", "/blog.md", "/blog/index.md", "/blog/index.html.md", "/Blog", "/blog?from=a/b.html"]) {
    assert.equal(await read(path), blog, path);
  }
  assert.equal(await read("/index.md", ""), await read("/"));
  assert.equal(await read("/index.html.md", ""), await read("/"));
  const [post] = postCards();
  assert.equal(await read(`/blog/${post.slug}-${post.date}`), await read(`/blog/${post.slug}`));
});

test("whatever is not here goes on to the site, and no address breaks anything", async () => {
  const elsewhere = ["/nothing", "/code/nothing", "/code/kanso/more", "/blog/nothing.md", "/experience/2020", "/code/kanso.md.md", "/%E0%A4%A", "/constructor", "/code/__proto__"];
  for (const path of elsewhere) assert.equal(await ask(path), undefined, path);
  assert.equal(await ask("/code", PROGRAMS.Cursor, "POST"), undefined);
  assert.ok(await ask("/code", PROGRAMS.Cursor, "HEAD"));
  for (const accept of Object.values(EVERYBODY_ELSE)) assert.equal(await ask("/code/kanso", accept), undefined, accept);
  await fc.assert(
    fc.asyncProperty(fc.string(), fc.boolean(), async (address, file) => {
      const answer = await ask(`/${address}${file ? ".md" : ""}`);
      assert.ok(!answer || answer.status === 200);
    }),
  );
});

test("a missing page says so in the form that was asked for", async () => {
  const at = (path: string, accept: string) =>
    missingInMarkdown(new Request(`${siteUrl}${path}`, { headers: { accept } }), new Headers({ "Cache-Control": "no-store" }));
  const answer = await at("/nothing", PROGRAMS.OpenCode);
  assert.equal(answer?.status, 404);
  assert.equal(answer?.headers.get("cache-control"), "no-store");
  const text = (await answer?.text()) ?? "";
  assert.match(text, /^# Not found\n/);
  assert.ok(text.includes(`${siteUrl}/llms.txt`) && !text.includes("nothing"));
  assert.equal((await at("/nothing.md", "*/*"))?.status, 404);
  assert.equal(await at("/nothing", EVERYBODY_ELSE.Safari), undefined);
});

test("a project has everything that its page has", async () => {
  for (const project of projects) {
    const text = await read(`/code/${project.id}`);
    for (const { href } of linksOf(project)) assert.ok(text.includes(`](${href})`), `${project.id}: ${href}`);
    for (const part of [...(project.highlights ?? []), ...(project.terminal ?? []), ...(project.usage?.split("\n") ?? [])]) {
      assert.ok(text.includes(part), `${project.id}: ${part}`);
    }
    if (project.stack) assert.ok(text.includes(project.stack.join(", ")), project.id);
    if (project.install) assert.ok(text.includes(project.install), project.id);
    assert.equal(text.includes(`${siteUrl}/apps/`), demos.includes(project), project.id);
  }
});

test("the list of projects has each of them once, and a filter shows its own", async () => {
  for (const { id: type, label } of filters) {
    const text = await read(type === "all" ? "/code" : `/code?type=${type}`);
    for (const project of projects) {
      const lines = text.split("\n").filter((line) => line.startsWith("- ") && line.includes(`(${addressOf(`/code/${project.id}`)})`));
      assert.equal(lines.length, inFilter(project, type) ? 1 : 0, `${project.id} in ${type}`);
    }
    if (type !== "all") assert.ok(text.includes(`Only ${label}: `));
  }
  assert.equal(await read("/code?type=nothing"), await read("/code"));
});

test("every job is told in full", async () => {
  const text = await read("/experience");
  for (const { company, title, description, highlights, skills } of jobs) {
    for (const part of [`## ${company}\n`, title, description, skills.join(", "), ...highlights]) assert.ok(text.includes(part), part);
  }
});

test("a post keeps its text as it was written", async () => {
  for (const { slug } of postCards()) {
    const post = postCalled(slug)!;
    const own = textOf(post);
    assert.ok(own.length > 1000 && !/^# /.test(own), slug);
    const { text } = postPage(post, own);
    assert.ok(text.endsWith(own.replaceAll("](/", `](${siteUrl}/`)), slug);
  }
});

test("a poem keeps its lines and its verses", async () => {
  for (const { slug } of poemCards()) {
    const poem = poemCalled(slug)!;
    const [, ...verses] = versesOf(poemPage(poem).text);
    assert.deepEqual(verses, poem.verses, slug);
  }
  const line = fc.array(fc.stringMatching(/^[a-z]{1,12}$/), { minLength: 1, maxLength: 9 }).map((words) => words.join(" "));
  await fc.assert(
    fc.property(line, fc.array(fc.array(line, { minLength: 1, maxLength: 6 }), { minLength: 1, maxLength: 8 }), (title, verses) => {
      const text = write(poemPage({ slug: "a", title, date: "2026-12-26", description: title, verses }));
      const { meta, body } = readFile("a.md", text);
      assert.equal(meta.title, title);
      assert.deepEqual(versesOf(body).slice(2, 2 + verses.length), verses);
      // Every line but the last of a verse ends with a break
      const breaks = body.split("\n").filter((one) => one.endsWith("  ")).length;
      assert.equal(breaks, sum(verses.map((verse) => verse.length - 1)));
    }),
  );
});

test("the list for programs has every page once, in the form that llmstxt.org asks for", async () => {
  const answer = await ask("/llms.txt", "*/*");
  assert.equal(answer?.headers.get("content-type"), "text/plain; charset=utf-8");
  const text = (await answer?.text()) ?? "";
  assert.match(text, /^# .+\n\n> .+\n\n/);
  assert.equal(text.match(/^# /gm)?.length, 1);
  const entries = text.split("\n").filter((line) => line.startsWith("- "));
  const addresses = entries.map((entry) => entry.match(/^- \[[^\]]+\]\((\S+)\): \S/)?.[1]);
  assert.deepEqual([...addresses].sort(), everyPath.map(markdownAddress).sort());
});

test("the poem that is not public is nowhere", async () => {
  assert.ok(locked.length > 0);
  const answers = [...everyPath, "/llms.txt", "/code?type=featured"].map((path) => ask(path).then((answer) => answer?.text() ?? ""));
  const texts = await Promise.all(answers);
  for (const { slug, name, title, body, meta } of locked) {
    for (const path of [slug, name, slug.toUpperCase()]) {
      for (const file of ["", ".md", "/index.md"]) assert.equal(await ask(`/thoughts/${path}${file}`), undefined, path + file);
    }
    for (const secret of [slug, title, meta.salt, body.trim().slice(0, 40)]) {
      assert.ok(secret && !texts.some((text) => text.toLowerCase().includes(secret.toLowerCase())), "it is mentioned somewhere");
    }
  }
});
