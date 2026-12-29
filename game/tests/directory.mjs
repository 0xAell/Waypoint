import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
try {
  const { lots, at } = await load('borough/addresses');
  const { person } = await load('borough/neighbours');
  const { services, alignment } = await load('manhattan/line');
  const { Colliders } = await load('world/colliders');
  const { addBuildings } = await load('borough/streets');
  const { Entries, Book, bearing } = await load('guide/directory');
  const col = new Colliders();
  addBuildings(col);
  const bus = { x: -4.5, z: -2805, yaw: Math.PI };
  const route = alignment(services[2]);
  const fifth = lots[283].entry;
  const met = lots[421].entry;
  const walk = {
    ...bus,
    active: false,
    platforms: [],
    shoppers: [],
    fixtures: [],
    current: null,
    get inside() {
      return !!this.current;
    },
    journal: {
      visited: (id) => id === 421,
      helped: () => false,
      scars: () => [],
      damage: (id) => (id === 303 ? 1 : 0),
    },
    favor: (id) => (id === 421 ? 'asked' : 'new'),
  };
  const d = { bus, index: 0, line: services[2], route, foot: { walk }, district: { col } };
  const guide = new Book(d);
  const data = new Entries(d);
  assert.equal(data.search('').length, lots.length);
  assert.equal(data.search('', 'landmarks').length, 8);
  assert.equal(data.search('', 'errands')[0].id, 421);
  assert.equal(data.search('', 'visits')[0].id, 421);
  assert.equal(data.search('', 'repairs')[0].id, 303);
  assert.equal(data.search('Guggenheim')[0].id, 283);
  assert.equal(data.search('east ' + met.street + 'th ' + person(met).name).find((e) => e.id === 421).name, 'The Met');
  assert.equal(data.search('cooper-hewitt')[0].id, 248);
  assert.ok(data.search('gallery').length > 11);
  assert.equal(data.search('XX:\\? %<0>34$;').length, 0);
  d.index = d.line.calls.length;
  const back = guide.preview(fifth);
  assert.equal(back.call, d.index);
  assert.equal(back.stop, d.line.calls[0]);
  d.index = 0;
  const stroll = guide.preview(met);
  assert.ok(stroll.steps.length > 1 && stroll.stop.name === 'The Met');
  assert.equal(guide.pin, undefined);
  guide.mark(fifth);
  assert.equal(guide.pin.id, 283);
  assert.equal(guide.hint(), undefined);
  Object.assign(walk, at(fifth, 0, -9), { active: true, yaw: fifth.yaw });
  assert.ok(guide.hint().includes('Guggenheim'));
  assert.equal(bearing({ x: 0, z: 0, yaw: 0 }, { x: 0, z: -1 }), '↑');
  assert.equal(bearing({ x: 0, z: 0, yaw: -Math.PI / 2 }, { x: 0, z: -1 }), '←');
  assert.equal(bearing({ x: 0, z: 0, yaw: -Math.PI / 2 }, { x: 1, z: 0 }), '↑');
  assert.equal(bearing({ x: 0, z: 0, yaw: 0 }, { x: 1, z: 0 }), '→');
  walk.current = met;
  assert.equal(guide.hint(), undefined);
  assert.equal(guide.pin.id, 283);
  walk.current = fifth;
  assert.equal(guide.hint(), undefined);
  assert.equal(guide.pin, undefined);
  console.log(
    'Every lot catalogued with street, host, name, visits, repairs, nearby stop. Hand-off changes to a walk.',
  );
} finally {
  await server.close();
}
