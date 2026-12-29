import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import { grain, rail, wash } from './craft';
import type { Terrain } from './terrain';

const iron = '#344147', timber = '#694a34';

/** Printed text and warm spill under the enamel shades.
 * Textures are painted once at load, with three metres between lamps. */
function signFace(text: string, w: number, height: number, ink: string, back: string, compact: boolean) {
  const px = compact ? 112 : 192;
  const map = canvasTexture(Math.round((w / height) * px), px, (g, W, H) => {
    const rng = new Rng(154);
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
    const shade = g.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, '#19131983');
    shade.addColorStop(.15, '#100a1111');
    shade.addColorStop(.71, '#00000013');
    shade.addColorStop(1, '#110c1477');
    g.strokeStyle = ink;
    g.lineWidth = H * .016;
    g.strokeRect(11, 9, W - 22, H - 18);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = H * .67;
    g.letterSpacing = compact ? '1px' : '3px';
    g.font = `700 ${size}px "Barlow Condensed"`;
    while (g.measureText(text).width > W * .911 && size > 22) g.font = `700 ${--size}px "Barlow Condensed"`;
    g.fillText(text, W / 2, H / 2 + size * .058, W * .924);
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = rng.chance(.5) ? '#d1c19914' : '#3022171a';
      g.fillRect(rng.range(0, W), rng.range(-8, H), rng.range(1, 3), rng.range(4, 37));
    }
    for (const u of [.029, .5, .971]) for (const v of [.165, .835]) {
      g.beginPath();
      g.arc(u * W, v * H, compact ? 2.88 : 2.43, 0, Math.PI * 2);
      g.fillStyle = '#3d3327';
      g.fill();
      g.fillStyle = '#d2bd81';
      g.fillRect(u * W - 1, v * H - 2, 2, 1);
    }
    if (!compact) for (const u of [.18, .5, .82]) wash(g, W * u, -8, W * .197, H * .96, '#fff2ad54');
    grain(g, 12, 71);
  });
  const paint = new T.MeshBasicMaterial({ map });
  paint.color.setScalar(compact ? .72 : .83);
  return new T.Mesh(new T.PlaneGeometry(w, height), paint);
}

export function hoarding(terrain: Terrain, x: number, z: number, yaw: number, text: string, ink: string, back: string, compact = false, reach = 0) {
  const y = terrain.height(x, z);
  const w = compact ? 6.4 : 11, h = compact ? .8 : 2.2, center = compact ? 2.1 : 4.6;
  const group = new T.Group(), b = new Builder(), l = new Builder();
  group.position.set(x + Math.sin(yaw) * reach, y, z + Math.cos(yaw) * reach);
  group.rotation.y = yaw;
  const face = signFace(text, w, h, ink, back, compact);
  face.position.y = center;
  group.add(face);
  const wood = compact ? timber : iron;
  b.box(w + .211, h + .219, .147, wood, [0, center, -.088]);
  b.box(w + .296, .072, .278, compact ? '#92733f' : '#647067', [0, center + h / 2 + .098, -.08]);
  for (const d of [-1, 1]) {
    const a = d * (compact ? 2.6 : 4);
    const bottom = terrain.height(x + a * Math.cos(yaw), z - a * Math.sin(yaw)) - y - .247;
    const rear = reach ? -reach : -.242;
    rail(b, [a, bottom, rear], [a, center + h / 2 + .132, rear], compact ? .178 : .24, wood, compact);
    if (reach) {
      for (const high of [-.87, .87]) rail(b, [a, center + high, rear], [a, center + high, -.066], .187, wood);
      rail(b, [a, center - 1.847, rear], [a, center + .874, -.129], .154, wood);
      rail(b, [a, center - 3.182, rear], [a, center - 1.112, -.112], .192, '#67706c');
      b.box(.374, .297, .369, '#986949', [a, center - 3.196, rear]);
      b.box(.587, .226, .317, '#495454', [a, center - 1.224, -.122]);
      continue;
    }
    rail(b, [a, center - h / 2 - .749, rear], [a - .896 * d, center - h / 2, -.243], .108, wood);
    if (!compact) {
      rail(b, [a, center - h / 2 - .749, -.242], [a + .896 * d, center - h / 2, -.243], .108, wood);
      b.box(w + .076, .075, .135, '#596369', [0, center + d * h * .33, -.217]);
    }
  }
  if (!compact) {
    for (const a of [-3.52, 0, 3.52]) {
      b.box(.078, .067, .684, iron, [a, center + 1.321, .137]);
      b.box(.676, .089, .163, timber, [a, center + 1.311, .469], [-.61, 0, 0]);
      l.box(.611, .045, .129, '#ffd28c', [a, center + 1.246, .435], [.49, 0, 0], 2.44);
    }
    group.add(l.mesh(glow, false));
  }
  group.add(b.mesh(matte));
  return group;
}
