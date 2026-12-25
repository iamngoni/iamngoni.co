//
//  iamngoni.dev
//  studio.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Where strokes come from. It asks the worker, and works them out on the page itself when there is no
 * worker: in old browsers, or when the site was updated and the worker's file is gone.
 */
import type { Job, Made } from "./makers/index";
import type { Answer, Question } from "./worker";

interface Waiting {
  question: Question;
  done: (answer: Answer) => void;
}

export class Studio {
  private worker: Worker | null = null;
  private readonly waiting = new Map<number, Waiting>();
  private next = 1;
  private heard = false;

  constructor() {
    try {
      const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }: MessageEvent<Answer>) => {
        this.heard = true;
        this.answer(data);
      };
      worker.onerror = (event) => {
        event.preventDefault();
        if (!this.heard) this.alone();
      };
      this.worker = worker;
    } catch {
      this.worker = null;
    }
  }

  async made(job: Job): Promise<Made> {
    const answer = await this.ask((id) => ({ id, job }));
    if ("made" in answer) return answer.made;
    throw new Error("problem" in answer ? answer.problem : "No strokes came back");
  }

  async paper(ratio: number): Promise<Uint8Array> {
    const answer = await this.ask((id) => ({ id, ratio }));
    if ("paper" in answer) return answer.paper;
    throw new Error("problem" in answer ? answer.problem : "No paper came back");
  }

  private ask(question: (id: number) => Question): Promise<Answer> {
    const asked = question(this.next++);
    return new Promise((done) => {
      this.waiting.set(asked.id, { question: asked, done });
      if (this.worker) this.worker.postMessage(asked);
      else void this.work(asked);
    });
  }

  private answer(answer: Answer): void {
    this.waiting.get(answer.id)?.done(answer);
    this.waiting.delete(answer.id);
  }

  /** The worker did not start: everything that waits for it is done here. */
  private alone(): void {
    this.worker?.terminate();
    this.worker = null;
    for (const { question } of [...this.waiting.values()]) void this.work(question);
  }

  private async work(question: Question): Promise<void> {
    const { id } = question;
    try {
      if ("job" in question) {
        const { make, prepare } = await import("./makers/index");
        await prepare(question.job);
        await pause();
        this.answer({ id, made: make(question.job) });
      } else {
        const { tooth } = await import("./lead");
        this.answer({ id, paper: tooth(question.ratio) });
      }
    } catch (error) {
      this.answer({ id, problem: error instanceof Error ? error.message : String(error) });
    }
  }
}

/** Lets the page breathe between two parts. */
const pause = () => new Promise((done) => setTimeout(done, 0));
