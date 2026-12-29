import { Box3, Color, Matrix4, Ray, Raycaster, Triangle, Vector3 } from 'three';
import { bankHeight, towpath } from '../src/air/valley.ts';
import { riverEdge, seaLevel, upperLanding } from '../src/air/survey.ts';

function checkPanel(air, gauges) {
  const part = (name) => air.tack.frame.getObjectByName(name);
  const card = part('Horizon card').material.map, hand = part('Airspeed needle');
  const ball = part('Slip ball'), yoke = part('Saddle yoke');
  const rails = part('Slip rails').geometry;
  const rail = rails.attributes.position, index = rails.index;
  const triangles = [];
  for (let i = 0; i < (index ?? rail).count; i += 3) {
    const vertex = (n) => new Vector3().fromBufferAttribute(rail, index ? index.getX(i + n) : i + n);
    triangles.push(new Triangle(vertex(0), vertex(1), vertex(2)));
  }
  const seats = new Set(), point = new Vector3();
  const stats = { embed: 1, needle: 0, card: 0, gap: 0, min: 0, max: 0 };
  const pos = yoke.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i);
    if (Math.abs(point.x) < 0.232 || point.z < 0.064) continue;
    const side = point.x > 0 ? 1 : 0;
    seats.add(side + '/' + Math.sign(point.y));
    gauges[side].worldToLocal(yoke.localToWorld(point));
    stats.embed = Math.min(stats.embed, -point.z, point.z + 0.054, 0.096 - Math.hypot(point.x, point.y));
  }
  if (seats.size !== 4 || stats.embed < 0.008) throw Error('Yoke detached from the dials');
  return {
    sample() {
      const f = air.flight;
      const speed = 35 * (0.5 - hand.rotation.z / (Math.PI * 1.405));
      stats.needle = Math.max(stats.needle, Math.abs(speed - f.speed));
      stats.card = Math.max(stats.card, Math.abs(card.rotation + f.bank), Math.abs(card.offset.y - 0.43 * f.pitch));
      const p = ball.position;
      let closest = Infinity;
      for (const triangle of triangles)
        closest = Math.min(closest, triangle.closestPointToPoint(p, point).distanceTo(p));
      stats.gap = Math.max(stats.gap, Math.abs(closest - 0.0137));
      stats.min = Math.min(stats.min, p.x);
      stats.max = Math.max(stats.max, p.x);
    },
    done() {
      if (stats.needle > 1e-6 || stats.card > 1e-6 || stats.gap > 0.00025 || stats.min > -0.05 || stats.max < 0.05)
        throw Error('Instrument contact or reading ' + JSON.stringify(stats));
      return stats;
    },
  };
}

// Check the entire rim, not just the needle pivot. The pilot can change
// the view as soon as the cart leaves, including in a full climbing turn.
export function inspectSight(air) {
  const { flight: f, camera, tack } = air;
  const gauges = ['Airspeed', 'Artificial horizon'].map((name) => tack.frame.getObjectByName(name));
  const point = new Vector3(), axis = point.clone(), ray = new Raycaster();
  const stats = { samples: 0, x: 0, y: 0, phone: 0, roll: 0, obscured: 0, bank: 0 };
  const aspect = camera.aspect;
  air.reset(2, false);
  air.switchView();
  const panel = checkPanel(air, gauges);
  for (let i = 0; i <= 30 * 11; i++) {
    const right = Math.sign(Math.sin(1.749 * f.t + 0.93));
    const up = Math.sign(Math.sin(2.121 * f.t - 0.628));
    if (i) f.step(1 / 30, { right, up, boost: Math.sin(f.t * 1.416) > 0 });
    if (i % 3) continue;
    stats.bank = Math.max(stats.bank, Math.abs(f.bank));
    for (const reduced of [false, true]) {
      for (const ratio of [16 / 9, 0.8, 390 / 844, 0.402]) {
        camera.aspect = ratio;
        air.update(f.t, reduced);
        tack.frame.updateWorldMatrix(true, true);
        stats.samples++;
        if (reduced) {
          const side = axis.set(1, 0, 0).applyQuaternion(camera.quaternion);
          stats.roll = Math.max(stats.roll, Math.abs(side.y));
        }
        for (const dial of gauges) {
          const centre = point.set(0, 0, 0.015).applyMatrix4(dial.matrixWorld);
          ray.set(camera.position, axis.subVectors(centre, camera.position).normalize());
          ray.near = camera.near;
          ray.far = centre.distanceTo(camera.position) - 0.05;
          tack.frame.traverseVisible((m) => {
            if (m.isMesh && ray.intersectObject(m, false).length) stats.obscured++;
          });
          for (let k = 0; k < 20; k++) {
            const a = Math.PI * k / 10;
            point.set(0.112 * Math.cos(a), 0.112 * Math.sin(a), 0.015).applyMatrix4(dial.matrixWorld).project(camera);
            stats.x = Math.max(stats.x, Math.abs(point.x));
            stats.y = Math.max(stats.y, Math.abs(point.y));
            if (ratio === 390 / 844) stats.phone = Math.max(stats.phone, 422 * (1 - point.y));
          }
        }
      }
    }
    panel.sample();
  }
  camera.aspect = aspect;
  if (stats.x > 0.987 || stats.y > 0.987 || stats.phone > 699 || stats.obscured || stats.bank < 0.45 || stats.roll > 1e-6)
    throw Error('Saddle view ' + JSON.stringify(stats));
  return { ...stats, panel: panel.done() };
}

