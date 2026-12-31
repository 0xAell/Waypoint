import * as T from 'three';
import { clamp, smooth } from '../core/math';
import { Sculpt } from '../passengers/sculpt';
import { Beat, Local } from '../world/footfall';
import { outfit } from '../world/nightShift';
import { Spaniel } from '../world/spaniel';
import { dress } from '../world/nightDress';
import { PavementShade } from '../world/pavementShade';
import { drive, dogs, runLoop } from './tracks';
import { bicycle, pedal, sprint } from './gaits';

const jackets = ['#94444a', '#35606c', '#273645', '#aeb186', '#99593a', '#536c78', '#174944', '#ac8150'];
const accents = ['#ead196', '#f7f1d1', '#eeb44a', '#c26448', '#ccd8cc'];
const hats = ['peak', 'bun', 'curl', 'knit', 'hood', 'beret'] as const;
function personAt(root: T.Group, i: number, style: 'rider' | 'runner' | 'dog', beat = Beat.strip(0)) {
  const trim = accents[i % 5],
    color = jackets[(i * 3) % 8];
  const biker = style === 'rider';
  const owner = style === 'dog';
  const look = outfit(
    biker ? 'knit' : hats[i % 6],
    color,
    trim,
    (i * 7) % 10,
    biker ? 1 : 0.94 + 0.032 * (i % 5),
    0.94 + (i % 3) * 0.064,
    { beard: i % 5 === 1, glasses: i % 4 === 2, long: !biker && i % 3 === 2 },
  );
  const person = new Local(
    owner ? 'dog' : 'talk',
    beat,
    look,
    i * 23.162,
    owner ? 1.19 + 0.064 * (i % 4) : 1,
    owner ? new Spaniel() : undefined,
  );
  const b = new Sculpt();
  dress(b, person, 2);
  const bike = biker ? bicycle(b, person, trim) : undefined;
  const mesh = b.bind(root);
  mesh.name = (owner ? 'Spaniel outing' : biker ? 'East Drive cyclist' : 'Reservoir jogger') + ' ' + i;
  mesh.visible = false;
  mesh.boundingSphere!.radius = owner ? 6.45 : 2.86;
  mesh.matrixAutoUpdate = false;
  return { person, bike, mesh, i, passing: -1, side: 0, seen: -1 };
}
type Actor = ReturnType<typeof personAt>;

export function parkPeople(root: T.Group) {
  const riders = Array.from({ length: 6 }, (_, i) => personAt(root, i, 'rider'));
  const joggers = Array.from({ length: 6 }, (_, i) => personAt(root, i + 6, 'runner'));
  const owners = dogs.map((beat, i) => personAt(root, i + 12, 'dog', beat));
  const actors = [...riders, ...joggers, ...owners];
  const shade = new PavementShade(actors.length * 2);
  root.add(shade.mesh);
  const present: { x: number; z: number }[] = [];
  const tau = Math.PI * 2;
  let size = 0;
  function show(a: Actor, dist: number) {
    a.mesh.visible = true;
    const {x,y,z}=a.person.place;
    a.mesh.boundingSphere!.center.set(x,y+1,z);
    a.mesh.castShadow = dist < 42 * 42;
    present.push(a.person.place);
    if (dist < 1500) shade.ground(a.person, dist, a.bike?.wheels);
  }
  return {
    actors,
    present,
    render(x: number, z: number, t: number, small: boolean, reduced: boolean, wet: boolean, night: boolean) {
      size = small ? 76 : 129;
      present.length = 0;
      for (const a of actors) a.mesh.visible = false;
      if (x > size - 11) {
        shade.finish();
        return;
      }
      for (const [group, list] of [riders, joggers].entries()) {
        if (group && z > -2130 + size) continue;
        const road = group ? runLoop : drive;
        const speed = group ? 2.77 : 5.715;
        const count = group ? 3 : 6;
        const gap = road.length / (list.length * count);
        for (let n = 0; n < count * list.length; n++) {
          const a = list[n % list.length];
          if ((night && n % 4 !== 0) || (wet && n % 3 === 0)) continue;
          const { person: p, bike, i } = a;
          const d = (t * speed + gap * (n + 0.245 + 0.14 * Math.sin(2.57 * n + 1.744))) % road.length;
          if (!road.near(d, x, z, size + 3)) continue;
          const lane = group ? (i % 2 ? -0.56 : 0.53) : i % 3 === 1 ? 1.9 : -0.76;
          const pos = road.at(d, lane);
          let dx = pos.x - x,
            dz = pos.z - z;
          if (dx * dx + dz * dz > size * size) continue;
          // Resolve the pedestrian's station on the *curved* track before
          // choosing which shoulder to pass. Hold that side through a pass.
          let heading = pos.yaw;
          let near = dx * Math.cos(heading) - dz * Math.sin(heading);
          const fore = dx * Math.sin(heading) + dz * Math.cos(heading);
          if (Math.abs(near) < 5 && fore < 12 && fore > -7) {
            const at = road.at(d + fore, lane);
            near = (at.x - x) * Math.cos(at.yaw) - (at.z - z) * Math.sin(at.yaw);
            if (a.passing !== n || fore > 11.6 || Math.abs(near) > 2.6 || t < a.seen || t - a.seen > 1.25) {
              a.passing = n;
              a.side = Math.abs(near) > 0.18 ? Math.sign(near) : -Math.sign(lane);
            }
            a.seen = t;
            const room = clamp((bike ? 1.24 : 1.03) - near * a.side, 0, bike ? 2 : 1.44) * a.side;
            const evade = (s: number) => room * smooth(-7, -1.4, s) * smooth(12, 1.4, s);
            const offset = evade(fore);
            if (offset) {
              const pass = road.at(d, lane + offset);
              heading = pass.yaw + Math.atan(evade(fore + 0.5) - evade(fore - 0.5));
              Object.assign(pos, pass, { yaw: heading });
              dx = pos.x - x;
              dz = pos.z - z;
            }
          } else if (a.passing === n) a.passing = -1;
          Object.assign(p.place, pos);
          const phase = t + p.seed;
          const corner = road.at(d + 0.72, lane).yaw - road.at(d - 0.72, lane).yaw;
          p.root.position.set(pos.x, pos.y, pos.z);
          p.root.scale.setScalar(p.look.scale);
          p.root.rotation.set(pos.slope, heading, clamp(Math.sin(corner) * (bike ? 1.86 : 0.45), -0.18, 0.18), 'YXZ');
          if (bike) pedal(p, bike, d, phase, reduced);
          else sprint(p, d / p.look.scale, phase, 1.02 + 0.041 * (i % 4), reduced);
          if (!reduced && Math.abs(fore) < 6)
            p.head.rotation.y += clamp(near, -1, 1) * 0.34 * smooth(6, 0, Math.abs(fore));
          p.eyes.scale.y = reduced ? 1 : 1 - 0.939 * smooth(0.987, 0.999, Math.sin(tau * phase * 0.24));
          p.root.updateMatrixWorld(true);
          show(a, dx * dx + dz * dz);
        }
      }
      for (const a of owners) {
        const { person: p } = a;
        if (night && a.i % 2 === 0) continue;
        if (Math.abs(p.beat.centre.z - z) > size + p.beat.radius) continue;
        p.pose(t, wet, reduced);
        const dist = (p.place.x - x) ** 2 + (p.place.z - z) ** 2;
        if (dist < size * size) {
          show(a, dist);
          present.push(p.dog!.body.position);
        }
      }
      shade.finish();
    },
  };
}
