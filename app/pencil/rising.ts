//
//  iamngoni.dev
//  rising.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * The Great Enclosure rises out of its own plan while the page is scrolled. Its walls grow course by course,
 * from the first month to today. Then we go up until we look straight down on it, and what we see is the plan
 * again: the same strokes, in the same places. It is drawn on a canvas of its own with the same pencil.
 */
import { monthAngle, planPoint, planTower, RINGS, START, TURN, type PlanShape, type Wall } from "./enclosure";
import { clamp, ease } from "./field";
import { TOOTH_SIZE } from "./lead";
import { COURSES, ENDS, STRIP } from "./makers/faces";
import type { PlanStyle } from "./makers/plan";
import { FRAGMENT, vertexOf } from "./renderer";
import { theStage } from "./stage";
import { POINT_BYTES, type PackedStrokes } from "./strokes";

/** How high the walls and the tower are, as shares of the plan's size. */
const HIGH = 0.3;
const TOWER = 0.46;
/** How far down the window the middle of the plan is when the walls begin to rise, and when all is done. */
const BEGINS = 1.02;
const DONE = 0.56;
/** Milliseconds without scrolling after which it goes on by itself, and the seconds that it needs then. */
const REST = 350;
const ALONE = 1.9;

export interface Stand {
  /** How much of the walls stands, from 0 to 1. */
  built: number;
  /** How steeply we look down, and how far we have gone round it, in degrees. */
  pitch: number;
  turn: number;
}

/** What is to be seen at each moment, from 0 to 1. At the end it is exactly the plan. */
export function standAt(share: number): Stand {
  const t = clamp(share);
  const up = ease(0.42, 1, t);
  return { built: clamp(t / 0.66), pitch: 17 + 73 * up, turn: -38 * (1 - ease(0, 1, t)) };
}

const glsl = (value: number) => value.toFixed(5);

/** The same enclosure as in enclosure.ts, in the language of the graphics card. */
const SPACE = `
uniform vec4 plan;   // the middle, the size, and how high the walls get
uniform vec4 view;   // sine and cosine of the pitch, sine and cosine of the turn
uniform vec4 tower;  // its middle, its radius and its height
uniform float built;
const float RAD = ${glsl(Math.PI / 180)};

float radiusAt(float d) {
  float a = d * RAD;
  return 1. + .07 * cos(2. * (a - 142. * RAD)) + .01 * cos(3. * a + .6) + .006 * cos(5. * a);
}
vec2 planPoint(float d, float far) {
  float r = plan.z * (radiusAt(d) - 1. + far);
  return plan.xy + r * vec2(sin(d * RAD), -cos(d * RAD));
}
/** How much of the wall stands at an angle, course by course. */
float standing(float d) {
  float month = clamp((d - ${glsl(START + 7)}) / ${glsl(TURN)}, 0., 1.);
  float h = clamp((built * 1.5 - month) / .5, 0., 1.);
  return floor(h * ${glsl(COURSES)} + .001) / ${glsl(COURSES)};
}
vec4 seen(vec2 at, float z, float shows) {
  vec2 p = at - plan.xy;
  p = vec2(p.x * view.w - p.y * view.z, p.x * view.z + p.y * view.w);
  float y = p.y * view.x - z * view.y + view.y * plan.w * .3;
  return vec4(plan.xy + vec2(p.x, y), -(p.y * view.y + z * view.x) / (plan.z * 3.), shows);
}`;

/**
 * The plan's own strokes: what belongs to a wall lies on top of it, the tower's rings make a cone. `origin`
 * is added because it is taken away again later: it moves the grain of the paper and not the picture.
 */
