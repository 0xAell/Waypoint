import * as THREE from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, clamp } from '../core/math';
import type { BusPhysics } from '../bus/physics';
import type { Body } from './impact';
import type { Terrain } from './terrain';
import { softSprite } from './props';

const DROPS = 5200, SKIDS = 260, SPRAY = 260;

/** Falling rain is anchored in the world. Wrap a seeded volume around
 * the camera without carrying the raindrops along with the vehicle. */
function shower() {
  const rng = new Rng(1217);
  const pos = new Float32Array(DROPS * 6), end = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const x = rng.range(0, 52), y = rng.range(0, 24), z = rng.range(0, 52);
    pos.set([x, y, z, x, y, z], i * 6);
    end[i * 2 + 1] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      focus: { value: new THREE.Vector3() }, seconds: { value: 0 },
      coach: { value: new THREE.Vector4() }, power: { value: 1 },
    },
    vertexShader: `
      attribute float end;
      uniform vec3 focus;
      uniform vec4 coach;
      uniform float seconds;
      uniform float power;
      varying float light;
      void main(){
        float r = fract(position.x * 12.1 + position.y * 8.72);
        vec3 size = vec3(52., 24., 52.);
        vec3 motion = vec3(1.13 + r * .8, -9.4 - 3.8 * r, .67);
        vec3 k = position + motion * seconds - focus;
        vec3 p = mod(k + size * .5, size) - size * .5 + focus;
        p += motion * ((end - .5) * (.018 + r * .012));
        vec2 d = p.xz - coach.xy;
        vec2 local = vec2(dot(d, vec2(coach.z, -coach.w)), dot(d, coach.wz));
        float inBus = step(abs(local.x), 1.38) * step(abs(local.y), 5.78) * step(p.y, focus.y - 2.6);
        float range = length(p - cameraPosition);
        float fade = smoothstep(.85, 4.8, range) * (1. - smoothstep(9., 25., range));
        float lamp = 1. + 1.7 * smoothstep(-20., -7., local.y) * step(local.y, -5.) * (1. - smoothstep(1., 5., abs(local.x)));
        light = power * fade * lamp * (1. - inBus) * (.17 + end * .83) * (.038 + r * .24);
        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `varying float light; void main(){ gl_FragColor = vec4(.62,.8,1.,light); }`,
  });
  const rain = new THREE.LineSegments(g, m);
  rain.frustumCulled = false;
  rain.renderOrder = 11;
  return rain;
}

const tmp = new THREE.Object3D(), tint = new THREE.Color();
const gone = new THREE.Matrix4().makeTranslation(0, -900, 0);

function tread() {
  const tex = canvasTexture(64, 32, (g, w, h) => {
    const rng = new Rng(713);
    for (let x = 1; x < w - 1; x++) {
      const channel = Math.abs(x % 16 - 8) < 2;
      const k = Math.min(x / 8, (w - x) / 8, 1) * (channel ? .16 : rng.range(.72, 1));
      g.fillStyle = `rgba(255,255,255,${k})`;
      g.fillRect(x, 0, 1, h);
    }
  });
  return tex;
}

/** A ring buffer keeps the cost of a long practice session bounded. */
export class Weather {
  readonly group = new THREE.Group();
  private rain = shower();
  private marks = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(.265, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .58, depthWrite: false,
      map: tread(), premultipliedAlpha: true, blending: THREE.MultiplyBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), SKIDS);
  private mist = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: '#bbdafa', map: softSprite, transparent: true, opacity: .16,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), SPRAY);
  private streaks = new WeakMap<Body, THREE.Vector3[]>();
  private tracks = [new THREE.Vector3(), new THREE.Vector3()];
  private active = false;
  private mark = 0;
  private next = 0;
  private clock = 0;
  private rng = new Rng(3647);
  private spray = Array.from({ length: SPRAY }, () => ({
    p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, size: 0, rotation: 0,
  }));

  constructor(private terrain: Pick<Terrain, 'ground'>) {
    this.mist.frustumCulled = this.marks.frustumCulled = false;
    this.marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mist.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mist.renderOrder = 9;
    this.group.add(this.rain, this.marks, this.mist);
    this.reset();
  }

  get tracksLaid() { return this.mark; }

  reset() {
    this.active = false;
    this.streaks = new WeakMap();
    this.marks.count = this.mark = this.clock = this.next = this.mist.count = 0;
    this.rng = new Rng(3647);
    for (const o of this.spray) o.t = 0;
    this.rain.visible = this.mist.visible = this.marks.visible = false;
  }

  skiddingCars(bodies: readonly Body[]) {
    for (const b of bodies) {
      if (b.vx * b.vx + b.vz * b.vz < 2.25 || b.hz < 2) {
        this.streaks.delete(b);
        continue;
      }
      let tracks = this.streaks.get(b);
      if (!tracks) {
        tracks = [new THREE.Vector3(NaN, 0, 0), new THREE.Vector3(NaN, 0, 0)];
        this.streaks.set(b, tracks);
      }
      const sin = Math.sin(b.yaw), cos = Math.cos(b.yaw);
      for (let i = 0; i < 2; i++) {
        const dx = (i ? .815 : -.815);
        this.tyre({ x: b.x + cos * dx + sin * 1.35, z: b.z - sin * dx + cos * 1.35 }, tracks[i], true, .83, .74);
      }
    }
  }

  private tyre(p: { x: number; z: number }, previous: THREE.Vector3, active: boolean, slip: number, width: number) {
    const y = this.terrain.ground(p.x, p.z) + .014;
    const dx = p.x - previous.x, dz = p.z - previous.z;
    const dist = Math.hypot(dx, dz);
    if (active && dist < .21) return;
    if (active && dist < 1.6) {
      tmp.position.set(p.x - dx / 2, (previous.y + y) * .5, p.z - dz / 2);
      tmp.rotation.set(Math.atan2(previous.y - y, dist), Math.atan2(dx, dz), 0, 'YXZ');
      tmp.scale.set(width, 1, dist + .025);
      tmp.updateMatrix();
      const index = this.mark++ % SKIDS;
      this.marks.setMatrixAt(index, tmp.matrix);
      this.marks.setColorAt(index, tint.setScalar(.78 - slip * .54));
      this.marks.instanceMatrix.needsUpdate = true;
      this.marks.instanceColor!.needsUpdate = true;
      this.marks.count = Math.min(this.mark, SKIDS);
      this.marks.visible = true;
    }
    previous.set(p.x, y, p.z);
  }

  update(dt: number, time: number, bus: BusPhysics, wet: boolean, reduced: boolean, light: boolean, eye:Pick<BusPhysics,'x'|'y'|'z'>=bus,strength=1,slush=false) {
    const slip = bus.skid > .31 && bus.kmh > 7 || slush && bus.kmh > 1.2;
    if (slip) {
      for (const [i, prev] of this.tracks.entries()) this.tyre(bus.toWorld(i ? 1.06 : -1.06, 0, 2.95), prev, this.active, slush?Math.max(.48,bus.skid):bus.skid, slush?1.82:1);
    }
    this.active = slip;
    const rain = this.rain;
    rain.visible = wet && !reduced;
    this.mist.visible = rain.visible || slush && !reduced;
    if (!this.mist.visible) {
      if (this.mist.count) {
        this.mist.count = 0;
        for (const o of this.spray) o.t = 0;
      }
      return;
    }
    const u = rain.material.uniforms;
    u.focus.value.set(eye.x, eye.y + 6, eye.z);
    u.coach.value.set(bus.x, bus.z, Math.cos(bus.yaw), Math.sin(bus.yaw));
    u.seconds.value = time;
    u.power.value = (light ? .78 : 1) * (.51 + .49*strength);
    rain.geometry.setDrawRange(0, (light ? 2400 : DROPS) * 2);
    const speed = clamp((bus.kmh - 9) / 55, 0, 1);
    this.clock += dt * speed * (light ? 70 : 160);
    while (this.clock >= 1) {
      this.clock--;
      const sign = this.next % 2 ? 1 : -1;
      const o = this.spray[this.next++ % SPRAY];
      const tire = bus.toWorld(1.16 * sign, .15, this.rng.chance(.7) ? 3.15 : -2.8);
      o.p.set(tire.x, tire.y, tire.z);
      const side = sign * this.rng.range(.6, 2.8);
      const along = bus.v * this.rng.range(.25, .65);
      o.v.set(-bus.fz * side + bus.fx * along, this.rng.range(.5, 2.25), bus.fx * side + bus.fz * along);
      o.size = this.rng.range(.6, 1.32) * speed;
      o.t = 1;
      o.rotation = bus.yaw + this.rng.range(-1.6, 1.6);
    }
    let count = 0;
    for (const o of this.spray) {
      if (o.t <= 0) continue;
      o.t = Math.max(0, o.t - dt * 2.1);
      o.p.addScaledVector(o.v, dt);
      o.v.y -= dt * 5.8;
      o.v.multiplyScalar(Math.exp(-1.75 * dt));
      const k = o.size * (1.8 - o.t);
      tmp.position.copy(o.p);
      tmp.rotation.set(0, o.rotation, 0);
      tmp.scale.set(k * 1.5, k, 1);
      tmp.updateMatrix();
      this.mist.setMatrixAt(count, o.p.y < bus.y ? gone : tmp.matrix);
      this.mist.setColorAt(count++, tint.setScalar(o.t * o.t));
    }
    this.mist.count = count;
    if (count) {
      this.mist.instanceMatrix.needsUpdate = true;
      this.mist.instanceColor!.needsUpdate = true;
    }
  }
}
