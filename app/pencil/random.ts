//
//  iamngoni.dev
//  random.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Repeatable chance. The same seed gives the same numbers everywhere, so a drawing looks the same
 * on every visit and can be tested. Nothing in the pencil may use Math.random.
 */

export class Random {
  private a: number;
  private b: number;
  private c: number;
  private d = 1;
  private spare = Number.NaN;

  constructor(seed: number) {
    let state = (seed * 2654435761) >>> 0;
    const mix = () => {
      state = (state + 0x9e3779b9) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
      z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
      return (z ^ (z >>> 15)) >>> 0;
    };
    this.a = mix();
    this.b = mix();
    this.c = mix();
    for (let i = 0; i < 12; i++) this.next();
  }

  /** A number from 0 up to, but not including, 1. */
  next(): number {
    const sum = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = ((this.c << 21) | (this.c >>> 11)) + sum;
    return (sum >>> 0) / 4294967296;
  }

  uniform(from: number, to: number): number {
    return from + (to - from) * this.next();
  }

  /** A whole number, at least `from` and less than `below`. */
  integer(from: number, below: number): number {
    return from + Math.floor(this.next() * (below - from));
  }

  normal(mean = 0, spread = 1): number {
    if (!Number.isNaN(this.spare)) {
      const value = this.spare;
      this.spare = Number.NaN;
      return mean + spread * value;
    }

    let x = 0;
    let y = 0;
    let s = 0;
    do {
      x = this.next() * 2 - 1;
      y = this.next() * 2 - 1;
      s = x * x + y * y;
    } while (s >= 1 || s === 0);

    const f = Math.sqrt((-2 * Math.log(s)) / s);
    this.spare = y * f;
    return mean + spread * x * f;
  }

  exponential(mean: number): number {
    return -mean * Math.log(1 - this.next());
  }

  sign(): 1 | -1 {
    return this.next() < 0.5 ? -1 : 1;
  }
}

/** A slowly changing number along a line, as the top of an old wall goes up and down. */
export class Drift {
  private readonly values: Float32Array;

  private readonly size: number;

  constructor(random: Random, size: number, length = 1024) {
    this.size = size;
    this.values = new Float32Array(length);
    for (let i = 0; i < length; i++) this.values[i] = random.normal();
  }

  at(position: number): number {
    const n = this.values.length;
    const x = position / this.size + n * 64;
    const i = Math.floor(x);
    let f = x - i;
    f = f * f * (3 - 2 * f);
    return this.values[i % n] * (1 - f) + this.values[(i + 1) % n] * f;
  }
}