// Sweep the cars' full width through both stations in bridge space.
// The two side steps must reach the same height as the platform, and
// the clock on each shelter keeps time with the same round trip.
export function inspectRailway({ root, train, advance }) {
  const bounds = new Box3(), point = new Vector3(), matrix = new Matrix4();
  const wheels = new Set(), levels = new Map();
  const wood = new Color('#93735e'), hands = root.getObjectByName('Short line clocks');
  const stats = { gap: Infinity, rise: 0, platform: 0, wheels: 0, treads: 0, clocks: 0, span: 0 };
  let step = -1, deck = -1;
  train.traverse((m) => {
    if (!m.isMesh || m.parent !== train) return;
    const { position } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      bounds.expandByPoint(point);
      if (Math.abs(point.z) > 1.48 && point.y < 1.38) step = Math.max(step, point.y);
      if (Math.abs(point.y - 0.625) < 0.0001 && Math.abs(Math.abs(point.z) - 0.748) < 0.102)
        wheels.add(Math.round(point.x * 1000) + '/' + Math.sign(point.z));
    }
  });
  stats.wheels = wheels.size;
  const side = Math.max(-bounds.min.z, bounds.max.z);
  for (const m of root.children) {
    if (!m.isMesh || m.isInstancedMesh) continue;
    const { position, color, normal } = m.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = point.fromBufferAttribute(position, i);
      if (Math.abs(x) < 88.1 && y > 0.71) stats.gap = Math.min(stats.gap, Math.max(Math.abs(z) - side, y - bounds.max.y));
      if (Math.abs(z + 1.6055) < 0.001 && y < 1.418) deck = Math.max(y, deck);
      if (!normal || normal.getY(i) < 0.999 || Math.abs(color.getX(i) - wood.r) > 0.00002 ||
        Math.abs(color.getY(i) - wood.g) > 0.00002 || Math.abs(color.getZ(i) - wood.b) > 0.00002) continue;
      levels.set(y, (levels.get(y) ?? 0) + 1);
    }
  }
  stats.platform = Math.abs(step - deck);
  let h = -0.07;
  for (const [top, corners] of [...levels, [deck, 0]].sort(([a], [b]) => a - b)) {
    if (corners && corners !== 16) throw Error('Station tread corners');
    stats.rise = Math.max(stats.rise, top - h);
    stats.treads += corners / 4;
    h = top;
  }
  for (let j = 0; j <= 170; j++) {
    const time = j * 0.2;
    advance(time);
    stats.span = Math.max(stats.span, Math.abs(train.position.x));
    for (const i of [1, 3]) {
      hands.getMatrixAt(i, matrix);
      const angle = time * Math.PI / 17;
      const dx = matrix.elements[12] - (i === 1 ? -78 : 78), dy = matrix.elements[13] - 5.642;
      stats.clocks = Math.max(stats.clocks, Math.hypot(dx - 0.358 * Math.sin(angle), dy - 0.358 * Math.cos(angle)));
    }
  }
  if (stats.wheels !== 16 || stats.gap < 0.101 || stats.rise > 0.17 || stats.platform > 0.00001 ||
    stats.treads !== 28 || stats.clocks > 0.00001 || Math.abs(stats.span - 78) > 0.0001)
    throw Error('Short line ' + JSON.stringify(stats));
  return stats;
}