const TOPS = `${SPACE}
vec4 place(vec2 p) {
  vec2 off = p - tower.xy;
  float near = length(off) / tower.z;
  vec4 at;
  if (near < 1.06 && blue < .5) {
    float h = clamp((built * 1.5 - 1.) / .5, 0., 1.);
    at = seen(p, tower.w * h * clamp((1. - near) / .6, 0., 1.), step(.01, h));
  } else {
    vec2 d = p - plan.xy;
    float a = atan(d.x, -d.y) / RAD;
    if (a < ${glsl(START - 6)}) a += 360.;
    float far = length(d) / plan.z + 1. - radiusAt(a);
    bool wall = false;
    ${RINGS.map(([face, thick]) => `if (far < ${glsl(face + 0.006)} && far > ${glsl(face - thick - 0.006)}) wall = true;`).join("\n    ")}
    float h = standing(a);
    at = wall && blue < .5 ? seen(p, plan.w * h, step(.01, h)) : seen(p, 0., blue > .5 ? 1. : step(.99, h));
  }
  return vec4(at.xy * ratio + origin, at.zw);
}`;

/** The sides of the walls. Whatever is higher than the wall stands is not there yet. */
const SIDES = `${SPACE}
uniform vec2 ends[16];  // for each end of a wall its angle, and how far from the middle it begins
vec4 place(vec2 p) {
  float strip = floor((p.x + 100.) / ${glsl(STRIP)});
  if (strip > ${glsl(ENDS - 0.5)}) {
    vec2 end = ends[int(strip) - ${ENDS}];
    float h = standing(end.x) * plan.w;
    vec4 at = seen(planPoint(end.x, end.y + (p.x - strip * ${glsl(STRIP)}) / plan.z), min(p.y, h), step(p.y, h + .8) * step(.01, h));
    return vec4(at.xy * ratio + origin, at.zw);
  }
  float far = ${RINGS.flatMap(([face, thick]) => [face, face - thick])
    .map((out, i) => `strip < ${i + 0.5} ? ${glsl(out)} : `)
    .join("")}1.;
  float a = (p.x - strip * ${glsl(STRIP)}) / (plan.z * far * RAD);
  float h = standing(a) * plan.w;
  vec4 at = seen(planPoint(a, far), min(p.y, h), step(p.y, h + .8) * step(.01, h));
  return vec4(at.xy * ratio + origin, at.zw);
}`;

/** The walls and the tower as bodies of paper, which hide what is behind them. */
const BODY = `#version 300 es
precision highp float;
layout(location=0) in vec4 point;  // angle, distance from the middle, 1 at the top, 1 for the tower
uniform float ratio;
uniform vec2 size;
${SPACE}
void main() {
  vec4 at;
  if (point.w > .5) {
    float h = clamp((built * 1.5 - 1.) / .5, 0., 1.);
    at = seen(tower.xy + point.y * tower.z * vec2(sin(point.x * RAD), -cos(point.x * RAD)), point.z * tower.w * h, 1.);
  } else at = seen(planPoint(point.x, point.y), point.z * plan.w * standing(point.x), 1.);
  vec2 clip = at.xy * ratio / size * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, at.z, 1.);
}`;
const PAPER = `#version 300 es
precision highp float;
out vec4 color;
void main() { color = vec4(${[248, 248, 246].map((v) => glsl(v / 255)).join(", ")}, 1.); }`;

/** The angle of both ends of a wall, each with the distance from the middle at which it begins. */
function endsOf(plan: PlanShape, { from, to, ring }: Wall): [number, number, number, number] {
  const [face, thick] = RINGS[ring];
  return [monthAngle(plan, from) + 0.5, face - thick, monthAngle(plan, to) - 0.5, face - thick];
}

/** Triangles for the sides, the tops and the ends of all walls, and for the tower. */
export function bodyOf(plan: PlanShape, walls: readonly Wall[]): Float32Array {
  const out: number[] = [];
  type Corner = readonly [number, number, number, number];
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner) => out.push(...a, ...b, ...c, ...c, ...b, ...d);
  for (const { from, to, ring } of walls) {
    const [face, thick] = RINGS[ring];
    const inner = face - thick;
    const [a0, , a1] = endsOf(plan, { from, to, ring });
    const n = Math.max(1, Math.ceil((a1 - a0) / 1.5));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const b = a0 + ((a1 - a0) * (i + 1)) / n;
      quad([a, face, 0, 0], [b, face, 0, 0], [a, face, 1, 0], [b, face, 1, 0]);
      quad([a, inner, 0, 0], [b, inner, 0, 0], [a, inner, 1, 0], [b, inner, 1, 0]);
      quad([a, inner, 1, 0], [b, inner, 1, 0], [a, face, 1, 0], [b, face, 1, 0]);
    }
    for (const a of [a0, a1]) quad([a, inner, 0, 0], [a, face, 0, 0], [a, inner, 1, 0], [a, face, 1, 0]);
  }
  for (let a = 0; a < 360; a += 15) {
    quad([a, 1, 0, 1], [a + 15, 1, 0, 1], [a, 0.4, 1, 1], [a + 15, 0.4, 1, 1]);
    quad([a, 0.4, 1, 1], [a + 15, 0.4, 1, 1], [a, 0, 1, 1], [a + 15, 0, 1, 1]);
  }
  return Float32Array.from(out);
}

