//
//  iamngoni.dev
//  ssr.tsx
//
//  Created by Ngonidzashe Mangudya on 04/12/2025.
//  Copyright (c) 2025 Codecraft Solutions.
//
/** Answers every request for a page. Files are not asked for here: app.config.ts says which. */
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { getRouterManifest } from "@tanstack/react-start/router-manifest";
import { createRouter } from "./router";

/**
 * What is missing now may be there in a minute, while a new version spreads from server to server. So
 * neither Cloudflare nor a browser may keep that answer.
 */
const answer: typeof defaultStreamHandler = (context) => {
  if (context.router.state.statusCode >= 400) context.responseHeaders.set("Cache-Control", "no-store");
  return defaultStreamHandler(context);
};

export default createStartHandler({ createRouter, getRouterManifest })(answer);
