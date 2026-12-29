import * as T from 'three';
import { Rng, smooth } from '../core/math';
import type { Whale } from '../inside/pod';
import { crosswind, distance, STEP, waypoint, type Flight } from './courier';

// Vapour is shed by the tips of the pectoral fins. Keep past positions
// in the air, independent of the current steering, heave and tail beat.
const samples = 44;
const stroke = new T.Vector3();
const normal = new T.Vector3();

function wing(whale: Whale, side: number) {
  const { mesh, fins } = whale.body;
  const fin = fins[side];
  const { position, skinIndex } = mesh.geometry.attributes;
  const bone = mesh.skeleton.bones.indexOf(fin);
  const d = side ? 1 : -1;
  const tip = new T.Vector3();
  // Take the centre of the last cross section so a change in the blade
  // profile or its length carries the source of the wake along with it.
  let span = 0;
  for (let i = 0; i < position.count; i++)
    if (skinIndex.getX(i) === bone) span = Math.max(span, d * position.getZ(i));
  let n = 0;
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== bone || d * position.getZ(i) < span - 0.002) continue;
    tip.add(stroke.fromBufferAttribute(position, i));
    n++;
  }
  tip.divideScalar(Math.max(n, 1)).applyMatrix4(mesh.skeleton.boneInverses[bone]);
  return { fin, tip, history: Array.from({ length: samples }, () => new T.Vector3()) };
}

