//
//  iamngoni.dev
//  bird.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The bird that comes along while the page is scrolled. It sits somewhere on the page. As soon as its place
 * leaves the window it takes off and flies to the next one, so it is only ever moved by somebody who scrolls.
 * It is drawn by hand a few times for each beat of its wings, like the birds in old films.
 */
import { clamp } from "../pencil/field";
import { theStage, type Picture } from "../pencil/stage";
import { FEET, FRAMES, SPAN, type Frame } from "./frames";
import { bestPlace, draws, inTheAir, intoOf, KEEPS, nearestTo, shareOf, Way, wayTo, type Going, type Place, type View } from "./way";
import { Wings } from "./wings";

/** Marks a place where it can sit: an element without a size, see Perch.tsx. */
const PLACES = "[data-perch]";
/** How much room its picture needs around its middle, as shares of half its wingspan. */
const ROOM = [1.36, 1.24] as const;
/** What can stand in for a drawing that is not made yet. */
const INSTEAD: Partial<Record<Frame, Frame>> = {
  back: "sit", crouch: "sit", bow: "sit", glide1: "glide0", glide2: "glide0", dive1: "dive0", dive0: "glide0",
  turn0: "glide0", turn1: "glide0", turn2: "glide0", flare0: "beat0", flare1: "flare0", flare2: "flare1",
};

/** How fast time goes by for it while it flies. Its ways and the beat of its wings are made for 1, which is a bit hasty. */
const PACE = 0.7;
/** In so many seconds of a flight it is gone in the smoke or the map, or out of it again. */
const FADES = 0.8;
/** So big is it then, and so much of the way it can still be seen: in the map only its size changes until it is there. */
const INTO = { smoke: { big: 0.5, seen: 1 }, map: { big: 0.56, seen: 0.12 } } as const;
/** It takes its time on such a way, so that everybody sees it go. */
const LEAVES = 1.7;

/** How high it is when it sits. Between 900 and 1000 there is little room between the tower and the menu. */
const sizeFor = (wide: number) => (wide >= 1200 ? 84 : wide >= 1000 ? 64 : wide >= 900 ? 54 : wide >= 600 ? 64 : 56);

/** On the place with the number `sits`. `until` is the moment at which its pose changes again. */
interface Sitting {
  sits: number;
  pose: Frame;
  until: number;
  next: readonly (readonly [Frame, number])[];
  /** It waits out of sight until there is something in the window that it can sit on. */
  waits?: boolean;
}

/** On its way to a place, or to -1: the open air. `then` is the place it wants after that. */
interface Flying {
  way: Way;
  to: number;
  time: number;
  since: number;
  then: number;
  /** Where it has to look when it is there. */
  faces?: Place["faces"];
  /** It flies into the smoke or the map. */
  into?: keyof typeof INTO;
}

export class Bird {
  private readonly room: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D | null;
  private readonly pictures = new Map<Frame, Picture>();
  private readonly wings = new Wings();
  private readonly watch: ResizeObserver;
  private readonly ends = new AbortController();
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private size = 0;
  private doing: Sitting | Flying | null = null;
  /** Where its middle is, measured on the page. */
  private at: Going = { x: 0, y: 0, vx: 0, vy: 0 };
  /** 1 when nothing of it can be seen any more, and what it is in then, or was the last time. */
  private faint = 0;
  private into: keyof typeof INTO = "smoke";
  private shown: Frame | "" = "";
  private frame = 0;
  private later = 0;
  private last = 0;
  /** Where the window was in the last frame, and how fast it is moved. */
  private top = 0;
  private speed = 0;

  constructor(room: HTMLElement, canvas: HTMLCanvasElement) {
    this.room = room;
    this.canvas = canvas;
    this.pen = canvas.getContext("2d");
    this.watch = new ResizeObserver(() => this.settle());
    void this.begin();
  }