// Read the stairs in their own frame, after batching. The cliff is
// already in the same static buffer, before the first tread. A horizontal
// ray through its real triangles detects both floating timbers and steps
// cut off by a ledge, including those in the last run near the water.
export function inspectSteps(env) {
  const bank = env.banks[1];
  const stats = { treads: 0, turns: 0, rise: 0, clear: Infinity, heels: 0, seat: Infinity,
    boats: 0, gap: Infinity, draft: Infinity, ties: 0 };
  const wood = ['#b68052', '#c3935d', '#4a393b'].map((c) => new Color(c));
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1));
  const p = new Vector3(), q = new Vector3();
  for (const site of env.shoals.filter((s) => s.landing)) {
    const { x, yaw, z, landing } = site;
    const a = Math.sin(yaw), c = Math.cos(yaw);
    const planks = [], braces = [], wall = [];
    bank.root.traverse((m) => {
      if (!m.isMesh || m === bank.hillside) return;
      const { position, normal, color } = m.geometry.attributes, ix = m.geometry.index;
      if (!color || !normal) return;
      const local = (i) => {
        const u = position.getX(i) - x, v = position.getZ(i) - z;
        return new Vector3(c * u - a * v, position.getY(i) - seaLevel, a * u + c * v);
      };
      let first = position.count;
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(position.getZ(i) - z) > 41 || Math.abs(position.getX(i) - x) > 41) continue;
        const tint = wood.findIndex((k) => Math.abs(color.getX(i) - k.r) < 0.00002 &&
          Math.abs(color.getY(i) - k.g) < 0.00002 && Math.abs(color.getZ(i) - k.b) < 0.00002);
        if (tint < 0) continue;
        if (tint === 2) {
          // A brace is a box with its original -Y face at the heel.
          braces.push([12, 13, 14, 15].reduce((v, j) => v.add(local(i + j)), new Vector3()).multiplyScalar(0.25));
          i += 23;
        } else if (normal.getY(i) > 0.999) {
          first = Math.min(first, i - 8);
          const corners = [0, 1, 2, 3].map((j) => local(i + j));
          planks.push({ corners, at: corners.reduce((v, t) => v.add(t), new Vector3()).multiplyScalar(0.25) });
          i += 3;
        }
      }
      if (first === position.count) return;
      for (let i = 0; i < ix.count && ix.getX(i) < first; i += 3) {
        const v = local(ix.getX(i));
        if (Math.abs(v.x) > 17 || v.z < -0.1 || v.z > 41) continue;
        wall.push([v, local(ix.getX(i + 1)), local(ix.getX(i + 2))]);
      }
    });
    const rock = (u, h) => {
      ray.origin.set(u, h, 46);
      let hit = 0;
      for (const [a, b, c] of wall) if (ray.intersectTriangle(a, b, c, false, p)) hit = Math.max(hit, p.z);
      return hit;
    };
    for (const [i, { corners, at }] of planks.entries()) {
      const last = i ? planks[i - 1].at : at;
      stats.rise = Math.max(stats.rise, last.y - at.y);
      if (at.z - last.z > 1.81) stats.turns++;
      else if (i && (Math.abs(at.x - last.x) < 0.288 || Math.abs(at.x - last.x) > 0.334)) throw Error('Bad tread');
      for (const { x, y, z } of corners) stats.clear = Math.min(stats.clear, z - rock(x, y), z - rock(x, y - 0.209));
      stats.treads++;
    }
    for (const { x, y, z } of braces) {
      stats.seat = Math.min(stats.seat, rock(x, y) - z);
      stats.heels++;
    }
    const pier = bank.root.children.find((m) => m.name === 'Cottage landing' && m.position.x === landing.x);
    const hull = pier.getObjectByName('Rowboat'), rope = pier.getObjectByName('Moorings');
    const line = rope.geometry.attributes.position, vertices = hull.geometry.attributes.position;
    for (let k = 0; k < 32; k++) {
      bank.update(-landing.z, k * 0.374);
      let draft = -Infinity;
      for (let i = 0; i < vertices.count; i++) {
        p.fromBufferAttribute(vertices, i).applyMatrix4(hull.matrix);
        draft = Math.max(draft, -p.y);
        stats.gap = Math.min(stats.gap, p.z - 1.48);
      }
      stats.draft = Math.min(stats.draft, draft);
      for (const d of [-1, 1]) {
        const start = d < 0 ? 0 : line.count / 2;
        for (const i of [start, start + line.count / 2 - 4]) {
          q.set(0, 0, 0);
          for (let j = 0; j < 4; j++) q.add(p.fromBufferAttribute(line, i + j));
          if (i === start) p.set(d * 2.883, 2.135, 1.294);
          else p.set(d * 2.493, 0.833, 0).applyMatrix4(hull.matrix);
          stats.ties = Math.max(stats.ties, p.distanceTo(q.multiplyScalar(0.25)));
        }
      }
      stats.boats++;
    }
  }
  bank.update(0, 0);
  if (stats.treads !== 672 || stats.turns !== 12 || stats.rise > 0.1981 || stats.clear < 0.29 ||
    stats.heels !== 102 || stats.seat < 0.25 || stats.boats !== 96 || stats.gap < 0.29 ||
    stats.draft < 0.31 || stats.ties > 0.00001) throw Error('Stairs and boats ' + JSON.stringify(stats));
  return stats;
}

// The built top of each hill is a triangle fan. Measure its perimeter
// in a frame with unit width and depth, then check the actual supports
// against its tightest radius. The three unbuilt ridges close well above
// the village datum and have no horizontal terrace.
export function inspectSummits(env, zone) {
  const stats = { centres: 0, peaks: 0, faces: 0, supports: 0, gap: Infinity, clearance: Infinity, flues: 0 };
  const point = new Vector3();
  const sites = env.shoals.filter((site) => site.village);
  const key = (x, y, z) => [x, y, z].map((v) => Math.round(v * 100)).join('/');
  const stakes = new Map(), ridges = new Map();
  const pots = new Set(env.smoke.sources.map(({ x, y, z }) => key(x, y, z)));
  for (const site of sites) {
    const { x, z, height, yaw } = site;
    const a = Math.sin(yaw), c = Math.cos(yaw);
    const radius = (u, v) => Math.hypot((u * c - v * a) / site.w, (u * a + v * c) / site.d);
    const stake = { site, radius, edge: Infinity, faces: 0 };
    stakes.set(key(x, height + seaLevel, z), stake);
    if (site.village.kind === 'ridge') ridges.set(Math.fround(x), stake);
  }
  env.banks[zone].root.traverse((m) => {
    if (!m.isMesh) return;
    const { position, normal } = m.geometry.attributes;
    if (!normal) return;
    for (let i = 2; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      if (Math.abs(x) < 68 || y < -24) continue;
      const peak = ridges.get(x);
      if (peak && z === Math.fround(peak.site.z) && y > peak.site.height + seaLevel + 1) {
        if (normal.getY(i) <= 0) throw Error('Inverted peak at ' + z);
        peak.faces++;
        stats.faces++;
        continue;
      }
      if (normal.getY(i) < 0.999) continue;
      const stake = stakes.get(key(x, y, z));
      if (!stake) continue;
      const { site } = stake;
      for (const j of [i - 1, i - 2]) {
        const x = position.getX(j), z = position.getZ(j);
        stake.edge = Math.min(stake.edge, stake.radius(x - site.x, z - site.z));
        stats.clearance = Math.min(stats.clearance, Math.abs(x));
        if (Math.abs(position.getY(j) - site.height - seaLevel) > 0.0001) throw Error('Uneven summit');
      }
      stake.faces++;
      stats.faces++;
    }
  });
  for (const { site, radius, edge, faces } of stakes.values()) {
    stats.centres++;
    if (faces !== (zone === 1 ? 68 : 48) || edge < 0.91) throw Error('Incomplete hill at ' + site.z);
    if (site.village.kind === 'ridge') {
      stats.peaks++;
      continue;
    }
    if (site.village.kind === 'station') continue;
    const shape = env.sites.find(({ shape }) => Math.abs(shape.position.z - site.z) < 0.001)?.shape;
    if (!shape) throw Error('Empty summit');
    shape.updateMatrixWorld(true);
    const a = Math.sin(site.yaw), c = Math.cos(site.yaw);
    const before = stats.supports;
    shape.traverse((m) => {
      if (!m.isMesh || m.material.transparent) return;
      const { position, normal } = m.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld);
        if (pots.size && normal && normal.getY(i) > 0.999 && point.y > site.height + seaLevel + 5.5 &&
          pots.delete(key(point.x, point.y, point.z))) stats.flues++;
        if (point.y > site.height + seaLevel + 0.017) continue;
        const u = point.x - site.x, v = point.z - site.z;
        // The mill mouth projects out past the rim on two angle braces.
        if (site.village.kind === 'sluice' && u * a + v * c > 4 * site.village.scale &&
          Math.abs(u * c - v * a - 5.35 * site.village.scale) < 2.2) continue;
        stats.gap = Math.min(stats.gap, (edge - radius(u, v)) * Math.min(site.w, site.d));
        stats.supports++;
      }
    });
    if (stats.supports === before) throw Error('No footings on hill at ' + site.z);
  }
  if (stats.clearance < 61 || stats.centres !== 14 || stats.peaks !== 3 || stats.gap < 0.322 || pots.size || stats.flues !== 9)
    throw Error('Hilltop support ' + JSON.stringify(stats));
  return stats;
}

