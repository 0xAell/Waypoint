import * as T from 'three';
import { Cutaway, quayView } from './boom';
import { Sight } from './sight';
import { CastDetail } from '../passengers/distance';
import { Offering } from './giving';
import { CloseUp, shoulders } from './portraits';
import { stepCamera } from './platforms';
import { type BackStep, floorHeight } from './backStep';
import { Clockwork } from './clockwork';
import type { Effect } from '../core/audio';
import { clamp, damp, lerp, smooth, wrapAngle } from '../core/math';
import { SPECIALS } from '../passengers/rules';
import { keeper } from '../story/duty';
import { townsfolk, printerIndex, clippings, distance, type Passage, type Spot } from '../story/route';
import { PI, gold, milk, brass, Paint, star, sign, vec, halo, pool } from './art';
import type { Tripod } from './tripod';
import { Letterpress } from './letterpress';
import { printer } from '../passengers/printer';
import { Pip } from './pip';
import { Fleet } from './fleet';
import { Whale } from './pod';
import { Roll, self } from '../story/film';
import { Album } from '../story/album';
import { Finale } from './finale';
import { market } from './market';
import { garage } from './garage';
import { impressions, type Walker } from './quays';
import { Terminus } from './terminus';
import { Tide } from './tide';
import { vestibule } from './vestibule';
import { Milliner } from '../millinery/linnet';
import { Finch } from '../news/finch';
import { finished } from '../news/editions';
import { MrsMoss } from '../tin/moss';
import { rowFinch, rowMoss, rowNine, aisleX, aisleClamp, frontWall, lastRow } from './layout';
import { approach, turnMark } from './approach';
import { carriedScarf, returnedScarf } from './wool';

function clipping(scene: T.Scene, p: Spot, i: number) {
  const card = new Paint();
  for (const d of [-1, 1])
    sign(card.group, {
      text: '13',
      sub: 'ALDERWICK   /   0' + (i + 1),
      shape: 'ticket',
      bg: '#f1bc56',
      fg: '#371917',
      pos: [0, 0, d * 0.013],
      w: 0.648,
      h: 0.433,
      rot: [0, d > 0 ? 0 : PI, 0],
    });
  for (let i = 0; i < 3; i++) star(card.l, [i === 1 ? -0.37 : 0.38, 0.397 - i * 0.327, 0], 0.074, gold, 3.66);
  halo(card.group, [0, 0, 0], 1.44, gold, 0.51);
  const m = card.finish();
  m.position.set(p.x, 0.94, p.z);
  scene.add(m);
  return m;
}
function marker(color: string) {
  const p = new Paint();
  p.b.add(new T.OctahedronGeometry(0.146), brass, [0, 0, 0], undefined, [1, 1.38, 1]);
  p.l.add(new T.OctahedronGeometry(0.109), color, [0, 0.039, 0], undefined, [1.26, 1.42, 1.26], 3.7);
  star(p.l, [0, 0.35, 0], 0.083, milk, 3);
  halo(p.group, [0, 0.02, 0], 0.86, color, 0.53);
  return p.finish();
}
export type View =
  | 'aisle'
  | 'vista'
  | 'walk'
  | 'talk'
  | 'outro'
  | 'lens'
  | 'seat'
  | 'aside'
  | 'sheet'
  | 'flower'
  | 'window'
  | 'launch'
  | 'barrow'
  | 'gazette'
  | 'hatbox'
  | 'moss'
  | 'tin'
  | 'printing'
  | 'postcard'
  | 'visor';

function local(scene: T.Scene, i: number) {
  const n = townsfolk[i];
  const body = i === printerIndex ? printer() : SPECIALS.find((x) => x.id === n.id)!.figure(),
    dot = marker(n.colour);
  const target = new T.Box3().setFromObject(body.root).max.y;
  body.root.position.set(n.x, 0, n.z);
  body.root.rotation.y = n.x > 0 ? 2.28 : -2.28;
  dot.position.set(n.x, target + 0.47, n.z);
  const shadow = pool(scene, n.x, n.z, 2.28, 1.77, '#130a18', 0.87, 0.043);
  scene.add(body.root, dot);
  return { body, dot, gift: new Offering(i, body), h: target, shadow, i, screen: new Cutaway(body.root) };
}

/** Pure scenery. Nothing in this iterator starts audio, reads the
 * player's progress, or chooses a position in the story. */
