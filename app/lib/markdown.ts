//
//  iamngoni.dev
//  markdown.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * How the posts are turned into components. This runs while the site is built (app.config.ts), so none
 * of it travels to the reader. It imports by relative paths, because the short ones do not work there.
 */
import type { Options } from "@mdx-js/rollup";
import bash from "highlight.js/lib/languages/bash";
import dart from "highlight.js/lib/languages/dart";
import ini from "highlight.js/lib/languages/ini";
import kotlin from "highlight.js/lib/languages/kotlin";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import yaml from "highlight.js/lib/languages/yaml";
import rehypeHighlight from "rehype-highlight";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { typographic } from "./files";
import { anchorsOf } from "./reading";

/** What Markdown and HTML trees have in common, as far as it is needed here. */
interface Node {
  type: string;
  value?: string;
  depth?: number;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

const each = (node: Node, visit: (node: Node) => void): void => {
  visit(node);
  for (const child of node.children ?? []) each(child, visit);
};

const textOf = (node: Node): string => node.value ?? (node.children ?? []).map(textOf).join("");

const all = (tree: Node, name: string): Node[] => {
  const found: Node[] = [];
  each(tree, (node) => node.tagName === name && found.push(node));
  return found;
};

/** The page writes the title itself. */
const withoutTitle = () => (tree: Node) => {
  const at = tree.children?.findIndex(({ type }) => type !== "mdxjsEsm" && type !== "yaml") ?? -1;
  const first = tree.children?.[at];
  if (first?.type === "heading" && first.depth === 1) tree.children?.splice(at, 1);
};

/** These begin a new text. What stands before them says nothing about their first quotation mark. */
const BLOCKS = new Set(["paragraph", "heading", "tableCell", "break"]);

/** Real quotation marks and apostrophes, but not in code. */
const withRealMarks = () => (tree: Node) => {
  let before = "";
  each(tree, (node) => {
    if (BLOCKS.has(node.type)) before = "";
    if (node.type === "text" && node.value) node.value = typographic(node.value, before);
    if (node.value) before = node.value.slice(-1);
  });
};

/** The headings of the second level get addresses, so that the names beside the tower lead to them. */
const withAnchors = () => (tree: Node) => {
  const headings = all(tree, "h2");
  const anchors = anchorsOf(headings.map(textOf));
  headings.forEach((heading, i) => {
    heading.properties = { ...heading.properties, id: anchors[i] };
  });
};

/**
 * On a phone every row of a table becomes a few lines, each with the name of its column. The roles say
 * that it still is a table, because browsers forget it when the look changes.
 */
const withNamedCells = () => (tree: Node) => {
  for (const table of all(tree, "table")) {
    const names = all(table, "th").map(textOf);
    const give = (tag: string, role: string) => {
      for (const node of all(table, tag)) node.properties = { ...node.properties, role };
    };
    give("table", "table");
    for (const tag of ["thead", "tbody"]) give(tag, "rowgroup");
    give("tr", "row");
    give("th", "columnheader");
    for (const row of all(table, "tr")) {
      all(row, "td").forEach((cell, i) => {
        cell.properties = { ...cell.properties, role: "cell", "data-label": names[i] };
      });
    }
  }
};

const isComment = ({ properties }: Node) =>
  /hljs-(comment|quote)/.test(String([properties?.className ?? ""].flat().join(" ")));

/** Takes the marks away from everything that is not a comment, and joins the texts again. */
const plain = (nodes: Node[]): Node[] =>
  nodes
    .flatMap((node) => (node.tagName === "span" && !isComment(node) ? plain(node.children ?? []) : [node]))
    .reduce<Node[]>((out, node) => {
      const last = out[out.length - 1];
      if (last?.type === "text" && node.type === "text") last.value = `${last.value}${node.value}`;
      else out.push({ ...node });
      return out;
    }, []);

/** The pencil only has two tones for code: comments are lighter than the rest. */
const onlyComments = () => (tree: Node) => {
  for (const code of all(tree, "code")) code.children = plain(code.children ?? []);
};

export const markdown: Pick<Options, "remarkPlugins" | "rehypePlugins"> = {
  remarkPlugins: [remarkFrontmatter, remarkGfm, withoutTitle, withRealMarks],
  rehypePlugins: [
    [
      rehypeHighlight,
      {
        languages: {
          bash,
          dart,
          kotlin,
          python,
          rust,
          sh: bash,
          shell: bash,
          sql,
          swift,
          toml: ini,
          ts: typescript,
          tsx: typescript,
          typescript,
          yaml,
        },
        plainText: ["json", "md", "text", "txt"],
      },
    ],
    onlyComments,
    withAnchors,
    withNamedCells,
  ],
};
