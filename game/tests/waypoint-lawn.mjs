import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { createServer } from 'vite';
import { Vector3, Ray, PerspectiveCamera } from 'three';

const app = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const load = s => app.ssrLoadModule('/src/' + s + '.ts');
const { World } = await load('album/worlds/world');
const { calendarRoad } = await load('album/worlds/songs/calendar-road');
const { point, coords, entry } = await load('album/worlds/post/grounds');
const { ground } = await load('album/worlds/ground');
const { platformLevel } = await load('album/worlds/platform');
const { seat } = await load('borough/rest');
const { body, clearSegment } = await load('borough/landing');
const { discContact } = await load('world/colliders');

const cast = (from, to) => new Ray(from, to.clone().sub(from).normalize());
const district = check => {
  const w = new World(calendarRoad, 0),
    parts = new Map();
  try {
    ground(w);
    const build = w.piece.bind(w);
    w.piece = (label, pins, ...args) => {
      parts.set(label, pins);
      return build(label, pins, ...args);
    };
    for (const _ of calendarRoad.build(w)) void _;
    check(w.outing, w, parts);
  } finally {
    w.site.dispose();
  }
};

test('The rink apron is open from Fifth and follows the actual hill into a level viewing deck', () =>
  district((site, w, parts) => {
    // Footprints sample both heels through a retained height callback.
    const sampleHeight = site.level;
    const y = p => sampleHeight(p.x, p.z);
    const along = -16;
    assert(site.contains(point(along, 7)), 'Missing winter garden beside the office');
    assert(!site.contains(point(along, 15)), 'Standing on the ice would put the spectator in the dance');
    assert(!site.contains(point(-3, 8)), 'Keep the old snow bank between the garden and the office');
    let low = Infinity,
      high = -Infinity,
      deck = undefined;
    for (let i = -19; i <= 19; i++) {
      const u = along + i * 0.5;
      const foot = point(u, 3.19);
      assert.ok(Math.abs(y(foot) - platformLevel(foot.x, foot.z)) < 0.001);
      let prior = y(foot);
      for (let j = 0; j <= 100; j++) {
        const p = point(u, 3.2 + j * 0.065),
          next = y(p);
        assert.equal(site.floor(p), 'wood');
        assert.ok(Math.abs(next - prior) < 0.011, 'A continuous slope with no surprise step');
        if (j > 69) {
          deck ??= next;
          assert.ok(Math.abs(deck - next) < 0.0002);
        }
        high = Math.max(high, next);
        low = Math.min(low, next);
        prior = next;
      }
    }
    assert.ok(high - low > 0.4);
    const material = name => w.site.root.getObjectByName(name);
    const boards = material('Garden · approach boards');
    assert(boards?.isMesh && parts.get(boards.name)?.length === 1);
    const position = boards.geometry.attributes.position;
    const matrix = parts.get(boards.name)[0].matrix;
    let planks = 0,
      worst = 0;
    const sample = new Vector3();
    for (let i = 0; i < position.count; i++) {
      sample.fromBufferAttribute(position, i).applyMatrix4(matrix);
      const { u, d } = coords(sample);
      if (d < 3.19 || d > 9.9 || Math.abs(u - along) > 9.62) continue;
      const gap = y(sample) - sample.y;
      worst = Math.max(worst, Math.abs(gap));
      planks++;
    }
    assert(
      planks >= 220 && worst < 0.08,
      'The boards should meet walking height. Measured ' + planks + ', error ' + worst,
    );
    for (let i = -20; i <= 20; ++i) {
      const edge = point(along + i * 0.49, 10.45);
      assert(
        site.near(edge.x, edge.z, body).some(b => discContact(edge.x, edge.z, body, b)),
        'A physical rail guards the ice',
      );
    }
    const porch = point(entry, 8);
    assert(site.contains(porch) && site.floor(porch) === undefined, 'The old office path stays snow');
  }));