// Trace the breaks in the clouds back up from their patches on the
// water. Check actual beds and village meshes along all three rays.
export function inspectSunlight(air) {
  const { dome, landscape } = air;
  const banks = [landscape.banks[1].root, landscape.rail.root, ...landscape.sites.map(({ shape }) => shape)];
  for (const root of banks) root.updateMatrixWorld(true);
  const sun = dome.sphere.material.uniforms.sun.value;
  const spots = dome.water.material.uniforms.pools.value;
  const attr = dome.shafts.geometry.attributes.position;
  const p = new Vector3(), q = new Vector3(), hit = new Vector3(), direction = new Vector3();
  const beam = new Raycaster(new Vector3(), sun, 0.02, 692);
  const stats = { rays: 0, miss: 0 };
  for (const [i, point] of spots.entries()) {
    p.fromBufferAttribute(attr, 4 * i);
    q.fromBufferAttribute(attr, 4 * i + 1);
    hit.set(point.x, seaLevel, point.y);
    stats.miss = Math.max(stats.miss, hit.distanceTo(beam.ray.origin.lerpVectors(p, q, 0.5)));
    direction.fromBufferAttribute(attr, 4 * i + 2).sub(p).normalize();
    if (direction.distanceTo(sun) > 0.00001) throw Error('Light direction changed');
    for (const u of [0.08, 0.5, 0.92]) {
      beam.ray.origin.lerpVectors(p, q, u);
      if (beam.intersectObjects(banks, true).some((v) => v.object.isMesh && !v.object.material.transparent))
        throw Error('Headland casts a shadow across pool ' + i + ' at ' + u);
      stats.rays++;
    }
  }
  if (stats.miss > 0.0001 || stats.rays < 12) throw Error('Sunlit spray ' + JSON.stringify(stats));
  return stats;
}

// Follow the parcel from the saddle to the table and check where
// each recipient actually looks. Keep the visible, solid load clear
// of the tea tray, easel and soup trolley throughout the transfer.
export function inspectReception(air, zone) {
  const { reception, hoist, flight: f, camera } = air;
  const { head } = reception.people[zone], { root: parcel } = hoist.freight;
  const stand = reception.stands[zone].root;
  const report = { frame: 0, space: Infinity, tracking: 0, thanks: 0, beam: 0 };
  const a = new Box3(), b = new Box3(), part = new Box3();
  function solids(root, box) {
    box.makeEmpty();
    root.updateWorldMatrix(true, true);
    root.traverseVisible((m) => {
      if (!m.isMesh || m.material.transparent) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    });
    if (box.isEmpty()) throw Error('Missing delivery model');
  }
  const p = new Vector3(), ahead = new Vector3(), where = new Vector3();
  const controls = { right: 0, up: 0, boost: false };
  while (f.end < 7.21) {
    f.step(1 / 30, controls);
    air.update(f.t, false);
    solids(parcel, a);
    solids(stand, b);
    const gap = (axis) => Math.max(0, b.min[axis] - a.max[axis], a.min[axis] - b.max[axis]);
    report.space = Math.min(report.space, Math.hypot(gap('x'), gap('y'), gap('z')));
    head.getWorldPosition(p);
    head.localToWorld(ahead.set(0, 0, -1)).sub(p);
    parcel.getWorldPosition(where);
    where.y += [0.423, 0.628, 0.446][zone];
    if (f.end < 5.36) report.tracking = Math.max(report.tracking, ahead.angleTo(where.sub(p)));
    if (f.end > 6.72) report.thanks = Math.max(report.thanks, ahead.angleTo(where.copy(camera.position).sub(p)));
    report.frame++;
  }
  if (zone === 1) {
    const boat = stand.getObjectByName('Ship in the tea'), beacon = parcel.getObjectByName('Beacon beam');
    for (const reduced of [true, false]) {
      f.end = 5.126;
      air.update(f.t, reduced);
      if (beacon.material.uniforms.power.value < 0.1) throw Error('Dark lighthouse');
      boat.localToWorld(p.set(0, 0.138, 0));
      beacon.worldToLocal(p);
      const offset = (p.x + 1.373 / 2) / 1.373;
      if (offset <= 0 || offset >= 1) throw Error('Light misses sail');
      report.beam = Math.max(report.beam, Math.hypot(p.y, p.z) / (0.194 * offset));
    }
  }
  if (report.frame < 210 || report.space < 0.188 || report.tracking > 0.12 ||
    report.thanks > 0.05 || report.beam > 0.76) throw Error('Handover ' + zone + ' ' + JSON.stringify(report));
  return report;
}