interface Lines {
  program: WebGLProgram;
  buffer: WebGLBuffer | null;
  count: number;
}

export interface Risen {
  shape: PlanShape;
  walls: readonly Wall[];
  style: PlanStyle;
  /** The seed of the plan's own drawing, so that both have the same strokes. */
  seed: number;
}

export class Rising {
  private readonly square: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly plan: Risen;
  private readonly done: () => void;
  private readonly ends = new AbortController();
  private gl: WebGL2RenderingContext | null = null;
  private lines: Lines[] = [];
  private body: Lines | null = null;
  private frame = 0;
  private last = 0;
  private moved = 0;
  private share = 0;
  private alone = 0;
  private ratio = 1;

  /** `done` is called when only the plan is left to see, or at once where this cannot be drawn. */
  constructor(square: HTMLElement, canvas: HTMLCanvasElement, plan: Risen, done: () => void) {
    this.square = square;
    this.canvas = canvas;
    this.plan = plan;
    this.done = done;
    void this.begin().catch(() => this.end());
  }

  stop(): void {
    this.ends.abort();
    cancelAnimationFrame(this.frame);
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
    this.canvas.width = this.canvas.height = 0;
  }

  private end(): void {
    if (!this.ends.signal.aborted) this.done();
  }

  private async begin(): Promise<void> {
    const { shape, walls, style, seed } = this.plan;
    const { signal } = this.ends;
    await near(this.square, signal);
    if (signal.aborted) return;
    const size = { width: 2 * shape.x, height: 2 * shape.y, seed };
    const stage = theStage();
    const [tops, sides] = await Promise.all([
      stage.strokesOf({ part: "plan", ...size, options: { shape, walls, ...style } }),
      stage.strokesOf({ part: "faces", ...size, options: { shape, walls, high: HIGH * shape.size } }),
    ]);
    if (signal.aborted) return;
    if (!tops || !sides || !this.prepare(tops.paper, tops.made.strokes, sides.made.strokes)) {
      this.end();
      return;
    }
    const wake = () => {
      this.moved = performance.now();
      this.wake();
    };
    addEventListener("scroll", wake, { passive: true, signal });
    wake();
  }

