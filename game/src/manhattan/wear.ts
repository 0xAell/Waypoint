import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { roadLight } from '../core/pigment';
import { elevation } from './line';
import { ironwork } from './iron';
import type { Snowpack } from './snowpack';

/** Coat the actual wet pavement, preserving its aggregate, grade, clear
 * coat, flood and thaw. Both red kerb lanes are interrupted at corners.
 * Two embedded tyre paths wander with the same phase as the ploughed snow. */
const varnish = `
  float inside=min(1.725-abs(resin.x),min(resin.y,resin.z)-.23);
  float width=max(.009,fwidth(inside)*.58);
  if(inside > -width-.03){
    float grit=clamp((diffuseColor.g-.013)*19.,0.,1.);
    float weave=sin(vRoad.z*.138)*.054+sin(vRoad.z*.063-.4)*.088;
    float contact=abs(abs(resin.x+weave)-.944);
    float film=smoothstep(-width,width,inside+.055*(grit-.53));
    float tear=texture2D(roughnessMap, vec2(resin.x*.45+weave*.25,vRoad.z*.052)).g;
    float chip=smoothstep(.04,.46,grit+.21*tear);
    float trails=1.-smoothstep(.04,.38,contact+.18*(tear-.405));
    float wear=(.963-.31*trails)*(.78+.22*chip);
    vec3 red=vec3(.136,.035,.026)*(.77+.32*grit+.17*tear);
    diffuseColor.rgb=mix(diffuseColor.rgb,red,film*wear);
  }
`;
export function busResin(material: T.MeshStandardMaterial) {
  const paint = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '-resin-3';
  material.onBeforeCompile = (shader, renderer) => {
    paint.call(material, shader, renderer);
    shader.vertexShader =
      'attribute vec3 lanePaint;varying vec3 resin;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nresin=lanePaint;');
    shader.fragmentShader =
      'varying vec3 resin;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + varnish);
  };
}
type Ink = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function disk(g: Ink, x: number, y: number, r: number, c: string) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function rivet(g: Ink, x: number, y: number) {
  disk(g, x, y, 8, '#16161a');
  disk(g, x + 1, y + 1, 6, '#858076');
  disk(g, x - 1, y - 1, 5, '#3c3d40');
}
function cover(g: Ink) {
  g.save();
  g.translate(256, 256);
  for (const [r, c] of [
    [251, '#36363a'],
    [237, '#191817'],
    [226, '#786959'],
    [219, '#494843'],
    [198, '#272831'],
    [181, '#836e58'],
    [175, '#424240'],
  ] as const)
    disk(g, 0, 0, r, c);
  for (let i = 0; i < 24; i++) {
    g.rotate(tau / 24);
    if (i % 3 === 0) rivet(g, 0, 209);
    else {
      g.fillStyle = '#282726';
      g.fillRect(-10, 201, 20, 8);
    }
  }
  g.save();
  g.rotate(-0.35);
  for (let x = -153; x <= 153; x += 18)
    for (let y = -153; y <= 153; y += 18) {
      if (x * x + y * y > 159 * 159) continue;
      g.fillStyle = '#222327';
      g.fillRect(x - 5, y - 4, 11, 12);
      g.fillStyle = '#807664';
      g.fillRect(x - 6, y - 6, 11, 11);
      g.fillStyle = '#535350';
      g.fillRect(x - 4, y - 4, 9, 9);
    }
  g.restore();
  for (const y of [-155, 155]) {
    disk(g, 0, y, 17, '#72675d');
    disk(g, 0, y, 12, '#171822');
  }
  g.fillStyle = '#222326';
  g.fillRect(-132, -51, 264, 105);
  g.fillStyle = '#705f50';
  g.fillRect(-131, -50, 262, 100);
  g.fillStyle = '#403f3d';
  g.fillRect(-126, -45, 252, 90);
  g.font = 'bold 42px Georgia';
  g.textAlign = 'center';
  g.fillStyle = '#9a8c79';
  g.fillText('N. Y. C.', 0, -2);
  g.font = '700 27px sans-serif';
  g.fillText('W A T E R', 0, 31);
  g.restore();
}
function diamondPlate(g: Ink, rng: Rng) {
  g.save();
  g.translate(512, 0);
  g.fillStyle = '#282223';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#876850';
  g.fillRect(6, 8, 502, 499);
  const fill = g.createLinearGradient(30, 8, 412, 517);
  fill.addColorStop(0, '#675b51');
  fill.addColorStop(0.32, '#75685a');
  fill.addColorStop(0.55, '#5b544d');
  fill.addColorStop(1, '#393a3d');
  g.fillStyle = fill;
  g.fillRect(10, 13, 492, 489);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 14; j++) {
      g.save();
      g.translate(24 + i * 20, 32 + j * 34);
      g.rotate((i + j) % 2 ? 0.67 : -0.67);
      g.fillStyle = '#1c1a1c78';
      g.fillRect(-7, -1, 16, 5);
      g.fillStyle = rng.chance(0.6) ? '#cfc5b773' : '#b09a8077';
      g.fillRect(-8, -4, 16, 4);
      g.restore();
    }
  for (const x of [23, 489]) for (const y of [24, 256, 489]) rivet(g, x, y);
  for (const x of [53, 459]) {
    disk(g, x, 256, 16, '#948673');
    disk(g, x, 257, 12, '#141519');
  }
  for (let i = 0; i < 550; i++) {
    const x = rng.range(14, 498),
      y = rng.range(12, 498);
    g.fillStyle = rng.chance(0.4) ? '#251e1c35' : '#e8c39555';
    g.fillRect(x, y, rng.range(0.4, 1.8), Math.min(500 - y, rng.range(4, 37)));
  }
  g.restore();
}
function seam(g: Ink, rng: Rng) {
  for (let x = 0; x <= 1024; x += 2) {
    const l = 524 + Math.sin(x * 0.036) * 3 + Math.sin(x * 0.16) * 1.4 + rng.range(-5, 5),
      h = 228 + rng.range(-4, 6);
    g.fillStyle = '#211e23';
    g.fillRect(x, l, 2, h);
    g.fillStyle = '#414145';
    g.fillRect(x, l + rng.range(6, 19), 2, h - 26);
  }
  for (let i = 0; i < 6300; i++) {
    g.fillStyle = rng.chance(0.64) ? '#1e202380' : '#a9a7a54c';
    g.fillRect(rng.range(4, 1019), rng.range(540, 739), rng.range(2, 6), rng.range(1, 4));
  }
}
export function accessPlates(snow: Snowpack) {
  const map = canvasTexture(1024, 768, (g, w, h) => {
    const rng = new Rng(3925);
    cover(g);
    diamondPlate(g, rng);
    seam(g, rng);
    const picture = g.getImageData(0, 0, w, h);
    for (let i = 0; i < picture.data.length; i += 4) {
      const v = rng.range(-21, 21);
      for (let j = 0; j < 3; j++) picture.data[i + j] += v;
    }
    g.putImageData(picture, 0, 0);
  });
  const xyz: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (const m of ironwork) {
    const k = xyz.length / 3;
    const gutter = m.kind === 'cut' ? 1.026 : 1;
    const y = m.kind === 'steel' ? 0.041 : m.kind === 'iron' ? 0.031 : 0.034;
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const x = m.x + (i - 0.5) * m.w * gutter,
          z = m.z + (j - 0.5) * m.d;
        xyz.push(x, elevation(z) + y, z);
        if (m.kind === 'cut') uv.push((2 + i * 1020) / 1024, 1 - (515 + j * 250) / 768);
        else uv.push(((m.kind === 'steel' ? 512 : 0) + 2 + i * 508) / 1024, 1 - (2 + j * 508) / 768);
      }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.05,
    metalness: 0.18,
    roughness: 0.65,
    alphaTest: 0.48,
  });
  mat.customProgramCacheKey = () => 'avenue-iron-1';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = roadLight(shader.fragmentShader);
  };
  snow.glaze(mat, 'tarmac');
  const mesh = new T.Mesh(g, mat);
  mesh.name = 'Utility covers and temporary plates';
  mesh.receiveShadow = true;
  return mesh;
}
