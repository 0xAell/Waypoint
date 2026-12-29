import * as T from 'three';
import { Builder } from '../core/builder';
import { Rng } from '../core/math';
import type { Sky } from '../world/sky';
import towers from './skyline.json';

// A distant strip of surveyed roof levels beyond the playable lots.
// Coordinates stay in the same metre frame during parallax and reflection.
// For the art-deco pairs and the tallest needles, the base footprint is
// much wider than the shaft. Step the upper floors in by hand.
function silhouette(b: Builder, rng: Rng, [x, z, w, d, base, h, year]: number[]) {
  // The Fifth Avenue survey ends just inside two extra walking blocks.
  // Move the entire first distant row together, including its parapets,
  // so these decorative silhouettes can't enclose a reachable address.
  if (z < 173 + d / 2 && z >= 0) {
    if (x > 320) x += 65;
    if (x < -150 && x > -320) x -= 62;
  }
  const prewar = year && year < 1950;
  const tint =
    h > 180
      ? '#74899a'
      : prewar
        ? rng.pick(['#95897c', '#b4aa93', '#a1928b', '#ada295'])
        : rng.pick(['#919eab', '#698899', '#adbac0', '#7b7f86', '#87847f']);
  const cap = prewar ? '#554e49' : '#617385';
  const band = (a: number, t: number, span: number, depth: number, tone = tint, off = 0, dx = 0) => {
    if (t - a > 0.07) b.box(span, t - a, depth, tone, [x + dx, base + (a + t) / 2, z + off]);
  };
  if ((x === -903 && z === -2556) || (x === -907 && z === -993)) {
    band(-base, h * 0.53, w, d);
    band(h * 0.53, h * 0.55, w + 1, d + 1, cap);
    for (const q of [-1, 1]) {
      const k = q * d * 0.31;
      band(h * 0.55, h * 0.84, w * 0.38, d * 0.245, tint, k, 7);
      band(h * 0.84, h * 0.89, w * 0.298, d * 0.182, cap, k, 7);
      band(h * 0.89, h * 0.944, w * 0.223, d * 0.124, tint, k, 7);
      b.cone(d * 0.077, h * 0.056, '#586059', [x + 7, base + h * 0.971, z + k], undefined, 5);
      b.cyl(0.35, 0.47, 2, '#856c44', [x + 7, base + h, z + k], undefined, 5);
    }
    return;
  }
  if (x === -372 && z === 121) {
    band(-base, 78, w, d);
    for (let i = 0; i < 9; i++) {
      const y0 = 78 + ((h - 78) * i) / 9,
        y1 = y0 + (h - 78) / 9;
      band(y0, y1, 17.3, 29 - 2.4 * i, '#96adb5', -1.2 * i);
      band(y0, y1, 1.9, 29.4 - 2.4 * i, '#bb9c6f', -1.2 * i, 8.6);
    }
    return;
  }
  if (x === -710 && z === 120) {
    band(-base, 51, w, d, '#93a8b1');
    band(51, 80, 29, 37, '#889ba5', 0, -5);
    band(80, h * 0.94, 35, 38, '#849ea9', 0, 1);
    band(h * 0.94, h, 29, 34, '#b7c3c6', 0, 1);
    return;
  }
  if (x === 210 && z === 204 && h > 410) return;
  if (x === 248 && z === 212 && h > 410) {
    band(-base, 25, w, d);
    band(25, h, 28.5, 28.5, '#e3d2b8');
    for (let i = 1; i < 7; i++) band((h * i) / 7, (h * i) / 7 + 5.7, 29, 29, '#57534b');
    return;
  }
  if (h > 135) {
    band(-base, h * 0.19, w, d);
    band(h * 0.19, h * 0.79, Math.min(39, w * 0.84), Math.min(43, d * 0.83));
    band(h * 0.79, h, Math.min(33, w * 0.73), Math.min(41, d * 0.71));
    return;
  }
  const trim = Math.min(0.15 * h, rng.range(1.7, 6.2));
  band(-base, h - trim, w, d);
  if (prewar) band(h - trim - 1.14, h - trim, w + 0.84, d + 0.84, cap);
  band(h - trim, h, w * 0.678, d * 0.657);
  if (prewar && w > 14 && d > 14 && rng.next() < 0.27)
    b.cyl(1.85, 1.92, 4, cap, [x + 2, base + h + 1.67, z + 2], undefined, 7);
}

export function skyline(root: T.Group, sky: Sky) {
  const rng = new Rng(61261),
    west = new Builder('indexed'),
    midtown = new Builder('indexed');
  for (const q of towers) silhouette(q[1] < 0 ? west : midtown, rng, q);
  const sun = { value: new T.Vector3() },
    dark = { value: 0 };
  // Light extinction is slower above the street-level mist. Fade grouped
  // window bands to their average brightness before they slip under a pixel.
  const mat = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { sun, dark, air: { value: sky.fog.color } },
    vertexShader: `
    varying vec3 face,ink,p;
    void main(){
      ink=color; p=position; face=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform vec3 sun,air;
    uniform float dark;
    varying vec3 face,ink,p;
    float tint(vec2 q) {
      vec3 a=fract(q.xyx*vec3(.1048,.1171,.1482));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      float light=.4+max(0.,dot(face,sun))*.77;
      float d=distance(p,cameraPosition);
      vec2 u=vec2(p.x*face.z+p.z*face.x,p.y)*vec2(.381,.29);
      float blur=smoothstep(.44,1.76,length(fwidth(u)));
      vec2 cell=abs(fract(u)-.5);
      float pane=(1.-smoothstep(.24,.33,max(cell.x,cell.y)))*step(abs(face.y),.5);
      float fine=mix(pane,.335,blur);
      float electric=smoothstep(.64,.76,tint(floor(u)+floor(p.zx*.001)));
      vec3 rgb=ink*(.96-.45*fine)*light*(1.-dark*.88);
      rgb+=vec3(.78,.57,.25)*mix(pane*electric,.089,blur)*dark*dark*1.59;
      rgb+=vec3(.127,.172,.207)*fine*(1.-dark);
      float haze=clamp(1.-exp(-d*(.00118-.00035*smoothstep(45.,180.,p.y))),.06,.82);
      haze=mix(haze,.983,smoothstep(1340.,1810.,d));
      gl_FragColor=vec4(mix(rgb,air,haze),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const row = west.mesh(mat, false),
    spires = midtown.mesh(mat, false);
  row.name = 'West Side · silhouettes';
  spires.name = 'Midtown · silhouettes';
  for (const m of [row, spires]) {
    m.geometry.computeBoundingBox();
    root.add(m);
  }
  return (z: number) => {
    spires.visible = z > -1805;
    dark.value = sky.night;
    sun.value.subVectors(sky.sun.position, sky.sun.target.position).normalize();
  };
}
