//
//  iamngoni.dev
//  model.ts
//
//  Created by Ngonidzashe Mangudya on 25/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** What rising.ts and walk.ts share: strokes that stand in space, drawn over bodies of paper that hide them. */
import { TOOTH_SIZE } from "./lead";
import { POINT_BYTES } from "./strokes";

/** Bodies have the colour of the page. */
export const PAPER = `#version 300 es
precision highp float;
out vec4 color;
void main() { color = vec4(${[248, 248, 246].map((v) => (v / 255).toFixed(5)).join(", ")}, 1.); }`;

/** Lays the paper down, and says how strokes and bodies hide each other. */
export function paperOn(gl: WebGL2RenderingContext, paper: Uint8Array): void {
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TOOTH_SIZE, TOOTH_SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, paper);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.polygonOffset(2, 6);
}

/** Four neighbouring points of the strokes in the current buffer make one piece of a line, see renderer.ts. */
export function pointAt(gl: WebGL2RenderingContext): void {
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
}

export function filled(gl: WebGL2RenderingContext, data: AllowSharedBufferSource): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

export function programOf(gl: WebGL2RenderingContext, ...sources: readonly [vertex: string, fragment: string]): WebGLProgram | null {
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
    console.warn("The drawing cannot stand up:", gl.getProgramInfoLog(program));
  }
  return null;
}

/** Comes when an element is less than a window away. */
export function near(element: HTMLElement, signal: AbortSignal): Promise<void> {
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
