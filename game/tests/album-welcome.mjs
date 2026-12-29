// Either traveler can reach the paired seats first. A reservation, a
// boarding animation or a person asleep across the aisle isn't a greeting.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const app = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { cast, traveler } = await app.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await app.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await app.ssrLoadModule('/src/bus/saloon.ts');
  const problems = [];
  let total = 0;
  for (const [id, part] of cast) {
    const time = part.score.find(([_, look]) => look !== 'rest')[0] + 0.01;
    for (const side of [-1, 1]) {
      const { fig, acting } = traveler(part);
      const row = side > 0 ? 6 : 4;
      const seat = { x: 0.503 * side, y: deck, z: bench[row], taken: true };
      const window = { ...seat, x: 0.944 * side, taken: false, visitor: true };
      const foot = { x: 0, z: seat.z };
      const duty = { model: { seats: [seat, window, { ...seat, z: bench[row - 1] }] }, foot };
      const r = { seat, fig, state: 'boarding' };
      fig.root.position.set(seat.x, seat.y, seat.z);
      fig.onboard = fig.focus = true;
      fig.seatPose = new SeatPose();
      fig.sit = fig.sitTarget = 1;
      fig.seatSide = side;
      // Player first at the left window, guest first at the right one.
      if (side < 0) foot.x = window.x;
      const welcomes = [];
      let previous = 0;
      for (let k = 0; k < 212; k++) {
        if (k === 12) r.state = 'seated';
        if (k === 48) foot.x = window.x;
        if (k === 118) foot.x = 0;
        if (k === 139) foot.x = window.x;
        acting.prepare(duty, r, time, 0.61, 1 / 30, side > 0);
        if (acting.welcome > previous) {
          if (r.state !== 'seated' || acting.moment.ride <= 0.64 || foot.x !== window.x)
            problems.push([id, side, 'early', k]);
          welcomes.push(k);
        }
        previous = acting.welcome;
      }
      const first = side < 0 ? 22 : 48;
      if (welcomes.length !== 2 || Math.abs(welcomes[0] - first) > 2 || welcomes[1] !== 139)
        problems.push([id, side, 'missed', welcomes]);
      if (id === 98 && side > 0) {
        // At the right window Evelyn leans past the postman's raised
        // wrist to see the letter, then looks up for his answer.
        const lean = part.closeup.lean(52.4, side);
        const leanIn = (by, t) => {
          foot.z = window.z - .108 - by;
          acting.prepare(duty, r, t, .61, 1 / 30, false);
        };
        leanIn(lean, 52.4);
        assert.ok(acting.beside, 'leaning in keeps the same seatmate');
        acting.acknowledge();
        for (let j = 1; j <= 45; j++) leanIn(Math.max(0, lean - j * .16 / 30), 52.4 + j / 30);
        assert.ok(acting.welcome > 2, 'the delayed answer survives the turn back to his face');
        window.visitor = false;
        leanIn(0, 54);
        assert.ok(!acting.beside, 'standing releases the neighbour immediately');
        window.visitor = true;
        leanIn(lean, 54.1);
        assert.ok(!acting.beside, 'a new arrival still waits until we settle at the window');
      }
      total += 2;
    }
  }
  console.log(total, 'greetings tested. Misses', problems.length, problems.slice(0, 3));
  assert.deepEqual(problems, []);
} finally {
  await app.close();
}