export function inspectPier(air) {
  const { root, signals } = air.dispatch;
  const { channel, column, deck, footings, post } = upperLanding;
  const planks = root.getObjectByName('Larch decking');
  const stone = root.getObjectByName('Landing piers').children.filter((m) => m.isMesh && m.geometry.attributes.normal);
  const p = new Vector3(), ray = new Raycaster(), down = new Vector3(0, -1, 0);
  const stats = { lane: 100, posts: 0, bed: 0, levers: 0 };
  root.updateMatrixWorld(true);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      ray.set(p.set(side * (channel + 4.027), deck - 4.139, post(j)), down);
      const bearing = ray.intersectObjects(stone, false)[0];
      if (bearing?.point.y >= deck - 4.443) stats.posts++;
    }
    for (const z of footings) {
      ray.set(p.set(side * column, seaLevel - 11, z), new Vector3(0, 1, 0));
      const foot = ray.intersectObjects(stone, false)[0];
      if (foot?.point.y < seaLevel - 2) stats.bed++;
    }
  }
  ray.set(p.set(-8.544, deck + 0.1, 4.935), down);
  if (Math.abs((ray.intersectObject(planks)[0]?.distance ?? 0) - 0.1) > 0.002)
    throw Error('Sender left the deck');
  root.traverseVisible((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.material.transparent) return;
    const positions = m.geometry.attributes.position;
    for (let j = 0; j < positions.count; j++) {
      p.fromBufferAttribute(positions, j).applyMatrix4(m.matrixWorld);
      stats.lane = Math.min(stats.lane, Math.abs(p.x));
    }
  });
  for (const arm of signals) if (arm.rotation.z === 0) stats.levers++;
  if (stats.posts !== 16 || stats.bed !== 8 || stats.levers !== 2 || stats.lane < channel - 0.301)
    throw Error('Departure pier ' + JSON.stringify(stats));
  return stats;
}

// Check the triangulated valley floor and the undersides of the actual
// stone cellars and steps. Both are in the bank's local coordinates.
export function inspectGround({ hillside, root, reefs }, zone) {
  const { index, attributes } = hillside.geometry;
  const land = attributes.position.array;
  const stats = { cells: 0, seam: 0, corners: 0, steps: 0, clearance: Infinity, root: Infinity, roots: 0 };
  const beach = new Set();
  if (zone === 1) {
    stats.foreshore = Infinity;
    for (const site of reefs) {
      for (const [x, z] of site.rim) {
        stats.foreshore = Math.min(stats.foreshore, riverEdge(zone, -z, Math.sign(x)) - Math.abs(x));
        beach.add(Math.fround(x) + ',' + Math.fround(z));
      }
    }
    stats.waterline = beach.size;
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i) * 3, b = index.getX(i + 1) * 3, c = index.getX(i + 2) * 3;
    const sample = (j) => land[a + j] * 0.371 + land[b + j] * 0.246 + land[c + j] * 0.383;
    const x = sample(0);
    if (Math.abs(x) < 12 || Math.abs(x) > 189) continue;
    const delta = bankHeight(land, x, sample(2)) - sample(1);
    stats.seam = Math.max(stats.seam, Math.abs(delta));
    stats.cells++;
  }
  const paints = [
    new Color(zone === 2 ? '#424059' : '#745957').multiplyScalar(0.36),
    new Color('#ad8770').multiplyScalar(0.61), new Color('#a17a68').multiplyScalar(0.61),
    new Color('#714127').multiplyScalar(0.31), new Color('#5c3d37').multiplyScalar(0.42),
    new Color('#544455'),
  ];
  stats.bridgeCorners = 0;
  if (zone === 0) stats.gateCorners = 0;
  if (zone !== 1) stats.treeGap = Infinity;
  root.traverse((m) => {
    if (!m.isMesh || m === hillside) return;
    const { normal, color, position } = m.geometry.attributes;
    if (!normal) return;
    for (let j = 0; j < position.count; j++) {
      if (beach.size && position.getY(j) === seaLevel) beach.delete(position.getX(j) + ',' + position.getZ(j));
      if (normal.getY(j) > -0.99) continue;
      const stone = paints.findIndex((c) => Math.abs(color.getX(j) - c.r) < 0.00003 &&
        Math.abs(color.getY(j) - c.g) < 0.00003 && Math.abs(color.getZ(j) - c.b) < 0.00003);
      if (stone < 0) continue;
      if (stone === 4) {
        const x = position.getX(j), z = position.getZ(j);
        stats.root = Math.min(stats.root, bankHeight(land, x, z) - position.getY(j));
        stats.roots++;
        if (zone === 1) continue;
        for (let dz = -2; dz <= 2; dz += 0.25)
          stats.treeGap = Math.min(stats.treeGap, Math.hypot(towpath(land, x, z + dz) - x, dz));
        continue;
      }
      const floor = bankHeight(land, position.getX(j), position.getZ(j));
      stats.clearance = Math.min(stats.clearance, floor - position.getY(j));
      if (stone === 5) stats.bridgeCorners++;
      else if (stone === 3) stats.gateCorners++;
      else if (stone) stats.steps++;
      else stats.corners++;
    }
  });
  if (zone === 1 && (stats.foreshore < 3 || stats.waterline < 260 || beach.size))
    throw Error('Coast chart ' + JSON.stringify(stats));
  if (zone === 0 && stats.gateCorners < 385) throw Error('Orchard gates ' + JSON.stringify(stats));
  if (zone !== 1 && (stats.treeGap < 1.28 || !Number.isFinite(stats.treeGap)))
    throw Error('Riverside lanes ' + JSON.stringify(stats));
  if (zone !== 1 && stats.bridgeCorners !== 48) throw Error('Footbridge supports ' + JSON.stringify(stats));
  if (stats.root < 0.092 || stats.roots < 1000) throw Error('Roots on bank ' + JSON.stringify(stats));
  if (stats.seam > 0.0003 || stats.cells < 500 || stats.clearance < 0.066 ||
    stats.corners < 60 || stats.steps < 2 * stats.corners) throw Error('Bank support ' + JSON.stringify(stats));
  return stats;
}