const streamVertex = `
attribute vec3 along;
attribute vec2 trail;
uniform float power;
varying vec2 shape;
varying float weight;
void main(){
  vec4 p = modelViewMatrix * vec4(position,1.);
  vec3 dp = mat3(modelViewMatrix)*along;
  vec2 slope = dp.xy*p.z-p.xy*dp.z;
  vec2 wing = normalize(vec2(slope.y,-slope.x)+vec2(.00001,0.));
  float u = clamp(trail.x,0.,1.);
  float scale = abs(trail.y);
  float width = (.071+.34*sqrt(u))*(1.+.47*power)*scale;
  p.xy += wing * sign(trail.y) * width;
  shape = vec2(sign(trail.y),u);
  weight = scale*smoothstep(2.3,6.9,-p.z);
  gl_Position = projectionMatrix * p;
}`;
const streamFragment = `
uniform vec3 tint;
uniform float power;
uniform float clock;
varying vec2 shape;
varying float weight;
void main(){
  float u = shape.y;
  float flow = 19.7*(u-clock);
  float curl = u*(.23*sin(flow)+.12*sin(2.74*flow+shape.x*3.));
  float x = abs(shape.x+curl);
  float edge = 1.-smoothstep(.02,.995,x);
  float thread = exp(-x*(13.-u*9.))+.42*exp(-abs(x-.31-.095*sin(flow*1.4))*19.);
  float fade = (1.-smoothstep(.037,1.,u))*smoothstep(0.,.045,u);
  float gust = .88+.074*sin(flow+8.72*shape.x)+.068*sin(2.67*flow+2.9*shape.x);
  float a = (.81*edge*edge+.68*thread)*fade*gust*weight*(.104+power*.323);
  gl_FragColor = vec4(tint*(.96+.38*thread+.18*power),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function streams(whales: Whale[]) {
  const wings = whales.flatMap((w) => [wing(w, 0), wing(w, 1)]);
  const count = 2 * samples * wings.length;
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const along = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const trail = new T.BufferAttribute(new Float32Array(count * 2), 2).setUsage(T.DynamicDrawUsage);
  const times = new Float32Array(samples);
  const g = new T.BufferGeometry();
  g.setAttribute('position', positions);
  g.setAttribute('along', along);
  g.setAttribute('trail', trail);
  const indices: number[] = [];
  for (let i = 0; i < wings.length; i++)
    for (let j = 0; j < samples - 1; j++) {
      const a = (i * samples + j) * 2;
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  g.setIndex(indices);
  const u = { tint: { value: new T.Color() }, power: { value: 0 }, clock: { value: 0 } };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      forceSinglePass: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: u,
      vertexShader: streamVertex,
      fragmentShader: streamFragment,
    }),
  );
  mesh.name = 'Pectoral vortices';
  mesh.frustumCulled = false;
  let last = 0,
    head = 0,
    filled = 0;
  return {
    mesh,
    reset(course: number) {
      mesh.visible = false;
      filled = last = head = 0;
      u.tint.value.set(['#ffedc6', '#ddffff', '#83e5ff'][course]);
    },
    move(f: Flight, live: boolean, charge: number) {
      if (!live || f.s < 6 || distance - f.s < 14) {
        mesh.visible = false;
        filled = 0;
        return;
      }
      if (f.t - last > 0.13 || f.t < last) filled = 0;
      if (!filled || f.t !== last) {
        head = (head + 1) % samples;
        filled = Math.min(filled + 1, samples);
        times[head] = last = f.t;
      }
      mesh.visible = filled > 1;
      const intensity = smooth(7, 19, f.speed) * smooth(14, 40, distance - f.s);
      u.power.value = 0.81 * f.boost + 0.56 * Math.abs(f.bank) + 0.45 * charge;
      u.clock.value = f.t * 1.67;
      const wind = crosswind(f.course, f.t);
      for (let i = 0; i < wings.length; i++) {
        const { fin, tip, history } = wings[i];
        fin.localToWorld(history[head].copy(tip));
        const side = i % 2 ? 1 : -1;
        for (let j = 0; j < samples; j++) {
          const q = (head + samples - Math.min(j, filled - 1)) % samples;
          const t = Math.max(0, f.t - times[q]);
          const age = Math.min(1, t / (i < 2 ? 0.62 : 0.48));
          const m = (i * samples + j) * 2;
          stroke.copy(history[q]);
          stroke.x += 0.09 * wind * t + side * (0.41 + 0.16 * Math.sin(9.33 * t)) * t;
          stroke.y += t * (0.48 * Math.sin(8 * t + i * 2.98) - 0.73 * t);
          normal.subVectors(
            history[j === 0 ? q : (q + 1) % samples],
            history[j >= filled - 1 ? q : (q + samples - 1) % samples],
          );
          const scale = (i < 2 ? 1 : i < 4 ? 0.67 : 0.49) * intensity;
          for (let k = 0; k < 2; k++) {
            positions.setXYZ(m + k, stroke.x, stroke.y, stroke.z);
            along.setXYZ(m + k, normal.x, normal.y, normal.z);
            trail.setXY(m + k, age, k ? scale : -scale);
          }
        }
      }
      positions.needsUpdate = along.needsUpdate = trail.needsUpdate = true;
    },
  };
}

// These two fields use billboards of finite world size and explicitly
// fade before the eye plane. A particle can never fill the saddle view.
const vertex = `
uniform vec3 pilot;
uniform float speed, wind, boost, light, clock;
attribute vec4 seed;
varying vec2 point;
varying float alpha;
#ifdef STAMP
uniform vec3 origin;
uniform float radius, age;
#endif
void main(){
  point = uv*2.-1.;
  float k=seed.w;
#ifdef STAMP
  float side = seed.x<0. ? -1. : 1.;
  float drift = sin(5.*age+41.*k);
  vec3 p=origin;
  p.x+=radius*side*(.96-age*(.69*seed.z+.135));
  p.x+=age*(seed.x*.18+wind*.27);
  p.y+=radius*seed.y*.182 + age*(2.6+drift*.49+seed.z*1.13)-4.81*age*age;
  p.z-=age*(13.+15.*seed.z)*(1.-.44*age);
  float flare=.32+.68*pow(.5+.5*sin(clock*11.+k*96.),2.);
  vec4 v=modelViewMatrix*vec4(p,1.);
  float r=(.066+.135*seed.z)*(.64+flare*.67);
  v.xy+=position.xy*r*2.;
  alpha=light*flare*(1.-smoothstep(.34,1.,age))*smoothstep(.0,.096,age)*smoothstep(1.7,5.4,-v.z);
#else
  vec3 p = vec3(seed.x+.21*wind,seed.y,mod(seed.z-pilot.z,103.)-79.+pilot.z);
  vec4 v=modelViewMatrix*vec4(p,1.);
  float r=distance(p.xy,pilot.xy);
  float length=(.29+1.48*k+boost*(2.31+2.67*k))*speed;
  v.xyz+=mat3(viewMatrix)*vec3(-wind*.037,.082,1.)*position.y*length;
  vec3 d=mat3(viewMatrix)*vec3(-wind*.037,.082,1.);
  vec2 s=d.xy*v.z-d.z*v.xy;
  vec2 line=normalize(vec2(s.y,-s.x)+vec2(.00001,0.));
  v.xy+=line*position.x*(.016+.024*k+.019*boost);
  alpha=light*speed*smoothstep(5.1,10.4,r)*(1.-smoothstep(24.,34.,r));
  alpha*=smoothstep(4.,12.,-v.z)*(1.-smoothstep(36.,70.,-v.z));
#endif
  gl_Position=projectionMatrix*v;
}`;
const fragment = `
uniform vec3 tint;
varying vec2 point;
varying float alpha;
void main(){
  vec2 p=abs(point);
#ifdef STAMP
  float r=length(p);
  float star=max(0.,1.-min(p.x,p.y)*8.-max(p.x,p.y));
  float shape=exp(-r*r*26.) + .48*star*star+.29*exp(-r*r*5.);
#else
  float shape=1.-smoothstep(.02,1.,length(p));
#endif
  gl_FragColor=vec4(tint,alpha*shape);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function flecks(stamp: boolean) {
  const n = stamp ? 74 : 278;
  const rng = new Rng(stamp ? 431 : 217);
  const g = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setIndex(quad.index);
  const seeds = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  for (let i = 0; i < n; i++)
    seeds.setXYZW(
      i,
      rng.range(-31, 31),
      rng.range(stamp ? -4.26 : -23, stamp ? 4.26 : 23),
      stamp ? rng.next() : rng.range(0, 103),
      rng.next(),
    );
  g.instanceCount = n;
  g.setAttribute('seed', seeds);
  const u = {
    pilot: { value: new T.Vector3() },
    origin: { value: new T.Vector3() },
    speed: { value: 0 },
    boost: { value: 0 },
    wind: { value: 0 },
    age: { value: 0 },
    radius: { value: 0 },
    clock: { value: 0 },
    light: { value: 0 },
    tint: { value: new T.Color() },
  };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: vertex,
      fragmentShader: fragment,
      defines: stamp ? { STAMP: 1 } : {},
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  mesh.name = stamp ? 'Gilt stamp dust' : 'Tailwind';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, u };
}

