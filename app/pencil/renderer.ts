//
//  iamngoni.dev
//  renderer.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/**
 * One pencil for the whole page. It draws strokes with the graphics card on a canvas of its own and
 * lays only what is new onto the picture they belong to, so finished lines never have to be drawn
 * again. Strokes are cut at exact moments: no point of a stroke is ever drawn twice or left out.
 * Only the part of the picture that the new strokes touch is copied.
 */
import { GRAPHITE, SKY, TOOTH_SIZE, type Lay } from "./lead";
import { POINT_BYTES, type PackedStrokes } from "./strokes";

/**
 * Turns two neighbouring points of a stroke into a piece of a line. `place` is a function in the language of
 * the graphics card: where a point is in the picture, how deep in it, and 1 when it can be seen. It may set
 * `wide` and `soft`, for lines that are thinner or lighter far away.
 */
export const vertexOf = (place: string) => `#version 300 es
precision highp float;
layout(location=0) in vec2 before;
layout(location=1) in vec3 start;
layout(location=2) in vec4 startLead;
layout(location=3) in vec3 stop;
layout(location=4) in vec4 stopLead;
layout(location=5) in vec2 after;
uniform float ratio;
uniform vec2 origin;
uniform vec2 size;
out vec2 spot;            // distance from the line, distance along it
flat out vec4 press;      // half width and pressure at both ends
flat out vec4 way;        // length, start, end, blue or not
flat out vec2 tips;       // 1 where the stroke begins or ends here

float blue, time;
float wide = 1., soft = 1.;
${place}

vec2 across(vec2 d) { return vec2(-d.y, d.x); }
vec2 joint(vec2 n, vec2 other) {
  vec2 d = length(other) > 1e-4 ? across(normalize(other)) : n;
  vec2 m = n + d;
  if (dot(m, m) < .02) return n;
  m = normalize(m);
  return m / max(dot(m, n), .45);
}

void main() {
  int startPlace = int(startLead.a * 255. + .5);
  int stopPlace = int(stopLead.a * 255. + .5);
  blue = startLead.b;
  time = start.z;
  vec4 to = place(stop.xy);
  vec2 last = vec2(wide, soft);
  vec4 from = place(start.xy);
  vec2 first = vec2(wide, soft);
  if ((startPlace & 2) != 0 || from.w * to.w < .5) { gl_Position = vec4(2., 2., 2., 1.); spot = vec2(0.); press = way = vec4(0.); tips = vec2(0.); return; }

  vec2 a = from.xy, b = to.xy, d = b - a;
  float len = length(d);
  d = len > 1e-4 ? d / len : vec2(1., 0.);
  vec2 n = across(d);
  float side = (gl_VertexID & 1) == 0 ? -1. : 1.;
  vec2 half_ = vec2(startLead.r * first.x, stopLead.r * last.x) * 255. / 64. * ratio;
  tips = vec2((startPlace & 1) != 0 ? 1. : 0., (stopPlace & 2) != 0 ? 1. : 0.);

  vec2 p;
  if (gl_VertexID < 2) {
    float w = half_.x + 1.1;
    if (tips.x > .5) { p = a - d * w + n * side * w; spot = vec2(side * w, -w); }
    else { p = a + joint(n, a - place(before).xy) * side * w; spot = vec2(side * w, 0.); }
  } else {
    float w = half_.y + 1.1;
    if (tips.y > .5) { p = b + d * w + n * side * w; spot = vec2(side * w, len + w); }
    else { p = b + joint(n, place(after).xy - b) * side * w; spot = vec2(side * w, len); }
  }
  press = vec4(half_, startLead.g * first.y, stopLead.g * last.y);
  way = vec4(len, start.z, stop.z, startLead.b);
  vec2 clip = (p - origin) / size * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, gl_VertexID < 2 ? from.z : to.z, 1.);
}`;

/** Flat on the paper. */
const VERTEX = vertexOf("uniform vec2 shift;\nvec4 place(vec2 p) { return vec4((p + shift) * ratio, 0., 1.); }");

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 spot;
flat in vec4 press;
flat in vec4 way;
flat in vec2 tips;
uniform sampler2D tooth;
uniform vec2 when;
uniform vec2 origin;
uniform vec2 size;
out vec4 color;

const vec3 GRAPHITE = vec3(${GRAPHITE.map((v) => (v / 255).toFixed(5)).join(", ")});
const vec3 SKY = vec3(${SKY.map((v) => (v / 255).toFixed(5)).join(", ")});