  stop(): void {
    this.ends.abort();
    this.watch.disconnect();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.later);
    this.pictures.clear();
    this.doing = null;
  }

  private get gone(): boolean {
    return this.ends.signal.aborted;
  }

  /** The first drawings, a place to sit, and then the rest of the drawings one by one. */
  private async begin(): Promise<void> {
    this.size = sizeFor(document.documentElement.clientWidth);
    await Promise.all([this.draw("sit"), drawn()]);
    if (this.gone || !this.pictures.has("sit")) return;

    const { signal } = this.ends;
    this.watch.observe(this.room);
    this.appear();
    if (this.calm) return;
    addEventListener("scroll", () => this.wake(), { passive: true, signal });
    addEventListener("pointermove", (event) => this.watched(event), { passive: true, signal });
    addEventListener("pointerdown", (event) => this.watched(event), { passive: true, signal });
    // What it sits on moves
    document.addEventListener("startle", (event) => this.shaken(event as CustomEvent<number>), { signal });
    for (const frame of FRAMES) {
      if (this.gone) return;
      if (!this.pictures.has(frame)) await this.draw(frame);
    }
    this.wake();
  }

  private async draw(frame: Frame): Promise<void> {
    const { size } = this;
    const picture = await theStage()
      .picture({ part: "living", width: 0, height: 0, seed: 700 + FRAMES.indexOf(frame), options: { frame, size } })
      .catch(() => null);
    if (picture && size === this.size && !this.gone) this.pictures.set(frame, picture);
  }

  /** Where it could sit now, measured on the page. What is hidden has no place, and a bird that never flies stays out of the smoke. */
  private places(): (Place | null)[] {
    const from = this.room.getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>(PLACES)].map((mark) => {
      const [box] = mark.getClientRects();
      const { perch, faces } = mark.dataset;
      if (!box || (this.calm && perch === "smoke")) return null;
      return {
        x: box.left - from.left,
        y: box.top - from.top,
        kind: perch as Place["kind"],
        faces: faces ? (faces === "left" ? -1 : 1) : undefined,
      };
    });
  }

  private get view(): View {
    return { top: -this.room.getBoundingClientRect().top, high: innerHeight };
  }

  private get wide(): number {
    return this.room.clientWidth;
  }

  /** On its feet at a place, its middle is a little higher. */
  private above(place: Place): Place {
    return intoOf(place) ? place : { ...place, y: place.y - FEET * this.size };
  }

  private appear(): void {
    this.measure();
    const places = this.places();
    const { view } = this;
    this.top = view.top;
    const first = places[0];
    const place = first && shareOf(first, view) > KEEPS[0] && shareOf(first, view) < KEEPS[1] ? 0 : bestPlace(places, view);
    if (this.calm || place === 0) {
      const spot = places[Math.max(0, place)];
      if (!spot) return;
      this.wings.head = -1;
      this.sit(Math.max(0, place), spot, []);
      this.canvas.setAttribute("data-on", "");
      return;
    }
    // Somebody is further down already: it comes after them
    this.canvas.setAttribute("data-on", "");
    this.at = { x: this.wide * 0.7, y: view.top - this.size, vx: -160, vy: 260 };
    this.wings.start(-1);
    this.fly(place, places, 0);
    this.wake();
  }

  private measure(): void {
    const { canvas, size } = this;
    const ratio = Math.min(3, Math.max(2, devicePixelRatio || 1));
    const [w, h] = ROOM.map((share) => Math.ceil(share * SPAN * size) * 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    this.pen?.setTransform(ratio, 0, 0, ratio, (w * ratio) / 2, (h * ratio) / 2);
    this.shown = "";
  }

  /** The page has another size: its place may be somewhere else, and it may be drawn larger or smaller. */
  private settle(): void {
    const size = sizeFor(document.documentElement.clientWidth);
    if (size !== this.size) {
      this.size = size;
      this.pictures.clear();
      this.measure();
      void this.draw("sit").then(async () => {
        this.settle();
        for (const frame of FRAMES) if (!this.gone && !this.pictures.has(frame)) await this.draw(frame);
      });
    }
    if (this.doing && "sits" in this.doing) {
      const place = this.places()[this.doing.sits];
      if (place) this.rest(place);
      this.show();
      // Its place may be out of sight now
      if (!this.calm) this.wake();
    }
  }

  private wake(): void {
    if (this.frame || !this.doing || this.gone) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame((now) => this.look(now));
  }

  private look(now: number): void {
    this.frame = 0;
    const { doing, view } = this;
    if (!doing) return;
    const passed = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    this.speed += ((view.top - this.top) / passed - this.speed) * Math.min(1, passed * 9);
    this.top = view.top;
    if ("sits" in doing) this.sitting(doing, view, now);
    else this.flying(doing, view, passed);
    this.show();
    const still = this.doing && "sits" in this.doing;
    if (!still || Math.abs(this.speed) > 4) this.wake();
    // Whoever only sits changes its pose now and then. Nothing has to be looked at until then.
    clearTimeout(this.later);
    if (this.doing && "sits" in this.doing && this.doing.next.length) {
      this.later = window.setTimeout(() => this.wake(), Math.max(0, this.doing.until - performance.now()));
    }
  }

  private sitting(doing: Sitting, view: View, now: number): void {
    if (this.faint) {
      const places = this.places();
      const place = places[doing.sits];
      // Its small drawing has come to the end of the map
      if (!place) {
        this.takeOff(bestPlace(places, this.ahead(view)), places);
        return;
      }
      this.rest(place);
    }
    const share = (this.at.y + (this.faint ? 0 : FEET * this.size) - view.top) / view.high;
    if (share < KEEPS[0] || share > KEEPS[1]) {
      const places = this.places();
      const next = bestPlace(places, this.ahead(view), doing.sits);
      if (next >= 0 || !doing.waits) this.takeOff(next, places);
      return;
    }
    // Where the page comes to rest it goes to the newest stone, when that can be seen
    if (Math.abs(this.speed) < 30) {
      const places = this.places();
      const next = bestPlace(places, view, doing.sits);
      if (draws(places[next]) && !draws(places[doing.sits])) {
        this.takeOff(next, places);
        return;
      }
    }
    if (now >= doing.until && doing.next.length) {
      const [[pose, lasts], ...next] = doing.next;
      this.doing = { sits: doing.sits, pose, until: now + lasts * 1000, next };
    }
  }

  private flying(doing: Flying, view: View, passed: number): void {
    // Far outside of the window nobody sees how it gets back to its edge
    const off = (this.at.y - view.top) / view.high;
    if ((off < -0.4 || off > 1.4) && Math.abs(this.speed) > 40) {
      const above = off < 0;
      const y = above ? view.top - this.size : view.top + view.high + this.size;
      this.at = { x: clamp(this.at.x, 90, this.wide - 90), y, vx: this.at.vx, vy: above ? 420 : -420 };
      const places = this.places();
      this.fly(bestPlace(places, this.ahead(view)), places, doing.since);
      return;
    }

    const flown = passed * PACE;
    const time = doing.time + flown;
    const since = doing.since + flown;
    const left = doing.way.lasts - time;
    // The bird on the map goes on while the living one is still on its way to it
    const goal = doing.into && this.places()[doing.to];
    if (goal) doing.way = new Way(doing.way.from, { ...doing.way.to, x: goal.x, y: goal.y }, doing.way.lasts);
    this.at = doing.way.at(time);
    const lands = doing.to >= 0 && doing.then < 0 && !doing.into;
    this.wings.go(flown, { ...this.at, since, left, lands, faces: doing.faces });
    this.faint = doing.into ? Math.max(this.faint, clamp(1 - left / FADES)) : clamp(this.faint - flown / FADES);
    Object.assign(doing, { time, since });

    if (time >= doing.way.lasts) {
      const places = this.places();
      const place = doing.to >= 0 ? places[doing.to] : null;
      if (place) {
        this.land(doing.to, place);
        return;
      }
      const next = doing.then >= 0 ? doing.then : bestPlace(places, this.ahead(view));
      // Nobody scrolls and there is still no place: it goes to the nearest one, out of sight
      if (next < 0 && Math.abs(this.speed) < 40) this.fly(nearestTo(places, this.at), places, doing.since);
      else this.fly(next, places, doing.since);
      return;
    }
    // The page went on, and where it wanted to land has gone by or is about to
    const soon = doing.into === "map" ? 0 : this.speed * Math.min(0.5, left / PACE);
    const coming = shareOf({ x: 0, y: doing.way.to.y + (doing.into ? 0 : FEET * this.size) - soon }, view);
    if (doing.time > 0.2 && Math.abs(this.speed) > 40 && (coming < KEEPS[0] || coming > KEEPS[1])) {
      const places = this.places();
      const next = bestPlace(places, this.ahead(view));
      if (next !== doing.to || next < 0) this.fly(next, places, doing.since);
    }
  }

  /** What will be seen of the page by the time it gets there. */
  private ahead({ top, high }: View): View {
    return { top: top + clamp((this.speed * 0.45) / PACE, -0.5 * high, 0.5 * high), high, now: top };
  }

  private takeOff(to: number, places: readonly (Place | null)[], then = -1): void {
    this.tell(-1);
    const goal = places[to];
    const side = goal && Math.abs(goal.x - this.at.x) > 60 ? Math.sign(goal.x - this.at.x) : this.wings.head;
    this.at = { ...this.at, vx: side * 210, vy: -190 };
    this.wings.start(side as 1 | -1);
    this.fly(to, places, 0, then);
  }

  /** Sets out for a place, or for the open air when there is none. */
  private fly(to: number, places: readonly (Place | null)[], since: number, then = -1): void {
    const place = places[to];
    const goal = place ? this.above(place) : inTheAir(this.view, this.wide, this.at.x);
    const into = intoOf(place);
    // Out of one of them it has to come first
    if (into && !this.faint) this.into = into;
    // It has to keep up with the page, whatever its own pace is
    const { from, to: there, lasts } = wayTo(this.at, goal, this.speed / PACE);
    const way = new Way(from, there, into === "smoke" ? Math.max(LEAVES, lasts) : lasts);
    this.doing = { way, to: place ? to : -1, time: 0, since, then, faces: place?.faces, into };
  }

  private land(to: number, place: Place): void {
    const into = intoOf(place);
    if (into) {
      this.into = into;
      this.faint = 1;
      this.sit(to, place, []);
      this.tell(to);
      return;
    }
    this.sit(to, place, [
      ["bow", 0.16],
      ["sit", 1.1],
      ["back", 1.3],
      ["sit", 0],
    ]);
    const share = shareOf(place, this.view);
    if (share < KEEPS[0] || share > KEEPS[1]) (this.doing as Sitting).waits = true;
  }

  /** What it is in shows that, if it wants to. */
  private tell(to: number): void {
    document.querySelectorAll(PLACES).forEach((mark, i) => mark.toggleAttribute("data-here", i === to));
  }

  /** It is on its place, and holds its tail where it belongs there. */
  private rest(place: Place): void {
    const { x, y, faces } = this.above(place);
    this.at = { x, y, vx: 0, vy: 0 };
    if (faces) this.wings.head = faces;
  }

  private sit(to: number, place: Place, next: readonly (readonly [Frame, number])[]): void {
    this.rest(place);
    this.wings.tilt = this.wings.lift = 0;
    this.doing = { sits: to, pose: next.length ? "bow" : "sit", until: 0, next };
    this.show();
  }

  /** It looks at where somebody points, and flies off when they come too near. */
  private watched({ clientX, clientY, pointerType, type }: PointerEvent): void {
    const { doing } = this;
    if (!doing || !("sits" in doing) || this.faint || (pointerType !== "mouse" && type === "pointermove")) return;
    const { top, left } = this.room.getBoundingClientRect();
    const dx = clientX - left - this.at.x;
    const dy = clientY - top - this.at.y;
    if (Math.hypot(dx, dy) < 0.62 * this.size) {
      const places = this.places();
      const other = bestPlace(places, this.view, doing.sits);
      if (other >= 0) this.takeOff(other, places);
      else this.round(doing.sits, dx > 0 ? -1 : 1);
      this.wake();
      return;
    }
    const pose = Math.sign(dx) === this.wings.head || Math.abs(dx) < 70 ? "sit" : "back";
    if (doing.next.length || doing.pose === pose || performance.now() < doing.until) return;
    this.doing = { ...doing, pose, until: performance.now() + 450 };
    this.show();
  }

  /** It flies a round and comes back to where it sat. */
  private round(sat: number, side: 1 | -1): void {
    this.at = { ...this.at, vx: side * 230, vy: -210 };
    this.wings.start(side);
    const goal = { x: clamp(this.at.x + side * 260, 100, this.wide - 100), y: Math.max(this.at.y - 60, 1.6 * this.size) };
    this.doing = { way: wayTo(this.at, goal), to: -1, time: 0, since: 0, then: sat };
  }

  private shaken({ target, detail }: CustomEvent<number>): void {
    const { doing } = this;
    if (!doing || !("sits" in doing) || document.querySelectorAll(PLACES)[doing.sits] !== target) return;
    this.round(doing.sits, detail < 0 ? -1 : 1);
    this.wake();
  }

  /** Lays the drawing for this moment where the bird is. */
  private show(): void {
    const { doing, wings, canvas, pen, at } = this;
    if (!doing || !pen) return;
    const sits = "sits" in doing;
    let frame: Frame | undefined = sits ? doing.pose : wings.frame;
    while (frame && !this.pictures.has(frame)) frame = INSTEAD[frame];
    const picture = frame && this.pictures.get(frame);
    if (picture && frame !== this.shown) {
      const [w, h] = [parseFloat(canvas.style.width), parseFloat(canvas.style.height)];
      pen.clearRect(-w / 2, -h / 2, w, h);
      pen.drawImage(picture.canvas, picture.x, picture.y, picture.width, picture.height);
      this.shown = frame!;
    }
    const y = at.y - (sits ? 0 : wings.lift * 0.05 * this.size);
    const tilt = sits ? 0 : wings.tilt * wings.head;
    const { big: least, seen } = INTO[this.into];
    const big = 1 - (1 - least) * this.faint;
    canvas.style.opacity = this.faint ? clamp((1 - this.faint) / seen).toFixed(2) : "";
    canvas.style.transform = `translate3d(${at.x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(1)}deg) scale(${(wings.head * big).toFixed(3)}, ${big.toFixed(3)})`;
  }
}

/** Comes when the page has been drawn, so that there is something to sit on. */
function drawn(): Promise<void> {
  const still = () => document.documentElement.dataset.drawing === "still";
  return new Promise((done) => {
    const from = performance.now();
    const look = () => {
      if (still() || performance.now() - from > 3200) done();
      else setTimeout(look, 120);
    };
    look();
  });
}