export class Wake {
  readonly root = new T.Group();
  private wind = flecks(false);
  private dust = flecks(true);
  private trails: ReturnType<typeof streams>;
  constructor(carrier: Whale, companions: Whale[]) {
    this.trails = streams([carrier, ...companions]);
    this.root.add(this.wind.mesh, this.dust.mesh, this.trails.mesh);
  }
  reset(course: number) {
    this.trails.reset(course);
    this.wind.u.tint.value.set(['#ffefda', '#fffadb', '#b4dbff'][course]);
    this.dust.u.tint.value.set(['#ffe08b', '#ffffce', '#ffd484'][course]).multiplyScalar(1.76);
  }
  update(f: Flight, reduced: boolean) {
    const { wind, dust } = this;
    const n = f.marks.length;
    const mark = f.marks[n - 1];
    const success = mark === 'centre' || mark === 'stamp';
    const gap = f.s - n * STEP;
    const tail = smooth(12, 54, distance - f.s);
    this.root.visible = !reduced && tail > 0 && f.s > 4;
    this.trails.move(f, this.root.visible, success ? smooth(25, 0, gap) : 0);
    if (!this.root.visible) return;
    const breeze = crosswind(f.course, f.t);
    wind.u.pilot.value.set(f.x, f.y, -f.s);
    wind.u.speed.value = smooth(4, 18, f.speed);
    wind.u.light.value = tail * (0.195 + 0.727 * f.boost);
    wind.u.wind.value = breeze;
    wind.u.boost.value = f.boost;
    dust.mesh.visible = success && gap < 29;
    if (!dust.mesh.visible) return;
    const hit = waypoint(f.course, n - 1);
    dust.u.origin.value.set(hit.x, hit.y, -hit.s);
    dust.u.radius.value = hit.radius;
    dust.u.wind.value = breeze;
    dust.u.age.value = gap / 29;
    dust.u.clock.value = f.t;
    dust.u.light.value = mark === 'centre' ? 1.02 : 0.72;
  }
}