void main() {
  float t = way.x > 1e-4 ? clamp(spot.y / way.x, 0., 1.) : 0.;
  float moment = mix(way.y, way.z, t);
  if (moment <= when.x || moment > when.y) discard;

  float past = spot.y < 0. ? -spot.y * tips.x : spot.y > way.x ? (spot.y - way.x) * tips.y : 0.;
  float d = length(vec2(spot.x, past));
  float r = mix(press.x, press.y, t);
  float a = mix(press.z, press.w, t) * (1. - smoothstep(r * .42, r + .55, d));
  if (a <= 0.) discard;

  ivec2 at = ivec2(int(gl_FragCoord.x), int(size.y) - 1 - int(gl_FragCoord.y)) + ivec2(origin);
  float grain = texelFetch(tooth, at & ${TOOTH_SIZE - 1}, 0).r;
  float lead = .24 * smoothstep(0., .16, a) + .76 * smoothstep(.50 - 1.25 * a, 1.14 - .60 * a, grain);
  float alpha = .95 * lead * (.18 + .82 * a);
  color = vec4(mix(GRAPHITE, SKY, way.w) * alpha, alpha);
}`;

/** Strokes, and their copy on the graphics card once they have been drawn. */
export interface Ink {
  strokes: PackedStrokes;
  buffer: WebGLBuffer | null;
}

/** The pencil's own canvas never gets larger than this on one side. Larger parts are done in tiles. */
const TILE = 2048;
/** Its size grows in steps, because every change of it costs time. */
const STEP = 256;
/** Points around a stroke that its soft edge and its joints may still reach. */
const EDGE = 4;

/** The first entry of a rising row that is greater than `value`. */
export function firstAbove(row: Float32Array, value: number): number {
  let low = 0;
  let high = row.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (row[middle] > value) high = middle;
    else low = middle + 1;
  }
  return low;
}

export class Pencil {
  private readonly uniforms: Record<string, WebGLUniformLocation | null> = {};
  private program: WebGLProgram | null = null;
  private readonly inks = new Set<Ink>();
  private lost = false;

  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly tooth: Uint8Array;

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, tooth: Uint8Array) {
    this.canvas = canvas;
    this.gl = gl;
    this.tooth = tooth;
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      for (const ink of this.inks) ink.buffer = null;
      this.prepare();
    });
  }

  /** Gives null where the browser has no graphics card for us. */
  static create(tooth: Uint8Array): Pencil | null {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 16;
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
      });
      if (!gl) return null;
      const pencil = new Pencil(canvas, gl, tooth);
      return pencil.prepare() ? pencil : null;
    } catch {
      return null;
    }
  }

  private prepare(): boolean {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(kind);
      if (!shader || !program) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn("The pencil did not start:", gl.getProgramInfoLog(program));
      return false;
    }
    this.program = program;
    gl.useProgram(program);
    for (const name of ["ratio", "shift", "origin", "size", "when", "tooth"]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TOOTH_SIZE, TOOTH_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, this.tooth);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.uniform1i(this.uniforms.tooth, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = 0; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    return true;
  }

  /** Gives the graphics card's memory back. The strokes stay, so the ink can be used again. */
  drop(ink: Ink): void {
    this.gl.deleteBuffer(ink.buffer);
    ink.buffer = null;
    this.inks.delete(ink);
  }

  /**
   * Draws what belongs to the time after `from` up to and including `to` onto a picture.
   * Gives false when the graphics card is away for a moment.
   */
  draw(ink: Ink, target: CanvasRenderingContext2D, lay: Lay, from: number, to: number): boolean {
    const { gl, uniforms } = this;
    if (this.lost || !this.program) return false;

    const { strokes } = ink;
    const begin = firstAbove(strokes.reach, from);
    const end = firstAbove(strokes.starts, to);
    if (end <= begin) return true;
    const point = strokes.first[begin];
    const count = strokes.first[end] - point;
    if (count < 1) return true;

    const [left, top, right, bottom] = touched(strokes, begin, end, lay, target.canvas);
    if (right <= left || bottom <= top) return true;

    if (ink.buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, ink.buffer);
    } else {
      ink.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ink.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, strokes.points, gl.STATIC_DRAW);
      this.inks.add(ink);
    }
    const at = point * POINT_BYTES;
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, POINT_BYTES, at);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, POINT_BYTES, at + POINT_BYTES);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, POINT_BYTES, at + POINT_BYTES + 12);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, POINT_BYTES, at + 2 * POINT_BYTES);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, POINT_BYTES, at + 2 * POINT_BYTES + 12);
    gl.vertexAttribPointer(5, 2, gl.FLOAT, false, POINT_BYTES, at + 3 * POINT_BYTES);
    gl.uniform1f(uniforms.ratio, lay.ratio);
    gl.uniform2f(uniforms.shift, lay.x, lay.y);
    gl.uniform2f(uniforms.when, from, to);

    for (let y = top; y < bottom; y += TILE) {
      for (let x = left; x < right; x += TILE) {
        this.tile(target, x, y, Math.min(TILE, right - x), Math.min(TILE, bottom - y), count);
      }
    }
    return !gl.isContextLost();
  }

  private tile(
    target: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    count: number,
  ): void {
    const { gl, canvas, uniforms } = this;
    if (canvas.width < width || canvas.height < height) {
      canvas.width = Math.max(canvas.width, Math.ceil(width / STEP) * STEP);
      canvas.height = Math.max(canvas.height, Math.ceil(height / STEP) * STEP);
    }
    gl.viewport(0, 0, width, height);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.origin, x, y);
    gl.uniform2f(uniforms.size, width, height);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

    // The tile lies in the lower left corner of the pencil's own canvas
    target.drawImage(canvas, 0, canvas.height - height, width, height, x, y, width, height);
  }
}

/** The part of a picture that some strokes can touch, in whole points: left, top, right, bottom. */
export function touched(
  strokes: PackedStrokes,
  begin: number,
  end: number,
  lay: Lay,
  picture: { width: number; height: number },
): [number, number, number, number] {
  const { boxes } = strokes;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (let i = begin * 4; i < end * 4; i += 4) {
    if (boxes[i] < left) left = boxes[i];
    if (boxes[i + 1] < top) top = boxes[i + 1];
    if (boxes[i + 2] > right) right = boxes[i + 2];
    if (boxes[i + 3] > bottom) bottom = boxes[i + 3];
  }
  const { ratio, x, y } = lay;
  return [
    Math.max(0, Math.floor((left + x) * ratio - EDGE)),
    Math.max(0, Math.floor((top + y) * ratio - EDGE)),
    Math.min(picture.width, Math.ceil((right + x) * ratio + EDGE)),
    Math.min(picture.height, Math.ceil((bottom + y) * ratio + EDGE)),
  ];
}