// The centre streak leaves the end of the timber trough, falls under
// gravity and hits the mesh where its little spray emitter starts.
export function inspectFalls(env, zone) {
  const { streams, hillside } = env.banks[zone];
  const land = hillside.geometry.attributes.position.array;
  const p = new Vector3(), q = new Vector3();
  const stats = { falls: 0, miss: 0, drop: 0, rise: 0, grade: 0, outlet: 0 };
  for (const { kind, shape } of env.sites) {
    if (kind !== 1) continue;
    const jet = shape.getObjectByName('Millrace'), splash = shape.getObjectByName('Splash');
    shape.updateWorldMatrix(true, true);
    const { widthSegments, heightSegments } = jet.geometry.parameters;
    const positions = jet.geometry.attributes.position;
    splash.getWorldPosition(q);
    const stream = streams.find(({ impact }) => q.distanceTo(p.fromArray(impact)) < 0.01);
    if (!stream) throw Error('Waterfall did not follow its site');
    const { origin, impact, speed, route, crossing } = stream;
    const [x, y, z] = origin;
    for (let j = 0; j < heightSegments; j++) {
      const k = j * (widthSegments + 1) + widthSegments / 2;
      p.fromBufferAttribute(positions, k).applyMatrix4(jet.matrixWorld);
      const t = Math.hypot(p.x - x, p.z - z) / speed;
      stats.drop = Math.max(stats.drop, Math.abs(y - 4.905 * t * t - p.y));
      if (j === 0) stats.miss = Math.max(stats.miss, p.distanceTo(q.fromArray(origin)));
    }
    const floor = zone === 1 ? seaLevel : bankHeight(land, p.x, p.z);
    stats.miss = Math.max(stats.miss, Math.abs(floor - p.y), p.distanceTo(q.fromArray(impact)));
    let low = floor;
    for (let i = 1; i < route.length; i++) {
      const [a, , b] = route[i - 1], [c, , d] = route[i];
      const steps = Math.ceil(Math.hypot(c - a, d - b) / 0.15);
      for (let j = 1; j <= steps; j++) {
        const h = bankHeight(land, a + (c - a) * j / steps, b + (d - b) * j / steps);
        stats.rise = Math.max(stats.rise, h - low);
        low = Math.min(low, h);
        stats.grade++;
      }
    }
    if (zone !== 1) {
      const [u, , v] = crossing;
      stats.miss = Math.max(stats.miss, Math.abs(towpath(land, u, v) - u));
      if (route.at(-1)[1] < seaLevel) stats.outlet++;
    }
    stats.falls++;
  }
  if (stats.falls !== 3 || stats.miss > 0.001 || stats.drop > 0.001 || stats.rise > 0.004 ||
    (zone !== 1 && stats.outlet !== 3)) throw Error('Race contact ' + JSON.stringify(stats));
  return stats;
}