  private prepare(paper: Uint8Array, tops: PackedStrokes, sides: PackedStrokes): boolean {
    const { canvas, square } = this;
    const { width } = square.getBoundingClientRect();
    this.ratio = Math.min(2, Math.max(1, devicePixelRatio || 1));
    canvas.width = canvas.height = Math.round(width * this.ratio);
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: true, premultipliedAlpha: true });
    if (!gl) return false;
    this.gl = gl;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TOOTH_SIZE, TOOTH_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, paper);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.polygonOffset(2, 6);

    const body = programOf(gl, BODY, PAPER);
    const over = programOf(gl, vertexOf(TOPS), FRAGMENT);
    const beside = programOf(gl, vertexOf(SIDES), FRAGMENT);
    if (!body || !over || !beside) return false;
    const triangles = bodyOf(this.plan.shape, this.plan.walls);
    this.body = { program: body, buffer: filled(gl, triangles), count: triangles.length / 4 };
    this.lines = [
      { program: beside, buffer: filled(gl, sides.points), count: sides.pointCount - 3 },
      { program: over, buffer: filled(gl, tops.points), count: tops.pointCount - 3 },
    ];
    return true;
  }

  private wake(): void {
    if (this.frame || this.ends.signal.aborted) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame((now) => this.look(now));
  }

  private look(now: number): void {
    this.frame = 0;
    const passed = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    const { top, height } = this.square.getBoundingClientRect();
    const middle = (top + height / 2) / innerHeight;
    const wanted = clamp((BEGINS - middle) / (BEGINS - DONE));
    // What stands stays. When nobody scrolls any more it goes on by itself
    if (now - this.moved > REST && middle < BEGINS) this.alone += passed / ALONE;
    const target = Math.max(this.share, clamp(wanted + this.alone));
    this.share += (target - this.share) * (1 - Math.exp(-passed * 9));
    if (target >= 1 && this.share > 0.9985) this.share = 1;
    this.draw(standAt(this.share));
    if (this.share >= 1) {
      this.end();
      return;
    }
    if (middle < BEGINS + 0.1 && middle > -2) this.wake();
  }

  private draw({ built, pitch, turn }: Stand): void {
    const { gl, canvas, ratio } = this;
    const { shape } = this.plan;
    if (!gl || !this.body) return;
    const [p, t] = [pitch, turn].map((degrees) => (degrees * Math.PI) / 180);
    const { x, y, radius } = planTower(shape);
    // The paper lies still under the pencil: its grain is the one of the drawing below
    const from = canvas.closest(".drawing")!.getBoundingClientRect();
    const at = canvas.getBoundingClientRect();
    const ends = this.plan.walls.flatMap((wall) => endsOf(shape, wall));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (program: WebGLProgram) => {
      const uniform = (name: string) => gl.getUniformLocation(program, name);
      gl.useProgram(program);
      gl.uniform1f(uniform("ratio"), ratio);
      gl.uniform2f(uniform("size"), canvas.width, canvas.height);
      gl.uniform2f(uniform("origin"), Math.round((at.left - from.left) * ratio), Math.round((at.top - from.top) * ratio));
      gl.uniform4f(uniform("plan"), shape.x, shape.y, shape.size, HIGH * shape.size);
      gl.uniform4f(uniform("view"), pitch === 90 ? 1 : Math.sin(p), pitch === 90 ? 0 : Math.cos(p), Math.sin(t), Math.cos(t));
      gl.uniform4f(uniform("tower"), x, y, radius, TOWER * shape.size);
      gl.uniform1f(uniform("built"), built);
      gl.uniform2f(uniform("when"), -1, 9);
      gl.uniform2fv(uniform("ends"), ends);
    };

    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    use(this.body.program);
    for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.body.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribDivisor(0, 0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.drawArrays(gl.TRIANGLES, 0, this.body.count);

    gl.enable(gl.BLEND);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(false);
    for (const { program, buffer, count } of this.lines) {
      use(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [i, size, type, whole, offset] of [
        [0, 2, gl.FLOAT, false, 0],
        [1, 3, gl.FLOAT, false, POINT_BYTES],
        [2, 4, gl.UNSIGNED_BYTE, true, POINT_BYTES + 12],
        [3, 3, gl.FLOAT, false, 2 * POINT_BYTES],
        [4, 4, gl.UNSIGNED_BYTE, true, 2 * POINT_BYTES + 12],
        [5, 2, gl.FLOAT, false, 3 * POINT_BYTES],
      ] as const) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribDivisor(i, 1);
        gl.vertexAttribPointer(i, size, type, whole, POINT_BYTES, offset);
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
    gl.depthMask(true);
  }
}

function filled(gl: WebGL2RenderingContext, data: AllowSharedBufferSource): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

function programOf(gl: WebGL2RenderingContext, ...sources: readonly [vertex: string, fragment: string]): WebGLProgram | null {
  const program = gl.createProgram();
  sources.forEach((source, i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  });
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) {
    console.warn("The enclosure did not rise:", gl.getProgramInfoLog(program));
  }
  return null;
}

/** Comes when an element is less than a window away. */
function near(element: HTMLElement, signal: AbortSignal): Promise<void> {
  return new Promise((done) => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        done();
      },
      { rootMargin: "100% 0px" },
    );
    watch.observe(element);
    signal.addEventListener("abort", () => {
      watch.disconnect();
      done();
    });
  });
}
