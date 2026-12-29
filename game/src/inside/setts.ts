import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { obstacles, waterside, crossings } from './quays';

/** The granite repeats, the light does not. Sixteen courses of hand-cut stone
 * use one sheet. Red stores the cut and wear, green and blue the slope.
 * This gives little glints at the edges without a mesh per cobblestone. */
function granite() {
  const rng = new Rng(7941);
  const map = canvasTexture(768, 768, (c, w, h) => {
    c.fillStyle = '#333';
    c.fillRect(0, 0, w, h);
    const count = 16;
    const sy = h / count;
    for (let row = 0; row < count; row++) {
      const n = rng.pick([8, 9, 9, 10]);
      const sx = w / n;
      let x = (row % 2 ? -0.47 : -0.07) * sx;
      const start = x;
      for (let j = 0; j < n; j++) {
        const next = j === n - 1 ? start + w : start + (j + rng.range(0.84, 1.16)) * sx;
        const a = x + 1.4, b = next - 1.3;
        const y = sy * row + 1.35, z = sy * (row + 1) - 1.5;
        const nick = () => rng.range(1.4, 6.2);
        const tile = new Path2D();
        tile.moveTo(a + nick(), y + rng.range(-0.7, 0.6));
        tile.lineTo(b - nick(), y + rng.range(-0.8, 0.7));
        tile.lineTo(b, y + nick());
        tile.lineTo(b - rng.range(-0.7, 0.6), z - nick());
        tile.lineTo(b - nick(), z);
        tile.lineTo(a + nick(), z + rng.range(-0.6, 0.9));
        tile.lineTo(a + rng.range(-0.5, 0.7), z - nick());
        tile.lineTo(a, y + nick());
        tile.closePath();
        const tone = rng.int(151, 207);
        const crack = rng.chance(0.18) ? new Path2D() : undefined;
        if (crack) {
          const sign = rng.chance(0.5) ? 1 : -1;
          let u = sign > 0 ? a : b, v = rng.range(y + 7, z - 7);
          crack.moveTo(u, v);
          for (let k = 0; k < 5; k++) {
            u += sign * rng.range(3, 11);
            v += rng.range(-6, 6);
            crack.lineTo(u, v);
          }
        }
        const chips: [number, number, number][] = [];
        for (let k = 0; k < 13; k++) chips.push([rng.range(a, b), k % 2 ? z : y, rng.range(0.5, 2.3)]);
        for (const shift of a < 0 ? [0, w] : [0]) {
          c.save();
          c.translate(shift, 0);
          const wash = c.createLinearGradient(a, y, b - 8, z);
          wash.addColorStop(0, 'rgb(' + [tone + 15, 0, 0] + ')');
          wash.addColorStop(1, 'rgb(' + [tone - 13, 0, 0] + ')');
          c.fillStyle = wash;
          c.fill(tile);
          c.clip(tile);
          c.lineJoin = 'round';
          for (const d of [10, 5, 2]) {
            c.lineWidth = d;
            c.strokeStyle = 'rgba(15,0,0,0.17)';
            c.stroke(tile);
          }
          c.fillStyle = 'rgba(16,0,0,0.26)';
          for (const [u, v, d] of chips) c.fillRect(u, v - d, d * 1.3, d * 2);
          if (crack) {
            c.lineWidth = 1.35;
            c.strokeStyle = 'rgba(19,0,0,0.48)';
            c.stroke(crack);
          }
          c.restore();
        }
        x = next;
      }
    }
    const pixels = c.getImageData(0, 0, w, h);
    const d = pixels.data;
    for (let i = 0; i < d.length; i += 4) d[i] += (rng.next() - 0.5) * (rng.chance(0.07) ? 115 : 30);
    const read = (x: number, y: number) => d[((x + w) % w + ((y + h) % h) * w) * 4];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4;
        d[i + 1] = 128 + 0.58 * (read(x - 2, y) - read(x + 2, y));
        d[i + 2] = 128 + 0.58 * (read(x, y - 2) - read(x, y + 2));
      }
    }
    c.putImageData(pixels, 0, 0);
  }, false);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function pools() {
  // One metre is 24 pixels, from z = -64 at the station to +12 at the depot.
  return canvasTexture(768, 1824, (c, w, h) => {
    const rng = new Rng(1341);
    c.fillStyle = '#394d5a';
    c.fillRect(0, 0, w, h);
    c.scale(24, 24);
    c.translate(16, 64);
    const pool = (x: number, z: number, rx: number, rz: number, color: string, strength: number, dark = false) => {
      c.save();
      c.translate(x, z);
      c.scale(rx, rz);
      const wash = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      wash.addColorStop(0, color);
      wash.addColorStop(0.45, color + '73');
      wash.addColorStop(1, color + '00');
      c.globalAlpha = strength;
      c.globalCompositeOperation = dark ? 'source-over' : 'screen';
      c.fillStyle = wash;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    for (let i = 0; i < 116; i++) {
      pool(rng.range(-14, 14), rng.range(-63, 9), rng.range(1, 4), rng.range(0.9, 6), '#101526', rng.range(0.11, 0.4), true);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const z = 3.5 - j * 6;
        pool(s * 12.42, z, 5.9, 3.9, '#d0752a', j % 3 === 1 ? 0.74 : 0.54);
        for (const dx of [-1, 1]) pool(s * 13.1, z + dx * 1.64, 3.9, 1.4, '#f9a844', 0.54);
        pool(s * 14.56, z, 1.45, 5.2, '#140f19', 0.91, true);
      }
      for (let i = 0; i < 26; i++) pool(s * 2.82, -2.5 - i * 2, 2.23, 2.14, '#20acb2', 0.35);
      for (const z of crossings) {
        pool(s * 3.21, z, 3.38, 2.16, '#e39753', 0.52);
        for (const a of [-1, 1]) pool(s * 3.31, z + a * 1.53, 0.91, 0.71, '#f5ae54', 0.71);
      }
    }
    for (let x = -12; x <= 12; x += 3) {
      pool(x, 8, 2.75, 4.6, '#ed913d', 0.69);
      pool(x, -61.79, 3.5, 6, '#da8442', 0.66);
    }
    for (const { x, z, r } of obstacles) {
      if (r < 1) {
        pool(x, z, 5.1, 5.63, '#f39944', 0.72);
        pool(x, z, 2.62, 2.27, '#ffad41', 0.36);
      }
      pool(x, z, r * 2.6, r * 2.8, '#090f1b', 0.7, true);
      pool(x, z, r * 1.36, r * 1.32, '#100f19', 1, true);
    }
  });
}

