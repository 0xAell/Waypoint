import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Group, Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';

// Test the actual press and timber frames without a browser, audio or a renderer.
const app = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true }, optimizeDeps: { noDiscovery: true },
});
const source = file => app.ssrLoadModule('/src/' + file + '.ts');
const oldDocument = globalThis.document;
after(() => {
  if (oldDocument === undefined) delete globalThis.document;
  else globalThis.document = oldDocument;
  return app.close();
});
function sheet() {
  const labels = [], loops = [], badges = [];
  const pen = new Proxy({
    fillText(value, x, y) { labels.push({ value, x, y }); },
    roundRect(x, y, w, h) {
      if (h >= 100) loops.push({ x, y, w, h, ink: this.strokeStyle });
      else if (w > h) badges.push({ x, y, w, h, ink: this.fillStyle });
    },
    createLinearGradient: () => ({ addColorStop() {} }),
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  }, { get: (target, name) => target[name] ?? (() => {}) });
  return { getContext: () => pen, labels, loops, badges };
}
globalThis.document = { createElement: sheet };
const { Builder } = await source('core/builder');
const { carriage, bench } = await source('bus/saloon');
const { routeCards } = await source('bus/waypointCard');
const { services } = await source('manhattan/line');
const { runningOrder } = await source('album/sequence');
const { windowSeat } = await source('album/saloon/screens');
const coach = new Group(), seats = [];
carriage(coach, new Builder(), seats);
const count = coach.children.length;
routeCards(coach, seats, bench);
coach.updateMatrixWorld(true);
const cards = coach.getObjectByName('Manhattan pocket guides');
const frame = coach.getObjectByName('Pressed timber chair frames');

test('One matte sheet carries the live service key and two connections', () => {
  assert.equal(coach.children.length, count + 1);
  assert(cards.material.isMeshLambertMaterial && !cards.material.transparent);
  assert(cards.geometry.index.count / 3 <= 400);
  const { labels, loops, badges, width, height } = cards.material.map.image;
  assert(width * height <= 640 * 1024);
  const read = name => {
    const match = labels.find(label => label.value === name);
    assert(match, 'Missing ' + name);
    return match;
  };
  const turns = [...new Set(services.flatMap(s => [s.south, s.north]))];
  const nearest = x => turns.reduce((a, b) => Math.abs(read(a + ' ST').x - x) < Math.abs(read(b + ' ST').x - x) ? a : b);
  assert.equal(loops.length, services.length);
  for (const { code, name, south, north } of services) {
    const badge = badges.find(b => Math.abs(b.x + b.w / 2 - read(code).x) < 2);
    assert(read(name).x > badge.x + badge.w && read(name).x < badge.x + badge.w + 30);
    const line = loops.find(loop => loop.ink === badge.ink);
    assert(line, 'Match the legend with the line for ' + code);
    assert.equal(nearest(line.x), south);
    assert.equal(nearest(line.x + line.w), north);
  }
  assert(read('Fifth Avenue').y === read('Downtown').y);
  assert(read('Madison Avenue').y === read('Uptown').y);
  const stops = services.find(s => s.code === '13L').calls.filter(stop => !stop.uptown);
  let last = 0;
  for (const name of ['Plaza', 'Zoo', 'Frick', 'The Met', 'Guggenheim']) {
    const stop = stops.find(s => s.name.includes(name));
    assert(stop && stop.cross > last && read(name).y < loops[0].y);
    last = stop.cross;
  }
  assert(read('ROW 12').x < width / 2 && read('The Long Aisle').x < width / 2);
  assert(read(runningOrder.length + ' PLACES').x > width / 2 && read('Songs Between Stops').x > width / 2);
});

const towardsFront = new Vector3(0, 0, -1);
const sample = (s, dx, h) => new Raycaster(new Vector3(s.x + dx, s.y + h, s.z + .49), towardsFront, 0, .25);
const filled = seats.filter(s => sample(s, 0, .9).intersectObject(cards).length);

test('Four folded guides fit the actual pockets without covering a rail or entering the aisle', () => {
  assert.equal(filled.length, 4);
  for (const side of [-1, 1]) {
    const place = windowSeat(seats, undefined, side);
    assert(filled.some(s => s.x === place.x && bench.indexOf(s.z) === bench.indexOf(place.z) - 1));
  }
  const { position } = cards.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const p = new Vector3().fromBufferAttribute(position, i);
    const s = filled.find(seat => Math.abs(seat.x - p.x) < .15 && Math.abs(seat.z - p.z) < .33);
    assert(s && p.y > s.y + .78 && p.y < s.y + 1.03 && p.z - s.z > .28, 'Clear joinery and grab irons');
  }
  for (const s of filled) {
    for (const dx of [-.124, -.01, .01, .124]) {
      assert.equal(sample(s, dx, .794).intersectObjects([frame, cards])[0].object, frame, 'Edge sits behind lip');
      for (const h of [.803, .82, .835, .85, .9, .985]) {
        const ray = sample(s, dx, h);
        const face = ray.intersectObject(cards)[0];
        const wood = ray.intersectObject(frame)[0];
        assert(face && wood && face.distance + .0016 < wood.distance, 'Folded stock clears seat inset');
        assert(face.face.normal.z > .95, 'Print faces the reader');
      }
    }
  }
});

test('The following rider can see both edges, the routes and the footer above the pocket', () => {
  let rays = 0;
  for (const s of filled) {
    const next = seats.find(p => p.z === bench[bench.indexOf(s.z) + 1] && Math.abs(p.x - s.x) < .05);
    assert(next);
    const eye = new Vector3(next.x, 2.047 - .39, next.z - .108);
    for (const dx of [-.123, 0, .123]) for (const h of [.81, .855, .889, .96, .985]) {
      const point = sample(s, dx, h).intersectObject(cards)[0].point;
      const aim = point.sub(eye).normalize();
      assert(Math.asin(aim.y) >= -1.21);
      const first = new Raycaster(eye, aim, 0, .75).intersectObjects(coach.children)[0];
      assert.equal(first?.object.name, cards.name);
      rays++;
    }
  }
  assert.equal(rays, 60);
});
