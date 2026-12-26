//
//  iamngoni.dev
//  site.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What the site is made of: its projects, its apps, its addresses, and what it says when something is missing. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { birdOf, demos, megabytesOf, windowOf } from "../app/lib/demos";
import { readFile } from "../app/lib/files";
import { jobs } from "../app/lib/jobs";
import { rowsOfProducts } from "../app/lib/products";
import {
  aroundIt,
  filters,
  inFilter,
  isFilter,
  linksOf,
  mixed,
  NARROWEST,
  nextTo,
  periodsOf,
  projectOf,
  projects,
  spareIn,
  stateOf,
  widthInWall,
} from "../app/lib/projects";
import { missing, seo } from "../app/lib/seo";
import { isModuleImportError, refreshAfterStaleAssetError } from "../app/lib/stale-assets";
import { machines, ownTools, steps } from "../app/lib/steps";
import { MACHINES } from "../app/pencil/makers/machines";
import { fc } from "./pinned";

const root = new URL("../", import.meta.url);
const some = fc.subarray([...projects]);

test("every project can be told from the others and is described", () => {
  assert.equal(new Set(projects.map(({ id }) => id)).size, projects.length);
  for (const project of projects) {
    assert.match(project.id, /^[a-z0-9-]+$/);
    assert.ok(project.description.length > 20, project.id);
    assert.ok(!project.featured || project.say, `${project.id} is featured and says nothing`);
    assert.ok(stateOf(project));
    for (const { href } of linksOf(project)) assert.match(href, /^https:\/\//, project.id);
    if (project.demo) assert.ok(existsSync(new URL(`public/apps/${project.demo}/index.html`, root)), project.id);
  }
});

test("the courses of the wall go down without a gap", () => {
  const courses = projects.map(({ course }) => course);
  assert.deepEqual([...courses].sort((a, b) => b - a), courses);
  assert.deepEqual([...new Set(courses)], Array.from({ length: courses[0] }, (_, i) => courses[0] - i));
});

test("no stone is lost, however the wall is laid", async () => {
  const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id).sort();
  await fc.assert(
    fc.property(some, (list) => {
      assert.deepEqual(ids(mixed(list)), ids(list));
      assert.deepEqual(ids(periodsOf(list).flatMap(({ courses }) => courses.flat())), ids(list));
    }),
  );
});

test("a piece of the wall always has its project in it", () => {
  for (const project of projects) {
    const piece = aroundIt(project);
    assert.equal(piece.length, 3);
    assert.ok(piece.flat().includes(project), project.id);
    assert.ok(piece.every((course) => course.length >= 1 && course.length <= 3));
  }
});

test("a piece of the wall fits on the narrowest phone, and keeps its project", () => {
  // Only the pages show one that have nothing else to show, see project/About.tsx
  const pictured = (id: string) => existsSync(new URL(`content/pictures/${id}.webp`, root));
  const shown = projects.filter(({ id, demo, terminal, usage }) => !(demo || terminal || usage || pictured(id)));
  assert.ok(shown.length > 0);
  for (const project of shown) {
    for (const course of aroundIt(project)) {
      const spare = spareIn(course, project);
      assert.notEqual(spare, project);
      const pair = course.filter((stone) => stone !== spare);
      assert.equal(pair.length, Math.min(2, course.length));
      // Two that lie next to each other, so no gap is left where the third one was
      if (pair.length === 2) assert.equal(course.indexOf(pair[1]) - course.indexOf(pair[0]), 1);
      const names = pair.map(({ title }) => title).join(" and ");
      assert.ok(
        widthInWall(pair, NARROWEST.beside) <= 1.04 * NARROWEST.room,
        `${names} are too wide next to each other. Give one of them a "short" name.`,
      );
    }
  }
});

test("one can walk through the whole wall", () => {
  let at = projects[0];
  const seen = new Set<string>();
  for (let i = 0; i < projects.length; i++) {
    seen.add(at.id);
    at = nextTo(at);
  }
  assert.equal(seen.size, projects.length);
  assert.equal(at, projects[0]);
});

test("a filter counts what it shows", () => {
  for (const { id, count } of filters) {
    assert.ok(isFilter(id));
    assert.equal(projects.filter((project) => inFilter(project, id)).length, count);
  }
  assert.ok(!isFilter("nothing"));
});

test("nine products come first, each with its picture, its drawing and its year", () => {
  const products = rowsOfProducts.flat();
  assert.deepEqual(
    products.map(({ project }) => project.id),
    ["dueo", "kanso", "zoba", "heimdall", "rerout", "mac-computer-use", "otis", "pushlog", "gridops"],
  );
  const there = (path: string) => readdirSync(new URL(`../${path}`, import.meta.url));
  const [phones, laptops, sketches] = ["content/pictures/phones", "content/pictures", "app/pencil/products"].map(there);
  for (const { project, phone, screens, weeks } of products) {
    assert.ok(project.featured && project.say, project.id);
    assert.ok(linksOf(project).length > 0, project.id);
    assert.equal(weeks.length, 52);
    for (const name of screens) {
      assert.ok((phone ? phones : laptops).includes(`${name}.webp`), `${name} has no picture`);
      assert.ok(sketches.includes(`${name}.json`), `${name} has no drawing`);
    }
  }
  // Nothing is left over from a product that is no longer there
  const names = products.flatMap(({ screens }) => screens);
  assert.deepEqual(sketches.sort(), names.map((name) => `${name}.json`).sort());
});

