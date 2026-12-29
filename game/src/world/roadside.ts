import * as THREE from 'three';
import { painted } from '../core/pigment';
import { Builder, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { Box, Colliders, Fracture, Surface } from './colliders';
import type { Route } from './route';
import type { Terrain } from './terrain';
import type { Impact } from './impact';
import { Debris, type Fragment } from './debris';

type Kind = Exclude<Fracture['kind'], 'lamp' | 'pane'>;
type Triple = [number, number, number];
interface Prop {
  mesh: THREE.InstancedMesh;
  index: number;
  pose: THREE.Matrix4;
  practice: boolean;
  pieces: Fragment[];
}
const specs: Record<Kind, [number, number, Surface, number, number]> = {
  // half-extents, surface, work to break free (J), loose mass (kg)
  cone: [.19, .19, 'rubber', 37, 3.8],
  crate: [.63, .58, 'timber', 4800, 61],
  barrier: [1.24, .31, 'timber', 2700, 34],
  bin: [.36, .36, 'metal', 1700, 32],
  hydrant: [.23, .2, 'metal', 42500, 78],
  bollard: [.145, .145, 'metal', 23000, 52],
};

function build(kind: Kind) {
  const b = new Builder();
  const pieces: Fragment[] = [];
  const plank = (size: Triple, color: string, at: Triple, rot: Triple = [0, 0, 0]) => {
    b.box(...size, color, at, rot);
    pieces.push({ size, color, at, rot });
  };
  if (kind === 'barrier') {
    for (const x of [-.89, .89]) {
      plank([.145, .11, .75], '#403730', [x, .055, 0]);
      plank([.11, 1.22, .11], '#a66f3d', [x, .635, 0]);
      b.cyl(.085, .09, .14, '#ff9909', [x, 1.3, 0], undefined, 10, 2);
      b.cyl(.097, .1, .04, '#35343a', [x, 1.23, 0]);
    }
    for (const y of [.46, 1.02]) {
      plank([2.48, .25, .084], '#efe4cf', [0, y, .086]);
      for (let i = -3; i <= 3; i++) {
        b.box(.16, .215, .09, '#ef4419', [i * .333, y, .086], [0, 0, -.45]);
      }
      for (const x of [-.89, .89]) b.cyl(.021, .021, .111, '#424343', [x, y, .09], [Math.PI / 2, 0, 0], 6);
    }
  } else if (kind === 'crate') {
    const pine = ['#c28549', '#c99051', '#b07940', '#dc9d60'];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        plank([1.13, .265, .062], pine[i], [0, .155 + i * .275, side * .54]);
        plank([.065, .265, 1.14], pine[3 - i], [side * .59, .155 + i * .275, 0]);
      }
      for (const x of [-.47, .47]) {
        plank([.106, 1.14, .07], '#89542c', [x, .57, side * .581]);
        for (const y of [.075, 1.07]) b.box(.023, .022, .082, '#45301d', [x, y, side * .581]);
      }
      plank([.108, 1.29, .05], '#e4ab6b', [0, .55, side * .584], [0, 0, -.684 * side]);
    }
    plank([1.2, .065, 1.14], '#a6713a', [0, 1.139, 0]);
    for (const z of [-.36, 0, .36]) b.box(1.2, .003, .012, '#674325', [0, 1.172, z]);
    b.box(.22, .14, .01, '#efdeae', [.29, .72, .575]);
    for (let i = 0; i < 5; i++) b.box(.018, .07, .012, '#4f4741', [.21 + i * .03, .72, .577]);
  } else if (kind === 'cone') {
    b.box(.43, .051, .43, '#292527', [0, .026, 0]);
    b.cyl(.038, .184, .65, '#ff5716', [0, .374, 0], undefined, 12);
    for (const y of [.305, .52]) {
      const r = .198 - .222 * y;
      b.cyl(r - .011, r + .011, .097, '#fff2ce', [0, y, 0], undefined, 12, 1.3);
    }
    b.cyl(.029, .029, .004, '#2a241e', [0, .7, 0]);
  } else if (kind === 'bin') {
    b.cyl(.34, .29, .96, '#23483f', [0, .51, 0], undefined, 12);
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * i / 6;
      b.box(.052, .81, .055, '#4f7760', [Math.sin(a) * .305, .48, Math.cos(a) * .305], [0, a, 0]);
    }
    for (const y of [.08, .88, .98]) b.cyl(.352, .352, .061, '#262f2b', [0, y, 0], undefined, 12);
    b.cyl(.245, .34, .1, '#54756b', [0, 1.06, 0]);
    b.cyl(.182, .182, .012, '#161923', [0, 1.113, 0]);
  } else if (kind === 'hydrant') {
    b.cyl(.166, .16, .89, '#b92413', [0, .45, 0]);
    b.ball(.173, '#ea431d', [0, .862, 0], [1, .87, 1], 10);
    for (const y of [.085, .805]) b.cyl(.205, .2, .096, '#f24920', [0, y, 0]);
    b.cyl(.106, .106, .556, '#c9301b', [0, .62, 0], [0, 0, Math.PI / 2]);
    for (const side of [-1, 1]) b.cyl(.075, .075, .065, '#b8a787', [.3 * side, .62, 0], [0, 0, Math.PI / 2], 6);
    b.cyl(.062, .062, .096, '#cbc7b5', [0, 1.026, 0], undefined, 6);
  } else {
    b.cyl(.105, .128, .89, '#27393d', [0, .45, 0], undefined, 10);
    b.cyl(.154, .169, .16, '#1a292d', [0, .08, 0], undefined, 10);
    b.ball(.115, '#596569', [0, .895, 0], 1, 8);
    for (const y of [.68, .77]) b.cyl(.12, .12, .06, '#efb740', [0, y, 0], undefined, 10, 1.2);
  }
  return { geometry: b.geometry(), pieces };
}