function* fitOut() {
  const scene = new T.Scene();
  const tide = new Tide(scene);
  yield 'tide';
  const bus = yield* vestibule(scene);
  yield 'pantry';
  const facade = garage(scene);
  yield 'clock';
  const pip = new Pip(scene);
  yield 'Pip';
  const whales: Whale[] = [];
  for (let i = 0; i < 3; ++i) {
    whales.push(new Whale(i));
    yield 'whale';
  }
  const terminus = new Terminus(scene);
  const finale = new Finale(scene);
  yield 'terminus';
  const street = new Clockwork(scene);
  yield 'clockwork';
  const moss = new MrsMoss();
  yield 'Mrs Moss';
  const finch = new Finch();
  yield 'Mr Finch';
  const linnet = new Milliner();
  yield 'Miss Linnet';
  const letterpress = new Letterpress(scene);
  const cards = clippings.map((s, i) => clipping(scene, s, i));
  yield 'print shop';
  const residents = [];
  for (let i = 0; i < townsfolk.length; i++) {
    residents.push(local(scene, i));
    yield townsfolk[i].id;
  }
  const fleet = new Fleet(scene);
  scene.add(moss.root, finch.root, linnet.root);
  yield 'boats';
  const furniture = (yield* market(scene)).map((m) => new Cutaway(m));
  yield* street.counters.open(scene);
  for (const w of whales) scene.add(w.root);
  yield 'trees';
  const detail = new CastDetail(scene);
  return {
    scene,
    tide,
    bus,
    facade,
    pip,
    whales,
    terminus,
    finale,
    street,
    moss,
    finch,
    linnet,
    letterpress,
    cards,
    residents,
    fleet,
    furniture,
    detail,
  };
}

/** A single construction path. Board early and it finishes immediately.
 * Linger on the platform and the scene fills in between frames. */
export class Scenery {
  private parts = fitOut();
  private step?: ReturnType<typeof this.parts.next>;
  get ready() {
    return !!this.step?.done;
  }
  build() {
    if (!this.ready) this.step = this.parts.next();
    return this.step?.done ? undefined : this.step?.value;
  }
  take() {
    while (!this.step?.done) this.build();
    return this.step.value;
  }
}

