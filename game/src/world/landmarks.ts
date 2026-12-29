import * as THREE from 'three';
import { Builder, glow, matte } from '../core/builder';
import { courierCase, neckerchief } from './courierCase';
import { Rng } from '../core/math';
import type { Box, Colliders } from './colliders';
import { churchyard } from './chapel';
import { castleHill } from './castle';
import { harbourLight, sweeper } from './beacon';
import { freighter, quay } from './harbour';
import { warehouse } from './warehouse';
import { oldMarket } from './market';
import { clocktower } from './clocktower';
import { centralStation } from './station';
import { brickwork, nearby, packStatic, rail } from './craft';
import { hoarding } from './hoarding';
import { laneFence, rangerPost } from './pinewood';
import { softSprite } from './props';
import { BAY, type Route } from './route';
import type { Terrain } from './terrain';

/** Plots the town generator must keep free. Yaw turns local +Z to the road. */
export const landmarkPlots = (route: Route) => {
  const plot = (stop: number, along: number, back: number, hx: number, hz: number): Box => {
    const s = route.stops[stop] + along;
    const q = route.offset(s, route.at(route.stops[stop]).hw + BAY + back + hz);
    return { x: q.x, z: q.z, hx, hz, yaw: q.yaw - Math.PI / 2 };
  };
  return {
    station: plot(0, 0, 4.4, 24, 9),
    clock: plot(1, 0, 6.5, 5, 5),
    market: plot(2, 0, 5.2, 19, 7),
    harbour: plot(3, 2, 4.6, 14, 8),
  };
};

const local = (b: Box) => {
  const c = Math.cos(b.yaw);
  const s = Math.sin(b.yaw);
  return (lx: number, lz: number): [number, number] => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
};

export class Landmarks {
  readonly group = new THREE.Group();
  private beam = sweeper();
  private ufo = new THREE.Group();
  private monster = new THREE.Group();
  private plane = new THREE.Group();
  private ship!: THREE.Group;
  private wisps: { m: THREE.Sprite; p: number; x: number; y: number; z: number }[] = [];
  private chimneySmoke: THREE.Sprite[] = [];
  private smokeBase = new THREE.Vector3();
  private animateCastle!: (time: number) => void;
  private clockCanvas = document.createElement('canvas');
  private clockTex!: THREE.CanvasTexture;
  private clockMinute = -1;
  private t = 0;
  private keeperAt = new THREE.Vector3();
  private keeper!: THREE.Mesh;

