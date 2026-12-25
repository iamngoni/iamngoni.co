//
//  iamngoni.dev
//  stale-assets.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * After a deployment an open page may ask for script files that no longer exist.
 * This module recognises that error and reloads the page once, so that nobody has to.
 * It only runs in the browser and never reloads twice within ten seconds.
 */

const REFRESH_KEY = "iamngoni:module-refresh";
const REFRESH_PARAM = "__refresh";
const REFRESH_PAUSE_MS = 10_000;

/** True when an error means that a script of an older version of the site could not be loaded. */
export function isModuleImportError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");

  return (
    message.includes("Importing a module script failed") ||
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("error loading dynamically imported module")
  );
}

/** Reloads the page to get the current version. Gives false when that was tried a moment ago. */
export function refreshAfterStaleAssetError() {
  if (typeof window === "undefined") return false;

  const currentUrl = new URL(window.location.href);
  if (currentUrl.searchParams.has(REFRESH_PARAM)) return false;

  const now = Date.now();
  let lastRefresh: string | null = null;

  try {
    lastRefresh = window.sessionStorage.getItem(REFRESH_KEY);
  } catch {
    lastRefresh = null;
  }

  if (lastRefresh && now - Number(lastRefresh) < REFRESH_PAUSE_MS) return false;

  try {
    window.sessionStorage.setItem(REFRESH_KEY, String(now));
  } catch {
    // Storage may be unavailable in some browser privacy modes.
  }

  currentUrl.searchParams.set(REFRESH_PARAM, String(now));
  window.location.replace(currentUrl.toString());
  return true;
}
