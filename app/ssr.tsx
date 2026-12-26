//
//  iamngoni.dev
//  ssr.tsx
//
//  Created by Ngonidzashe Mangudya on 04/12/2025.
//  Copyright (c) 2025 Codecraft Solutions.
//
/**
 * Answers every request for a page. Files are not asked for here: app.config.ts says which. Programs that
 * ask for Markdown are answered first, see agents/answer.ts, and everybody else gets the drawn page.
 */
import { createStartHandler, defaultStreamHandler, defineEventHandler } from "@tanstack/react-start/server";
import { getRouterManifest } from "@tanstack/react-start/router-manifest";
import { answerInMarkdown, missingInMarkdown } from "./agents/answer";
import { createRouter } from "./router";

type Context = Parameters<typeof defaultStreamHandler>[0];

/** What the head of the page says to programs, for those that only read what comes before the page. */
const forPrograms = ({ router }: Context) =>
  router.state.matches
    .flatMap(({ links }) => links ?? [])
    .flatMap((link) =>
      link?.rel === "alternate" || link?.rel === "describedby"
        ? [`<${link.href}>; rel="${link.rel}"; type="${link.type}"`]
        : [],
    )
    .join(", ");

const answer: typeof defaultStreamHandler = async (context) => {
  const { request, responseHeaders, router } = context;
  const { statusCode } = router.state;
  // The same address has two forms, and whoever keeps an answer must keep them apart
  responseHeaders.append("Vary", "Accept");
  const links = forPrograms(context);
  if (links) responseHeaders.set("Link", links);
  // What is missing now may be there in a minute, while a new version spreads from server to server. So
  // neither Cloudflare nor a browser may keep that answer.
  if (statusCode >= 400) responseHeaders.set("Cache-Control", "no-store");
  const missing = statusCode === 404 && (await missingInMarkdown(request, responseHeaders));
  return missing || defaultStreamHandler(context);
};

const page = createStartHandler({ createRouter, getRouterManifest })(answer);

export default defineEventHandler(async (event) => (await answerInMarkdown(event)) ?? page(event));
