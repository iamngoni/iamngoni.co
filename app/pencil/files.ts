//
//  iamngoni.dev
//  files.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** The files that some drawings are made from. They are read once and kept. */

/** Connections break, above all on the road. So long it waits before it asks again, in milliseconds. */
const AGAIN = [400, 1500, 4000];

const files = new Map<string, unknown>();

/** Reads a file before something is drawn from it. Fails when the file does not come after a few tries. */
export async function read(address: string, tries = 0): Promise<void> {
  if (files.has(address)) return;
  try {
    const answer = await fetch(address);
    if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
    files.set(address, await answer.json());
  } catch (error) {
    if (tries >= AGAIN.length) throw error;
    await new Promise((done) => setTimeout(done, AGAIN[tries]));
    await read(address, tries + 1);
  }
}

/** What `read` has brought. */
export function fileOf<T>(address: string): T {
  const file = files.get(address);
  if (!file) throw new Error(`${address} was not read before drawing`);
  return file as T;
}
