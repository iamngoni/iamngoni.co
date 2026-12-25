//
//  iamngoni.dev
//  shares.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Every page has the picture that other places show beside a link to it, in the size that it says. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readFile } from "../app/lib/files";
import { projects } from "../app/lib/projects";
import { seo } from "../app/lib/seo";
import { defaultOgImage, siteUrl } from "../app/lib/site";

const root = new URL("../", import.meta.url);
const files = (name: string) =>
  readdirSync(new URL(`content/${name}/`, root))
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => readFile(file, readFileSync(new URL(`content/${name}/${file}`, root), "utf8")));
const isPrivate = ({ meta }: { meta: Record<string, string> }) => meta.protected === "true" || meta.listed === "false";

const posts = files("blog");
const poems = files("poetry");
/** The addresses of all pages with a picture that the script drew. */
const drawn = [
  "/home",
  "/code",
  "/experience",
  "/blog",
  "/thoughts",
  ...projects.map(({ id }) => `/code/${id}`),
  ...posts.filter(({ meta }) => !meta.image).map(({ slug }) => `/blog/${slug}`),
  ...poems.filter((poem) => !poem.meta.image && !isPrivate(poem)).map(({ slug }) => `/thoughts/${slug}`),
];

/** Width and height from the first bytes of a PNG or JPEG file. */
function sizeOf(file: URL): [number, number] {
  const bytes = readFileSync(file);
  if (bytes.readUInt32BE(0) === 0x89504e47) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  assert.equal(bytes.readUInt16BE(0), 0xffd8, `${file} is neither a PNG nor a JPEG`);
  let at = 2;
  // The part that says how big it is comes after a few others
  while (!(bytes[at + 1] >= 0xc0 && bytes[at + 1] <= 0xc3)) at += 2 + bytes.readUInt16BE(at + 2);
  return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
}

test("every page has a share picture, and there is none too many", () => {
  const there = readdirSync(new URL("public/share/", root), { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".png"))
    .map((name) => `/${name.slice(0, -4)}`);
  assert.deepEqual(there.sort(), [...drawn].sort(), "npx pnpm@10.11.0 run shares <name> draws a new one");
  for (const name of drawn) {
    const file = new URL(`public/share${name}.png`, root);
    assert.deepEqual(sizeOf(file), [1200, 630], name);
    // Some places leave out what is bigger than this
    assert.ok(readFileSync(file).length < 300_000, name);
  }
});

test("a post or poem with a picture of its own says how big it is and what it shows", () => {
  const own = [...posts, ...poems].filter(({ meta }) => meta.image);
  assert.ok(own.length > 5);
  for (const { meta, name } of own) {
    const file = new URL(`public${meta.image}`, root);
    assert.ok(existsSync(fileURLToPath(file)), `${name}: ${meta.image}`);
    const [width, height] = sizeOf(file);
    assert.deepEqual([meta.imageWidth ?? "1200", meta.imageHeight ?? "630"], [String(width), String(height)], name);
    assert.ok(meta.imageAlt, `${name}: imageAlt says what there is to see`);
  }
});

test("a private poem has no picture", () => {
  const locked = poems.filter(isPrivate);
  assert.ok(locked.length > 0);
  for (const { slug, meta } of locked) {
    assert.equal(meta.image, undefined);
    assert.ok(!existsSync(fileURLToPath(new URL(`public/share/thoughts/${slug}.png`, root))));
  }
});

test("a page names its picture: its own, the drawn one, or the one of the home page", () => {
  const about = { title: "Kanso", description: "Notes", path: "/code/kanso" };
  const said = (page: Parameters<typeof seo>[0], key: string) =>
    seo(page).meta.flatMap((tag) => ("property" in tag && tag.property === key ? [tag.content] : []));

  assert.deepEqual(said({ ...about, drawn: "A stone" }, "og:image"), [`${siteUrl}/share/code/kanso.png`]);
  assert.deepEqual(said({ ...about, drawn: "A stone" }, "og:image:alt"), ["A stone"]);
  const image = { src: "/images/own.jpg", width: "800", height: "400" };
  assert.deepEqual(said({ ...about, drawn: "A stone", image }, "og:image"), [`${siteUrl}/images/own.jpg`]);
  assert.deepEqual(said({ ...about, drawn: "A stone", image }, "og:image:alt"), []);
  assert.deepEqual(said({ ...about, image }, "og:image:width"), ["800"]);
  assert.deepEqual(said(about, "og:image"), [defaultOgImage]);
  assert.deepEqual(said(about, "og:image:height"), ["630"]);
});