  constructor(private terrain: Terrain) {}
  *place(route: Route, col: Colliders) {
    const terrain = this.terrain;
    const solid = new Builder();
    const lit = new Builder();
    // Delimit a district before moving to the next. In particular, avoid
    // submitting every grave marker to the station, wet road and rear views.
    let first = 0;
    const district = (x?: number, z?: number, range = 421) => {
      if (!solid.empty) this.group.add(solid.mesh(matte));
      if (!lit.empty) this.group.add(lit.mesh(glow, false));
      if (x !== undefined && z !== undefined) {
        // Keep the actors in their original world space. Move only the
        // culling origin, avoiding silhouettes beyond the visible terrain.
        const district = new THREE.Group();
        district.add(...this.group.children.slice(first));
        district.position.set(-x, 0, -z);
        const levels = nearby(range, district);
        levels.position.set(x, 0, z);
        this.group.add(levels);
      }
      first = this.group.children.length;
    };
    const plots = landmarkPlots(route);
    const rng = new Rng(99);

    this.clockCanvas.width = this.clockCanvas.height = 384;
    this.clockTex = new THREE.CanvasTexture(this.clockCanvas);
    this.clockTex.anisotropy = 4;
    this.clockTex.colorSpace = THREE.SRGBColorSpace;
    const clockMat = new THREE.MeshBasicMaterial({ map: this.clockTex, transparent: true });
    clockMat.color.setScalar(1.05);

    const texture = brickwork();
    const bricks = new THREE.MeshStandardMaterial({ map: texture, roughness: .83, bumpMap: texture, bumpScale: .032 });
    this.group.add(centralStation(plots.station, clockMat, bricks));
    district(plots.station.x, plots.station.z);
    yield 'station';

    // Clocktower, with somebody large hanging off it
    {
      this.group.add(clocktower(plots.clock, clockMat, bricks));
      const { yaw } = plots.clock;
      // Clock keeper on the spire, one hand holding a brass winding key.
      const g = new Builder();
      const shell = new Builder('indexed'), lamps = new Builder('indexed');
      courierCase(shell, lamps);
      neckerchief(shell);
      g.merge(shell, [0, 2.476, 0.317], 0, 5.91);
      g.merge(lamps, [0, 2.476, 0.317], 0, 5.91);
      const teal = '#165265', brass = '#e4a455', iron = '#183141';
      g.cyl(1.012, 1.214, 2.83, teal, [0, 0, 0], undefined, 12);
      g.cyl(1.19, 1.21, 0.204, brass, [0, -0.978, 0], undefined, 12);
      g.box(1.27, 0.453, 0.35, brass, [0, 0.383, 1.018]);
      g.box(1.024, 0.141, 0.353, iron, [0, 0.39, 1.038]);
      g.box(0.83, 0.91, 0.073, '#ffebaf', [0, 0.009, 1.35], [-0.42, 0, 0]);
      for (const s of [-1, 1]) {
        g.ball(0.539, brass, [s * 0.941, 0.847, 0]);
        g.cyl(0.351, 0.341, 1.724, iron, [s * 0.774, -1.801, 0], [0, 0, s * 0.197]);
        g.box(0.891, 0.51, 1.123, teal, [s * 0.919, -2.663, 0.208]);
      }
      g.capsule(0.407, 2.44, teal, [1.837, 1.31, -0.497], [0.713, 0, -0.713]);
      g.capsule(0.417, 3.293, teal, [-1.947, 2.611, 0], [0, 0, 0.524]);
      g.ball(0.527, iron, [-2.795, 4.111, 0]);
      g.box(0.16, 1.897, 0.227, brass, [-2.796, 4.394, 0]);
      for (const d of [-1, 1]) {
        g.box(0.791, 0.627, 0.223, brass, [-2.797 + d * 0.413, 5.136, 0]);
        g.box(0.371, 0.287, 0.232, iron, [-2.797 + d * 0.413, 5.136, 0]);
      }
      const [ax, az] = local(plots.clock)(-2.9, 2.9);
      this.keeper = g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8a5a30', emissiveIntensity: 0.32 }), false);
      this.keeper.position.set(ax, 1.7 + 38.2, az);
      this.keeper.rotation.y = yaw - 0.5;
      this.group.add(this.keeper);
      this.keeperAt.set(ax, 42, az);
      for (const side of [-1, 1]) {
        const [wx, wz] = local(plots.clock)(-3 + side * .96, 4.286);
        rail(solid, [wx, 35.34, wz], [wx, 35.921, wz], .082, '#294644');
        solid.cyl(.129, .164, .082, '#31504c', [wx, 35.912, wz], undefined, 8);
        lit.ball(.108, '#ffd27a', [wx, 35.996, wz], 1, 8, 2.7);
      }
      const pl = new Builder();
      pl.capsule(0.28, 1.8, '#b2402f', [0, 0, 0], [Math.PI / 2, 0, 0]);
      pl.box(3.6, 0.08, 0.6, '#e7d9b4', [0, -0.25, -0.3]);
      pl.box(3.6, 0.08, 0.6, '#e7d9b4', [0, 0.5, -0.3]);
      pl.box(1.2, 0.07, 0.4, '#e7d9b4', [0, 0.1, 1.15]);
      pl.box(0.07, 0.5, 0.4, '#b2402f', [0, 0.35, 1.15]);
      this.plane.add(pl.mesh(matte, false));
      this.group.add(this.plane);
    }

    district(plots.clock.x, plots.clock.z, 468);
    yield 'clock';

    this.group.add(oldMarket(plots.market, rng));
    district(plots.market.x, plots.market.z, 357);
    yield 'market';

    this.ship = freighter(rng);
    this.group.add(warehouse(plots.harbour, bricks), this.ship, quay());
    district(plots.harbour.x, plots.harbour.z, 503);
    yield 'quay';

    // Lighthouse
    {
      const x = 402;
      const z = -452;
      const y = Math.max(1.5, terrain.height(x, z));
      this.beam.position.set(x, y + 25.366, z);
      this.group.add(harbourLight(x, y, z), this.beam);
      col.add({ x, z, hx: 4, hz: 4, yaw: 0 });
    }

    district(402, -452, 620);
    yield 'lighthouse';

    // Ranger cabin with an evidence board
    {
      const s = route.stops[6];
      const q = route.offset(s - 3, route.at(s).hw + BAY + 12.5);
      const y = terrain.height(q.x, q.z);
      const yaw = q.yaw - Math.PI / 2;
      const { site, chimney } = rangerPost(q.x, y - .2, q.z, yaw, terrain);
      this.smokeBase.copy(chimney);
      for (let i = 0; i < 4; i++) {
        const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
          map: softSprite, color: '#889195', opacity: 0, depthWrite: false,
        }));
        cloud.position.copy(chimney);
        site.add(cloud);
        this.chimneySmoke.push(cloud);
      }
      this.group.add(site);
      col.add({ x: q.x, z: q.z, hx: 3.6, hz: 2.6, yaw });
      const sg = route.offset(s + 10, route.at(s).hw + BAY + 3.4);
      this.group.add(hoarding(terrain, sg.x, sg.z, sg.yaw - Math.PI / 2,
        'PLEASE DO NOT PHOTOGRAPH THE LOCALS', '#f4e6bf', '#3b2a1e', true));
    }
    district(121, -414);
    yield 'rangers';

    // Skull lanterns down Chicken Leg Lane
    laneFence(route, terrain, solid, lit);
    district(-95, -416);
    yield 'garden';

    // Castle
    {
      const cx = -395;
      const cz = -445;
      const y = terrain.height(cx, cz) - 2;
      const yaw = Math.atan2(-345 - cx, -340 - cz);
      const { fortress, update } = castleHill(cx, y, cz, yaw, rng);
      this.animateCastle = update;
      this.group.add(fortress);
      col.add({ x: cx, z: cz, hx: 19, hz: 16, yaw });
    }

    district(-395, -445, 512);
    yield 'castle';

    // Cemetery
    {
      const at = churchyard(route, terrain, solid, lit, rng);
      for (let i = 0; i < 9; i++) {
        const q = at(rng.range(-20, 20), rng.range(5, 28));
        const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite, color: new THREE.Color(.456, 1.794, 1.321), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.scale.setScalar(.91);
        this.wisps.push({ m, p: rng.range(0, 9), x: q.x, y: q.y + 1.2, z: q.z });
        this.group.add(m);
      }
    }

    district(-445, -200, 375);
    yield 'yard';

    // Visitors over the fields, taking a cow
    {
      const b = new Builder();
      const l = new Builder();
      b.lathe([[0, -0.9], [3, -0.7], [6.4, 0], [3.4, 0.9], [0, 1.1]], '#8f9aa8', [0, 0, 0], undefined, 24);
      l.ball(2.3, '#8dffd2', [0, 0.9, 0], [1, 0.75, 1], 16, 0.55);
      for (let i = 0; i < 12; i++) l.ball(0.24, i % 2 ? '#ff7a4a' : '#8dffd2', [Math.cos(i * 0.5236) * 5, -0.45, Math.sin(i * 0.5236) * 5], 1, 8, 4);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 6, 26, 24, 1, true),
        new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `
          varying float v;
          void main() {
            gl_FragColor = vec4(vec3(.21,.94,.49), .046 + .183*v*v);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        ` }),
      );
      beam.position.y = -13.6;
      const cow = new Builder();
      cow.box(1.9, 1, 0.9, '#efe9dc', [0, 0, 0]);
      cow.box(0.7, 0.7, 0.94, '#2c2624', [0.3, 0.1, 0]);
      cow.box(0.7, 0.6, 0.6, '#efe9dc', [-1.2, 0.4, 0]);
      cow.box(0.25, 0.4, 0.62, '#d8a090', [-1.55, 0.25, 0]);
      for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) cow.box(0.18, 0.9, 0.18, '#efe9dc', [x, -0.8, z], [0, 0, x * 0.5]);
      const cowMesh = cow.mesh(matte, false);
      cowMesh.name = 'cow';
      this.ufo.add(b.mesh(matte, false), l.mesh(glow, false), beam, cowMesh);
      this.ufo.position.set(-300, terrain.height(-300, -40) + 27, -40);
      this.group.add(this.ufo);
    }

    district(-300, -40);
    yield 'woods';

    // Something in the bay
    {
      const b = new Builder();
      const skin = '#2f5a4c';
      b.capsule(1.1, 7, skin, [0, 3.4, 0], [0, 0, 0.18]);
      b.ball(1.5, skin, [-1.3, 8, 0], [1.5, 0.95, 0.95]);
      b.ball(0.75, skin, [-3, 7.75, 0], [1.3, 0.75, 1]);
      for (const z of [-1, 1]) {
        b.ball(0.26, '#f2e9c4', [-1.9, 8.6, z * 0.95]);
        b.ball(0.13, '#101010', [-2.05, 8.62, z * 1.13]);
        b.cone(0.2, 0.9, '#6f9a7a', [-0.7, 9.6, z * 0.5], [0, 0, 0], 6);
      }
      for (let i = 0; i < 3; i++) b.torus(2.7 - i * 0.4, 1 - i * 0.18, skin, [6.4 + i * 5.6, -0.5, 0], [0, 0, 0], Math.PI);
      this.monster.add(b.mesh(matte, false));
      this.group.add(this.monster);
    }

    district(298, -110, 497);
    yield 'port';

    // Hoardings
    const boards: [number, number, string, string, string][] = [
      [route.bridge[0] - 45, -1, 'MIND THE GOATS', '#ffe9b8', '#26393f'],
      [route.stops[5] + 70, -1, 'LAST SIGNAL BEFORE THE WOODS', '#f6efd9', '#7e2a22'],
      [route.stops[7] + 62, -1, 'CASTLE HILL B&B · YOU ARE THE BREAKFAST', '#ffd1c4', '#2b2230'],
      [route.stops[9] + 80, -1, 'ACME ANVILS · FALLING PRICES', '#2a1c12', '#e5a93a'],
      [route.stops[10] + 62, 1, 'WELCOME BACK TO NORMAL', '#f6efd9', '#35506b'],
    ];
    for (const [s, side, text, ink, back] of boards) {
      const p = route.at(s);
      const q = route.offset(s, side * (p.hw + p.bay + 7));
      const yaw = q.yaw - side * .35;
      // At the end of Maple Crescent the shop corner stands between the
      // posts. Bracket the face forward, clear of the brickwork and eaves.
      this.group.add(hoarding(terrain, q.x, q.z, yaw, text, ink, back, false, side > 0 ? 3.395 : 0));
      for (const o of [-4, 4]) col.post(q.x + o * Math.cos(yaw), q.z - o * Math.sin(yaw), .3);
      district(q.x, q.z, 363);
    }
    packStatic(this.group);
  }

  /** Minutes after midnight shown on every public clock. */
  setClock(minutes: number) {
    const m = Math.floor(minutes);
    if (m === this.clockMinute) return;
    this.clockMinute = m;
    const g = this.clockCanvas.getContext('2d')!;
    g.save();
    g.setTransform(1.5,0,0,1.5,192,192);
    const ring = (r: number, ink: string, w = 0) => {
      g.beginPath();
      g.arc(0,0,r,0,Math.PI*2);
      if (w) { g.strokeStyle = ink; g.lineWidth = w; g.stroke(); }
      else { g.fillStyle = ink; g.fill(); }
    };
    const iron = '#202b30', brass = '#ac7440';
    ring(128,iron);
    const ivory = g.createRadialGradient(-9,-22,0,0,0,123);
    ivory.addColorStop(0,'#fff4d5');
    ivory.addColorStop(.79,'#ffe8b7');
    ivory.addColorStop(.95,'#eec37e');
    ivory.addColorStop(1,'#c88649');
    g.beginPath();g.arc(0,0,120,0,7);
    g.fillStyle = ivory;g.fill();
    ring(123,brass,1.4); ring(106,iron,1.35); ring(76,brass,1.5); ring(72,brass,.72);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = iron;
    for (let i = 0; i < 60; i++) {
      g.save();
      g.rotate((i / 60) * Math.PI * 2);
      if (i % 5) g.fillRect(-.99,-116,1.98,6);
      else {
        g.fillRect(-2.8,-118,5.6,12);
        g.font = '700 25px "Barlow Condensed"';
        g.translate(0,-89);
        g.rotate((-i / 60) * Math.PI * 2);
        g.fillText(String(i === 0 ? 12 : i / 5), 0, 1);
      }
      g.restore();
    }
    const hand = (a: number, len: number, w: number) => {
      g.save();
      g.rotate(a);
      g.beginPath();
      g.moveTo(0,-len);
      g.lineTo(w,-len*.64);
      g.lineTo(w*.5,17);
      g.lineTo(-w*.5,17);
      g.lineTo(-w,-len*.64);
      g.closePath();
      g.fillStyle = iron;g.fill();
      g.restore();
    };
    hand((m / 720) * Math.PI * 2, 61, 7.5);
    hand(((m % 60) / 60) * Math.PI * 2, 97, 4.5);
    ring(9,iron); ring(4.5,brass);
    g.restore();
    this.clockTex.needsUpdate = true;
  }

  update(dt: number) {
    this.t += dt;
    const t = this.t;
    this.beam.rotation.y = t * 0.42;
    this.ship.position.y = .093 * Math.sin(t * .532);
    this.ship.rotation.set(.013 * Math.sin(t * .452), .12, .0041 * Math.cos(t * .525), 'YXZ');
    this.ufo.rotation.y = t * 0.5;
    this.ufo.position.y = this.terrain.height(-300, -40) + 27 + Math.sin(t * 0.7) * 1.3;
    const cow = this.ufo.getObjectByName('cow')!;
    cow.position.y = -24 + ((t * 1.6) % 21);
    cow.rotation.set(Math.sin(t) * 0.5, t * 1.4, Math.cos(t * 0.8) * 0.5);
    this.monster.position.set(298 + Math.sin(t * 0.05) * 22, -1.2 + Math.sin(t * 0.5) * 0.9, -110 + Math.cos(t * 0.05) * 70);
    this.monster.rotation.y = t * 0.05 + Math.PI / 2;
    const pa = t * 0.7;
    this.plane.position.set(this.keeperAt.x + Math.cos(pa) * 13, this.keeperAt.y + 2 + Math.sin(t * 0.9) * 2, this.keeperAt.z + Math.sin(pa) * 13);
    this.plane.rotation.set(0, -pa + Math.PI, 0.45, 'YXZ');
    this.keeper.rotation.z = Math.sin(t * 1.1) * 0.07;
    for (const [i, cloud] of this.chimneySmoke.entries()) {
      const f = (i * .25 + t * .145) % 1;
      cloud.position.copy(this.smokeBase);
      cloud.position.x -= f * f * 2.9;
      cloud.position.y += f * 4.5;
      cloud.position.z += f * Math.sin(t * .51 + i) * .5;
      cloud.scale.set(.65 + f * 2.61, 1.3 + f * 2.85, 1);
      cloud.material.opacity = .144 * Math.sin(f * Math.PI);
    }
    for (const w of this.wisps) {
      w.m.position.set(w.x + Math.sin(t * 0.5 + w.p) * 2, w.y + Math.sin(t * 0.9 + w.p * 2) * 0.5, w.z + Math.cos(t * 0.4 + w.p) * 2);
      w.m.material.opacity = .351 + .202 * Math.sin(t * .897 + w.p * 3);
    }
    this.animateCastle(t);
  }
}