// Follow the heels of both diagonal struts into the face of each
// quay. Then drive a complete cycle of both bays below the gallery.
export function inspectDock(station, zone) {
  const { root } = station;
  const p = new Vector3(), pin = new Vector3(), ray = new Raycaster();
  const stats = { seat: 100, error: 0, swing: 0, travel: 0 };
  root.updateMatrixWorld(true);
  const masonry = root.children.filter((m) => m.isMesh && m.geometry.attributes.normal);
  for (const x of [-3.616, -1.414, 1.414, 4.164]) {
    for (const [y, z] of [[-3.813, 9.759], [-4.483, 9.588]]) {
      ray.set(p.set(x, y, 13).applyMatrix4(root.matrixWorld), pin.set(0, 0, -1));
      const hit = ray.intersectObjects(masonry, false)[0];
      if (!hit) throw Error('Unsupported wharf');
      stats.seat = Math.min(stats.seat, hit.point.z - root.position.z - z);
    }
  }
  const moving = ['Pendulum', 'Rescue boat', 'Parcel lift'][zone], parts = [];
  root.traverse((obj) => { if (obj.name === moving) parts.push(obj); });
  if (parts.length !== 2) throw Error('Missing ' + moving);
  const mismatch = (n) => { stats.error = Math.max(stats.error, Math.abs(n)); };
  const teeth = [17, 12, 9];
  for (let j = 0; j < 160; j++) {
    station.update(j * 0.111, 37);
    for (const part of parts) {
      if (zone === 0) {
        const gears = teeth.map((_, i) => part.parent.getObjectByName('Drive wheel ' + (i + 1)));
        for (let i = 1; i < gears.length; i++) {
          const a = gears[i - 1], b = gears[i];
          mismatch(a.position.distanceTo(b.position) - (teeth[i] + teeth[i - 1]) * 0.0727);
          mismatch(a.rotation.z * teeth[i - 1] + (b.rotation.z - Math.PI) * teeth[i] - Math.PI);
        }
        stats.swing = Math.max(stats.swing, Math.abs(part.rotation.z));
      } else if (zone === 1) {
        part.updateMatrix();
        for (const x of [-1.467, 1.467]) {
          p.set(x, 0, 0).applyMatrix4(part.matrix);
          mismatch(p.distanceTo(pin.set(x, -5.637, 2.433)));
        }
        stats.swing = Math.max(stats.swing, Math.abs(part.rotation.x));
      } else {
        const cable = part.parent.getObjectByName('Lift cables');
        if (cable.scale.y < 0.22) throw Error('Lift runs into the pulley');
        mismatch(cable.position.y - cable.scale.y - part.position.y - 1.966);
        mismatch(parts[0].position.y + parts[1].position.y + 20.471);
        stats.travel = Math.max(stats.travel, Math.abs(parts[0].position.y - parts[1].position.y));
      }
    }
  }
  if (stats.error > 0.00001 || stats.seat < 0.11 || stats.swing < [0.27, 0.083, 0][zone] ||
    zone === 2 && Math.abs(stats.travel - 4.737) > 0.0001)
    throw Error('Quay mechanism ' + JSON.stringify(stats));
  return stats;
}

// Exercise the same skinned geometry that the player rides and that
// Dave photographs. The centre of each pair of flukes must stay closed
// through a complete stroke while the tips are free to bend.
function whales(air) {
  let taper = 0, opening = 0, flex = 0;
  const p = new Vector3(), q = new Vector3();
  const full = [air.hero, ...air.pod].map(({ body }) => {
    const { mesh, flukes, fins } = body;
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    const ids = [...flukes, ...fins].map((b) => mesh.skeleton.bones.indexOf(b));
    const edges = [[], [], [], []], root = [[], []];
    const span = [0, 0, 0, 0];
    for (let i = 0; i < position.count; i++) {
      const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
      if (Math.abs(sum - 1) > 0.00001) throw Error('Whale joint weights');
      const j = ids.indexOf(skinIndex.getZ(i) || skinIndex.getX(i));
      if (j < 0) continue;
      const z = Math.abs(position.getZ(i));
      if (j < 2 && z < 0.00001) root[j].push(i);
      edges[j].push(i);
      span[j] = Math.max(z, span[j]);
    }
    if (root[0].length < 12 || root[0].length !== root[1].length) throw Error('Missing fluke root');
    for (const [j, ids] of edges.entries()) {
      const box = new Box3();
      for (const id of ids) if (Math.abs(position.getZ(id)) >= span[j] - 0.00001)
        box.expandByPoint(p.fromBufferAttribute(position, id));
      if (box.isEmpty()) throw Error('Missing fin tip');
      taper = Math.max(taper, box.getSize(p).length());
    }
    return { body, root };
  });
  return {
    sample() {
      for (const { body, root } of full) {
        const { mesh, flukes } = body;
        body.root.updateMatrixWorld(true);
        for (let i = 0; i < root[0].length; i++) {
          mesh.getVertexPosition(root[0][i], p);
          mesh.getVertexPosition(root[1][i], q);
          opening = Math.max(opening, p.distanceTo(q));
        }
        flex = Math.max(flex, Math.abs(flukes[0].rotation.x - flukes[1].rotation.x));
      }
    },
    done() {
      const r = { taper, opening, flex };
      if (taper > 0.002 || opening > 0.0001 || flex < 0.2) throw Error('Whale fins ' + JSON.stringify(r));
      return r;
    },
  };
}

