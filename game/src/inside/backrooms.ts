import * as T from 'three';
import { smooth, lerp, clamp } from '../core/math';
import type { Effect } from '../core/audio';
import type { Passage, Spot } from '../story/route';
import { Beat, Local, solve, upperArm, forearm, type Outfit, type Task } from '../world/footfall';
import { Company, outfit } from '../world/nightShift';
import { HatStand } from './nest';
import { KeepsakeWindow } from './keepsakeWindow';
import { shopFloor } from './frontage';
import type { Interior } from './town';

const { sin, cos, PI } = Math;
type Keeper = { job: Task; x: number; yaw: number; costume: Outfit; depth?: number };
const linen = '#ffe4ad',
  honey = '#e7a94a',
  ink = '#26455b',
  sea = '#327272',
  poppy = '#a63f33';
const apron = { apron: true },
  specs = { glasses: true };

/** A different silhouette in every recess. The keeper's left is the
 * customer's right. Each position is local to that particular counter. */
const bookings: [number, ...Keeper[]][] = [
  [
    1,
    {
      job: 'bread',
      x: 0.618,
      yaw: -0.114,
      costume: outfit('baker', '#f2d19a', poppy, 2, 0.961, 1.075, { ...apron, beard: true }),
    },
  ],
  [
    2,
    {
      job: 'tea',
      x: 0.442,
      yaw: -0.116,
      costume: outfit('bun', poppy, honey, 7, 0.967, 0.976, { ...specs, long: true }),
    },
  ],
  [6, { job: 'paper', x: 0.04, yaw: -0.108, costume: outfit('beret', '#315259', honey, 0, 1.027, 1.024, specs) }],
  [9, { job: 'apples', x: 0.11, yaw: 0.146, costume: outfit('curl', '#6a4164', sea, 1, 0.978, 1.027, apron) }],
  [
    12,
    { job: 'mail', x: -0.037, yaw: 0.047, costume: outfit('brim', sea, '#de763f', 3, 1.008, 0.969, { long: true }) },
  ],
  [
    13,
    {
      job: 'ledger',
      x: 0.512,
      yaw: -0.116,
      costume: outfit('peak', ink, linen, 9, 0.984, 1.041, { ...specs, uniform: true, beard: true }),
    },
  ],
  [
    14,
    { job: 'roses', x: 0.409, yaw: -0.127, costume: outfit('curl', '#913c53', honey, 6, 1.044, 0.954, { long: true }) },
  ],
  [
    17,
    { job: 'talk', x: -0.727, yaw: 0.618, costume: outfit('knit', sea, linen, 4, 0.959, 0.931, apron) },
    {
      job: 'tea',
      x: 0.749,
      yaw: -0.593,
      costume: outfit('baker', '#cb7a34', ink, 0, 0.976, 1.075, { ...apron, beard: true }),
    },
  ],
  [
    19,
    {
      job: 'parcel',
      x: 0.102,
      yaw: -0.216,
      costume: outfit('peak', '#394871', honey, 8, 1.064, 1.16, { uniform: true }),
    },
  ],
  [
    0,
    {
      job: 'porter',
      x: -0.047,
      yaw: 0.081,
      costume: outfit('peak', '#704552', honey, 5, 1.056, 1.112, { ...specs, uniform: true }),
    },
  ],
];

const reach = new T.Vector3(),
  turn = new T.Quaternion(),
  angle = new T.Euler();
const sound: Record<number, Effect> = {
  0: 'stamp',
  1: 'wood',
  2: 'china',
  6: 'journal',
  9: 'roll',
  12: 'paper',
  13: 'sail',
  14: 'held',
  17: 'soup',
  19: 'press',
};
type Stop = { shop: number; company: Company; elapsed: number; front: T.Vector3 };

function greet(person: Local, w: Interior, elapsed: number, reduced: boolean, visiting: boolean) {
  const { place, look, head, task, prop, arms } = person;
  const target = visiting ? w.camera.position : w.driver;
  const dx = target.x - place.x,
    dz = target.z - place.z;
  const d = Math.hypot(dx, dz);
  if (d > 6.2) return;
  const wave = smooth(0.09, 0.548, elapsed) * smooth(2.736, 2.099, elapsed);
  const near = smooth(5.9, 2.29, d);
  const sip = task === 'tea' ? smooth(1.183, 1.414, prop.position.y) : 0;
  const focused = task === 'ledger' || task === 'paper' || task === 'mail' || task === 'apples';
  const attention = Math.max(wave, near * (focused ? 0.085 : person.partner ? 0.379 : 0.674)) * (1 - sip);
  if (attention < 0.001) return;
  const { yaw } = place;
  person.watch(
    (dx * cos(yaw) - dz * sin(yaw)) / look.scale,
    (target.y + (visiting ? 0 : 0.73) - place.y) / look.scale,
    (dx * sin(yaw) + dz * cos(yaw)) / look.scale,
    attention,
  );
  if (wave > 0.001) {
    const nod = reduced ? 0 : sin((elapsed - 0.196) * 6.2);
    head.rotation.x -= wave * (0.043 + 0.119 * nod);
    head.rotation.z += wave * 0.066;
    person.lips.scale.x = 1 + wave * 0.19;
    if (task === 'mail' || task === 'talk' || task === 'tea' || task === 'apples') {
      const { upper, lower, hand } = arms[0];
      const wag = reduced ? 0 : sin(elapsed * 10.673);
      hand.position.lerp(reach.set(-0.37 + 0.068 * wag, 1.529 + 0.046 * nod, -0.244), wave);
      turn.setFromEuler(angle.set(PI - 0.133, -1.483, 0.116 - 0.413 * wag, 'ZXY'));
      hand.quaternion.slerp(turn, wave);
      solve(upper, lower, hand.position, upperArm, forearm, -0.43, -0.73, 0.296);
    } else if (task !== 'porter') {
      // On hearing Pip, look up from the paper, or hold the flowers and
      // parcels out. Move both grips and the prop by the exact same vector.
      reach
        .set(
          0,
          task === 'parcel' ? 0.208 : task === 'paper' || task === 'ledger' ? -0.057 : 0.068,
          task === 'bread' ? -0.034 : task === 'ledger' ? 0 : -0.076,
        )
        .multiplyScalar(wave);
      prop.position.add(reach);
      if (task === 'ledger') person.aux.position.add(reach);
      for (const { upper, lower, hand, side } of arms) {
        hand.position.add(reach);
        solve(upper, lower, hand.position, upperArm, forearm, side * 0.351, -1, 0.304);
      }
    }
  }
  person.root.updateMatrixWorld(true);
}

