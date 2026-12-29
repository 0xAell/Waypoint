import * as T from 'three';
import { smooth, lerp, Rng } from '../core/math';
import { printerIndex, townsfolk } from '../story/route';
import { PI, gold, milk, jade, rust, Paint, sign, beam } from './art';
import { cinema, loaf } from './wonders';
import type { Interior } from './town';

// No film or pre-rendered frames. Block the same figures for each shot
// and restore their playable positions before giving control back to Pip.
function penalty() {
  const p = new Paint();
  sign(p.group, {
    text: 'PARKING FINE',
    sub: '1 BUS      •      5 BOATS',
    shape: 'ticket',
    pos: [0, 0, 0],
    w: 1.168,
    h: 0.737,
    fg: '#9a2822',
    bg: '#ffdfa1',
  });
  beam(p.b, [-0.413, 0.207, -0.028], [-0.639, 0.132, -0.079], 0.074, gold);
  p.b.box(0.097, 0.144, 0.034, rust, [0.443, -0.136, 0.016], [0, 0, 0.343]);
  return p.finish();
}

function tickerTape(scene: T.Scene) {
  const geometry = new T.PlaneGeometry(0.107, 0.213);
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const mesh = new T.InstancedMesh(geometry, material, 183);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  const rng = new Rng(8413),
    strip = new T.Object3D();
  const chips = Array.from({ length: mesh.count }, (_, i) => {
    mesh.setColorAt(i, new T.Color([gold, milk, jade, '#fa5533', '#ffc34e', '#79fff5'][i % 6]));
    return { x: rng.range(-9, 9), y: rng.range(0, 12), z: rng.range(-60, -51), speed: rng.range(1.8, 3.43) };
  });
  return (t: number, on: boolean) => {
    if (!(mesh.visible = on)) return;
    chips.forEach(({ x, y, z, speed }, i) => {
      strip.position.set(
        x + 0.53 * Math.sin(t * speed + i),
        12 - ((y + t * speed) % 12),
        z + 0.54 * Math.sin(t * 2 + i),
      );
      strip.rotation.set(t * speed * 2 + i, t * 2 + 0.14 * i, t * 3.73 + i);
      strip.updateMatrix();
      mesh.setMatrixAt(i, strip.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// Stage the print shop family together. The printer lives outside the
// nine errands and the driver's reunion, but she still comes to the station.
// Taller hats go at the back. Leave Wick room on the edge to open his wings.
const steps = [
  [4, 8, 5, 7, 3, 6],
  [1, 2, 9, 0, printerIndex],
];
const stepsUpright = [
  [4, 8, 7, 3],
  [5, 0, printerIndex],
  [1, 9, 2, 6],
];
export type Tableau = 'ending' | 'credits' | 'photo';
export class Finale {
  setting: Tableau = 'ending';
  private aspect = 0;
  readonly loaf = loaf();
  readonly cinema = cinema();
  readonly ticket = penalty();
  private confetti: ReturnType<typeof tickerTape>;
  private blocked = false;
  private previous = -1;
  private chair = new T.Vector3();
  constructor(scene: T.Scene) {
    scene.add(this.loaf.root, this.cinema.root, this.ticket);
    this.confetti = tickerTape(scene);
  }
  place(w: Interior, t: number, reduced: boolean) {
    const { pass, shot, pip, residents: locals, whales } = w;
    const ending = pass.last,
      playing = w.view === 'outro' && ending;
    const part = Math.min(2, Math.floor(shot)),
      u = shot - part,
      a = reduced ? 0.7 : smooth(0, 0.97, u);
    const wide = w.camera.aspect >= 0.93;
    const wrap = (i: number, x: number, z: number, facing = Math.PI, group = false) => {
      const { body, shadow } = locals[i];
      body.root.position.set(x, 0, z);
      body.root.rotation.y = facing;
      body.root.visible = shadow.visible = true;
      shadow.position.set(x, 0.043, z);
      if (group) {
        body.curtain(t);
        const angle = (this.aspect < 0.81 ? 0.314 : 0.154) + (i === 9 ? 0.135 : 0);
        body.head.rotation.x += angle;
        if (body.extras.pumpkin?.visible) body.extras.pumpkin.rotation.x = body.head.rotation.x;
      }
    };
    const porter = (x: number, z: number, angle: number, y = 0.023) => {
      pip.root.position.set(x, y, z);
      pip.root.rotation.y = angle;
      pip.shadow.position.set(x, 0.047, z);
      pip.head.rotation.x = 0.1 + 0.112 * Math.sin(t * 3.22);
    };
    const bread = this.loaf.root,
      film = this.cinema.root;
    this.ticket.visible = false;
    this.confetti(t, !!playing && part === 2 && this.setting === 'ending' && !reduced);
    const last = part === 2;
    const bakery = playing && ending === 'land' && part === 1;
    const parade = playing && ending === 'roam' && part === 0;
    // Two small permanent changes are visible back in free exploration.
    film.visible = !!parade || (!playing && ending === 'roam' && w.view !== 'lens');
    if (film.visible) {
      this.cinema.run(t);
      film.scale.setScalar(parade ? (wide ? 0.75 : 0.64) : 0.514);
      film.position.set(
        parade ? 1.4 - a * 2.8 : Math.sin(t * 0.27) * 4,
        (parade ? 2.27 : 5.49) + 0.147 * Math.sin(t * 1.98),
        parade ? -19 + 8 * a : -43 + 5 * Math.sin(t * 0.264),
      );
      film.rotation.set(0, parade ? 0.286 - 0.53 * a : 0.48 * Math.cos(t * 0.25), 0.03 * Math.sin(t * 1.03));
    }
    bread.visible = !!bakery || (!playing && pass.served.has(1) && w.view === 'walk');
    if (bread.visible) {
      this.loaf.flap(t);
      bread.scale.setScalar(bakery ? (wide ? 0.537 : 0.589) : 0.382);
      if (bakery) {
        // The camera tracks left as the loaf approaches. Hold its wings
        // in the space between the two faces, including on a tall screen.
        bread.position.set(
          wide ? 8.561 - 0.284 * a : 8.202 - 0.082 * a,
          1.431 + 0.443 * a + 0.086 * Math.sin(t * 3.01),
          -0.762 + 1.101 * a,
        );
        bread.rotation.set(0.087, 0.373 * Math.cos(t * 1.26), 0.131 * Math.sin(t * 2.31));
      } else {
        const f = t * 0.71;
        bread.position.set(8.3 + Math.cos(f) * 2.41, 2.71 + 0.451 * Math.cos(t * 2.07), -2.1 + 1.37 * Math.sin(f));
        bread.rotation.set(0, -f, 0.169 * Math.sin(f));
      }
    }
    if (!playing) {
      if (this.blocked)
        locals.forEach(({ body, shadow }, i) => {
          const n = townsfolk[i];
          body.root.position.set(n.x, 0, n.z);
          shadow.position.set(n.x, 0.043, n.z);
          body.root.rotation.y = n.x > 0 ? 2.28 : -2.28;
        });
      this.previous = -1;
      this.blocked = false;
      return;
    }
    this.blocked = true;
    if (part !== this.previous || Math.abs(this.aspect - w.camera.aspect) > 0.001) w.snap = true;
    this.aspect = w.camera.aspect;
    this.previous = part;
    for (const { body, shadow } of locals) body.root.visible = shadow.visible = false;
    if (last) {
      const upright = this.aspect < 0.81;
      const rows = upright ? stepsUpright : steps;
      const spacing = upright ? 1.568 : 1.65 + 0.31 * smooth(1.4, 2.22, this.aspect);
      rows.forEach((r, row) =>
        r.forEach((i, j) => {
          const col = j - (r.length - 1) / 2;
          const x = spacing * col * (upright ? 1 : row ? 0.859 : 1);
          const z = (upright ? -59.625 : -58.533) + (upright ? 1.584 : 1.883) * row + 0.023 * x * x;
          wrap(i, x, z, PI - Math.atan2(x, z * -1 - 44.5), true);
        }),
      );
      const wave = reduced ? 0.07 : this.setting === 'photo' ? 0.29 : 1;
      porter(0, -54.73, PI + 0.138 * wave * Math.sin(t * 3.4), 0.024 + 0.139 * wave * Math.max(0, Math.sin(t * 5.7)));
      pip.hands.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (1.48 + 0.374 * wave * Math.sin(t * 9.6))));
      pip.head.rotation.x = (upright ? 0.366 : 0.173) + wave * 0.077 * Math.sin(t * 3.22);
    } else if (ending === 'land') {
      if (part === 0) {
        wrap(9, -1.63, -59.53, 3.28);
        porter(0.764, -59.29, 0.227);
      } else {
        wrap(1, 7.132, -1.68, 3.39);
        porter(wide ? 9.36 : 9.08, -0.919, 0.46);
      }
    } else if (ending === 'roam') {
      if (part === 0) {
        porter(-2.07, -13.45 + 8 * a, -0.25);
        pip.head.rotation.x = 0.56;
      } else {
        wrap(3, -0.963, -30.26, 2.91);
        porter(1.064, -29.67, 0.629);
        const slip = this.ticket;
        slip.visible = true;
        slip.position.set(0.046, 1.096 + 0.086 * Math.sin(t * 1.76), -29.46 + 0.744 * a);
        slip.scale.setScalar(wide ? 0.8 : 0.77);
        slip.rotation.set(0.173, 0.238 * Math.cos(t * 2.5), -0.163 + 0.063 * Math.sin(t * 4.3));
      }
    } else if (part === 0) {
      porter(0.03, -2.52 - Math.max(0, u - 0.119) * 56.91, 0, 0.495 + 0.124 * Math.cos(t * 4.27));
      pip.hands.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (1.22 + 0.35 * Math.sin(t * 9))));
    } else {
      porter(0.1, -45.2 - 10.81 * a, 0, 0.351 + 0.127 * Math.cos(t * 4.73));
      pip.hands.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (1.42 + 0.489 * Math.sin(t * 8.43))));
      for (let i = 0; i < 3; i++) {
        const whale = whales[i].root;
        whale.scale.setScalar([0.822, 0.497, 0.376][i] * (wide ? 1 : 0.64));
        whale.position.set(
          lerp(-7, 7, u) + (1 - i) * 2.22,
          3.321 + 0.721 * Math.sin(u * PI * 2 + i) + i * 1.384,
          -55.42 - i * 0.96,
        );
        whale.rotation.y = -0.126;
      }
    }
  }
  frame(w: Interior, cam: T.Vector3, aim: T.Vector3, reduced: boolean) {
    const part = Math.min(2, Math.floor(w.shot)),
      u = w.shot - part;
    const a = reduced ? 0.65 : smooth(0, 0.975, u),
      narrow = w.camera.aspect < 0.93;
    const end = w.pass.last;
    const pip = w.pip.root.position;
    if (part === 2) {
      // The stage must fit the lens in both dimensions. Compose from
      // the tops of the hats in back to Pip's toes on the front mark.
      // A dedicated lower margin keeps the photograph above the tickets.
      const ratio = w.camera.aspect;
      const tall = ratio < 0.81;
      const track = this.setting === 'ending' ? a : 0.42;
      cam.set(0, (tall ? 8.22 : 4.79) + track * 0.652, -44.85 + track * 1.25);
      const upper = Math.atan2(cam.y - 2.5, cam.z + (tall ? 59.73 : 58.74));
      const lower = Math.atan2(cam.y, cam.z + 54.32);
      const box = (upper + lower) * 0.5;
      const side = tall ? 3.35 : 5.11 + 0.83 * smooth(1.4, 2.22, ratio);
      const width = side / Math.hypot(cam.z + (tall ? 56.3 : 58.04), cam.y - 2.38);
      const mode = this.setting;
      const span = mode === 'credits' ? 0.425 : mode === 'photo' ? 0.617 : 0.523 - 0.09 * track;
      const tan = Math.max(Math.tan((lower - upper) * 0.5) / span, width / (ratio * (0.9 - 0.086 * track)));
      const offset = mode === 'photo' ? 0.011 : mode === 'credits' ? 0.172 : 0.043;
      const pitch = box + Math.atan(2 * offset * tan);
      aim.set(0, cam.y - Math.tan(pitch) * (cam.z + 56.46), -56.46);
      return (Math.atan(tan) * 360) / Math.PI;
    }
    if (end === 'land') {
      if (part === 0) {
        cam.set(1.384 - 1.79 * a, 1.64 + 1.891 * a, (narrow ? -52.04 : -53.929) + a * 1.15);
        aim.set(-0.088, 1.97 + 0.42 * a, -61.2);
        return narrow ? 72 : 56;
      }
      cam.set(
        (narrow ? 8.31 : 9.4) - 1.15 * a * (narrow ? 0.24 : 1),
        1.63 + 0.24 * a,
        (narrow ? 4.91 : 3.91) + 0.34 * a,
      );
      aim.set(8.217 - 0.153 * a, 1.372, -0.31 + a * 0.995);
      return narrow ? 74 : 43;
    }
    if (end === 'roam') {
      if (part === 0) {
        const r = this.cinema.root.position;
        cam.set(-2.618 + 5.715 * a, 2.142 + 1.514 * a, r.z + (narrow ? 11.476 : 9.34));
        aim.copy(r).add(this.chair.set(0, narrow ? 1.73 : 1.821, 0));
        return narrow ? 73 : 57;
      }
      cam.set(-0.682 + 0.98 * a, 1.722 - 0.32 * a, (narrow ? -25.14 : -25.984) - a * 0.75);
      aim.set(-0.057, 1.138, -29.923 + 1.73 * a);
      return narrow ? 77 : 48;
    }
    if (part === 0) {
      cam.set(-0.393 + 1.058 * a, 2.351 + 0.529 * a, pip.z + 4.211);
      aim.set(0, 0.733, pip.z - 2.637);
      return narrow ? 76 : 62;
    }
    cam.set((narrow ? 0.989 : 2.84) - 2.89 * a, 1.73 + 1.477 * a, pip.z + (narrow ? 6.2 : 5.28));
    aim.set(0, 2.719, -56.45);
    return narrow ? 76 : 57;
  }
}