// Reflective tape returns the beam to the driver as a soft patch of
// colour. A mirror lobe on a road cone used to drown the stripes in glare.
const roadPaint = matte.clone();
painted(roadPaint, 61);
const paintTape = roadPaint.onBeforeCompile;
roadPaint.onBeforeCompile = (shader, renderer) => {
  paintTape(shader, renderer);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <opaque_fragment>', `
      float brightest=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float hot=max(brightest-.78,0.);
      outgoingLight*=(min(.78,brightest)+hot/(1.+hot*.92))/max(brightest,.000001);
      #include <opaque_fragment>`);
};
roadPaint.customProgramCacheKey = () => 'reflective-road-paint-1';

const hidden = new THREE.Matrix4().makeTranslation(0, -900, 0);

/** Instanced street furniture. The body, artwork and fragments share one pose. */
export class Roadside {
  readonly group = new THREE.Group();
  readonly debris: Debris;
  private props = new Map<Box, Prop>();
  broken = 0;

  constructor(route: Route, terrain: Terrain, col: Colliders) {
    const rng = new Rng(13413);
    const pending: { kind: Kind; box: Box; y: number; practice: boolean }[] = [];
    const place = (kind: Kind, s: number, lat: number, twist: number, practice = false) => {
      const { x, z, yaw } = route.offset(s, lat);
      const [hx, hz, surface, work, mass] = specs[kind];
      const box = { x, z, yaw: yaw + twist, hx, hz, surface, breakable: { kind, work, mass } };
      if (col.overlaps(box, .22)) return;
      col.add(box);
      pending.push({ kind, box, y: terrain.ground(x, z), practice });
    };
    const start = route.stops[0];
    for (let s = 6; s < route.length; s += rng.range(17, 32)) {
      const p = route.at(s);
      if (route.onBridge(s, 14) || p.bay > 0 || Math.abs(p.curve) > .026) continue;
      if ([...route.stops, ...route.signals].some(q => Math.abs(route.delta(q, s)) < 21)) continue;
      const side = rng.chance(.5) ? -1 : 1;
      const lat = side * (p.hw + rng.range(.75, 1.27));
      const town = p.z > 100;
      const kind = rng.pick<Kind>(town ? ['bin', 'hydrant', 'crate', 'bollard', 'barrier'] : ['barrier', 'cone', 'crate', 'bollard']);
      place(kind, s, lat, kind === 'barrier' ? Math.PI / 2 : rng.range(-.18, .18));
      if (kind === 'cone' || kind === 'bollard' || kind === 'crate') {
        place(kind, s + 2, lat, rng.range(-.25, .25));
        if (kind !== 'crate') place(kind, s + 4, lat, 0);
      }
    }
    // A purpose-built straight for practice. The scored line is always clear.
    for (const offset of [-1.13, 1.13]) {
      for (const d of [30, 45, 60]) {
        place('cone', start + d, 2.2 + offset, 0, true);
      }
    }
    place('barrier', start + 36, 2.2, .04, true);
    place('crate', start + 49, 1.53, .07, true);
    place('crate', start + 50, 3.18, -.07, true);
    place('bin', start + 63, 2.35, 0, true);
    place('hydrant', start + 76, 3.32, 0, true);
    place('barrier', start + 119, 1.92, -.12, true);
    place('barrier', start + 128, 3.44, .17, true);
    place('crate', start + 139, 2, .12, true);
    for (const kind of Object.keys(specs) as Kind[]) {
      const items = pending.filter(o => o.kind === kind);
      const { geometry, pieces } = build(kind);
      const mesh = new THREE.InstancedMesh(geometry, roadPaint, items.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      items.forEach(({ box, y, practice }, index) => {
        const pose = new THREE.Matrix4().makeRotationY(box.yaw).setPosition(box.x, y, box.z);
        this.props.set(box, { index, mesh, pose, practice, pieces });
      });
      this.group.add(mesh);
    }
    this.debris = new Debris(terrain, col);
    this.group.add(this.debris.group);
    this.reset(false);
  }

  reset(practice: boolean) {
    this.broken = 0;
    this.debris.reset();
    for (const [box, p] of this.props) {
      box.disabled = p.practice && !practice;
      p.mesh.setMatrixAt(p.index, box.disabled ? hidden : p.pose);
      p.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  hit(event: Impact) {
    const p = this.props.get(event.other);
    if (event.broken) {
      this.broken++;
      if (p) {
        p.mesh.setMatrixAt(p.index, hidden);
        p.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    this.debris.scatter(event, p?.pose, p?.pieces, p?.mesh.geometry);
  }
}