test("six steps lead to a release, and the five tools I made myself have a page", () => {
  assert.equal(steps.length, 6);
  const tools = steps.flatMap((step) => step.tools);
  assert.equal(new Set(tools.map(({ name }) => name)).size, tools.length);
  assert.ok(steps.every(({ title, tools: own }) => title && own.length) && tools.every(({ name, does }) => name && does));
  assert.equal(ownTools.length, 5, "the page says how many there are");
  for (const { name, own } of ownTools) assert.equal(projectOf(own!)?.title, name);
  assert.deepEqual(machines.map(({ machine }) => machine).sort(), Object.keys(MACHINES).sort());
});

test("eight apps have a bird each", () => {
  assert.equal(demos.length, 8);
  assert.deepEqual(demos.map(({ id }) => birdOf(id)), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(projects.filter(({ demo }) => demo).length, 8);
  for (const app of demos) assert.ok(megabytesOf(app.id) > 0 && windowOf(app).width > 0);
  assert.equal(birdOf("kanso"), -1);
});

test("a poem that is not public keeps what is needed to open it, and stays out of the lists", () => {
  const folder = new URL("content/poetry/", root);
  const locked = readdirSync(folder)
    .map((name) => readFile(name, readFileSync(new URL(name, folder), "utf8")))
    .filter(({ meta }) => meta.protected === "true");
  assert.ok(locked.length > 0);
  const map = readFileSync(new URL("public/sitemap.xml", root), "utf8");
  for (const { slug, meta, body } of locked) {
    assert.equal(meta.listed, "false");
    for (const name of ["kdf", "iterations", "salt", "iv"]) assert.ok(meta[name], name);
    assert.match(body.replace(/\s/g, ""), /^[A-Za-z0-9+/]+=*$/);
    assert.ok(!map.includes(slug));
  }
});

test("search engines find every page", () => {
  const map = readFileSync(new URL("public/sitemap.xml", root), "utf8");
  for (const path of ["/", "/code", "/experience", "/blog", "/thoughts"]) assert.ok(map.includes(`<loc>https://iamngoni.dev${path}</loc>`), path);
  for (const { id } of projects) assert.ok(map.includes(`/code/${id}</loc>`), id);
});

test("a page says what it is, and a missing one says so", () => {
  const { meta, links } = seo({ title: "Kanso", description: "Notes", path: "/code/kanso" });
  assert.deepEqual(links, [
    { rel: "canonical", href: "https://iamngoni.dev/code/kanso" },
    { rel: "alternate", type: "text/markdown", href: "https://iamngoni.dev/code/kanso.md" },
  ]);
  assert.ok(meta.some((tag) => "title" in tag && tag.title === "Kanso | Ngonidzashe Mangudya"));
  const hidden = seo({ description: "", path: "/", hidden: true });
  assert.ok(hidden.meta.some((tag) => "content" in tag && tag.content === "noindex, nofollow"));
  assert.deepEqual(hidden.links.map(({ rel }) => rel), ["canonical"]);
  assert.ok(missing("Not found").meta.some((tag) => "content" in tag && tag.content?.startsWith("noindex")));
  assert.equal(projectOf("nothing"), undefined);
});

test("only a script that is gone means that the site was updated", () => {
  assert.ok(isModuleImportError(new TypeError("Failed to fetch dynamically imported module: https://a/b.js")));
  assert.ok(isModuleImportError(new TypeError("Importing a module script failed.")));
  assert.ok(isModuleImportError("error loading dynamically imported module"));
  assert.ok(!isModuleImportError(new Error("boom")));
  assert.ok(!isModuleImportError(undefined));
});

test("a page of an older version loads itself again, but only once", () => {
  assert.equal(refreshAfterStaleAssetError(), false);
  const kept = new Map<string, string>();
  const asked: string[] = [];
  const at = (href: string, sessionStorage: Partial<Storage>) =>
    Object.assign(globalThis, { window: { location: { href, replace: (to: string) => asked.push(to) }, sessionStorage } });
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
  try {
    at("https://iamngoni.dev/code?kind=web", storage);
    assert.equal(refreshAfterStaleAssetError(), true);
    assert.match(asked[0], /^https:\/\/iamngoni\.dev\/code\?kind=web&__refresh=\d+$/);
    // A moment later, and on the page that was loaded again, it does not try a second time
    assert.equal(refreshAfterStaleAssetError(), false);
    kept.clear();
    at(asked[0], storage);
    assert.equal(refreshAfterStaleAssetError(), false);
    // Without a place to remember it, the address alone keeps it from going round in circles
    const closed = () => {
      throw new Error("no storage");
    };
    at("https://iamngoni.dev/code", { getItem: closed, setItem: closed });
    assert.equal(refreshAfterStaleAssetError(), true);
    assert.equal(asked.length, 2);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});

test("every job says what was done", () => {
  assert.equal(jobs.length, 7);
  for (const { id, description, highlights, skills } of jobs) {
    assert.match(id, /^[a-z]+$/);
    assert.ok(description && highlights.length && skills.length, id);
  }
});
