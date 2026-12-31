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
        assert.ok(actual.z >= block.n && actual.z <= block.s, 'A light patch cannot bridge a change in grade');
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
