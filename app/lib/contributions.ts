//
//  iamngoni.dev
//  contributions.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The contributions of the last 365 days. Nobody waits for the service that counts them: a page gets
 * what was fetched last, or what was there when the site was built, and newer numbers are fetched
 * after the page has been sent. Runs only on the server.
 */
import { getEvent } from "@tanstack/react-start/server";
import kept from "../../content/activity/contributions.json";
import type { Year } from "./activity";
import { yearFrom } from "./year";

const SERVICE = "https://github-contributions-api.jogruber.de/v4/iamngoni?y=last";
/** Only a name in the cache. Nothing answers at this address. */
const NAME = "https://iamngoni.dev/kept/contributions";
const FRESH = 3 * 3_600_000;
const KEEP = 30 * 86_400;

interface Kept {
  at: number;
  year: Year;
}

const storage = () => (globalThis as { caches?: { default?: Cache } }).caches?.default;

async function fetchYear(): Promise<void> {
  const answer = await fetch(SERVICE, { signal: AbortSignal.timeout(8000) });
  if (!answer.ok) return;
  const year = yearFrom(await answer.json());
  if (!year) return;
  const body: Kept = { at: Date.now(), year };
  await storage()?.put(
    NAME,
    new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json", "cache-control": `public, max-age=${KEEP}` },
    }),
  );
}

export async function lastYear(): Promise<Year> {
  const found = await storage()?.match(NAME).catch(() => undefined);
  const last = found && ((await found.json()) as Kept);
  if (storage() && (!last || Date.now() - last.at > FRESH)) {
    const later = fetchYear().catch(() => undefined);
    getEvent().context.waitUntil?.(later);
  }
  return last && last.year.start > kept.start ? last.year : kept;
}
