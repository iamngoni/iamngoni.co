//
//  iamngoni.dev
//  words.test.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Texts: how files are read, how long a text is, and where its parts begin. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import mdx from "@mdx-js/rollup";
import { plainText, readFile, readFiles, shorten, typographic } from "../app/lib/files";
import { markdown } from "../app/lib/markdown";
import { anchorsOf, coursesAbove, lengthOf, openingOf, versesOf } from "../app/lib/reading";
import { longestLine, OVER_POEM, titleSize, widthOf } from "../app/lib/titles";
import { fc } from "./pinned";

const folder = (name: string) => new URL(`../content/${name}/`, import.meta.url);
const textsIn = (name: string) =>
  Object.fromEntries(
    readdirSync(folder(name)).map((file) => [`/content/${name}/${file}`, readFileSync(new URL(file, folder(name)), "utf8")]),
  );

const word = fc.stringMatching(/^[a-z]{1,12}$/);
const line = fc.array(word, { minLength: 1, maxLength: 9 }).map((words) => words.join(" "));

test("a file gives back what stands at its top", async () => {
  await fc.assert(
    fc.property(line, line, fc.constantFrom('"', "'", ""), (title, body, mark) => {
      const file = readFile("/content/blog/some-post-2026-04-15.mdx?raw", `---\ntitle: ${mark}${title}${mark}\n---\n\n${body}\n`);
      assert.equal(file.title, title);
      assert.equal(file.body, body);
      assert.equal(file.slug, "some-post");
      assert.equal(file.name, "some-post-2026-04-15");
      assert.equal(file.date, "2026-04-15");
      assert.equal(file.path, "/content/blog/some-post-2026-04-15.mdx");
    }),
  );
});

test("a file without a top gets its title from its heading or its name", () => {
  assert.equal(readFile("a/still-becoming-2026-06-01.md", "One line").title, "Still Becoming");
  assert.equal(readFile("a/still-becoming-2026-06-01.md", "# Another name\n\nOne line").title, "Another name");
  assert.equal(readFile("a/plain.md", "One line").date, "");
});

test("the newest file comes first", () => {
  const files = readFiles({ "a-2026-01-02.md": "", "b-2026-03-01.md": "", "c-2025-12-31.md": "" });
  assert.deepEqual(files.map(({ slug }) => slug), ["b", "a", "c"]);
});