test('Both slatted seats face the rink and have room to get up', () =>
  district(site => {
    for (const side of [-1, 1]) {
      const u = -16 + 6.8 * side,
        p = point(u, 8.95),
        q = point(u, 7.83);
      const h = site.level(p.x, p.z);
      const ray = cast(new Vector3(p.x, h + 1.636, p.z), new Vector3(q.x, h + 0.466, q.z));
      const item = site.pick(ray);
      assert(item?.seat && item.visit === 'rink bench');
      assert.equal(site.pick(ray), item, 'Stable target for press and release');
      const spot = seat(item.seat, p, -Math.PI * 0.5);
      assert.ok(spot && Math.sin(spot.yaw) > 0.99);
      assert(clearSegment(p, spot.foot, site.near(p.x, p.z, 2.1), body - 0.002));
      assert.equal(site.floor(spot.foot), 'wood');
      const between = site.near(p.x, p.z, 0.6);
      assert(!between.some(b => discContact(p.x, p.z, body, b)));
      assert(
        !site.pick(cast(new Vector3(p.x, h + 1.64, p.z), new Vector3(p.x, h + 4, p.z))),
        'No catch overhead',
      );
    }
  }));

test('Only one reflected view for the street and the pond. Ice stays level above the sloping lawn', () =>
  district((park, w) => {
    const water = w.site.root.getObjectByName('Old ice');
    assert(water?.isMesh, 'Missing the garden ice');
    assert.equal(water.layers.isEnabled(27), false, 'No mirror recursion');
    assert.equal(w.site.prepare.length, 1, 'The garden must not request another scene render');
    assert.equal(water.material.uniforms.image, w.film.lens.image);
    water.updateMatrixWorld(true);
    const point3 = new Vector3(),
      positions = water.geometry.attributes.position;
    let height,
      least = Infinity,
      widest = 0;
    for (let i = 0; i < positions.count; i++) {
      point3.fromBufferAttribute(positions, i).applyMatrix4(water.matrixWorld);
      height ??= point3.y;
      assert(Math.abs(height - point3.y) < 0.0001);
      const { u } = coords(point3);
      widest = Math.max(widest, Math.abs(u + 16));
      least = Math.min(least, height - platformLevel(point3.x, point3.z) + 0.075);
    }
    assert(least > 0 && widest > 9.6);
    const c = new PerspectiveCamera(),
      n = new Vector3(),
      at = new Vector3();
    const set = (u, d, dx, dz) => {
      const p = point(u, d);
      c.position.set(p.x, park.level(p.x, p.z) + 1.636, p.z);
      c.lookAt(p.x + dx, c.position.y - 0.25, p.z + dz);
      c.updateMatrixWorld();
      return w.film.local(n, at, c);
    };
    assert(set(-16, 8, -1, 0));
    assert(Math.abs(at.y - height) < 1e-5);
    assert(n.distanceTo(new Vector3(0, 1, 0)) < 1e-6);
    assert(!set(-16, 8, 1, 0), 'Looking back at the bus restores the road plane');
    assert(!set(-16, -2, -1, 0), 'Keep the driving reflection');
    assert(!set(entry, 8, -1, 0), 'Keep the office reflection');
  }));

