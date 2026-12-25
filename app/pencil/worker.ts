//
//  iamngoni.dev
//  worker.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Works out strokes away from the page, so that scrolling stays smooth. It answers every question with
 * the same number it was asked with. Only relative imports here: this file is built on its own.
 */
import { tooth } from "./lead";
import { buffersOf, make, prepare, type Job, type Made } from "./makers/index";

/** Either a part to draw, or the grain of the paper for this many points per unit. */
export type Question = { id: number; job: Job } | { id: number; ratio: number };
export type Answer =
  | { id: number; made: Made }
  | { id: number; paper: Uint8Array }
  | { id: number; problem: string };

const thread = self as unknown as {
  onmessage: ((event: MessageEvent<Question>) => unknown) | null;
  postMessage: (answer: Answer, hand?: Transferable[]) => void;
};

thread.onmessage = async ({ data }) => {
  const { id } = data;
  try {
    if ("job" in data) {
      await prepare(data.job);
      const made = make(data.job);
      thread.postMessage({ id, made }, buffersOf(made));
    } else {
      const paper = tooth(data.ratio);
      thread.postMessage({ id, paper }, [paper.buffer]);
    }
  } catch (error) {
    thread.postMessage({ id, problem: error instanceof Error ? error.message : String(error) });
  }
};