// Measure the animated meshes at their rendered positions. An otherwise
// beautiful landmark is distracting if a wheel slips or a string detaches.
export function inspectEncounters(air) {
  const f = air.flight;
  const pod = whales(air);
  const p = new Vector3(), end = new Vector3(), box = new Box3(), wheel = new Matrix4();
  const report = {
    kiteChecks: 0, stringGap: 0, kiteLane: 100, wheelChecks: 0, wheelGap: 0, buffer: 100,
    sailChecks: 0, hull: 100, headroom: 100, shoals: 100, landings: 100, boatSpacing: 100, paddleDepth: 100, roll: 0,
    dirigibleChecks: 0, cabinFloor: 100, balloonClearance: 100, revolutions: 0,
    sheaves: 0, pin: 0, rope: 0, berth: 100,
  };
  function inspectKites(stop) {
    const vertices = stop.line.geometry.getAttribute('position');
    for (const [anchor, i] of [[stop.tie, 0], [stop.eye, vertices.count - 5]]) {
      end.set(0, 0, 0);
      for (let k = 0; k < 4; k++) end.add(p.fromBufferAttribute(vertices, i + k));
      end.multiplyScalar(0.25);
      report.stringGap = Math.max(report.stringGap, end.distanceTo(anchor));
    }
    box.setFromObject(stop.kite, true);
    report.kiteLane = Math.min(report.kiteLane, stop.kite.position.x > 0 ? box.min.x : -box.max.x);
    report.kiteChecks++;
  }
  function inspectTrain(stop) {
    for (let j = 0; j < stop.wheels.count; j++) {
      stop.wheels.getMatrixAt(j, wheel);
      p.setFromMatrixPosition(wheel);
      report.wheelGap = Math.max(report.wheelGap, Math.abs(p.y - 0.783 - 0.313), Math.abs(Math.abs(p.z) - 0.819));
      report.wheelChecks++;
    }
    for (const m of stop.train.children) {
      if (!m.isMesh || m.isInstancedMesh) continue;
      box.setFromObject(m, true);
      report.buffer = Math.min(report.buffer, 100.965 - Math.max(Math.abs(box.min.x), Math.abs(box.max.x)));
    }
  }
  function solidBounds(body) {
    const hull = new Box3();
    body.traverse((m) => {
      if (!m.isMesh || m.material.transparent) return;
      hull.union(box.setFromObject(m, true));
    });
    return hull;
  }
  function inspectShips(stop) {
    const sea = -58;
    for (const [n, { pivot, body, wash }] of stop.ships.entries()) {
      if (!pivot.visible) continue;
      const hull = solidBounds(body);
      report.hull = Math.min(report.hull, sea - hull.min.y);
      report.headroom = Math.min(report.headroom, -hull.max.y);
      for (const site of air.landscape.shoals) {
        for (const [x, z] of site.rim ?? []) {
          report.shoals = Math.min(report.shoals, hull.distanceToPoint(p.set(x, sea, z)));
        }
        if (site.landing) {
          const { x, z, posts } = site.landing;
          report.landings = Math.min(report.landings, hull.distanceToPoint(p.set(x, sea, z)) - 5.2);
          for (const [u, v] of posts)
            report.landings = Math.min(report.landings, hull.distanceToPoint(p.set(u, sea, v)) - 0.43);
        }
      }
      for (const next of stop.ships.slice(n + 1)) {
        report.boatSpacing = Math.min(report.boatSpacing, pivot.position.distanceTo(next.pivot.position));
      }
      box.setFromObject(wash.mesh, true);
      report.roll = Math.max(report.roll, box.max.y - box.min.y);
      if (Math.abs(box.min.y - sea) > 0.09) throw Error('Wake left the surface');
      if (stop.paddles) {
        box.setFromObject(stop.paddles, true);
        report.paddleDepth = Math.min(report.paddleDepth, sea - box.min.y);
      }
      report.sailChecks++;
    }
  }
  function inspectDirigible(stop) {
    const hull = solidBounds(stop.root);
    report.cabinFloor = Math.min(report.cabinFloor, hull.min.y);
    for (const { m } of air.landscape.traffic) {
      if (!m.visible || Math.abs(m.position.z - hull.min.z) > 114) continue;
      m.updateWorldMatrix(true, true);
      box.setFromObject(m);
      box.getCenter(p);
      hull.clampPoint(p, end);
      report.balloonClearance = Math.min(report.balloonClearance, box.distanceToPoint(end));
    }
    const [a, b] = stop.props;
    if (Math.abs(a.rotation.x + b.rotation.x) > 0.0001) throw Error('Propellers turning together');
    report.revolutions = Math.max(report.revolutions, Math.abs(a.rotation.x) / Math.PI / 2);
    report.dirigibleChecks++;
  }
  function inspectCable(stop) {
    for (const { trolley, car } of stop.cars) {
      for (const x of [-0.762, 0.762]) {
        p.set(x, 0, 0).applyMatrix4(trolley.matrix);
        report.rope = Math.max(report.rope, Math.abs(stop.cable(p.x) - p.y));
        report.sheaves++;
      }
      p.set(0, -0.781, 0).applyMatrix4(trolley.matrix);
      report.pin = Math.max(report.pin, p.distanceTo(car.position));
      const bounds = solidBounds(car);
      const inSlot = Math.abs(car.position.z);
      report.berth = Math.min(report.berth,
        58.66 - Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x)),
        6.78 - inSlot - (bounds.max.z - bounds.min.z) * 0.5,
        inSlot - 2.19 - (bounds.max.z - bounds.min.z) * 0.5);
    }
  }
  return {
    sample() {
      pod.sample();
      for (const item of air.encounters.routes[f.course]) {
        if (!item.root.visible) continue;
        item.root.updateMatrixWorld(true);
        if (item.kite) inspectKites(item);
        if (item.train) inspectTrain(item);
        if (item.ships) inspectShips(item);
        if (item.props) inspectDirigible(item);
        if (item.cars) inspectCable(item);
      }
    },
    done() {
      if (report.kiteChecks < 50 || report.kiteLane < 24 || report.stringGap > 0.0002 ||
        report.wheelChecks < 300 || report.wheelGap > 0.0001 || report.buffer < 1 ||
        report.sailChecks < 200 || report.hull < 1.5 || report.headroom < 25 || report.shoals < 2 ||
        report.landings < 2 || report.boatSpacing < 24 || report.roll > 0.001 ||
        report.paddleDepth < 0.7 || report.paddleDepth > 2 ||
        report.dirigibleChecks < 20 || report.cabinFloor < 19 || report.balloonClearance < 3 || report.revolutions < 20 ||
        report.sheaves < 115 || report.rope > 0.0001 || report.pin > 0.0001 || report.berth < 0.31)
        throw Error('Moving scenery ' + JSON.stringify(report));
      return { ...report, ...pod.done() };
    },
  };
}