test('The sills, railing and four tall corner posts share the ice frame', () =>
  district((site, w, parts) => {
    const fence = w.site.root.getObjectByName('Garden · ice rail');
    assert(fence?.isInstancedMesh, 'A collision plane is not a handrail');
    const test = new Vector3(),
      top = new Vector3();
    const pins = parts.get(fence.name);
    assert.equal(pins.length, 1);
    fence.geometry.computeBoundingBox();
    const box = fence.geometry.boundingBox.clone().applyMatrix4(pins[0].matrix);
    const foot = point(-16, 10.45),
      h = site.level(foot.x, foot.z);
    top.copy(box.max);
    const retaining = 'Garden · retaining wall';
    const wall = w.site.root.getObjectByName(retaining);
    wall.geometry.computeBoundingBox();
    const lip = wall.geometry.boundingBox.clone().applyMatrix4(parts.get(retaining)[0].matrix);
    assert(lip.max.y < h - 0.063, 'The wood below the ice must never cover the reflection');
    assert(Math.abs(top.x - foot.x) < 0.251, 'Match the front rail to the barrier');
    assert(top.y > h + 0.7 && top.y < h + 1.389, 'Under a seated eye line down the middle');
    const lanterns = w.site.root.getObjectByName('Garden · gaslight');
    const partsAt = parts.get(lanterns.name);
    assert.equal(partsAt.length, 4);
    for (const post of partsAt) {
      test.setFromMatrixPosition(post.matrix);
      const { u, d } = coords(test);
      assert(Math.abs(u + 16) > 10 && Math.abs(u + 16) < 10.46);
      assert(d > 10.3 && d < 22.52 && Math.abs(test.y - h) < 0.004);
    }
    assert.equal(w.site.prepare.length, 1);
  }));

test('One invitation from the pavement keeps both arms and both corners of the way clear', () =>
  district(site => {
    let total = 0;
    for (const side of [-1, 1])
      for (let i = -16; i <= 16; i++)
        for (const d of [0.42, 2.56, 4.75, 6.99, 7.214, 7.83, 8.46, 9.18]) {
          const u = -16 + side * 6.8;
          const from = point(u + i * 0.318, d);
          if (Math.abs(coords(from).u + 16) > 9.89) continue;
          const margin = site.near(from.x, from.z, 10);
          if (margin.some(b => discContact(from.x, from.z, body + 0.01, b))) continue;
          const aim = point(u, 7.83);
          const ray = cast(
            new Vector3(from.x, site.level(from.x, from.z) + 1.636, from.z),
            new Vector3(aim.x, site.level(aim.x, aim.z) + 0.61, aim.z),
          );
          const item = site.pick(ray);
          assert.equal(item?.visit, 'rink bench', JSON.stringify({ side, i, d }));
          assert.equal(site.pick(ray), item);
          let spot, end, via;
          if (item.walk) ({ settle: spot, end, via } = item.walk(from));
          else {
            spot = item;
            end = from;
            via = [];
          }
          let p = from;
          for (const q of via) {
            assert(clearSegment(p, q, margin, body + 0.003), JSON.stringify({ from, p, q }));
            p = q;
          }
          assert.deepEqual(p, end);
          assert.ok(spot?.seat);
          const facing = Math.atan2(end.x - spot.seat.x, end.z - spot.seat.z);
          const rest = seat(spot.seat, end, facing);
          assert(
            rest && clearSegment(end, rest.foot, margin, body - 0.003),
            'A clear seat at ' + JSON.stringify({ side, i, d }),
          );
          ++total;
        }
    assert(total > 331);
  }));

test('From the avenue a tap on the ice stops at the railing with a view across the garden', () =>
  district(site => {
    for (const u of [-20, -16, -12]) {
      const from = point(u, 2.1),
        to = point(u - 0.3, 16.36),
        h = site.level(to.x + 7, to.z);
      const eye = new Vector3(from.x, site.level(from.x, from.z) + 1.64, from.z);
      const ice = cast(eye, new Vector3(to.x, h - 0.07, to.z));
      const item = site.pick(ice);
      assert.equal(item?.visit, 'ice garden');
      const { via, end, look } = item.walk(from);
      assert(coords(end).d > 9 && coords(end).d < 9.98 && Math.sin(look) > 0.98);
      assert.deepEqual(via.at(-1), end);
      assert(clearSegment(from, end, site.near(from.x, from.z, 11)));
      assert(!site.pick(cast(eye, eye.clone().add(new Vector3(-1, 1, 0)))));
    }
  }));
