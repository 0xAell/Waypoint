import * as THREE from 'three';
import { Builder, canvasTexture, matte } from '../core/builder';
import { damp, Rng } from '../core/math';
import type { Box, Colliders } from './colliders';
import { packStatic, rail } from './craft';
import type { Impact } from './impact';
import { BAY, type Route } from './route';
import { rearGlass, shelter, shelterPools, stopPole } from './shelter';
import { stopPrints } from './stopPrints';
import type { Terrain } from './terrain';

const radial = () =>
  canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,.42)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });

export const softSprite = radial();

type Style = 'old' | 'arm';
interface Lamp {
  pos: THREE.Vector3;
  color: THREE.Color;
  style: Style;
  box: Box;
  index: number;
  poleIndex: number;
  output: number;
  base: THREE.Matrix4;
  pool: THREE.Matrix4;
  beam: THREE.Matrix4;
  fall?: { axis: THREE.Vector3; speed: number; angle: number; rest: number };
}

const dark = new THREE.Matrix4().makeTranslation(0, -900, 0);
const at = new THREE.Vector3();
const fallen = new THREE.Matrix4();

/** One housing and one lens batch per style, including falling poles. */
function fixtures(style: Style, count: number, headMat: THREE.Material) {
  const pole = new Builder(), bulb = new Builder();
  const steel = style === 'old' ? '#2a4544' : '#626c71';
  const trim = style === 'old' ? '#b99258' : '#979692';
  const high = style === 'old' ? 4.6 : 7.2;
  pole.lathe([[.25,0],[.25,.08],[.21,.15],[.165,.64],[.193,.68],[.193,.735],[.117,.8],[.067,high]],steel,[0,0,0],undefined,10);
  for (const y of [.143,.74,1.98]) {
    const r = y < .5 ? .211 : y < 1 ? .193 : .117;
    pole.cyl(r,r+.006,.04,trim,[0,y,0],undefined,9);
  }
  if (style === 'old') {
    pole.lathe([[.084,4.25],[.12,4.36],[.095,4.47],[.25,4.63],[.25,4.69]],steel,[0,0,0],undefined,8);
    pole.lathe([[.33,5.18],[.36,5.23],[.17,5.33],[.079,5.46],[.053,5.59],[0,5.64]],steel,[0,0,0],undefined,8);
    for (let k = 0; k < 8; k++) {
      const c = Math.cos(k*Math.PI/4), s = Math.sin(k*Math.PI/4);
      rail(pole,[c*.195,4.66,s*.195],[c*.281,5.2,s*.281],.032,steel);
    }
    pole.cyl(.33,.33,.031,trim,[0,5.182,0],undefined,8);
    pole.cyl(.22,.22,.03,trim,[0,4.68,0],undefined,8);
    pole.ball(.059, trim, [0, 5.56, 0], 1, 6);
    bulb.cyl(.261, .178, .52, '#ffda98', [0, 4.929, 0], undefined, 8, 2.8);
  } else {
    pole.box(2.2, .105, .1, steel, [-1.05, 7.2, 0]);
    pole.box(1.25, .06, .06, steel, [-.54, 6.9, 0], [0, 0, -.49]);
    pole.box(.9, .14, .34, steel, [-2.1, 7.2, 0]);
    bulb.box(.75, .08, .26, '#edf1ff', [-2.1, 7.084, 0], undefined, 3.6);
  }
  const poles = new THREE.InstancedMesh(pole.geometry(), matte, count);
  poles.castShadow = poles.receiveShadow = true;
  const heads = new THREE.InstancedMesh(bulb.geometry(), headMat, count);
  poles.frustumCulled = heads.frustumCulled = false;
  return { poles, heads };
}

