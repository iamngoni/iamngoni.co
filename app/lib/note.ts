//
//  iamngoni.dev
//  note.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The sound of one key of the mbira, worked out swing by swing instead of played from a recording. The iron has two strong
 * overtones, about 5 and 14 times as high as the note itself, which are gone much sooner (McNeil and Mitran, "Vibrational
 * frequencies and tuning of the African mbira", 2008). The gourd makes it fuller, and the bottle tops buzz along.
 */
import { Random } from "~/pencil/random";

/** The overtones: how much higher, how loud, and after how many seconds a third of them is left. */
const OVERTONES = [
  [2, 0.2, 0.4],
  [5.1, 0.3, 0.12],
  [14.2, 0.1, 0.035],
] as const;
/** The bottle tops only touch the tin while the key swings out this far. */
const TOUCHES = 0.5;
const BUZZ = 0.9;
/** What the hollow gourd answers to best, and how much of it is to be heard. */
const GOURD = 185;
const ROOM = 0.5;
/** The thumb slides off the key: a very short scrape. */
const THUMB = 0.12;
const LOUD = 0.8;

/** Something that was struck and swings until it is still again. */
function swing(rate: number, pitch: number, lasts: number, force = 1): () => number {
  const shrink = Math.exp(-1 / (rate * lasts));
  const turn = 2 * shrink * Math.cos((2 * Math.PI * pitch) / rate);
  let before = 0;
  let now = force * shrink * Math.sin((2 * Math.PI * pitch) / rate);
  return () => {
    const next = turn * now - shrink * shrink * before;
    before = now;
    now = next;
    return before;
  };
}

/** Low keys ring longer than high ones. */
const lastsFor = (pitch: number) => 0.62 * (196 / pitch) ** 0.35;

/** All of it from the strike to silence, between -1 and 1. */
export function strike(pitch: number, rate: number): Float32Array<ArrayBuffer> {
  const lasts = lastsFor(pitch);
  const sound = new Float32Array(Math.ceil(rate * lasts * 4.6));
  const random = new Random(Math.round(pitch * 10));
  const key = swing(rate, pitch, lasts);
  const higher = OVERTONES.filter(([times]) => pitch * times < rate * 0.45).map(([times, loud, seconds]) =>
    swing(rate, pitch * times, seconds, loud),
  );
  const fade = Math.exp(-1 / (rate * lasts));
  const [hold, turn] = [Math.exp((-Math.PI * 90) / rate), (2 * Math.PI * GOURD) / rate];
  const [answer, even] = [2 * hold * Math.cos(turn), 2 * (1 - hold) * Math.sin(turn)];
  const scrape = Math.exp(-1 / (rate * 0.004));
  const rises = rate * 0.0015;

  let left = 1;
  let thumb = THUMB;
  let hiss = 0;
  let tin = 0;
  let [room, roomBefore] = [0, 0];
  let most = 0;
  for (let i = 0; i < sound.length; i++) {
    const iron = key();
    const noise = random.uniform(-1, 1);
    // Bottle tops are thin: of the noise only the high part is left
    hiss += 0.3 * (noise - hiss);
    const out = Math.max(0, iron - TOUCHES * left);
    tin += 0.6 * (out * (noise - hiss) - tin);
    let now = iron + BUZZ * tin + thumb * hiss;
    for (const overtone of higher) now += overtone();
    left *= fade;
    thumb *= scrape;
    const hollow = answer * room - hold * hold * roomBefore + even * now;
    roomBefore = room;
    room = hollow;
    now += ROOM * hollow;
    // It neither begins nor ends with a click
    now *= Math.min(1, i / rises, (sound.length - 1 - i) / (rate * 0.03));
    sound[i] = now;
    most = Math.max(most, Math.abs(now));
  }
  for (let i = 0; i < sound.length; i++) sound[i] *= LOUD / most;
  return sound;
}
