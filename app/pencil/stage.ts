//
//  iamngoni.dev
//  stage.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Decides what is drawn, where and when. The browser lays the page out with real text; the stage reads
 * where things ended up and draws around them. A drawing is a part of the page with two canvases under
 * its words: `base` for what stays, `over` for what answers to the pointer or grows with the reader.
 * A piece begins when it can be seen, and only new strokes are added in each frame. Canvases that are
 * far away give their memory back and are drawn again, at once, before they return.
 */
import { rub } from "./lead";
import type { Job, Made, PartName, Parts } from "./makers/index";
import { builtAt } from "./measure";
import { Pencil, type Ink } from "./renderer";
import type { Box } from "./shape";
import { Studio } from "./studio";

/** Where a piece's element ended up. */
export interface Place {
  element: HTMLElement;
  width: number;
  height: number;
  /** How wide the whole page is. */
  room: number;
  /** The box of something else, measured from the upper left corner of the element. */
  boxOf: (other: Element | Range) => Box;
}

export interface PieceOf<K extends PartName> {
  part: K;
  /** What the part needs to know, or how to find it out. Null leaves the part out. */
  options: Parts[K] | ((place: Place) => Parts[K] | null);
  seed?: number;
  /** Seconds to wait after its drawing came into view, and seconds after it came into view itself. */
  from?: number;
  wait?: number;
  /** How many seconds it takes. */
  lasts?: number;
  /** How far it may be drawn, from 0 to 1, for things that grow. */
  until?: number;
  /**
   * For what is built by scrolling: how far down the window its upper edge is when it begins and when it is
   * finished, as shares of the window. What is built stays, and when the page rests it finishes by itself.
   */
  scroll?: readonly [number, number];
  layer?: "base" | "over";
  /** For the upper layer: a change is there at once and is not drawn by hand again. */
  still?: boolean;
  onDone?: () => void;
  onFail?: () => void;
  /** Gets where the stones of a scene lie, measured from the element. */
  onMarks?: (marks: Float32Array) => void;
}

/** A part of the page to draw, attached to one element. */
export type Piece = { [K in PartName]: PieceOf<K> }[PartName];

export interface Bleed {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Heights of the window: drawings nearer than this are made ready, those further away are put aside. */
const NEAR = 1.4;
const FAR = 2.6;
/** A piece begins when its upper edge has come this far into the window, or when the page has come to rest. */
const SEEN = 0.92;
const REST = 350;
/** The largest canvas that phones still accept, with a little room. */
const AREA = 15_500_000;
/** Everything is drawn, whatever the last strokes say about their time. */
const END = 9;
/** The seconds in which something catches up with a page that was scrolled far at once. */
const CATCH_UP = 0.35;

class Sketch {
  key = "";
  asked = "";
  job: Job | null = null;
  ink: Ink | null = null;
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  seen: number | null = null;
  begun = false;
  /** How far it has come in its own time, and how much of that is on the canvas. */
  reached = 0;
  drawn = -1;
  told = false;

  readonly element: HTMLElement;
  piece: Piece;

  constructor(element: HTMLElement, piece: Piece) {
    this.element = element;
    this.piece = piece;
  }

  get over(): boolean {
    return this.piece.layer === "over";
  }

  get until(): number {
    return this.piece.until ?? 1;
  }
}

/** One of the two canvases of a drawing. */
class Layer {
  private context: CanvasRenderingContext2D | null = null;
  /** What is on it no longer fits: it has to be drawn again from the start. */
  worn = true;

  readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    // The graphics card may forget a picture, above all while the page is in the background
    canvas.addEventListener("contextrestored", () => {
      this.worn = true;
      theStage().wake();
    });
  }

  get empty(): boolean {
    return this.canvas.width === 0 || !this.context;
  }

