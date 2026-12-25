//
//  iamngoni.dev
//  walk.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * Scrolling walks into the narrow passage: first one stands before it in the grass, then the walls come
 * closer on both sides, and the path turns to the right between them. Scrolling back walks back.
 */
import { clamp } from "./field";
import { GRASS, LONG, METRE, PART, SIGHT, STRIP, TALL, THICK } from "./makers/corridor";
import { filled, near, PAPER, paperOn, pointAt, programOf } from "./model";
import { FRAGMENT, vertexOf } from "./renderer";
import { theStage } from "./stage";

/** Where we stand when the picture comes into the window, and when it leaves it, in metres. */
const WAY = [-3.9, 9.6] as const;
/** How narrow the path turns, how far the walls are from its middle, and how far they lean away. */
const BEND = 34;
const LEFT = [0.66, 0.04] as const;
const RIGHT = [0.6, 0.034] as const;
/** The eyes of somebody who walks, and the nearest thing that they can see. */
const EYES = 1.6;
const NEAR = 0.2;

/** How far the path has turned to the right after so many metres. */
export function middleOf(d: number): number {
  const on = Math.max(0, d);
  return ((on * on) / (2 * BEND)) * (1 + 0.1 * Math.sin(on * 0.6));
}

export interface Walker {
  x: number;
  d: number;
  high: number;
  /** Where the eyes look, in radians to the right of straight ahead. */
  turn: number;
}

/** Where somebody is who has walked this far. The eyes follow the path, and go up and down a little. */
export function walkerAt(far: number): Walker {
  const ahead = 1.7;
  return {
    x: middleOf(far),
    d: far,
    high: EYES + 0.014 * Math.sin(far * 4.4),
    turn: Math.atan2(middleOf(far + ahead) - middleOf(far), ahead),
  };
}

/** How far one has walked when the picture is there in the window. */
export function farAt(top: number, height: number, high: number): number {
  return WAY[0] + (WAY[1] - WAY[0]) * clamp((high - top) / (high + height));
}

const glsl = (value: number) => value.toFixed(5);

const SPACE = `
uniform vec4 walker;  // its place on the ground, sine and cosine of where it looks
uniform vec4 lens;    // how large a metre is one metre away, the middle, the horizon, the eyes' height

float middle(float d) { d = max(d, 0.); return d * d / ${glsl(2 * BEND)} * (1. + .1 * sin(d * .6)); }

/** From the flat strips of corridor.ts to a place: to the right, ahead, and up. */
vec3 stand(vec2 p) {
  float part = floor((p.x + 500.) / ${glsl(STRIP)});
  float a = (p.x - part * ${glsl(STRIP)}) / ${glsl(METRE)};
  float b = p.y / ${glsl(METRE)};
  float left = -${glsl(LEFT[0])} - ${glsl(LEFT[1])} * b, right = ${glsl(RIGHT[0])} + ${glsl(RIGHT[1])} * b;
  if (part < ${glsl(PART.left + 0.5)}) return vec3(middle(a) + left, a, b);
  if (part < ${glsl(PART.right + 0.5)}) return vec3(middle(a) + right, a, b);
  if (part < ${glsl(PART.floor + 0.5)}) return vec3(middle(a) + b, a, 0.);
  if (part < ${glsl(PART.leftFront + 0.5)}) return vec3(left - a, 0., b);
  if (part < ${glsl(PART.rightFront + 0.5)}) return vec3(right + a, 0., b);
  return vec3(a - ${glsl(GRASS)}, b, 0.);
}
/** Seen from the walker: to the right, ahead, and above the eyes. */
vec3 seen(vec2 p) {
  vec3 at = stand(p);
  vec2 q = at.xy - walker.xy;
  return vec3(q.x * walker.w - q.y * walker.z, q.x * walker.z + q.y * walker.w, at.z - lens.w);
}`;

const LINES = `${SPACE}
uniform vec2 sheet;
float hash(vec2 p) { return fract(sin(dot(floor(p * .1), vec2(12.9898, 78.233))) * 43758.5453); }

vec4 place(vec2 p) {
  vec3 v = seen(p);
  float d = max(v.y, .01);
  vec2 at = lens.yz + lens.x * vec2(v.x, -v.z) / d;
  // Far lines are thin and light, and in the bend there is light
  wide = clamp(1.62 * pow(max(d, .7), -.34), .6, 1.7);
  soft = mix(1., .5, smoothstep(5., 20., d)) * (1. - .4 * exp(-pow((at.x - lens.y) / (lens.x * .17), 2.)) * smoothstep(3., 9., d));
  // The edge of the drawing stays loose
  vec2 out_ = abs(at / sheet - .5) * 2.;
  float shows = step(${glsl(NEAR + 0.08)}, v.y) * step(d, time * ${glsl(SIGHT)}) * step(max(out_.x * .985, out_.y) + (hash(p) - .5) * .11, .945);
  return vec4(at * ratio + origin, 1. - ${glsl(2 * NEAR)} / d, shows);
}`;

const BODY = `#version 300 es
precision highp float;
layout(location=0) in vec2 point;
uniform vec2 sheet;
${SPACE}
void main() {
  vec3 v = seen(point);
  vec2 clip = (lens.yz / sheet * 2. - 1.) * v.y + 2. * lens.x * vec2(v.x, -v.z) / sheet;
  gl_Position = vec4(clip.x, -clip.y, v.y - ${glsl(2 * NEAR)}, v.y);
}`;