/** Street lamps. Every lamp glows; the few nearest the bus also cast real light. */
export class Lamps {
  readonly group = new THREE.Group();
  private lamps: Lamp[] = [];
  private pools: THREE.InstancedMesh;
  private cones: THREE.InstancedMesh;
  private focus = new THREE.Vector3(Infinity,0,Infinity);
  private batches: Record<Style, ReturnType<typeof fixtures>>;
  private pool: { light: THREE.PointLight; lamp: Lamp | null; k: number }[] = [];
  private nearest: Lamp[] = [];
  private distance: number[] = [];
  private poolMat = new THREE.MeshBasicMaterial({ map: softSprite, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  private coneMat: THREE.ShaderMaterial;
  private headMat = new THREE.MeshBasicMaterial({ vertexColors: true });

  constructor(route: Route, terrain: Terrain, col: Colliders) {
    const counts = { old: 0, arm: 0 };
    const place = (s: number, side: number, style: 'old' | 'arm', color: string) => {
      const p = route.at(s);
      if (route.signals.some((g) => Math.abs(route.delta(g, s)) < 9)) return;
      if (Math.abs(p.curve) > 0.025) return;
      // Buses swing their nose over the kerb when pulling in, so stops get more room.
      const atStop = side > 0 && route.stops.some((g) => Math.abs(route.delta(g, s)) < 34);
      const lat = side * (p.hw + (side > 0 ? p.bay : 0) + (atStop ? 3 : style === 'old' ? 1.3 : 0.9));
      const q = route.offset(s, lat);
      const y = route.onBridge(s, 8) ? q.y + 0.3 : terrain.ground(q.x, q.z);
      const c = new THREE.Color(color);
      const base = new THREE.Matrix4().makeRotationY(q.yaw + (side < 0 ? Math.PI : 0)).setPosition(q.x, y, q.z);
      const head = (style === 'old' ? new THREE.Vector3(0, 4.95, 0) : new THREE.Vector3(-2.1, 7.08, 0)).applyMatrix4(base);
      const box = col.post(q.x, q.z, .17);
      box.breakable = { kind: 'lamp', work: style === 'old' ? 52000 : 88000, mass: style === 'old' ? 81 : 134 };
      // Four extra porch lanterns share the light at Central's entrance.
      const output = side > 0 && Math.abs(route.delta(route.stops[0],s)) < 6 ? 18 : style === 'old' ? 47 : 61;
      this.lamps.push({ pos: head, color: c, style, box, base, output, poleIndex: -1, index: counts[style]++, pool: new THREE.Matrix4(), beam: new THREE.Matrix4() });
    };

    const amber = '#ffb468';
    const cool = '#bde2ed';
    const zone = (a: [number, number], b: [number, number]) => [route.project(...a).s, route.project(...b).s];
    const [t0] = zone([-425, 215], [0, 0]);
    const [, t1] = zone([0, 0], [375, 70]);
    for (let s = t0, i = 0; s < t1 + route.length; s += 15, i++) place(route.wrap(s), i % 2 ? 1 : -1, 'old', amber);
    for (let s = route.bridge[0] + 6, i = 0; s < route.bridge[1]; s += 21, i++) place(s, i % 2 ? 1 : -1, 'arm', cool);
    const [m0, m1] = zone([-396, -30], [-426, 185]);
    for (let s = m0, i = 0; s < m1; s += 27, i++) place(s, i % 2 ? 1 : -1, 'arm', '#ffc98a');
    for (const s of route.stops.slice(5, 10)) for (const d of [-19, 20]) place(s + d, 1, 'arm', amber);
    // A few lonely ones in the woods.
    for (const s of [route.stops[5] + 95, route.stops[6] + 110, route.stops[7] + 125, route.stops[8] + 80, route.stops[9] + 90]) place(s, -1, 'arm', amber);

    this.batches = { old: fixtures('old', counts.old, this.headMat), arm: fixtures('arm', counts.arm, this.headMat) };
    for (const batch of Object.values(this.batches)) this.group.add(batch.poles, batch.heads);

    const disc = new THREE.PlaneGeometry(1, 1);
    disc.rotateX(-Math.PI / 2);
    const pools = this.pools = new THREE.InstancedMesh(disc, this.poolMat, this.lamps.length);
    const coneGeo = new THREE.CylinderGeometry(0.18, 1, 1, 20, 1, true);
    coneGeo.translate(0, -0.5, 0);
    this.coneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 1 } },
      vertexShader: `
        varying float depth, clearance;
        varying vec3 lamp, toEye, side;
        void main() {
          depth = -position.y;
          lamp = instanceColor;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.);
          toEye = -mv.xyz;
          vec3 head = (modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
          clearance = smoothstep(4.5,11.,length(head));
          mat3 m = mat3(instanceMatrix);
          vec3 s2 = vec3(dot(m[0],m[0]), dot(m[1],m[1]), dot(m[2],m[2]));
          side = normalMatrix * m * (normal / s2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float depth, clearance;
        varying vec3 lamp, toEye, side;
        uniform float k;
        void main() {
          // A per-fragment sight line keeps a near cone from painting
          // a bright wedge across the frame when the camera passes it.
          float d = length(toEye);
          float fade = clearance * smoothstep(.0,.163,depth) * (1. - smoothstep(91.,265.,d));
          float path = abs(dot(normalize(side), toEye / max(.01,d)));
          float a = pow(max(0.,1. - depth),1.84) * .093 * pow(path,1.57) * k * fade;
          gl_FragColor = vec4(lamp, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const cones = this.cones = new THREE.InstancedMesh(coneGeo, this.coneMat, this.lamps.length);
    const m = new THREE.Matrix4();
    this.lamps.forEach((l, i) => {
      const s = route.project(l.pos.x, l.pos.z).s, p = route.at(s);
      const gy = p.y + .035;
      const h = l.pos.y - gy;
      const grade = (route.at(s+2).y-route.at(s-2).y)/4;
      m.makeRotationFromEuler(new THREE.Euler(Math.atan(grade),Math.atan2(-p.tx,-p.tz),0,'YXZ'))
        .scale(at.set(h * 2.13,1,h * 2.42)).setPosition(l.pos.x, gy, l.pos.z);
      l.pool.copy(m);
      pools.setColorAt(i, l.color);
      m.makeScale(h * 0.62, h, h * 0.62).setPosition(l.pos);
      l.beam.copy(m);
      this.apply(i, true);
      cones.setColorAt(i, l.color);
    });
    pools.renderOrder = 2;
    cones.renderOrder = 3;
    pools.frustumCulled = cones.frustumCulled = false;
    this.group.add(pools, cones);

    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight('#ffffff', 0, 26, 1.6);
      this.pool.push({ light, lamp: null, k: 0 });
      this.group.add(light);
    }
  }

  private apply(index: number, active: boolean) {
    const l = this.lamps[index];
    const { heads, poles } = this.batches[l.style];
    heads.setMatrixAt(l.index, active ? l.base : dark);
    heads.instanceMatrix.needsUpdate = true;
    if (l.poleIndex >= 0) {
      poles.setMatrixAt(l.poleIndex, l.base);
      poles.instanceMatrix.needsUpdate = true;
    }
    this.pools.setMatrixAt(index, active ? l.pool : dark);
    this.cones.setMatrixAt(index, active ? l.beam : dark);
    this.pools.instanceMatrix.needsUpdate = this.cones.instanceMatrix.needsUpdate = true;
  }

  hit(event: Impact) {
    const index = this.lamps.findIndex(l => l.box === event.other);
    if (index < 0 || !event.broken) return;
    const l = this.lamps[index];
    const axis = new THREE.Vector3(-event.nz, 0, event.nx);
    // On arm lamps, stop when either the arm or the shaft hits the ground.
    const arm = new THREE.Vector3(-2.1, 0, 0).applyMatrix4(l.base).sub(at.setFromMatrixPosition(l.base));
    const front = Math.max(0, -arm.x * event.nx - arm.z * event.nz);
    const rest = l.style === 'arm' ? Math.atan2(7.2, front + .12) : Math.PI / 2 - .061;
    l.fall = { axis, angle: 0, speed: Math.min(3.6, .65 + event.closing * .12), rest };
    this.apply(index, false);
  }

  reset() {
    this.lamps.forEach((l, i) => {
      if (!l.fall) return;
      l.fall = undefined;
      l.box.disabled = false;
      this.apply(i, true);
    });
  }

  update(dt: number, focus: THREE.Vector3, night: number) {
    // Keep all lenses for long sight lines on the bridge. Cast iron is
    // subpixel at that distance, so only pack the nearer shafts and cages.
    const repack = this.focus.distanceToSquared(focus) > 36;
    if (repack) {
      this.focus.copy(focus);
      this.batches.old.poles.count = this.batches.arm.poles.count = 0;
    }
    const near = this.nearest, distances = this.distance;
    near.length = 0;
    for (const l of this.lamps) {
      const d = l.pos.distanceToSquared(focus);
      // Insertion into a four-entry shortlist avoids sorting every lamp
      // on the route on every tick. Keep ties in map order.
      if (!l.box.disabled && (near.length < this.pool.length || d < distances[near.length - 1])) {
        let i = Math.min(this.pool.length - 1, near.length);
        while (i && distances[i - 1] > d) {
          near[i] = near[i - 1];
          distances[i] = distances[i - 1];
          i--;
        }
        near[i] = l;
        distances[i] = d;
      }
      const mesh = this.batches[l.style].poles;
      if (repack) {
        l.poleIndex = d < 175 * 175 ? mesh.count++ : -1;
        if (l.poleIndex >= 0) {
          mesh.setMatrixAt(l.poleIndex, l.base);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
      const f = l.fall;
      if (!f) continue;
      if (f.angle === f.rest && f.speed === 0) {
        if (!repack) continue;
      } else {
        f.speed += (14.715 / (l.style === 'arm' ? 7.2 : 5)) * Math.sin(f.angle) * dt;
        f.angle += dt * f.speed;
        if (f.angle >= f.rest) {
          f.angle = f.rest;
          f.speed = f.speed < .42 ? 0 : -f.speed * .19;
        }
      }
      if (l.poleIndex < 0) continue;
      at.setFromMatrixPosition(l.base);
      fallen.makeRotationAxis(f.axis, f.angle).multiply(l.base).setPosition(at);
      mesh.setMatrixAt(l.poleIndex, fallen);
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.poolMat.opacity = 0.24 * night;
    this.coneMat.uniforms.k.value = night;
    this.headMat.color.setScalar(0.35 + 0.65 * night);
    for (const p of this.pool) {
      if (p.lamp?.box.disabled) p.k = 0;
      const keep = p.lamp && near.includes(p.lamp);
      if (!keep) {
        p.k = damp(p.k, 0, 9, dt);
        if (p.k < 0.03 || !p.lamp) {
          const next = near.find((l) => !this.pool.some((o) => o.lamp === l));
          p.lamp = next ?? null;
          p.k = 0;
          if (next) {
            p.light.position.copy(next.pos);
            p.light.color.copy(next.color);
          }
        }
      } else p.k = damp(p.k, 1, 5, dt);
      p.light.intensity = p.k * (p.lamp?.output ?? 0) * night;
    }
  }
}

export type SignalState = 'green' | 'amber' | 'red';

/** Traffic lights. The Hermit can wave one green. */
export class Signals {
  readonly group = new THREE.Group();
  private items: { s: number; t: number; forced: number; bulbs: number[]; cross: number[]; shown?: SignalState; crossing?: boolean }[] = [];
  private lenses: THREE.InstancedMesh;
  private lensColors = ['#ff301d', '#ffae1f', '#32ff93'].map(c => new THREE.Color(c));
  private color = new THREE.Color();
  static readonly GREEN = 13;
  static readonly AMBER = 2.4;
  static readonly RED = 9;

  constructor(route: Route, col: Colliders) {
    const rng = new Rng(12);
    const poles = new Builder();
    const lens = new THREE.SphereGeometry(.152, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    lens.rotateX(Math.PI / 2);
    lens.scale(1, 1, .42);
    const lenses = this.lenses = new THREE.InstancedMesh(lens, new THREE.MeshBasicMaterial(), 12 * route.signals.length);
    const m = new THREE.Matrix4();
    let index = 0;
    for (const s of route.signals) {
      const bulbs: (typeof this.items)[number]['bulbs'] = [];
      const cross: typeof bulbs = [];
      const head = (at: number, lat: number, face: number, out: typeof bulbs) => {
        const q = route.offset(at, lat);
        const y = q.y + 0.1;
        const head = new Builder();
        const iron = '#293b40';
        head.cyl(.071, .094, 5.25, iron, [0, 2.54, 0], undefined, 8);
        head.lathe([[.17, -.12], [.17, .13], [.136, .18], [.114, .78], [.16, .82], [.091, .92]], iron, undefined, undefined, 8);
        head.cyl(.127, .13, .059, '#c3b885', [0, .75, 0], undefined, 8);
        head.box(.51, 1.45, .34, '#19242b', [0, 4.4, .2]);
        head.box(.69, 1.64, .076, '#172326', [0, 4.4, .04]);
        head.box(.65, 1.6, .017, '#d7cca9', [0, 4.4, .088]);
        head.box(.57, 1.51, .017, '#293a39', [0, 4.4, .105]);
        head.box(.23, .37, .15, '#bd8a39', [0, 1.22, .119]);
        head.box(.19, .32, .03, '#252f36', [0, 1.22, .201]);
        head.cyl(.054, .062, .017, '#c5c8bb', [0, 1.19, .221], [Math.PI / 2, 0, 0], 9);
        const yaw = q.yaw + face;
        const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));

        col.post(q.x, q.z, 0.18);
        [0.45, 0, -0.45].forEach((dy) => {
          const h = 4.4 + dy;
          head.cyl(.182, .196, .059, '#101820', [0, h, .38], [Math.PI / 2, 0, 0], 12);
          const shade = new THREE.CylinderGeometry(.182, .19, .19, 10, 1, true, Math.PI / 2, Math.PI);
          head.add(shade, iron, [0, h, .453], [Math.PI / 2, 0, 0]);
          lenses.setMatrixAt(index, m.makeRotationY(yaw).setPosition(q.x + f.x * .407, y + h, q.z + f.z * .407));
          out.push(index++);
        });
        poles.merge(head, [q.x, y, q.z], yaw);
      };
      const hw = route.at(s).hw;
      head(s - 13.5, hw + 0.7, 0, bulbs);
      head(s + 7, hw + 1.1, 0, bulbs);
      head(s + 13.5, -hw - 0.7, Math.PI, bulbs);
      head(s + 5.4, hw + 5.2, Math.PI / 2, cross);
      this.items.push({ s, t: rng.range(0, 24), forced: 0, bulbs, cross });
    }
    this.group.add(poles.mesh(matte), lenses);
    packStatic(this.group);
    this.update(0);
  }

  reset() {
    const rng = new Rng(12);
    for (const light of this.items) {
      light.forced = 0;
      light.t = rng.range(0, 24);
    }
    this.update(0);
  }

  state(i: number): SignalState {
    const it = this.items[i];
    if (it.forced > 0) return 'green';
    return it.t < Signals.GREEN ? 'green' : it.t < Signals.GREEN + Signals.AMBER ? 'amber' : 'red';
  }
  crossOpen(i: number) {
    const it = this.items[i];
    return it.forced <= 0 && it.t > Signals.GREEN + Signals.AMBER + 1 && it.t < Signals.GREEN + Signals.AMBER + Signals.RED - 1.8;
  }
  force(i: number, seconds = 9) {
    this.items[i].forced = Math.max(this.items[i].forced, seconds);
  }

  update(dt: number) {
    const cycle = Signals.GREEN + Signals.AMBER + Signals.RED;
    let changed = false;
    this.items.forEach((it, i) => {
      if (it.forced > 0) {
        it.forced -= dt;
        if (it.forced <= 0) it.t = 3;
      } else it.t = (it.t + dt) % cycle;
      const st = this.state(i), crossing = this.crossOpen(i);
      if (st === it.shown && crossing === it.crossing) return;
      it.shown = st;
      it.crossing = crossing;
      changed = true;
      const paint = (list: typeof it.bulbs, s: SignalState) =>
        list.forEach((b, k) => {
          const on = (k % 3 === 0 && s === 'red') || (k % 3 === 1 && s === 'amber') || (k % 3 === 2 && s === 'green');
          const tint = this.color.copy(this.lensColors[k % 3]).multiplyScalar(on ? 4.2 : .054);
          this.lenses.setColorAt(b, tint);
        });
      paint(it.bulbs, st);
      paint(it.cross, crossing ? 'green' : 'red');
    });
    if (changed && this.lenses.instanceColor) this.lenses.instanceColor.needsUpdate = true;
  }
}

/** Shelters, poles and the marked stopping box at each stop. */
export class StopProps {
  static readonly poleAhead = 3.7;
  private panes = new Map<Box, THREE.Mesh>();
  hit(event: Impact) {
    const pane = this.panes.get(event.other);
    if (pane && event.broken) pane.visible = false;
  }
  reset() {
    for (const [box, pane] of this.panes) {
      box.disabled = false;
      pane.visible = true;
    }
  }
  private readonly depotSign = new THREE.Group();
  showDepotSign(on: boolean) { this.depotSign.visible = on; }

  readonly group = new THREE.Group();
  private markedBay = -1;
  private zone: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Where waiting passengers stand, in world space, per stop. */
  readonly wait: { x: number; y: number; z: number; yaw: number }[] = [];

  constructor(private route: Route, col: Colliders) {
    const solid = new Builder();
    const glassMat = rearGlass();
    const signs = stopPrints();
    const addShelter = shelter(this.group, route.stops.length);
    const pole = stopPole();
    this.group.add(this.depotSign);
    route.stops.forEach((s, i) => {
      const p = route.at(s);
      const edge = p.hw + BAY;
      const o = route.offset(s - 2.5, edge + 2.45);
      const yaw = o.yaw - Math.PI / 2; // local +Z faces the road
      const y = p.y + 0.17;
      addShelter(i, o.x, y, o.z, yaw);
      const glass = new THREE.PlaneGeometry(4.7, 2.1).toNonIndexed();
      glass.translate(0, 1.45, -0.85);
      glass.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(o.x, y, o.z));
      const pane = new THREE.Mesh(glass, glassMat);
      this.group.add(pane);
      const at = (x: number, z: number) => ({
        x: o.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
        z: o.z - Math.sin(yaw) * x + Math.cos(yaw) * z,
      });
      const windowBox: Box = { ...at(0, -.85), hx: 2.35, hz: .055, yaw, surface: 'glass',
        breakable: { kind: 'pane', work: 1100, mass: 31 } };
      this.panes.set(windowBox, pane);
      col.add(windowBox);
      for (const x of [-2.4, 2.4]) {
        col.add({ ...at(x, -.12), hx: .076, hz: .81, yaw, surface: 'metal' });
      }
      col.add({ ...at(-.6, -.55), hx: 1.5, hz: .21, yaw, surface: 'timber' });

      // Keep the pole and its roundel ahead of the open door. At the
      // curved bays the pavement spans a shorter arc than the bus.
      const ahead = s + StopProps.poleAhead;
      const q = route.offset(ahead, edge + 0.55);
      const post = i ? solid : new Builder();
      post.merge(pole, [q.x, y, q.z], q.yaw);
      if (!i) this.depotSign.add(post.mesh(matte));
      const outward = route.offset(ahead, edge + 1.05);
      signs.print(i, 0, .95, 1.2, outward.x, y + 2.75, outward.z, q.yaw);
      const ad = at(2.4, -.12);
      signs.print(i, 1, 1.3, 1.9, ad.x, y + 1.35, ad.z, yaw + Math.PI / 2);
      const strip = at(1.642, -.706);
      signs.print(i, 2, .718, 1.055, strip.x, y + 1.555, strip.z, yaw);

      const w = route.offset(s + 1.2, edge + 1.25);
      this.wait.push({ x: w.x, y, z: w.z, yaw: w.yaw });
    });
    this.group.add(solid.mesh(matte), shelterPools(route));
    signs.finish(this.group, this.depotSign);

    const g = new THREE.PlaneGeometry(1, 1, 2, 14);
    this.zone = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 }, ok: { value: 0 }, k: { value: 1 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `varying vec2 vUv; uniform float t, ok, k; void main(){
          vec2 p = vUv * vec2(3.2, 14.0);
          vec2 e = min(p, vec2(3.2,14.0) - p);
          float border = 1.0 - smoothstep(0.07, 0.13, min(e.x, e.y));
          float ch = abs(p.x - 1.6) + p.y;
          float arrow = smoothstep(0.62, 0.66, fract(ch * 0.42 - t * 0.7)) * (1.0 - smoothstep(0.9, 0.94, fract(ch * 0.42 - t * 0.7)));
          vec3 c = mix(vec3(1.0,0.72,0.28), vec3(0.35,1.0,0.6), ok);
          float a = border * 0.95 + arrow * 0.32 * (1.0 - ok) + 0.07 + ok * 0.16;
          gl_FragColor = vec4(c * a * k, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.group.add(this.zone);
  }

  /** Shows the target box at one stop. */
  mark(i: number, ok: boolean, dt: number, visible: boolean) {
    if (this.markedBay !== i) {
      this.markedBay = i;
      // Follow the asphalt cross sections at the same grade and bend.
      // A level quad can float across the bumper at the cemetery stop.
      const geometry = this.zone.geometry;
      const { position, uv } = geometry.attributes;
      const centre = this.route.stops[i] - 2.2;
      for (let j = 0; j < position.count; j++) {
        const p = this.route.at(centre + (uv.getY(j) - .5) * 13.4);
        const lat = p.hw + BAY / 2 + .1 + (uv.getX(j) - .5) * 3.1;
        position.setXYZ(j, p.x - p.tz * lat, p.y + .034, p.z + p.tx * lat);
      }
      position.needsUpdate = true;
      geometry.computeBoundingSphere();
    }
    const u = this.zone.material.uniforms;
    u.t.value += dt;
    u.ok.value = damp(u.ok.value, ok ? 1 : 0, 8, dt);
    u.k.value = damp(u.k.value, visible ? 1 : 0, 6, dt);
  }
}

/** The amber shutter indicator lives on the housing, clear of the road. */
export class SpeedCameras {
  readonly group = new THREE.Group();
  private indicators: { lamp: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>; hold: number }[] = [];

  constructor(route: Route, terrain: Terrain, col: Colliders) {
    const b = new Builder();
    const signs = new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g) => {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(64, 64, 62, 0, 7);
      g.fill();
      g.strokeStyle = '#d32a20';
      g.lineWidth = 15;
      g.beginPath();
      g.arc(64, 64, 53, 0, 7);
      g.stroke();
      g.fillStyle = '#161616';
      g.font = '800 72px "Barlow Condensed"';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('50', 64, 68);
    }), transparent: true });
    for (const s of route.cameras) {
      const p = route.at(s);
      const q = route.offset(s, p.hw + p.bay + 1.3);
      const y = terrain.ground(q.x, q.z);
      const camera = new Builder();
      const steel = '#384751';
      camera.cyl(.081, .106, 3.5, '#7b8584', [0, 1.25, 0], undefined, 8);
      camera.cyl(.127, .148, .67, steel, [0, -.075, 0], undefined, 8);
      camera.box(.62, .95, .72, '#e8a434', [0, 3.3, 0]);
      camera.box(.67, .081, .88, steel, [0, 3.817, .061]);
      camera.box(.52, .83, .05, '#b56a24', [0, 3.3, .371]);
      camera.box(.47, .78, .06, '#f3bd45', [0, 3.3, .38]);
      for (const h of [3.48, 3.13]) {
        camera.cyl(.143, .166, .067, steel, [0, h, .43], [Math.PI / 2, 0, 0], 12);
        camera.cyl(.117, .118, .01, '#152331', [0, h, .466], [Math.PI / 2, 0, 0], 12);
      }
      for (const x of [-.31, .31]) camera.box(.046, .16, .113, steel, [x, 3.31, .298]);
      b.merge(camera, [q.x, y, q.z], q.yaw);
      col.post(q.x, q.z, 0.2);
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(.096, 10),
        new THREE.MeshBasicMaterial({ color: '#ffc962', transparent: true, opacity: 0, depthWrite: false }));
      lamp.rotation.y = q.yaw;
      lamp.position.set(q.x + Math.sin(q.yaw) * .477, y + 3.13, q.z + Math.cos(q.yaw) * .477);
      lamp.visible = false;
      this.group.add(lamp);
      this.indicators.push({ lamp, hold: 0 });
      const g = route.offset(s - 42, p.hw + route.at(s - 42).bay + 1.2);
      const gy = terrain.ground(g.x, g.z);
      b.cyl(.046, .058, 3.36, '#8a9196', [g.x, gy + 1.18, g.z], undefined, 8);
      const backing = new THREE.CylinderGeometry(.48, .48, .06, 24);
      backing.rotateX(Math.PI / 2);
      b.add(backing, '#9ca4a2', [g.x, gy + 2.7, g.z], [0, g.yaw, 0]);
      const sg = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24), signs);
      sg.position.set(g.x + Math.sin(g.yaw) * 0.08, gy + 2.7, g.z + Math.cos(g.yaw) * 0.08);
      sg.rotation.y = g.yaw;
      this.group.add(sg);
    }
    this.group.add(b.mesh(matte));
  }

  fire(i: number) {
    this.indicators[i].hold = .87;
  }

  update(dt: number) {
    for (const i of this.indicators) {
      i.hold -= dt;
      const on = i.hold > 0;
      if (!on && !i.lamp.visible) continue;
      const lens = i.lamp.material;
      lens.opacity = damp(lens.opacity, on ? .95 : 0, 6, dt);
      i.lamp.visible = on || lens.opacity > .015;
    }
  }
}