  /** A clean sheet of this size. */
  clean(width: number, height: number, ratio: number): void {
    const { canvas } = this;
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h || !this.context) {
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w / ratio}px`;
      canvas.style.height = `${h / ratio}px`;
      this.context = canvas.getContext("2d");
    } else {
      this.context.clearRect(0, 0, w, h);
    }
    this.worn = false;
  }

  free(): void {
    if (this.empty) return;
    this.canvas.width = this.canvas.height = 0;
    this.context = null;
    this.worn = true;
  }

  get pen(): CanvasRenderingContext2D | null {
    return this.context;
  }
}

export class Drawing {
  readonly sketches = new Set<Sketch>();
  root: HTMLElement | null = null;
  base: Layer | null = null;
  over: Layer | null = null;
  bleed: Required<Bleed> = { top: 0, right: 0, bottom: 0, left: 0 };
  /** When it was first seen. */
  began: number | null = null;
  width = 0;
  height = 0;
  ratio = 2;

  /** Puts it on the page. Gives what takes it away again. */
  attach(root: HTMLElement, base: HTMLCanvasElement, over: HTMLCanvasElement, bleed: Bleed): () => void {
    this.root = root;
    this.base = new Layer(base);
    this.over = new Layer(over);
    this.bleed = { top: 0, right: 0, bottom: 0, left: 0, ...bleed };
    for (const canvas of [base, over]) {
      canvas.style.left = `${-this.bleed.left}px`;
      canvas.style.top = `${-this.bleed.top}px`;
    }
    const stage = theStage();
    stage.add(this);
    return () => {
      stage.remove(this);
      this.base?.free();
      this.over?.free();
      this.root = this.base = this.over = null;
    };
  }

  put(element: HTMLElement, piece: Piece): Sketch {
    const sketch = new Sketch(element, piece);
    this.sketches.add(sketch);
    if (this.root) theStage().measureSoon(this);
    return sketch;
  }

  change(sketch: Sketch, piece: Piece): void {
    const old = sketch.piece;
    sketch.piece = piece;
    if (old.layer !== piece.layer) this.wear();
    if (this.root) theStage().measureSoon(this);
  }

  take(sketch: Sketch): void {
    if (!this.sketches.delete(sketch)) return;
    const layer = sketch.over ? this.over : this.base;
    if (sketch.drawn >= 0 && layer) layer.worn = true;
    if (this.root) {
      if (sketch.ink) theStage().drop(sketch.ink);
      theStage().wake();
    }
  }

  layerOf(sketch: Sketch): Layer | null {
    return sketch.over ? this.over : this.base;
  }

  wear(): void {
    if (this.base) this.base.worn = true;
    if (this.over) this.over.worn = true;
  }
}

/** A drawing that can be laid anywhere: a picture with its upper left corner. */
export interface Picture {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The colour of the page. */
const PAPER = "#f8f8f6";

/** Three figures behind the point are enough to tell two places apart. */
const rounded = (_key: string, value: unknown) =>
  typeof value === "number" ? Math.round(value * 1000) / 1000 : value;

class Stage {
  private readonly drawings = new Set<Drawing>();
  private readonly studio = new Studio();
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly watch: ResizeObserver;
  private pencil: Pencil | null = null;
  private paper: Uint8Array | null = null;
  private letters = false;
  /** Drawings whose elements may stand somewhere else now. */
  private readonly stale = new Set<Drawing>();
  private frame = 0;
  private later = 0;
  private last = 0;
  /** When the page was last scrolled. */
  private moved = 0;
  private still = true;
  /** How many answers are still on their way. The paper is the first one. */
  private waiting = 1;
  /** Set while a page is shown that was already drawn before. */
  hurry = false;
  /** Comes when there is paper, and a pencil if this browser has one. */
  private readonly ready: Promise<void>;

  constructor() {
    const soon = () => this.measureLater();
    this.watch = new ResizeObserver(soon);
    this.watch.observe(document.body);
    addEventListener("resize", soon);
    const scrolled = () => {
      this.moved = performance.now();
      this.wake();
    };
    addEventListener("scroll", scrolled, { passive: true });
    document.addEventListener("visibilitychange", () => this.wake());

    const patience = new Promise((done) => setTimeout(done, 3000));
    const fonts = Promise.all([
      document.fonts.load('700 20px "Familjen Grotesk"'),
      document.fonts.load('400 20px "Familjen Grotesk"'),
    ]);
    void Promise.race([fonts, patience]).then(() => {
      this.letters = true;
      this.measureSoon();
    });
    this.ready = this.studio.paper(ratioNow()).then(
      (paper) => {
        this.paper = paper;
        this.pencil = Pencil.create(paper);
      },
      () => document.documentElement.classList.remove("pencil"),
    ).finally(() => this.heard());
  }

  add(drawing: Drawing): void {
    this.drawings.add(drawing);
    if (drawing.root) this.watch.observe(drawing.root);
    this.measureSoon();
  }

  remove(drawing: Drawing): void {
    this.drawings.delete(drawing);
    this.stale.delete(drawing);
    if (drawing.root) this.watch.unobserve(drawing.root);
    for (const { ink } of drawing.sketches) if (ink) this.drop(ink);
  }

  drop(ink: Ink): void {
    this.pencil?.drop(ink);
  }

  /** The strokes of a part and the paper they go on, for whoever draws them in another way. */
  async strokesOf(job: Job): Promise<{ made: Made; paper: Uint8Array } | null> {
    await this.ready;
    return this.paper && this.pencil ? { made: await this.studio.made(job), paper: this.paper } : null;
  }

  /**
   * One drawing as a picture of its own, cut out of paper. Gives null when there is no pencil for it, or draws it
   * `slowly` without one.
   */
  async picture(job: Job, slowly = false): Promise<Picture | null> {
    await this.ready;
    if (!this.paper || (!this.pencil && !slowly)) return null;
    const { strokes, cover = [] } = await this.studio.made(job);
    const ratio = ratioNow();
    const [x, y, right, bottom] = around(strokes.boxes);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil((right - x) * ratio);
    canvas.height = Math.ceil((bottom - y) * ratio);
    const pen = canvas.getContext("2d");
    if (!pen) return null;
    pen.setTransform(ratio, 0, 0, ratio, -x * ratio, -y * ratio);
    pen.fillStyle = PAPER;
    for (const shape of cover) {
      pen.beginPath();
      for (let i = 0; i < shape.length; i += 2) pen.lineTo(shape[i], shape[i + 1]);
      pen.fill();
    }
    pen.setTransform(1, 0, 0, 1, 0, 0);
    const ink: Ink = { strokes, buffer: null };
    const lay = { ratio, x: -x, y: -y };
    const done = this.pencil?.draw(ink, pen, lay, -1, END) ?? true;
    if (this.pencil) this.pencil.drop(ink);
    else byHand(ink, pen, lay, this.paper);
    return done ? { canvas, x, y, width: canvas.width / ratio, height: canvas.height / ratio } : null;
  }

  /** Something changed its place: in one drawing, or anywhere on the page. */
  measureSoon(only?: Drawing): void {
    for (const drawing of only ? [only] : this.drawings) this.stale.add(drawing);
    this.wake();
  }

  /** The same, but it is probably still changing. */
  private measureLater(): void {
    clearTimeout(this.later);
    this.later = window.setTimeout(() => this.measureSoon(), 100);
  }

  wake(): void {
    if (this.frame) return;
    this.settle(false);
    this.frame = requestAnimationFrame((now) => this.look(now));
  }

  private heard(): void {
    this.waiting -= 1;
    this.wake();
  }

  /** Tells tests and pictures of the page whether anything still moves. */
  private settle(still: boolean): void {
    if (this.still === still) return;
    this.still = still;
    document.documentElement.dataset.drawing = still ? "still" : "busy";
  }

  private look(now: number): void {
    this.frame = 0;
    const passed = Math.min(64, Math.max(0, now - this.last)) / 1000;
    this.last = now;
    if (!this.letters) return;
    for (const drawing of this.stale) this.measure(drawing);
    this.stale.clear();

    const high = innerHeight;
    let busy = false;
    for (const drawing of this.drawings) {
      const top = (drawing.root?.getBoundingClientRect().top ?? 0) - drawing.bleed.top;
      const away = Math.max(top - high, -(top + drawing.height), 0) / high;
      if (away > FAR) this.putAside(drawing);
      if (away > NEAR) continue;
      if (this.show(drawing, top, high, now, passed)) busy = true;
    }
    if (busy) this.wake();
    else if (!this.waiting) this.settle(true);
  }

  private measure(drawing: Drawing): void {
    const { root, bleed } = drawing;
    if (!root) return;
    const from = root.getBoundingClientRect();
    const width = from.width + bleed.left + bleed.right;
    const height = from.height + bleed.top + bleed.bottom;
    const ratio = Math.min(ratioNow(), Math.sqrt(AREA / Math.max(1, width * height)));
    if (
      Math.abs(width - drawing.width) > 0.2 ||
      Math.abs(height - drawing.height) > 0.2 ||
      Math.abs(ratio - drawing.ratio) > 0.001
    ) {
      Object.assign(drawing, { width, height, ratio });
      drawing.wear();
    }

    for (const sketch of drawing.sketches) {
      const { element, piece } = sketch;
      const box = element.getBoundingClientRect();
      const x = box.left - from.left + bleed.left;
      const y = box.top - from.top + bleed.top;
      if (Math.abs(x - sketch.x) > 0.05 || Math.abs(y - sketch.y) > 0.05) {
        sketch.x = x;
        sketch.y = y;
        const layer = drawing.layerOf(sketch);
        if (sketch.drawn >= 0 && layer) layer.worn = true;
      }
      sketch.width = box.width;
      sketch.height = box.height;

      const hidden = !box.width && !box.height;
      const options = hidden
        ? null
        : typeof piece.options === "function"
          ? piece.options({
              element,
              width: box.width,
              height: box.height,
              room: document.documentElement.clientWidth,
              boxOf: (other) => {
                const b = other.getBoundingClientRect();
                return [b.left - box.left, b.top - box.top, b.right - box.left, b.bottom - box.top];
              },
            })
          : piece.options;
      const { part, seed = 1 } = piece;
      const key = options ? JSON.stringify([part, box.width, box.height, seed, options], rounded) : "";
      if (key === sketch.key) continue;
      sketch.key = key;
      sketch.job = options
        ? ({ part, seed, options, width: box.width, height: box.height } as Job)
        : null;
      if (!options) this.erase(drawing, sketch);
    }
  }

  private erase(drawing: Drawing, sketch: Sketch): void {
    const layer = drawing.layerOf(sketch);
    if (sketch.drawn >= 0 && layer) layer.worn = true;
    if (sketch.ink) this.drop(sketch.ink);
    sketch.ink = null;
    sketch.asked = "";
  }

  /** Gets the strokes for a piece whose size or words are new. */
  private ask(drawing: Drawing, sketch: Sketch): void {
    const { key, job } = sketch;
    if (!job || sketch.asked === key) return;
    sketch.asked = key;
    this.waiting += 1;
    this.studio.made(job).then(
      ({ strokes, marks, unable }) => {
        if (sketch.key !== key || !drawing.sketches.has(sketch)) return;
        if (unable) {
          sketch.piece.onFail?.();
          return;
        }
        this.erase(drawing, sketch);
        sketch.asked = key;
        sketch.ink = { strokes, buffer: null };
        if (sketch.over && !sketch.piece.still) {
          // What is pointed at is drawn anew each time. What stays only fits itself to its place.
          sketch.reached = 0;
          sketch.told = false;
        }
        if (marks) sketch.piece.onMarks?.(marks);
      },
      (reason) => {
        console.warn(`The part "${job.part}" was not drawn:`, reason);
        sketch.piece.onFail?.();
      },
    ).finally(() => this.heard());
  }

  private putAside(drawing: Drawing): void {
    if (drawing.base?.empty && drawing.over?.empty) return;
    drawing.base?.free();
    drawing.over?.free();
    for (const sketch of drawing.sketches) {
      sketch.drawn = -1;
      if (sketch.ink) this.drop(sketch.ink);
    }
  }

  /** Brings a drawing up to date. Gives whether it still moves. */
  private show(drawing: Drawing, top: number, high: number, now: number, passed: number): boolean {
    for (const sketch of drawing.sketches) this.ask(drawing, sketch);
    const { paper } = this;
    if (!paper) return false;

    const quick = this.calm.matches || this.hurry;
    const resting = now - this.moved > REST;
    const edge = high * (resting ? 1 : SEEN);
    const seen = top < edge && top + drawing.height > 0;
    if (seen) drawing.began ??= now;
    for (const layer of [drawing.base, drawing.over]) {
      if (!layer?.worn) continue;
      const over = layer === drawing.over;
      const used = [...drawing.sketches].filter((sketch) => sketch.over === over);
      if (!used.length && layer.empty) continue;
      layer.clean(drawing.width, drawing.height, drawing.ratio);
      for (const sketch of used) sketch.drawn = -1;
    }

    let busy = false;
    for (const sketch of drawing.sketches) {
      if (!sketch.ink) continue;
      const { piece } = sketch;
      const y = top + sketch.y;
      const past = y + sketch.height < 0;
      const byScrolling = piece.scroll && !past && !quick && !(resting && y < high);
      const until = byScrolling ? Math.min(sketch.until, builtAt(y / high, piece.scroll!)) : sketch.until;
      if (!sketch.begun) {
        if (past || quick) {
          sketch.begun = true;
          sketch.reached = until;
        } else if (piece.scroll) {
          if (until <= 0) {
            if (y < high) busy = true;
            continue;
          }
          sketch.begun = true;
        } else if (y < edge) {
          sketch.seen ??= now;
          const start = Math.max(
            (drawing.began ?? now) + (piece.from ?? 0) * 1000,
            sketch.seen + (piece.wait ?? 0) * 1000,
          );
          if (now < start) {
            busy = true;
            continue;
          }
          sketch.begun = true;
        } else {
          if (y < high) busy = true;
          continue;
        }
      }
      if (sketch.reached < until) {
        const step = quick ? 1 : passed / (byScrolling ? CATCH_UP : (piece.lasts ?? 1));
        sketch.reached = Math.min(until, sketch.reached + step);
        if (sketch.reached < until) busy = true;
      }
      // It goes on by itself as soon as the page rests, so somebody has to look whether it does
      if (byScrolling && sketch.reached < sketch.until && y < high) busy = true;
      if (!this.draw(drawing, sketch, paper)) busy = true;
      if (sketch.reached >= 1 && !sketch.told) {
        sketch.told = true;
        piece.onDone?.();
      }
    }
    return busy;
  }

  /** Adds the strokes that are new. Gives false when it has to be tried again. */
  private draw(drawing: Drawing, sketch: Sketch, paper: Uint8Array): boolean {
    const to = sketch.reached >= 1 ? END : sketch.reached;
    const pen = drawing.layerOf(sketch)?.pen;
    if (!sketch.ink || !pen || to <= sketch.drawn) return true;
    const lay = { ratio: drawing.ratio, x: sketch.x, y: sketch.y };
    if (this.pencil) {
      if (!this.pencil.draw(sketch.ink, pen, lay, sketch.drawn, to)) return false;
    } else if (to === END) {
      byHand(sketch.ink, pen, lay, paper);
    } else {
      return true;
    }
    sketch.drawn = to;
    return true;
  }
}

/** Whole units around all strokes, with a little room. */
function around(boxes: Float32Array): Box {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < boxes.length; i += 4) {
    left = Math.min(left, boxes[i]);
    top = Math.min(top, boxes[i + 1]);
    right = Math.max(right, boxes[i + 2]);
    bottom = Math.max(bottom, boxes[i + 3]);
  }
  return [Math.floor(left) - 2, Math.floor(top) - 2, Math.ceil(right) + 2, Math.ceil(bottom) + 2];
}

/** Without a graphics card a piece appears when it is finished. */
function byHand(ink: Ink, pen: CanvasRenderingContext2D, lay: { ratio: number; x: number; y: number }, paper: Uint8Array): void {
  const { boxes } = ink.strokes;
  let right = 0;
  let bottom = 0;
  for (let i = 0; i < boxes.length; i += 4) {
    right = Math.max(right, boxes[i + 2]);
    bottom = Math.max(bottom, boxes[i + 3]);
  }
  const width = Math.min(pen.canvas.width, Math.ceil((right + lay.x + 2) * lay.ratio));
  const height = Math.min(pen.canvas.height, Math.ceil((bottom + lay.y + 2) * lay.ratio));
  if (width < 1 || height < 1) return;
  const picture = document.createElement("canvas");
  picture.width = width;
  picture.height = height;
  picture.getContext("2d")?.putImageData(new ImageData(rub(ink.strokes, lay, width, height, paper), width, height), 0, 0);
  pen.drawImage(picture, 0, 0);
}

/** Points per unit. Simple screens get twice as many as they can show, because grain needs them. */
export function ratioNow(): number {
  const ratio = devicePixelRatio || 1;
  return ratio >= 2 ? Math.min(3, ratio) : 2;
}

let stage: Stage | null = null;
export function theStage(): Stage {
  stage ??= new Stage();
  return stage;
}

export type { Sketch };