test("quotation marks get their real shape and nothing else changes", async () => {
  assert.equal(typographic(`"It's fine," I said. ("Really?")`), "“It’s fine,” I said. (“Really?”)");
  assert.equal(typographic('"', "word"), "”");
  await fc.assert(
    fc.property(fc.string(), (text) => {
      const out = typographic(text);
      assert.equal(out.length, text.length);
      assert.doesNotMatch(out, /["']/);
      assert.equal(typographic(out), out);
    }),
  );
});

test("plain text has no marks of Markdown", () => {
  assert.equal(
    plainText("## A **bold** [link](https://a.b) and `code`,\n- _one_\n- snake_case"),
    "A bold link and code, one snake_case",
  );
});

test("a shortened text fits and is the start of the whole one", async () => {
  await fc.assert(
    fc.property(fc.array(line, { minLength: 1, maxLength: 12 }), fc.integer({ min: 20, max: 200 }), (lines, most) => {
      const text = `${lines.join(". ")}.`;
      const short = shorten(text, most);
      assert.ok(short.length <= most + 3);
      assert.ok(text.startsWith(short.replace(/\.\.\.$/, "")));
    }),
  );
});

test("every heading has an address of its own", async () => {
  assert.deepEqual(anchorsOf(["Two edges", "Two edges", "“Don't”", "!?"]), ["two-edges", "two-edges-2", "dont", "part"]);
  await fc.assert(
    fc.property(fc.array(fc.string(), { maxLength: 30 }), (names) => {
      const anchors = anchorsOf(names);
      assert.equal(new Set(anchors).size, names.length);
      for (const anchor of anchors) assert.match(anchor, /^[\p{L}\p{N}-]+$/u);
      assert.deepEqual(anchorsOf(names.map((name) => typographic(name))), anchors);
    }),
  );
});

test("the names beside a tower lead to the headings of the post", async () => {
  const { transform } = mdx(markdown);
  for (const [path, text] of Object.entries(textsIn("blog"))) {
    const { body } = readFile(path, text);
    const compiled = (await transform(text, path)) as { code: string };
    const ids = [...compiled.code.matchAll(/_components\.h2, \{\s*id: "([^"]+)"/g)].map(([, id]) => id);
    assert.deepEqual(lengthOf(body).parts.map(({ anchor }) => anchor), ids, path);
  }
});

test("a longer text never has fewer courses, and its parts lie in their order", async () => {
  await fc.assert(
    fc.property(fc.array(fc.tuple(line, fc.array(line, { maxLength: 40 })), { maxLength: 8 }), (parts) => {
      const text = parts.map(([name, lines]) => `## ${name}\n\n${lines.join("\n")}`).join("\n\n");
      const length = lengthOf(text);
      const more = lengthOf(`${text}\n\nand a few more words`);
      assert.ok(length.minutes >= 1 && length.courses >= 4);
      assert.ok(more.courses >= length.courses && more.minutes >= length.minutes);
      assert.equal(length.parts.length, parts.length);
      length.parts.forEach(({ course }, i) => assert.ok(course >= (length.parts[i - 1]?.course ?? 2)));
    }),
  );
});

test("a heading inside of code is no part", () => {
  assert.equal(lengthOf("```md\n## Not one\n```\n\n## One").parts.length, 1);
});

test("scrolling down never takes courses away", async () => {
  const stops = [
    { top: 100, course: 0 },
    { top: 300, course: 10 },
    { top: 300, course: 12 },
    { top: 700, course: 20 },
  ];
  assert.equal(coursesAbove(stops, 0), 0);
  assert.equal(coursesAbove(stops, 200), 5);
  assert.equal(coursesAbove(stops, 500), 16);
  assert.equal(coursesAbove(stops, 9000), 20);
  const rising = fc
    .array(fc.tuple(fc.nat(400), fc.nat(9)), { minLength: 1, maxLength: 12 })
    .map((steps) => {
      let top = 0;
      let course = 0;
      return steps.map(([down, up]) => ({ top: (top += down), course: (course += up) }));
    });
  await fc.assert(
    fc.property(rising, fc.nat(5000), fc.nat(500), (own, at, further) => {
      const before = coursesAbove(own, at);
      const after = coursesAbove(own, at + further);
      assert.ok(before <= after);
      assert.ok(after <= own[own.length - 1].course);
    }),
  );
});

test("a poem keeps its lines and loses only empty ones", async () => {
  await fc.assert(
    fc.property(fc.array(fc.array(line, { minLength: 1, maxLength: 6 }), { maxLength: 8 }), fc.integer({ min: 2, max: 4 }), (verses, gap) => {
      assert.deepEqual(versesOf(verses.map((verse) => verse.join("\n")).join("\n".repeat(gap))), verses);
    }),
  );
});

test("a poem opens with its first sentence, and with at most three lines", async () => {
  assert.deepEqual(openingOf([["Tomorrow,", "there is a chance that I will be a man."], ["More"]]), [
    "Tomorrow,",
    "there is a chance that I will be a man.",
  ]);
  assert.deepEqual(openingOf([["No.", "Not yet, she said."], ["More"]]), ["No.", "Not yet, she said."]);
  await fc.assert(
    fc.property(fc.array(fc.array(line, { minLength: 1 }), { minLength: 1 }), fc.integer({ min: 1, max: 5 }), (verses, most) => {
      const opening = openingOf(verses, most);
      assert.ok(opening.length >= 1 && opening.length <= most);
      assert.deepEqual(opening, verses.flat().slice(0, opening.length));
    }),
  );
});

test("a title fits into its room in one line or in two", async () => {
  await fc.assert(
    fc.property(line, fc.boolean(), (name, poem) => {
      const room = poem ? OVER_POEM : undefined;
      const longest = longestLine(name, room);
      assert.ok(longest <= widthOf(name) + 1e-9);
      assert.ok(name.split(" ").every((own) => widthOf(own) <= longest + 1e-9));
      const { big, small } = titleSize(name, room);
      const { wide, phone, most } = room ?? { wide: 474, phone: 330, most: [120, 76] };
      assert.ok(big <= most[0] && big * longest <= wide + 1e-9);
      assert.ok(small <= most[1] && small * longest <= phone + 1e-9);
    }),
  );
});
