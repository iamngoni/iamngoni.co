//
//  iamngoni.dev
//  seo.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What search engines and shared links show about a page. Every route's `head` goes through here. */
import { markdownAddress, pageTitle, siteName, siteUrl, twitterCreator } from "./site";

interface Picture {
  src: string;
  alt?: string;
  width?: string;
  height?: string;
}

interface Page {
  /** Without the name of the site. Left out, the page carries the site's own title. */
  title?: string;
  whole?: string;
  description: string;
  path: string;
  /** Its own picture, for places that show one beside a link. */
  image?: Picture;
  /** What there is to see on the picture that scripts/draw-shares.ts made for it. */
  drawn?: string;
  article?: { date: string; tags?: readonly string[] };
  /** Search engines leave it out, and it has no Markdown. */
  hidden?: boolean;
}

/** A page without a picture has the one of the home page. */
const HOME: Picture = {
  src: "/share/home.png",
  alt: "The conical tower and the great wall of Great Zimbabwe, drawn in pencil. Talk is cheap. Show me the code.",
};

export function seo({ title, whole, description, path, image, drawn, article, hidden }: Page) {
  const name = whole ?? pageTitle(title ?? "");
  const url = `${siteUrl}${path === "/" ? "" : path}`;
  const { src, alt, width = "1200", height = "630" } =
    image ?? (drawn ? { src: `/share${path}.png`, alt: drawn } : HOME);
  const picture = new URL(src, siteUrl).toString();

  return {
    meta: [
      { title: name },
      { name: "description", content: description },
      { name: "robots", content: hidden ? "noindex, nofollow" : "index, follow" },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:url", content: url },
      { property: "og:title", content: name },
      { property: "og:description", content: description },
      { property: "og:image", content: picture },
      { property: "og:image:width", content: width },
      { property: "og:image:height", content: height },
      { property: "og:site_name", content: siteName },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:url", content: url },
      { name: "twitter:title", content: name },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: picture },
      { name: "twitter:creator", content: twitterCreator },
      ...(alt
        ? [
            { property: "og:image:alt", content: alt },
            { name: "twitter:image:alt", content: alt },
          ]
        : []),
      ...(article ? [{ property: "article:published_time", content: article.date }] : []),
      ...(article?.tags ?? []).map((tag) => ({ property: "article:tag", content: tag })),
    ],
    links: [
      { rel: "canonical", href: url },
      ...(hidden ? [] : [{ rel: "alternate", type: "text/markdown", href: markdownAddress(path) }]),
    ],
  };
}

/** For an address where nothing is. */
export const missing = (title: string) => ({
  meta: [{ title: pageTitle(title) }, { name: "robots", content: "noindex, follow" }],
});