export class Interior {
  readonly scene;
  readonly camera = new T.PerspectiveCamera(57, 1, 0.045, 221);
  readonly portrait = new CloseUp();
  rig?: Tripod;
  backStep?:BackStep;
  readonly tide;
  readonly bus;
  private garage;
  private furniture: Cutaway[];
  private detail: CastDetail;
  readonly sightline: Sight;
  private festoons: T.Object3D[];
  readonly pip;
  readonly whales;
  readonly terminus;
  readonly finale;
  readonly street;
  readonly moss;
  readonly finch;
  readonly linnet;
  readonly letterpress;
  fx?: (name: Effect, pitch?: number) => void;
  readonly cards;
  readonly residents;
  readonly locals;
  readonly fleet;
  readonly ducks;
  readonly following;
  private guide: T.Group[] = [];
  private fill = new T.HemisphereLight('#cce7ff', '#ddb2bc', 1.13);
  private sun = new T.DirectionalLight('#ffd597', 1.32);
  private key = new T.PointLight('#ffe2ac', 5.65, 7);
  private rim = new T.DirectionalLight('#7dcce6', 1.38);
  private fog = new T.FogExp2('#223450', 0.024);
  private lastLook = vec(0, 1, 0);
  private cam = vec(0, 0, 0);
  private aim = vec(0, 0, 0);
  get focusDistance() {
    return this.camera.position.distanceTo(this.lastLook);
  }
  private lastView: View | '' = '';
  private day = 0;
  private pop: { m: T.Object3D; vx: number; vy: number; vz: number; life: number }[] = [];
  private t = 0;
  get elapsed() {
    return this.t;
  }
  private ray = new T.Raycaster();
  private ground = new T.Plane(vec(0, 1, 0), 0);
  private place = vec(0, 0, 0);
  view: View = 'walk';
  since = 0;
  private carried = carriedScarf();
  private returned = returnedScarf();
  shot = 0;
  speaking = false;
  gathering = false;
  snap = true;
  yaw = 0;
  pitch = 0;
  focus = -1;
  constructor(
    readonly pass: Passage,
    readonly driver: Walker,
    readonly prints = new Roll(),
    readonly album = new Album(),
    supply = new Scenery(),
  ) {
    const fit = supply.take();
    this.scene = fit.scene;
    this.tide = fit.tide;
    this.bus = fit.bus;
    this.garage = fit.facade;
    this.pip = fit.pip;
    this.whales = fit.whales;
    this.terminus = fit.terminus;
    this.finale = fit.finale;
    this.street = fit.street;
    this.moss = fit.moss;
    this.finch = fit.finch;
    this.linnet = fit.linnet;
    this.letterpress = fit.letterpress;
    this.cards = fit.cards;
    this.residents = fit.residents;
    this.locals = this.residents.slice(0, printerIndex);
    this.fleet = fit.fleet;
    this.ducks = fit.fleet.ducks;
    this.following = fit.fleet.following;
    this.furniture = fit.furniture;
    this.detail = fit.detail;
    this.pip.bag.add(this.carried, this.bus.reader.inBag);
    this.locals[0].body.torso.add(this.returned);
    const main = this.scene;
    main.background = new T.Color('#24344b');
    main.fog = this.fog;
    this.sun.position.set(-11, 19, 7);
    this.rim.position.set(-8, 13, -10);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, bottom: -18, top: 18, near: 0.05, far: 60 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.015;
    this.sun.shadow.bias = -0.00049;
    main.add(this.fill, this.sun, this.sun.target, this.key, this.rim);
    this.festoons = main.children.filter((o) => o.name === 'Festoon');
    for (let i = 0; i < 9; i++) {
      const p = new Paint();
      p.l.box(0.21, 0.012, 0.046, gold, [-0.074, 0, 0], [0, 0.61, 0], 1.528);
      p.l.box(0.21, 0.012, 0.046, gold, [0.074, 0, 0], [0, -0.61, 0], 1.528);
      const m = p.finish();
      this.guide.push(m);
      main.add(m);
    }
    // A ticket punch leaves little flecks of printed card. Thin cut edges
    // catch the light as each one flutters away from the stamp.
    const scraps = ['#f6c869', '#f68854', '#fff5cc', '#72dbcc'].map((ink) => {
      const scrap = new Paint();
      scrap.b.cyl(0.027, 0.028, 0.0025, ink, [0, 0, 0], undefined, 10);
      scrap.l.cyl(0.026, 0.026, 0.002, ink, [0, 0.0016, 0], undefined, 9, 0.62);
      return scrap.finish();
    });
    for (let i = 0; i < 19; i++) {
      const m = scraps[i % scraps.length].clone();
      main.add(m);
      m.visible = false;
      this.pop.push({ m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    this.sightline = new Sight(this, this.garage.front, [this.sun.target, ...this.pop.map((p) => p.m)]);
  }
  sparkle(p: Spot, height = 1) {
    this.pop.forEach((a, i) => {
      const f = i * 2.399,
        r = (i % 7) * 0.227 + 0.47;
      a.m.rotation.set(f, 0, Math.cos(i));
      a.m.position.set(p.x, height, p.z);
      a.vx = r * Math.cos(f);
      a.vy = 1.43 + Math.cos(i * 3.34) * 1.265;
      a.vz = r * Math.sin(f);
      a.life = 1.093;
    });
  }
  requestPhoto(index: number) {
    this.album.ask(index);
  }
  sight(id: number) {
    return this.whales[id].sight(this.camera, innerWidth, innerHeight);
  }
  expose(canvas: HTMLCanvasElement, renderer?: T.WebGLRenderer) {
    if (this.view !== 'lens') return;
    this.album.expose(
      canvas,
      (i) => this.sight(i),
      renderer ? { renderer, camera: this.camera, scene: this.scene } : undefined,
    );
  }
  set(view: View) {
    if (view === 'talk') this.portrait.reset();
    for (const row of this.festoons) row.visible = view !== 'lens';
    this.since = 0;
    this.view = view;
  }
  project(p: Spot, h = 1) {
    const pos = this.place.set(p.x, h, p.z).project(this.camera);
    return {
      x: (0.5 + 0.5 * pos.x) * innerWidth,
      y: (0.5 - 0.5 * pos.y) * innerHeight,
      visible: pos.z >= -1 && pos.z <= 1,
    };
  }
  pick(x: number, y: number) {
    this.ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
    const pt = this.ray.ray.intersectPlane(this.ground, this.place);
    if (!pt) return;
    const z = clamp(pt.z, this.driver.boundary + 0.16, 25.16);
    if (z > 7.32 && this.driver.z > 5.25 && Math.abs(pt.x - aisleX(z)) < 1.5) return { x: aisleX(z), z };
    return { x: clamp(pt.x, -12.64, 12.64), z: Math.min(z, 7.11) };
  }
  resize(aspect: number, reduced: boolean, visible: boolean) {
    const c = this.camera;
    if (c.aspect === aspect) return;
    c.aspect = aspect;
    if (visible && this.lastView === this.view) {
      // Only recompose the lens. Turning a phone or a paused handheld
      // must not advance a story beat, a puzzle or a passenger animation.
      this.snap = true;
      this.frame(0, reduced);
    } else {
      c.updateProjectionMatrix();
      this.snap = true;
    }
  }
  private frame(dt: number, reduced: boolean) {
    const { camera: c, cam, aim, driver: p, t, view, shot, since } = this;
    const narrow = c.aspect < 0.93;
    let fov = narrow ? 68 : 57;
    const height = Math.min(1.86, p.y * 0.58);
    this.pip.root.visible =
      (view === 'postcard' && !!this.rig?.selfie) ||
      view === 'walk' ||
      view === 'barrow' ||
      view === 'outro' ||
      (view === 'vista' && (reduced || shot >= 3.44));
    this.pip.shadow.visible = this.pip.root.visible;
    this.bus.root.visible = true;
    const withAda = view === 'moss' || view === 'tin';
    if (view === 'barrow' && this.backStep) fov = stepCamera(this.backStep,cam,aim,c.aspect,reduced);
    else if (view === 'launch') {
      const {skipper} = this.terminus.boats[this.terminus.packet];
      fov=skipper.frame(cam, aim, c.aspect, since, reduced);
    }
    else if (view === 'window') fov = this.street.counters.frame(cam, aim, c.aspect, since, reduced);
    else if (withAda) fov = this.moss.frame(cam, aim, c.aspect, view === 'tin');
    else if (view === 'hatbox') fov = this.linnet.frame(cam, aim, c.aspect);
    else if (view === 'gazette') fov = this.finch.frame(c, cam, aim);
    else if (view === 'sheet') fov = this.bus.timetable.frame(cam, aim, c.aspect);
    else if (view === 'flower') {
      const d = reduced ? 1 : smooth(0, 3.75, since);
      this.bus.cutting.root.getWorldPosition(aim);
      cam.set(aim.x - 0.116 + 0.08 * d, aim.y + 0.191 - 0.02 * d, aim.z - 0.381 + 0.059 * d);
      aim.y += 0.089;
      const halfHeight = Math.max(0.152, 0.132 / c.aspect, innerHeight < 450 ? 0.171 : 0);
      fov = (360 / PI) * Math.atan(halfHeight / cam.distanceTo(aim));
    } else if (view === 'visor') {
      const d = reduced ? 1 : smooth(0, 2.81, since);
      this.bus.postcard.root.getWorldPosition(aim);
      cam.set(aim.x - 0.102 + 0.068 * d, aim.y - 0.072 + 0.038 * d, aim.z - 0.425 + 0.128 * d);
      fov = (360 / PI) * Math.atan((0.112 * Math.max(1, 1.13 / c.aspect)) / cam.distanceTo(aim));
    } else if (view === 'aside') {
      fov = this.bus.reader.frame(cam, aim, since, c.aspect, reduced);
    } else if (view === 'seat') {
      fov = this.bus.buckle.frame(cam, aim, c.aspect, since, !!this.pass.scarf, reduced);
    } else if (view === 'aisle' || view === 'vista') {
      // One path, in metres, independent of how fast lines advance. At
      // the scarf the camera slows, turns to look, and follows the handrail.
      const u = reduced ? (shot < 2.8 ? 1.91 : shot < 4.21 ? 3.7 : 7) : shot;
      const scarf = smooth(1.31, 1.991, u) * (1 - smooth(2.219, 2.691, u));
      const advance = smooth(0.826, 2.07, u);
      const aisle = smooth(2.25, 3.76, u);
      // Lift over Pip's cap at the last step, then let Pip overtake the camera.
      const shoulder = smooth(3.28, 3.836, u);
      const reveal = smooth(4.124, 5.081, u);
      const land = smooth(5.025, 6.19, u);
      const z =
        turnMark - (turnMark - 16.62) * advance - 8.91 * aisle - 0.511 * shoulder - 2.769 * reveal + 2.95 * land;
      const curve = smooth(2.3, 3.16, u) * (1 - smooth(3.16, 3.65, u));
      const pass = smooth(3.36, 3.872, u) * (1 - smooth(3.907, 4.252, u));
      const side = 1.45 * reveal * (1 - land) + 0.413 * pass;
      const walk = reduced ? 0 : Math.sin(t * 2.616) * 0.014 * (1 - land);
      // Keep the near shoulder clear of the printer until the full cab has passed.
      const elbow = 0.067 * smooth(0.734, 0.947, u) * (1 - smooth(0.975, 1.139, u));
      cam.set(
        aisleX(z) - 0.133 * scarf + side + walk - elbow,
        1.433 + walk - 0.273 * scarf + 0.685 * shoulder + 2.182 * reveal - (narrow ? 1.064 : 1.482) * land,
        z,
      );
      const forward = lerp(3.7, 2.09, curve);
      const far = z - forward - 2.17 * aisle - 9.731 * reveal + 11.091 * land;
      aim.set(
        lerp(aisleX(z - forward), aisleX(lastRow) + 0.799, scarf) - 1.425 * reveal * (1 - land),
        1.254 + 1.997 * reveal - 1.821 * land - 0.548 * scarf - 0.126 * shoulder * (1 - reveal),
        lerp(far, lastRow + 0.01, scarf),
      );
      fov = (narrow ? 78 : 66) - 10.61 * scarf - (narrow ? 10 : 9) * land;
      fov = approach(cam, aim, u, fov, c.aspect);
      // Acknowledgement on Nell's quiet line. Come back to walking height
      // along the same dolly path before the player takes control.
      const hear = reduced ? 0 : smooth(4.827, 5.532, u) * (1 - smooth(5.951, 6.524, u));
      cam.set(
        lerp(cam.x, -0.84 + 0.32 * (u - 5.36), hear),
        lerp(cam.y, 1.23, hear),
        lerp(cam.z, narrow ? 7.11 : 6.81, hear),
      );
      aim.set(lerp(aim.x, 0.238, hear), lerp(aim.y, 0.766, hear), lerp(aim.z, 4, hear));
      fov = lerp(fov, narrow ? 52 : 41, hear);
    } else if (view === 'postcard' && this.rig) {
      fov = this.rig.frameView(cam, aim, reduced);
    } else if (view === 'printing') {
      fov = this.letterpress.frame(cam, aim, since, c.aspect);
    } else if (view === 'talk') {
      const s = townsfolk[this.focus];
      if (this.portrait.resized(c.aspect)) this.snap = true;
      fov = this.portrait.frame(cam, aim, c, this.focus, this.pass.served.has(this.focus), since, reduced);
      if (s.z > 0) this.bus.root.visible = false;
    } else if (view === 'outro') {
      fov = this.finale.frame(this, cam, aim, reduced);
    } else if (view === 'lens') {
      cam.set(0, 3.61, -30);
      // Leave room for the lower controls without losing a fin when
      // the screen narrows through a square split-screen window.
      aim.set(0, 11.114, -42.5);
      fov = 54 + 13.6 * smooth(1.68, 0.7, c.aspect);
    } else {
      const ux = Math.sin(this.yaw),
        uz = Math.cos(this.yaw);
      fov = quayView(cam, aim, p, this.residents, this.yaw, this.pitch, narrow);
      // The aisle follows its handrail and has its own lens stops.
      // When walking backwards, let the unimpeded boom travel across
      // the square. Looking down the aisle needs the low stop earlier.
      const rear = smooth(0.114, 0.804, uz);
      const mix =
        p.z > 7.37
          ? 1
          : smooth(lerp(4.841, 3.675, rear), lerp(7.37, 6.384, rear), p.z) *
            (1 - smooth(0.73, 2.518, Math.abs(p.x - aisleX(p.z))));
      if (mix) {
        // The normal camera orbits Pip. When looking across a row, pull
        // in above the near shoulder so the cap doesn't fill the lens.
        const side = smooth(0.29, 0.771, Math.abs(ux)) * smooth(7.36, 9.54, p.z);
        const reach = lerp(2.176 + 0.578 * smooth(15, 8, p.z), -0.154, side);
        const z = clamp(p.z + uz * reach, 3.823, frontWall - 0.397);
        const arm = lerp(1.64, -0.263, side);
        const x = aisleClamp(p.x + ux * arm + aisleX(z) - aisleX(p.z), z, 0.154);
        const short = 1 - smooth(0.32, 1.387, Math.hypot(x - p.x, z - p.z));
        const cab = smooth(25.12, 26.06, z);
        const high = clamp(
          1.643 + height * 0.73 + this.pitch * 0.731 + 0.309 * short + cab * 0.425,
          1.416 + cab * 0.58,
          2.142,
        );
        cam.x = lerp(cam.x, x - cab * 0.245, mix);
        cam.y = lerp(cam.y, lerp(high, clamp(1.847 + p.y + 0.245 * this.pitch, 1.812, 2.126), side), mix);
        cam.z = lerp(cam.z, z, mix);
        const focus = lerp(0.728, 1.81, side);
        aim.x = lerp(aim.x, p.x - ux * focus + 0.585 * (aisleX(p.z - uz) - aisleX(p.z)) * (1 - side), mix);
        aim.y = lerp(
          aim.y,
          lerp(0.969 + p.y * 0.6 + this.pitch * 0.53, 1.462 + p.y * 0.57 - 1.52 * this.pitch, side),
          mix,
        );
        aim.z = lerp(aim.z, p.z - uz * focus, mix);
        fov = lerp(fov, (narrow ? 81 : 70) + short * 6, mix);
      }
      if (p.z <= 7.37) {
        const room = smooth(1.016, 0.563, Math.abs(cam.x)) * smooth(2.56, 1.756, cam.y);
        cam.z = lerp(Math.min(cam.z, 7.389), cam.z, room);
      }
    }
    const keepMoving =
      this.lastView === 'aisle' &&
      (view === 'vista' || (view === 'walk' && p.z > 14 && Math.abs(c.position.z - p.z) < 3.4));
    const cut = withAda || view === 'postcard' || this.snap || reduced || (this.lastView !== view && !keepMoving);
    this.lastView = view;
    this.snap = false;
    const lag = cut ? 1 : 1 - Math.exp(-dt * (view === 'walk' ? 13 : 21));
    c.position.lerp(cam, lag);
    if (view === 'walk' && c.position.z > 7.402 && p.z > 7.37) {
      c.position.x = aisleClamp(c.position.x, c.position.z, 0.102);
      c.position.y = Math.min(c.position.y, 2.171);
    }
    if (view === 'walk' && p.z <= 7.37) {
      // The lens can cross the facade only between the actual posts and
      // below the canopy. Hold it on the street until both conditions
      // are met, including during a manual pan and camera lag.
      const v = c.position;
      if (Math.abs(v.x) > 1.033 || v.y > 2.685) v.z = Math.min(v.z, 7.695);
    }
    this.lastLook.lerp(aim, lag);
    c.lookAt(this.lastLook);
    c.fov = lerp(c.fov, fov, lag);
    if (withAda) this.moss.offset(c, view === 'tin');
    else if (view === 'gazette') this.finch.offset(c);
    else if (view === 'hatbox') this.linnet.offset(c);
    else if (view === 'seat') this.bus.buckle.offset(c);
    else if (view === 'aside') this.bus.reader.offset(c);
    else if (c.view?.enabled) c.clearViewOffset();
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.detail.frame(c, innerHeight, view === 'postcard' || view === 'lens' || view === 'outro');
    const s = view === 'talk' ? townsfolk[this.focus] : view === 'outro' || view === 'window' || view === 'launch' ? aim : p;
    // Never let the back of a lamp or tree fill the camera.
    const ax = c.position.x - s.x,
      az = c.position.z - s.z,
      denom = Math.max(0.08, ax * ax + az * az);
    this.garage.front.visible = view !== 'talk' || c.position.z < 7.65;
    // Grade the current lens position. The first film frame may be drawn before a simulation step.
    const inside = smooth(7.55, 14.2, c.position.z);
    this.fill.intensity = 1.08 + this.day * 0.92 - 0.115 * inside;
    this.sun.intensity = 1.217 + this.day * 1.8 - inside * (0.523 + this.day * 1.43);
    this.rim.intensity = 1.41 - this.day * 0.23 - inside * 0.536;
    const nearPlayer = (view === 'walk' || view === 'barrow' || (view === 'postcard' && !!this.rig?.selfie)) && p.z < 8.87;
    this.letterpress.view(p, c.position, nearPlayer, view !== 'talk' || this.focus === printerIndex);
    this.furniture.forEach((screen) => {
      const m = screen.root;
      const post = Math.abs(m.position.x) < 6;
      if (nearPlayer) {
        const amount = screen.between(p, c.position, post ? 3.731 : 5.91, post ? 0.41 : 1.247, post ? 0.423 : 0.562);
        screen.set(amount);
        m.visible = amount > 0.004;
        return;
      }
      screen.set(1);
      const bx = m.position.x - s.x,
        bz = m.position.z - s.z;
      const a = (bx * ax + bz * az) / denom;
      const r = post ? 0.77 + Math.max(0, a) * 0.784 : 2.22;
      m.visible =
        view === 'outro'
          ? !(this.shot >= 2 && m.position.z < -53 && post)
          : (view !== 'talk' && view !== 'window') || a < 0.02 || a > 1.28 || Math.hypot(bx - a * ax, bz - a * az) > r;
    });
    for (const { screen, dot, h, i } of this.residents) {
      const radius = i === 4 ? 0.947 : i === 5 ? 0.71 : 0.502;
      screen.set(nearPlayer ? screen.between(p, c.position, h + 0.07, radius) : 1);
      if (screen.showing < 0.433) dot.visible = false;
    }
    this.sun.position.set(s.x - 11, 20, s.z + 7);
    this.sun.target.position.set(s.x, 0, s.z);
    const cabin = smooth(7.93, 10.13, c.position.z);
    const cab = smooth(16.36, 19.86, c.position.z);
    const z = Math.min(26.57, c.position.z + (cam.z > aim.z ? -1 : 1) * (1.14 - 0.48 * cab));
    const landing = view === 'talk' ? 7.86 : 4.52;
    this.key.position.set(
      lerp(s.x + (view === 'talk' ? -1 : 0.66), aisleX(z) - 0.29 * cab, cabin),
      lerp(2.9, 1.89, cabin),
      lerp(s.z + 1.7, z, cabin),
    );
    this.key.intensity = lerp(landing, 1.49, cabin);
    if (view === 'launch') {
      this.key.position.copy(cam);
      this.key.position.y += .421;
      this.key.position.z += .387;
      this.key.intensity=1.022;
    }
    if (view === 'barrow') {
      this.key.position.set(p.x+1.341, 2.35, p.z-1.457);
      this.key.intensity=3.321;
    }
    if (view === 'window') {
      this.key.position.set(aim.x - 1.23 * Math.sign(aim.x), 2.213, aim.z - .747);
      this.key.intensity=4.12;
    }
    if (withAda) {
      const pos = this.moss.root.position;
      this.key.position.set(pos.x - 0.71, 2.251, pos.z + 0.941);
      this.key.intensity = 3.17;
    }
    if (view === 'hatbox') {
      const pos = this.linnet.root.position;
      this.key.position.set(pos.x - 0.57, 2.161, pos.z + 0.73);
      this.key.intensity = 3.584;
    }
    if (view === 'gazette') {
      const pos = this.finch.root.position;
      this.key.position.set(pos.x + 0.57, 2.251, pos.z + 0.886);
      this.key.intensity = 3.17;
    }
    if (view === 'flower') {
      const pos = this.bus.cutting.root.position;
      this.key.position.set(pos.x - 0.31, pos.y + 0.605, pos.z - 0.486);
      this.key.intensity = 1.081;
    }
    if (view === 'outro' && this.shot >= 2) {
      // The cast turn away from the morning sun to face Dave's tripod.
      this.key.position.set(-1.39, 5.42, -53.13);
      this.key.distance = 11;
      this.key.intensity = 14.5;
    } else this.key.distance = 7;
    if (view === 'talk' && !(this.focus === 2 && this.pass.served.has(2) && this.portrait.phrase !== 'relic')) {
      this.portrait.light(this.key.position, this.focus);
      this.key.intensity = this.focus === 7 ? 5.56 : 7.26;
    }
  }
  private breadcrumbs() {
    const n =
      this.view !== 'walk'
        ? 0
        : impressions(this.driver, this.driver.route, this.guide.length, (i, x, z, yaw, weight) => {
            const m = this.guide[i];
            m.visible = weight > 0.024;
            m.position.set(x, 0.048, z);
            m.rotation.y = yaw + PI;
            m.scale.setScalar(weight * 0.922);
          });
    for (let i = n; i < this.guide.length; i++) this.guide[i].visible = false;
  }
  update(dt: number, reduced = false) {
    this.since += dt;
    if (this.view === 'talk') this.portrait.step(dt, reduced, this.focus);
    const t = (this.t += dt * (reduced ? 0.29 : 1)),
      p = this.driver,
      pass = this.pass;
    const railway=this.backStep;
    railway?.tick(dt, reduced);
    this.day = damp(this.day, pass.last === 'land' ? 1 : pass.last === 'bridge' ? 0.58 : 0, 1.3, dt);
    this.fog.color.set('#223756').lerp(new T.Color('#ffc294'), this.day * 0.82);
    this.tide.update(t, this.day);
    this.letterpress.move(dt, reduced, this.view === 'printing' ? this.since : undefined);
    if (this.view !== 'printing')
      this.letterpress.develop(pass.press.printed, pass.press.delivered ? (this.prints.at(self)?.data ?? '') : '');
    const editor = this.finch;
    const reading = this.view === 'gazette';
    const toRowThree = p.z - rowFinch.z;
    editor.root.visible = Math.abs(toRowThree) < 13.64 || this.view === 'aisle' || reading;
    if (editor.root.visible)
      editor.update(t, dt, reduced, reading, finished(pass.extra) === 4 ? 4 : pass.stage, toRowThree);
    const milliner = this.linnet;
    const singing = this.view === 'hatbox';
    milliner.root.visible = singing || this.view === 'aisle' || Math.abs(p.z - rowNine.z) < 10.08;
    if (milliner.root.visible) milliner.update(t, dt, reduced, singing, this.fx);
    const ada = this.moss;
    const atTin = this.view === 'tin',
      withAda = this.view === 'moss';
    const dz = Math.abs(p.z - rowMoss.z);
    ada.root.visible = atTin || withAda || dz < 10.73 || this.view === 'aisle';
    if (ada.root.visible) {
      ada.tin.root.visible = withAda || atTin || dz < 5.8 || this.view === 'aisle';
      ada.update(
        t,
        dt,
        reduced,
        withAda,
        atTin,
        this.view === 'walk' ? smooth(2.22, 0.385, dz) : 0,
        pass.halfFare - 1,
        ada.mixer,
      );
    }
    this.garage.update(t);
    this.bus.doors(this.view === 'aisle' && !reduced ? this.shot : 2);
    this.bus.update(t, pass.scarf > 0, dt, reduced);
    const buckle = this.bus.buckle;
    buckle.fx = this.fx;
    buckle.root.visible = this.view === 'seat' || this.view === 'aisle' || Math.abs(p.z - lastRow) < 8;
    buckle.update(t, dt, pass, reduced, this.view === 'seat', p.z - lastRow);
    this.bus.timetable.update(dt, this.view === 'sheet', reduced);
    this.bus.reader.update(t, dt, pass.reader, this.view === 'aside', reduced);
    this.carried.visible = pass.scarf === 1;
    this.returned.visible = pass.scarf === 2;
    this.carried.rotation.x = -0.142 + Math.sin(p.stride * 5) * Math.min(0.16, p.speed * 0.031);
    this.terminus.update(pass, t, dt, this.view === 'outro' && !reduced ? this.since : 10);
    this.pip.dress(pass.wings, pass.postman, pass.pressCard, keeper(pass));
    this.pip.update(
      p,
      t,
      dt,
      this.view === 'talk' ? Math.atan2(p.x - townsfolk[this.focus].x, p.z - townsfolk[this.focus].z) : undefined,
      reduced, railway?.standing?floorHeight:0,
    );
    if(railway?.standing){
      const sway=reduced?0:Math.sin(railway.car.distance*5.327)*.006;
      const effort=reduced?0:railway.car.acceleration*.019;
      this.pip.torso.rotation.z+=effort;
      this.pip.head.rotation.x+=.062+sway;
      this.pip.head.rotation.y+=.185*Math.sin(this.t*1.448);
      this.pip.scarf.rotation.y+=railway.car.speed*.115;
      this.pip.hands[0].rotation.z-=smooth(0,.41,railway.wave)*smooth(1.61,1.373,railway.wave)*(1.624+.145*Math.sin(this.t*12));
    }
    if (this.view === 'vista' && !reduced) {
      const look = smooth(5.13, 5.43, this.shot) * (1 - smooth(5.96, 6.352, this.shot));
      this.pip.head.rotation.x += look * (0.128 + 0.049 * Math.sin(25 * this.shot));
      this.pip.head.rotation.z += look * 0.123;
      this.pip.head.rotation.y += look * 0.055;
    }
    this.whales.forEach((whale, i) => {
      if (this.view === 'lens') whale.circle(t, this.camera.aspect);
      else {
        whale.root.scale.setScalar([1.26, 1.051, 0.734][i]);
        whale.cruise(t);
      }
    });
    this.cards.forEach((m, i) => {
      m.visible = this.view !== 'postcard' && !pass.notes.has(i) && clippings[i].z >= p.boundary;
      m.rotation.y = t * 1.43 + i;
      m.rotation.z = Math.sin(t * 3.17 + i) * 0.16;
      m.position.y = 1 + 0.156 * Math.sin(i + t * 2.71);
    });
    this.residents.forEach(({ body, dot, gift, shadow, h, i }) => {
      const loc = townsfolk[i],
        d = distance(p, loc);
      const talking = this.focus === i && this.view === 'talk';
      dot.visible =
        this.view === 'walk' && (i === printerIndex ? d < 8.4 : !pass.served.has(i) && Math.floor(i / 3) <= pass.stage);
      dot.position.y = h + 0.472 + Math.sin(t * 3.67 + i) * 0.105;
      const giving = talking && this.portrait.phrase === 'relic';
      gift.present(giving);
      const counting = talking && !giving && i === 2 && pass.served.has(i);
      const shoulder = talking && !counting ? shoulders(i) : 0;
      const target = talking
        ? counting
          ? Math.atan2(0.566, -4.17)
          : this.portrait.heading(i, this.snap) + shoulder
        : d < 4
          ? Math.atan2(loc.x - p.x, loc.z - p.z)
          : loc.x > 0
            ? 2.456
            : -2.456;
      const turn = wrapAngle(target - body.root.rotation.y);
      if (talking && this.snap) body.root.rotation.y = target;
      else body.root.rotation.y += turn * Math.min(1, dt * (talking ? 13 : 5.43));
      body.root.visible = shadow.visible =
        (this.view !== 'talk' || talking) && (i !== printerIndex || this.view !== 'outro');
      if (!talking && body.lips.active) body.lips.stop();
      if (talking && this.speaking) body.talk = 0.71 + 0.175 * Math.sin(t * 3.2);
      body.focus = talking;
      body.acting = talking ? this.portrait.reading : undefined;
      body.greeting = !talking && d < 5.7 ? (pass.served.has(i) ? 2 : 1) : 0;
      body.reduced = reduced;
      body.update(dt, t + i);
      if (shoulder) body.head.rotation.y -= shoulder * 0.694;
      if (counting && this.portrait.phrase !== 'solved') body.head.rotation.x -= 0.128;
      if (body.extras.pumpkin) {
        // Our postman is still looking for his head at first.
        const found = pass.served.has(i);
        body.extras.pumpkin.visible = found;
        body.extras.pumpkin.position.y = 0.948 + Math.sin(t * 3.14) * 0.012;
        body.extras.pumpkin.rotation.z = body.head.rotation.z + Math.cos(t * 2.31) * (reduced ? 0 : 0.047);
        body.extras.pumpkin.rotation.y = body.head.rotation.y;
      }
      if (body.extras.wingL) {
        const effort = body.acting?.wing ?? 0;
        const fold = 0.53 + Math.sin(t * 5.33) * (reduced ? 0.052 : 0.234);
        const wink = talking && this.portrait.phrase === 'after';
        body.extras.wingL.rotation.y = fold + (wink && this.portrait.elapsed > 1.06 ? 0 : effort * 0.37);
        body.extras.wingR.rotation.y = -fold - (wink && this.portrait.elapsed <= 1.06 ? 0 : effort * 0.37);
      }
    });
    this.fleet.update(p, dt, t, pass.served.has(2), this.gathering, this.view === 'talk' && this.focus === 2, reduced);
    this.breadcrumbs();
    for (const a of this.pop)
      if (a.life > 0) {
        a.life -= dt;
        a.m.visible = a.life > 0 && !reduced;
        a.m.position.x += (a.vx + Math.sin(t * 13.4 + a.vz * 25) * 0.209) * dt;
        a.m.position.z += a.vz * dt;
        a.vx *= Math.exp(-dt * 1.234);
        a.vz *= Math.exp(-dt * 1.234);
        a.vy = Math.max(a.vy - 6.381 * dt, -1.68);
        a.m.position.y += a.vy * dt;
        a.m.rotation.z = t * 7 + a.vx;
        a.m.rotation.x += dt * (8.47 + 7.31 * a.vz);
        a.m.scale.setScalar(Math.min(1, Math.max(0, a.life * 4)));
      }
    this.finale.place(this, t, reduced);
    this.street.run(this, t, dt, reduced, this.fx);
    this.frame(dt, reduced);
    this.street.counters.shift(this, t, dt, reduced);
    const posing = this.view === 'postcard' && !this.rig?.selfie;
    for (const { skipper } of this.terminus.boats) {
      const reading = this.view === 'launch' && skipper.index === this.terminus.packet;
      if (skipper.step(t, dt, posing || reading ? this.camera.position : p, posing, reduced, reading) &&
        (this.view === 'walk' || reading))
        this.fx?.('paper', 1.35);
    }
  }
}
