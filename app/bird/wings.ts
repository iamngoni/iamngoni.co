//
//  iamngoni.dev
//  wings.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Which drawing shows the bird at a moment of its flight, and how it is held. */
import { clamp } from "../pencil/field";
import { BEATS, type Frame } from "./frames";
import type { Going } from "./way";

/** The seconds before it lands in which it spreads its wings against the air. */
const FLARE = 0.4;
/** What it shows meanwhile, each until so many seconds are left: straight on, or when it turns round for its place. */
const LANDS = [[0.26, "flare0"], [0.12, "flare1"], [0, "flare2"]] as const;
const SWINGS = [[0.31, "flare0"], [0.23, "turn1"], [0.15, "turn2"], [0.08, "turn1"], [0, "flare2"]] as const;
/** One drawing while it turns round, and while it glides. */
const TURNING = 0.075;
const GLIDING = 0.15;
const DEGREES = 180 / Math.PI;

export interface Moment extends Going {
  /** Seconds since it took off, and until it lands. Nothing is landed on in the air. */
  since: number;
  left: number;
  lands: boolean;
  /** Where it has to look when it sits, if that matters. */
  faces?: 1 | -1;
}

export class Wings {
  frame: Frame = "sit";
  /** 1 flies to the right, -1 to the left. */
  head: 1 | -1 = 1;
  /** How far its beak points down, in degrees. */
  tilt = 0;
  /** How far the beat of its wings lifts it, from -1 to 1. */
  lift = 0;
  /** How far through a beat it is, and how long it goes on beating. */
  private beat = 0.1;
  private beats = 0;
  private glides = 0;
  /** The steps of a turn that are still to come. */
  private turn = 0;
  /** It turns round while it lands. */
  private swings = false;

  /** It leaves its place: its wings are up, and it beats them a few times. */
  start(head: 1 | -1): void {
    this.head = head;
    this.beat = 0;
    this.beats = 1.1;
    this.turn = 0;
    this.swings = false;
    this.tilt = -18;
  }

  /** Goes on by `passed` seconds. */
  go(passed: number, { vx, vy, since, left, lands, faces }: Moment): void {
    const flaring = lands && left < FLARE && since > 0.25;
    const wanted = flaring ? 0 : clamp(Math.atan2(vy, Math.abs(vx) + 90) * DEGREES * 0.8, -34, 44);
    this.tilt += (wanted - this.tilt) * Math.min(1, passed * (flaring ? 14 : 7));
    this.lift *= 1 - Math.min(1, passed * 5);

    if (flaring) {
      this.turn = 0;
      if (faces && faces !== this.head) {
        this.swings = true;
        // Seen from the front it has no side: then nobody notices that the drawing is turned
        if (left <= 0.15) this.head = faces;
      }
      this.frame = (this.swings ? SWINGS : LANDS).find(([until]) => left > until)?.[1] ?? "flare2";
      return;
    }
    this.swings = false;
    // It turns round by flying towards us for a moment
    if (!this.turn && Math.abs(vx) > 45 && Math.sign(vx) !== this.head) this.turn = 5 * TURNING;
    if (this.turn > 0) {
      const before = Math.ceil(this.turn / TURNING);
      this.turn = Math.max(0, this.turn - passed);
      const step = Math.ceil(this.turn / TURNING);
      if (before >= 3 && step < 3) this.head = this.head === 1 ? -1 : 1;
      if (step) {
        this.frame = (["turn0", "turn1", "turn2", "turn1", "turn0"] as const)[5 - step];
        return;
      }
      this.beats = Math.max(this.beats, 0.3);
    }

    const speed = Math.hypot(vx, vy);
    if (vy > 1050) {
      this.beats = 0;
      this.glides += passed;
      this.frame = Math.floor(this.glides / GLIDING) % 2 ? "dive1" : "dive0";
      return;
    }
    // Up and slowly it needs its wings; down and fast they only carry it
    const works = vy < -60 || speed < 170;
    this.beats = works ? Math.max(this.beats, 0.25) : this.beats - passed;
    if (this.beats <= 0) {
      this.glides += passed;
      this.frame = (["glide0", "glide1", "glide0", "glide2"] as const)[Math.floor(this.glides / GLIDING) % 4];
      // Now and then a single beat in between
      if (this.glides > 1.3) {
        this.glides = 0;
        this.beats = 0.5;
        this.beat = 0;
      }
      return;
    }
    this.beat = (this.beat + passed * (vy < -60 ? 2.5 : 2.05)) % 1;
    this.lift = Math.sin(this.beat * Math.PI * 2 - 0.6);
    this.frame = `beat${Math.floor(this.beat * BEATS) % BEATS}` as Frame;
  }
}
