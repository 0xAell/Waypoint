import * as T from 'three';
import { clamp01, smooth } from '../core/math';
import { elevation } from './line';
import { ironwork } from './iron';
import type { Forecast } from './daylight';
import type { CarState } from './flow';
import type { Body } from '../world/impact';

type Point = { x: number; z: number };
type Vehicle = Point & { yaw: number };
type Stamp = { car: CarState; position: CarState | Body };
const capacity = 284;
const part = (x: number) => x - Math.floor(x);
export const vents = ironwork.filter((f, i) => f.kind === 'iron' && ((i + f.block * 19) % 5 === 2 || f.block === 95));

// Soft, short-lived sheets of spray. Each column is advected from a
// physical source, even in the mirrors. Reuse the existing sky texture
// and the exact simulation clock to keep a paused photo motionless.
function curtains(noise: T.Texture) {
  const g = new T.PlaneGeometry(1, 1);
  const drop = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  drop.setUsage(T.DynamicDrawUsage);
  g.setAttribute('spray', drop);
  const tint = { value: 0 };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { field: { value: noise }, late: tint },
    vertexShader: `
     attribute vec4 spray;
     varying vec2 pane;
     varying vec4 shape;
     varying float lengthwise;
     void main(){
       vec4 anchor=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
       vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
       shape=spray;
       pane=uv-.5;
       lengthwise=abs(anchor.z);
       anchor.xy+=position.xy*size;
       gl_Position=projectionMatrix*anchor;
     }
   `,
    fragmentShader: `
     varying vec2 pane;
     varying vec4 shape;
     varying float lengthwise;
     uniform sampler2D field;
     uniform float late;
     void main(){
       float rim=dot(pane,pane);
       if(rim>.25)discard;
       vec2 uv=vec2(shape.x,shape.z*.37)+.371*pane;
       vec3 mist=texture2D(field,uv).rgb;
       float billow=.3*mist.r+.52*mist.g+.18*mist.b;
       float a=shape.y*(1.-smoothstep(.003,.244,rim))*smoothstep(.15,.756,billow);
       a*=smoothstep(.42,1.86,lengthwise)*(1.-smoothstep(46.,85.,lengthwise));
       if(a<.001) discard;
       vec3 vapour=mix(vec3(.728,.773,.809),vec3(.239,.267,.313),late);
       vapour+=vec3(.36,.075,.013)*shape.w;
       gl_FragColor=vec4(vapour,a);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }
   `,
  });
  const o = new T.InstancedMesh(g, material, capacity);
  o.frustumCulled = false;
  o.count = 0;
  o.visible = false;
  o.name = 'Tyre plumes and steam';
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return { o, drop, tint };
}