export class Paving {
  readonly map = pools();

  lay(parent: T.Object3D) {
    const pos: number[] = [], tex: number[] = [];
    const rect = (l: number, r: number, n: number, s: number) => {
      for (const [x, z] of [[l, n], [l, s], [r, n], [l, s], [r, s], [r, n]]) {
        pos.push(x, 0, z);
        tex.push((16 + x) / 32, (12 - z) / 76);
      }
    };
    rect(-16, -waterside, -54.1, -2);
    rect(waterside, 16, -54.1, -2);
    rect(-16, 16, -64, -54.1);
    rect(-16, 16, -2, 12);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
    geo.computeVertexNormals();
    const stone = granite();
    const mat = new T.MeshLambertMaterial({ map: this.map });
    // The reflected rays end at the height of a lantern or shop counter.
    // A soft lookup in the same light map makes the streak slide along
    // the wet edges with the viewer. No second scene capture is needed.
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.cuts = { value: stone };
      shader.fragmentShader = 'uniform sampler2D cuts;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec2 p = vec2(vMapUv.x * 32. - 16., 12. - vMapUv.y * 76.);
        vec3 tile = texture2D(cuts, p * vec2(.24, -.24)).rgb;
        vec2 slope = tile.gb - .502;
        vec3 incident = normalize(vec3(p.x, 0., p.y) - cameraPosition);
        vec2 ray = incident.xz / max(.18, -incident.y);
        vec2 jitter = vec2(tile.r - .68, slope.x - slope.y) * vec2(.67, 1.48);
        vec2 point = p + ray * 2.68 + jitter;
        vec2 farUV = vec2(.5,12./76.) + point * vec2(1./32.,-1./76.);
        vec3 glint = texture2D(map, farUV, 2.3).rgb;
        float profile = dot(slope, vec2(.73,-.64));
        float rim = smoothstep(.025,.29,abs(profile));
        float flecks = max(0., tile.r * 2. - 1.3);
        float damp = mix(.32, 1., smoothstep(.21,.84,texture2D(cuts, p.yx * .082).r));
        float angle = .1 + .93 * pow(clamp(1.+incident.y,0.,1.),1.81);
        float pool = min(1., dot(diffuseColor.rgb,vec3(2.6,3.,2.)));
        outgoingLight *= max(.16,tile.r * 1.55 + profile * .77);
        outgoingLight += glint * pool * (.08 + rim * .54 + angle * damp * (.38 + 1.84 * flecks));
        outgoingLight += vec3(.035,.077,.1) * angle * max(0.,profile*2.4+.16);
        #include <opaque_fragment>`,
      );
    };
    const mesh = new T.Mesh(geo, mat);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