export class Backrooms {
  private rack?: KeepsakeWindow;
  private hat?: HatStand;
  readonly staff: Stop[] = [];
  private current?: Stop;
  *open(scene: T.Scene) {
    this.rack = new KeepsakeWindow(scene);
    this.hat = new HatStand(scene);
    for (const [shop, ...team] of bookings) {
      const { plot, bay } = shopFloor(shop);
      const people = team.map(
        ({ job, x, depth, yaw, costume }, k) =>
          new Local(job, Beat.at(plot, bay + x, 0.141, depth ?? -0.57, yaw), costume, (shop + 1) * 2.454 + k * 1.91),
      );
      if (people.length === 2) {
        people[0].partner = people[1];
        people[1].partner = people[0];
      }
      const company = new Company(people);
      company.model.name = 'Counter ' + shop;
      company.model.position.copy(company.centre);
      scene.add(company.model);
      const front = new T.Vector3(plot.x, 1.364, plot.z - Math.sin(plot.yaw) * bay);
      this.staff.push({ shop, company, elapsed: 10, front });
      yield 'counter';
    }
  }

  nearby(p: Spot, pass: Passage) {
    if (Math.abs(p.x) < 10.81 || p.z > 6.19) return;
    let shortest = 3.69,
      keeper: Stop | undefined;
    for (const row of this.staff) {
      const { x, z } = row.front;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d >= shortest || Math.abs(p.z - z) > 2.474 || (row.shop === 1 && !pass.served.has(1))) continue;
      shortest = d;
      keeper = row;
    }
    return keeper;
  }

  visit(row: Stop) {
    this.current = row;
    row.elapsed = 0;
  }

  hello() {
    if (!this.current || this.current.elapsed < 0.25) return false;
    this.current.elapsed = 0;
    return true;
  }

  /** A visitor sees the full worktop, with the shopkeeper in the middle
   * on a tall screen. The walk and its heading stay exactly as we left them. */
  frame(cam: T.Vector3, aim: T.Vector3, aspect: number, t: number, reduced: boolean) {
    const row = this.current!;
    const { front } = row;
    const approach = reduced ? 1 : smooth(0, 1.52, t);
    const wide = smooth(0.61, 1.737, aspect);
    const d = 3.224 - 0.282 * approach;
    const horizontal = lerp(row.shop === 12 ? 2.446 : 2.209, 4.211, wide);
    const h = Math.max(horizontal / (aspect * (d - 0.47)), 0.813);
    const fov = clamp((2 * Math.atan(h * 0.5) * 180) / Math.PI, 40.1, 98.7);
    const side = Math.sign(front.x);
    const z = lerp(row.company.centre.z, front.z, wide);
    const glance = side * 0.195 * (1 - approach);
    cam.set(front.x - side * d, 1.578 + 0.074 * (1 - approach), z + glance);
    aim.set(front.x, 1.341 - 0.145 * (1 - wide), z);
    return fov;
  }

  call(w: Interior) {
    for (const row of this.staff) {
      if (!row.company.model.visible || row.elapsed < 0.989) continue;
      const c = row.company.centre;
      if (Math.hypot(w.driver.x - c.x, w.driver.z - c.z) < 5.64) row.elapsed = 0;
    }
  }

  shift(w: Interior, t: number, dt: number, reduced: boolean) {
    this.rack?.update(w.prints, w.camera.position);
    for (const row of this.staff) {
      const visiting = w.view === 'window' && row === this.current;
      if (visiting && row.elapsed < 0.552 && row.elapsed + dt >= 0.552) w.fx?.(sound[row.shop], 1.024);
      const woke = row.elapsed === 0;
      row.elapsed += dt;
      const { centre, model, people } = row.company;
      // Gus's oven is cold until the pipes are repaired.
      model.visible =
        (row.shop !== 1 || w.pass.served.has(1)) && w.camera.position.distanceToSquared(centre) < 30.5 ** 2;
      if (row.shop === 0) {
        const listening =
          visiting || (w.view === 'walk' && Math.hypot(centre.x - w.driver.x, centre.z - w.driver.z) < 5.7);
        this.hat?.listen(t, dt, reduced, model.visible, listening, woke, w.fx);
      }
      if (!model.visible) continue;
      for (const p of people) {
        p.lips.scale.x = 1;
        p.pose(t, false, reduced);
        greet(p, w, row.elapsed, reduced, visiting);
      }
    }
  }
}