/** Both walls and their fronts as triangles on the flat strips. */
export function wallsOf(): Float32Array {
  const out: number[] = [];
  TALL.forEach((tall, side) => {
    for (const [part, long, step] of [
      [side, LONG, 0.5],
      [PART.leftFront + side, THICK, THICK],
    ]) {
      const x0 = part * STRIP;
      for (let d = 0; d < long; d += step) {
        const [a, b, top] = [x0 + d * METRE, x0 + (d + step) * METRE, tall * METRE];
        out.push(a, 0, b, 0, a, top, a, top, b, 0, b, top);
      }
    }
  });
  return Float32Array.from(out);
}

export class Walk {
  private readonly frameOf: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ends = new AbortController();
  private readonly watch: ResizeObserver;
  private gl: WebGL2RenderingContext | null = null;
  private lines: { program: WebGLProgram; buffer: WebGLBuffer | null; count: number } | null = null;
  private body: { program: WebGLProgram; buffer: WebGLBuffer | null; count: number } | null = null;
  private frame = 0;
  private last = 0;
  private far = Number.NaN;
  private ratio = 1;

  /** `fails` is called where this cannot be drawn. */
  constructor(frameOf: HTMLElement, canvas: HTMLCanvasElement, fails: () => void) {
    this.frameOf = frameOf;
    this.canvas = canvas;
    this.watch = new ResizeObserver(() => this.measure());
    const failed = () => {
      if (!this.ends.signal.aborted) fails();
    };
    // The graphics card may be taken away later as well, above all on a phone
    canvas.addEventListener("webglcontextlost", failed, { signal: this.ends.signal });
    void this.begin().then((begun) => begun || failed(), failed);
  }

  stop(): void {
    this.ends.abort();
    this.watch.disconnect();
    cancelAnimationFrame(this.frame);
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
  }

  private async begin(): Promise<boolean> {
    const { canvas, frameOf } = this;
    const { signal } = this.ends;
    await near(frameOf, signal);
    if (signal.aborted) return true;
    const strokes = await theStage().strokesOf({ part: "corridor", width: 0, height: 0, seed: 31, options: {} });
    if (signal.aborted) return true;
    const gl = strokes && canvas.getContext("webgl2", { alpha: true, antialias: false, depth: true, premultipliedAlpha: true });
    if (!gl) return false;
    this.gl = gl;
    paperOn(gl, strokes.paper);
    const lines = programOf(gl, vertexOf(LINES), FRAGMENT);
    const body = programOf(gl, BODY, PAPER);
    if (!lines || !body) return false;
    const triangles = wallsOf();
    this.body = { program: body, buffer: filled(gl, triangles), count: triangles.length / 2 };
    const { points, pointCount } = strokes.made.strokes;
    this.lines = { program: lines, buffer: filled(gl, points), count: pointCount - 3 };
    addEventListener("scroll", () => this.wake(), { passive: true, signal });
    this.watch.observe(frameOf);
    this.measure();
    canvas.setAttribute("data-on", "");
    return true;
  }

  private measure(): void {
    const { canvas, frameOf } = this;
    this.ratio = Math.min(2, Math.max(1, devicePixelRatio || 1));
    canvas.width = Math.round(frameOf.clientWidth * this.ratio);
    canvas.height = Math.round(frameOf.clientHeight * this.ratio);
    this.last = 0;
    this.wake();
  }

  private wake(): void {
    if (!this.frame && !this.ends.signal.aborted) this.frame = requestAnimationFrame((now) => this.look(now));
  }

  private look(now: number): void {
    this.frame = 0;
    const { top, bottom, height } = this.frameOf.getBoundingClientRect();
    if (bottom < -60 || top > innerHeight + 60) {
      this.last = 0;
      return;
    }
    const goal = farAt(top, height, innerHeight);
    // The first step has no time before it: then it is simply there
    const passed = this.last ? clamp((now - this.last) / 1000, 0.001, 0.05) : 9;
    this.last = now;
    if (Number.isNaN(this.far)) this.far = goal;
    this.far += (goal - this.far) * (1 - Math.exp(-passed * 9));
    this.draw(walkerAt(this.far));
    if (Math.abs(goal - this.far) > 0.002) this.wake();
    else this.last = 0;
  }

  private draw({ x, d, high, turn }: Walker): void {
    const { gl, canvas, ratio, lines, body } = this;
    if (!gl || !lines || !body) return;
    const [width, height] = [canvas.width / ratio, canvas.height / ratio];
    const scale = width / 400;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (program: WebGLProgram) => {
      const uniform = (name: string) => gl.getUniformLocation(program, name);
      gl.useProgram(program);
      gl.uniform1f(uniform("ratio"), ratio);
      gl.uniform2f(uniform("size"), canvas.width, canvas.height);
      gl.uniform2f(uniform("sheet"), width, height);
      gl.uniform2f(uniform("origin"), 0, 0);
      gl.uniform4f(uniform("walker"), x, d, Math.sin(turn), Math.cos(turn));
      gl.uniform4f(uniform("lens"), 400 * scale, 196 * scale, 424 * scale, high);
      gl.uniform2f(uniform("when"), -1, 1000);
    };

    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    use(body.program);
    for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, body.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribDivisor(0, 0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLES, 0, body.count);

    gl.enable(gl.BLEND);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(false);
    use(lines.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, lines.buffer);
    pointAt(gl);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lines.count);
    gl.depthMask(true);
  }
}