// Prevent a plume rising through the floor. Diffuse the edges as the
// bonnet crosses the grate, instead of snapping an emitter off.
function visible(p: Point, v: Vehicle, halfWidth: number, length: number) {
  const x = p.x - v.x,
    z = p.z - v.z;
  if (Math.abs(x) + Math.abs(z) > length + halfWidth + 3.4) return 1;
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw);
  return smooth(0.18, 1.24, Math.max(Math.abs(x * c - z * s) - halfWidth, Math.abs(x * s + z * c) - length));
}
export class StreetAir {
  private readonly batch: ReturnType<typeof curtains>;
  readonly plumes;
  private matrix = new T.Matrix4();
  warm = 0;
  spray = 0;
  constructor(texture: T.Texture) {
    this.batch = curtains(texture);
    this.plumes = this.batch.o;
  }
  private add(x: number, y: number, z: number, w: number, h: number, alpha: number, u: number, v: number, red: number) {
    const o = this.plumes;
    const i = o.count;
    if (i >= capacity || alpha < 0.003) return;
    this.matrix.makeScale(w, h, 1);
    this.matrix.setPosition(x, y, z);
    o.setMatrixAt(i, this.matrix);
    this.batch.drop.setXYZW(i, u, alpha, v, red);
    o.count++;
  }
  draw(
    eye: Point,
    bus: Vehicle,
    traffic: ReadonlyArray<Stamp>,
    forecast: Pick<Forecast, 'skyIndex' | 'precip'>,
    time: number,
    night: number,
    small: boolean,
    reduced: boolean,
  ) {
    const mode = forecast.skyIndex,
      o = this.plumes;
    this.warm = this.spray = o.count = 0;
    o.visible = false;
    if (!mode || reduced) return;
    this.batch.tint.value = night;
    const cold = mode === 3;
    const limit = small ? 53 : 87;
    const rotor = small ? 13 : 23;
    for (const p of vents) {
      const dist = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (dist > limit) continue;
      let open = visible(p, bus, 1.29, 5.97);
      for (const unit of traffic) {
        const big = unit.car.shuttle;
        open *= visible(p, unit.position, big ? 1.16 : 0.91, big ? 3.6 : 2.3);
        if (open < 0.025) break;
      }
      if (open < 0.025) continue;
      const seed = p.x * 1.389 + p.z * 0.084;
      const plume = 0.604 + 0.271 * Math.cos(seed + time * 1.06) + 0.125 * Math.cos(time * 3.67);
      const density = (cold ? 0.35 : mode === 1 ? 0.2 : 0.265) * (small ? 1.57 : 1) * plume * open;
      const height = elevation(p.z) + 0.062;
      const wind = 0.692 + 0.417 * Math.sin(0.4 * time + 0.183 * seed);
      for (let j = 0; j < rotor; j++) {
        const a = part(j / rotor + time * 0.386 + seed);
        const r = 0.27 + 0.866 * a + a * a * 0.612;
        const wave = 0.19 * Math.cos(seed + 4.4 * a + time * 1.61);
        const u = p.x + wave + wind * a * a * 1.15;
        const z = p.z + 0.177 * Math.sin(7.1 * a + seed + 0.765 * time) + 0.51 * a * a;
        const h = a * (cold ? 3.74 : 2.65);
        this.add(
          u,
          height + h,
          z,
          r * 1.52,
          r * 1.78,
          density * (1 - a) * smooth(0, 0.135, a),
          part(seed + 0.637 * j),
          time * 0.118 + a * 0.59,
          night * 0.35,
        );
      }
    }
    this.warm = o.count;
    if (cold || mode === 1) {
      const n = small ? 6 : 12;
      const density = (cold ? 0.146 : 0.204) * (small ? 1.5 : 1) * (0.51 + forecast.precip * 0.74);
      for (const { car: c, position: p } of traffic) {
        if (o.count >= capacity || p !== c || c.v < 2.62) continue;
        const d2 = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2;
        if (d2 > (small ? 38 ** 2 : 62 ** 2)) continue;
        const cos = Math.cos(p.yaw),
          sin = Math.sin(p.yaw);
        const intensity = clamp01((c.v - 2.62) / 6.16);
        const seed = part(c.id * 0.613 + (c.badge ?? 0) * 0.087);
        for (let j = 0; j < 2 * n; j++) {
          const side = j % 2 ? 1 : -1;
          const t = part(Math.floor(j / 2) / n + time * 2.235 + side * seed);
          const width = (c.shuttle ? 1.019 : 0.815) + 0.28 * t + 0.14 * Math.cos(j + seed * 3.1);
          const length = (c.shuttle ? 2.44 : 1.55) + t * c.v * 0.311;
          const x = p.x + width * side * cos + sin * length;
          const z = p.z - width * side * sin + cos * length;
          const w = (0.22 + 0.856 * t) * (0.49 + 0.55 * intensity);
          const y = elevation(z) + 0.067 + t * (1 - t) * intensity * 1.084;
          this.add(
            x,
            y,
            z,
            w * 1.45,
            w * 1.16,
            density * intensity * (1 - t) * smooth(0, 0.127, t),
            part(seed + j * 0.71),
            time * 0.24 + t * 0.312,
            c.braking ? 0.984 : 0.132,
          );
        }
      }
    }
    this.spray = o.count - this.warm;
    o.visible = !!o.count;
    if (o.count) {
      o.instanceMatrix.needsUpdate = true;
      this.batch.drop.needsUpdate = true;
    }
  }
}
