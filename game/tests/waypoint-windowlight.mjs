// The December street is graded, even on the side opposite the stop.
// Check the actual drawn footprints in the same coordinates as the sills.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const app = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const fetchSource = s => app.ssrLoadModule('/src/' + s + '.ts');
const { World } = await fetchSource('album/worlds/world');
const { calendarRoad } = await fetchSource('album/worlds/songs/calendar-road');
const { drop } = await fetchSource('album/worlds/ground');
const { blocks } = await fetchSource('elsewhere/surface');
const { contact, discContact } = await fetchSource('world/colliders');
const { point } = await fetchSource('album/worlds/post/grounds');
const { elevation } = await fetchSource('manhattan/line');
const grid = [...blocks()];

function district(run) {
  const w = new World(calendarRoad, 0);
  try {
    // The weather and time fields use the same seed as the complete arrival.
    const pieces = new Map();
    const piece = w.piece.bind(w);
    w.piece = (name, pins, ...args) => {
      pieces.set(name, pins);
      return piece(name, pins, ...args);
    };
    for (const _ of calendarRoad.build(w)) void _;
    run(w, pieces);
  } finally {
    w.site.dispose();
  }
}
test('The lit path and shadow follow every cottage on both grades without a second opaque floor', () =>
  district((w, parts) => {
    const cottages = parts.get('Eaves and shutters');
    assert(cottages.length >= 150);
    const film = w.site.root.getObjectByName('Kitchen light on snow');
    assert.ok(film?.isMesh, 'No light at the foot of the glowing panes');
    const { position, uv } = film.geometry.attributes;
    assert.equal(position.count, cottages.length * 4);
    assert.equal(film.geometry.index.count, cottages.length * 6);
    assert.equal(film.material.transparent, true);
    assert.equal(film.material.depthWrite, false);
    assert.equal(film.material.depthTest, true);
    assert.equal(film.castShadow, false);
    let uphill = 0,
      downhill = 0;
    for (const [index, pin] of cottages.entries()) {
      const centre = pin.matrix.elements[14],
        block = grid.find(g => g.n < centre && centre < g.s);
      const offset = index * 4;
      const slope = position.getY(offset + 1) - position.getY(offset);
      if (slope > 0.025) uphill++;
      if (slope < -0.025) downhill++;
      for (let i = offset; i < offset + 4; ++i) {
        const actual = new Vector3().fromBufferAttribute(position, i);
        const target = new Vector3(uv.getX(i), 0, uv.getY(i)).applyMatrix4(pin.matrix);
        target.y = elevation(target.z) + 0.17 - drop('snow');
        assert.ok(target.distanceTo(actual) < 0.00016, 'Light skirt must follow the exact slope');
        assert.ok(
          actual.z >= block.n && actual.z <= block.s,
          'A light patch cannot bridge a change in grade',
        );
      }
    }
    assert(uphill > 20 && downhill > 20, 'Test both edges of the great lawn');
    const lamps = film.material.uniforms.hearth;
    const read = time => {
      w.read(
        {
          time,
          duration: calendarRoad.duration,
          progress: time / calendarRoad.duration,
          energy: 0.4,
          preview: false,
        },
        false,
      );
      return lamps.value;
    };
    const early = read(12),
      peak = read(47),
      sunrise = read(137);
    assert(
      peak > early + 0.5 && peak > sunrise + 0.7 && sunrise >= 0,
      'Snow follows the brightening and dimming windows',
    );
    assert.equal(read(12), early, 'Seeking recovers the path without a stale bloom');
  }));

test('Cottages have furnished rooms, matched light strings and a door lamp on every block', () =>
  district((w, parts) => {
    const mesh = name => w.site.root.getObjectByName(name);
    const glass = mesh('Eaves and shutters · lamps');
    const lamps = mesh('December eaves · lamps');
    assert.equal(
      glass.material.customProgramCacheKey(),
      mesh('Lived-in terraces · lamps').material.customProgramCacheKey(),
      'Run the same room shader as the apartment glass',
    );
    assert.ok(lamps?.isInstancedMesh, 'Missing the porch circuit');
    assert.equal(parts.get('December eaves').length, parts.get('Eaves and shutters').length);
    for (const [i, pin] of parts.get('December eaves').entries()) {
      assert(pin.matrix.equals(parts.get('Eaves and shutters')[i].matrix), 'A light detached from its gable');
    }
    const p = lamps.geometry.attributes.position;
    let bulbs = 0,
      back = 0,
      below = 0;
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        y = p.getY(i),
        z = p.getZ(i);
      if (y < 2.91) {
        below++;
        assert(x > 0.77 && x < 1.38 && z > 3.47, 'The door panes must stay clear');
      } else if (z > 3) {
        const underside = 6.68 - 0.75 * x;
        assert(y < underside && y > underside - 0.81, 'String must follow the slope beneath the snow');
        bulbs++;
      } else back++;
    }
    assert(bulbs > 90 && below > 24 && back > 0, 'There should be porch, eave and return lights');
    assert.ok(p.count < 2100, 'One small instanced circuit');
  }));

test('Winter facades, porches and printed slats keep full clearance from spruce crowns and the park', () =>
  district((w, parts) => {
    // Enclose the actual timber and trims, including the ladder behind
    // each calendar. A tree must clear even with the boughs facing home.
    const survey = (name, p) => {
      const g = w.site.root.getObjectByName(name).geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      const e = p.matrix.elements;
      const size = Math.hypot(e[0], e[2]);
      return {
        name,
        x: e[12],
        z: e[14],
        yaw: Math.atan2(e[8], e[10]),
        hx: Math.max(-min.x, max.x) * size,
        hz: Math.max(-min.z, max.z) * size,
      };
    };
    const buildings = ['Billboard gantry', 'Eaves and shutters', 'Lived-in terraces'].flatMap(k =>
      parts.get(k).map(p => survey(k, p)),
    );
    assert.equal(buildings.length, 59 + 160 + 80, 'Leave every original landmark in service');
    const green = { name: 'Lawn', ...point(-16, 13.45), yaw: 0, hx: 10.14, hz: 11.45 };
    buildings.push(green, { name: 'Night Office', ...point(7.3, 18), yaw: 0, hx: 13, hz: 7.37 });
    const trouble = [];
    for (let i = 0; i < buildings.length; i++)
      for (const b of buildings.slice(i + 1)) {
        const a = buildings[i];
        if (Math.abs(b.z - a.z) > 36) continue;
        if (contact(a, b)) trouble.push([a.name, b.name, Math.round(a.z)]);
      }
    for (const name of ['Fir line', 'Far needles']) {
      const g = w.site.root.getObjectByName(name).geometry.attributes.position;
      let reach = 0;
      for (let i = 0; i < g.count; ++i) reach = Math.max(reach, Math.hypot(g.getX(i), g.getZ(i)));
      for (const pin of parts.get(name)) {
        const e = pin.matrix.elements,
          r = Math.hypot(e[0], e[2]) * reach;
        for (const b of buildings) {
          if (Math.abs(e[14] - b.z) > 37) continue;
          if (discContact(e[12], e[14], r, b)) trouble.push([name, b.name, Math.round(e[14])]);
        }
      }
    }
    assert.equal(trouble.length, 0, JSON.stringify(trouble.slice(0, 8)));
    assert.equal(parts.get('Fir line').length, 480, 'Replant displaced trees');
    assert.equal(parts.get('Far needles').length, 840);
  }));
