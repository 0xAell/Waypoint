import * as T from 'three';
import { Builder, canvasTexture, matte } from '../core/builder';
import { elevation } from './line';
import type { Fleet } from './fleet';
import type { Connection, Stand } from './shuttle';
import { Beat, Local } from '../world/footfall';
import type { Colliders } from '../world/colliders';
import { PavementShade } from '../world/pavementShade';
import { dress } from '../world/nightDress';
import { outfit } from '../world/nightShift';
import { Sculpt } from '../passengers/sculpt';

type XY = { x: number; z: number };
const indigo = '#133a53',
  sea = '#147c73',
  ivory = '#fff5d9',
  amber = '#ffcd60';
function stop(q: Stand, north: number, street: Colliders) {
  const sign = new T.Group();
  sign.name = 'Stand L' + north + ' · ' + q.street + ' St';
  const x = q.x + (q.east ? 1 : -1) * 4.84,
    z = q.post;
  sign.position.set(x, elevation(z) + 0.17, z);
  const b = new Builder('indexed');
  b.cyl(0.046, 0.056, 2.917, '#3c5553', [0, 1.454, 0], undefined, 8);
  b.cyl(0.091, 0.12, 0.412, indigo, [0, 0.203, 0], undefined, 8);
  b.cyl(0.073, 0.073, 0.04, amber, [0, 0.426, 0], undefined, 10);
  b.box(0.581, 0.718, 0.079, indigo, [0, 2.574, 0]);
  b.box(0.304, 0.44, 0.074, sea, [0, 1.512, 0]);
  b.box(0.281, 0.41, 0.077, ivory, [0, 1.513, 0]);
  for (let i = 0; i < 8; i++) {
    b.box(0.23 - i * 0.009, 0.014, 0.0788, i < 2 ? sea : '#879890', [-0.013, 1.656 - i * 0.041, 0]);
  }
  b.box(0.584, 0.056, 0.082, amber, [0, 2.96, 0]);
  sign.add(b.mesh(matte, true));
  street.add({ x, z, yaw: 0, hx: 0.155, hz: 0.069, surface: 'metal' });
  const e = canvasTexture(192, 238, (g, w, h) => {
    g.fillStyle = indigo;
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.fillStyle = ivory;
    g.font = 'bold 19px sans-serif';
    g.fillText('LOCAL LINK', 96, 26);
    g.fillStyle = amber;
    g.font = 'bold 85px sans-serif';
    g.fillText('L' + north, 96, 110, 170);
    g.fillStyle = sea;
    g.fillRect(0, 127, w, 56);
    g.fillStyle = ivory;
    g.font = 'bold 26px sans-serif';
    g.fillText(q.east ? 'PARK AVE' : 'FIFTH AVE', 96, 164);
    g.fillStyle = ivory;
    g.font = 'bold 22px sans-serif';
    g.fillText('E ' + q.street + ' ST', 96, 218);
  });
  const label = new T.MeshLambertMaterial({ map: e, emissiveMap: e, emissive: '#56514a' });
  for (const d of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(0.556, 0.689), label);
    face.position.set(0, 2.58, d * 0.041);
    if (d === -1) face.rotation.y = Math.PI;
    sign.add(face);
  }
  return sign;
}
function traveller(index: number) {
  const coat = ['#795057', '#1e605c', '#3e4863', '#a97839', '#467797', '#343235'][index % 6];
  const look = outfit(
    (['curl', 'peak', 'bun', 'beret', 'knit', 'brim'] as const)[index % 6],
    coat,
    index % 2 ? '#e6c996' : '#bb7851',
    (index * 7 + 3) % 10,
    0.912 + 0.029 * (index % 3),
    0.933 + 0.028 * (index % 4),
    { glasses: index % 3 === 0, beard: index % 3 === 1, long: index % 3 === 2 },
  );
  const person = new Local('talk', Beat.strip(9), look, 3.184 * index, 1.23);
  const body = new Sculpt();
  dress(body, person, 1);
  const node = new T.Group();
  node.name = 'Local traveller ' + index;
  node.add(person.root);
  const skin = body.bind(node);
  skin.castShadow = false;
  skin.boundingSphere!.radius = 2.52;
  return { person, node, skin };
}

export class Platforms {
  readonly group = new T.Group();
  private readonly people = new Map<number, ReturnType<typeof traveller>>();
  private readonly posts: T.Group[] = [];
  private readonly shadow = new PavementShade(9);
  readonly active: Connection[] = [];
  readonly walkers: XY[] = [];
  constructor(private street: Colliders) {
    this.group.name = 'Local service';
    this.group.add(this.shadow.mesh);
  }
  assign(f: Fleet) {
    // The signal plan changes by route, the sign posts do not.
    if (this.posts.length) return;
    for (const c of f.municipal) {
      const link = c.shuttle!;
      for (const q of link.stands) this.posts.push(stop(q, link.north, this.street));
    }
    this.group.add(...this.posts);
  }
  draw(f: Fleet, eye: XY, small: boolean, reduced: boolean, away: boolean) {
    this.walkers.length = this.active.length = 0;
    this.group.visible = !away;
    if (away) return;
    for (const q of this.posts)
      q.visible = Math.abs(q.position.x - eye.x) < 146 && Math.abs(q.position.z - eye.z) < 137;
    for (const { node } of this.people.values()) node.visible = false;
    const reach = small ? 44 : 66;
    let i = 0;
    for (const vehicle of f.municipal) {
      const slot = i++ * 3,
        link = vehicle.shuttle!;
      if (!link.stands.some((p) => Math.abs(eye.z - p.z) < reach + 89)) continue;
      for (const p of link.people(vehicle)) {
        const d2 = (eye.x - p.x) ** 2 + (eye.z - p.z) ** 2;
        if (d2 > reach * reach) continue;
        // An obstructed shuttle is stationary until an incident is cleared.
        if (p.carried && !f.visible(vehicle)) continue;
        const key = slot + p.id;
        let actor = this.people.get(key);
        if (!actor) {
          this.people.set(key, (actor = traveller(key)));
          this.group.add(actor.node);
        }
        this.active.push(p);
        const { node, person } = actor;
        node.visible = true;
        const t = p.step ? 0.4 + p.walk / person.speed : 0;
        person.pose(f.time, false, reduced, undefined, t - person.seed);
        const a = person.place;
        a.x = p.x;
        a.y = p.y;
        a.z = p.z;
        a.yaw = p.yaw;
        person.root.position.set(p.x, p.y, p.z);
        actor.skin.boundingSphere!.center.set(p.x, p.y+1, p.z);
        person.root.rotation.y = p.yaw;
        if (!p.carried) {
          this.walkers.push(a);
          if (d2 < 1650) this.shadow.ground(person, d2);
        }
      }
    }
    this.shadow.finish();
  }
}
