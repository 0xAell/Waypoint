import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { shift } from './through-harness.mjs';
import { install } from './album-traveler-fixture.mjs';

// The camera under test is the real window-seat view. Use the city's
// photo finder for a few additional, repeatable garment and gait checks.
const number = Number(process.argv[2] ?? 119);
const seconds = Number(process.argv[3] ?? 20);
const width = Number(process.argv[4] ?? 1184);
const height = Number(process.argv[5] ?? Math.round(width * 9 / 16));
for (const n of [number, seconds, width, height]) assert.ok(Number.isFinite(n) && n > 0);
const directory = `private/travelers/proofs/${number}-${seconds}-${width}x${height}`;
mkdirSync(directory, { recursive: true });

await shift(async page => {
  await page.locator('.city-start').click();
  await install(page);
  await page.evaluate(number => {
    const { city, renderer, THREE } = waypoint;
    const t = trip(number, 4);
    const { d, album, frame, advance } = t;
    album.prepare(number);
    d.foot.stand();
    d.foot.window(-1);
    t.frame = null;
    advance(6.2);
    t.frame = frame;
    advance(.23);
    const r = d.coach.extra?.rider;
    if (!r) throw Error('No guest at dispatch');
    const cabin = d.model.cabin;
    const world = p => cabin.localToWorld(new THREE.Vector3(...p));
    city.minimal = true;
    window.photo = async (name, at) => {
      if (name === 'door') advance(9, () => r.state === 'boarding' && r.fig.root.position.x < 1.69);
      if (name === 'step') advance(5, () => r.state === 'boarding' && r.fig.root.position.x < 1.33);
      if (name === 'aisle') advance(7, () => r.state === 'boarding' && r.fig.root.position.z > -1.62);
      if (name === 'portrait') {
        advance(23, () => r.state === 'seated');
        advance(Math.max(.74, at - t.frame.time));
      }
      if (name === 'neighbor') {
        waypoint.input.lookX = -1.31 - d.foot.yaw;
        waypoint.input.lookY = .26 + (d.foot.pitch ?? .029);
        advance(.16);
      }
      if (name === 'leave') {
        t.frame = null;
        advance(230, () => r.state === 'leaving' && r.fig.root.position.x > .44);
      }
      if (name === 'out') advance(8, () => r.state === 'leaving' && r.fig.root.position.x > 1.24);
      const lens = {
        curb: [[1.48, 1.41, -3.72], [2.79, 1.09, -5.38], 59],
        door: [[.035, 1.69, -3.56], [1.59, 1.23, -4.47], 62],
        step: [[2.46, 1.11, -6.51], [1.26, 1.21, -4.49], 54],
        aisle: [[.07, 1.39, .86], [.03, 1.41, -1.63], 52],
        portrait: [[.12, 1.746, -.327], [-.5, 1.563, .291], 62],
        shoes: [[.18, .79, -.46], [-.49, .782, .292], 62],
        leave: [[.072, 1.754, -1.32], [1.604, 1.16, .06], 63],
        out: [[2.62, 1.17, 1.46], [1.28, 1.19, .024], 69],
      }[name];
      const previous = city.finder;
      if (lens) city.finder = {
        pose(camera) {
          camera.position.copy(world(lens[0]));
          camera.lookAt(world(lens[1]));
          camera.fov = lens[2];
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld(true);
        },
      };
      try {
        waypoint.draw();
        const jpeg = renderer.domElement.toDataURL('image/jpeg', .964);
        return { state: r.state, time: t.frame?.time, name: r.role, jpeg: jpeg.slice(jpeg.indexOf(',') + 1) };
      } finally {
        city.finder = previous;
      }
    };
  }, number);
  const album = {
    curb: 'waiting', door: 'boarding', step: 'boarding', aisle: 'boarding', portrait: 'seated',
    shoes: 'seated', neighbor: 'seated', leave: 'leaving', out: 'leaving',
  };
  for (const [key, state] of Object.entries(album)) {
    const result = await page.evaluate(([key, seconds]) => photo(key, seconds), [key, seconds]);
    assert.equal(result.state, state, key + ' is photographed at the right stage');
    const data = Buffer.from(result.jpeg, 'base64');
    assert.ok(data.length > 8192, 'empty picture');
    writeFileSync(directory + '/' + key + '.jpg', data);
    console.log(number, result.name, key, result.state, result.time?.toFixed(2) ?? '');
  }
  await page.evaluate(() => currentTrip.album.dispose());
}, { viewport: { width, height } });
