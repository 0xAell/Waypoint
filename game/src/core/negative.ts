import * as T from 'three';
import type { Sight } from '../inside/finder';
import { Photography } from './photography';

export interface Darkroom {
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  renderer: T.WebGLRenderer;
}

/** Render only the selected field of view at print resolution. Preserve the
 * perspective of the moment, including lens shift when a whale swims off
 * centre. This never scales up the user's screen or includes the HUD. */
export function develop(
  { scene, camera, renderer }: Darkroom,
  frame: Pick<Sight, 'x' | 'y' | 'width' | 'height' | 'depth'>,
  ctx: CanvasRenderingContext2D,
  aperture = 5.2,
) {
  const { width: w, height: h } = ctx.canvas;
  const plate = camera.clone();
  plate.setViewOffset(
    innerWidth,
    innerHeight,
    frame.x - 0.5 * frame.width,
    frame.y - 0.5 * frame.height,
    frame.width,
    frame.height,
  );
  const previous = renderer.getRenderTarget();
  const negative = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const paper = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
  const finish = new Photography(true);
  try {
    renderer.setRenderTarget(negative);
    renderer.render(scene, plate);
    finish.setSize(w, h);
    finish.frame(plate, frame.depth, aperture, 0.51);
    finish.render(renderer, paper, negative);
    const rows = new Uint8Array(w * h * 4);
    renderer.readRenderTargetPixels(paper, 0, 0, w, h, rows);
    const rgba = ctx.createImageData(w, h);
    if (rows[3] !== 255) return false;
    for (let y = 0; y < h; y++) rgba.data.set(rows.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
    ctx.putImageData(rgba, 0, 0);
    return true;
  } finally {
    renderer.setRenderTarget(previous);
    negative.dispose();
    paper.dispose();
    finish.dispose();
  }
}
