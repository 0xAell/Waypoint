import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { createServer } from 'vite';

// Test the movement between gestures. An attractive pose on either side
// of a cue can still hide an elbow flipping around the shoulder axis.
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
const orientation = new Quaternion(), point = new Vector3();
const roles = process.argv[2]?.split(',').map(Number);
const rate = 60, dt = 1 / rate;
const issues = [], maxima = {};
let ticks = 0;
try {
  const { cast, traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  for (const [n, part] of cast) {
    if (roles && !roles.includes(n)) continue;
    const actor = traveler(part), { fig, acting } = actor;
    const end = part.score.at(-1)[0] + 4;
    const records = {};
    const markers = fig.sleeves.map(() => ({
      upper: new Quaternion(), elbow: new Vector3(), wrist: new Vector3(), palm: new Quaternion(),
    }));
    for (const side of [-1, 1]) {
      const seat = { x: .503 * side, y: deck, z: bench[4], taken: true };
      const window = { ...seat, x: .944 * side, taken: false, visitor: true };
      const d = { model: { seats: [seat, window, { ...seat, z: bench[3] }] } };
      const rider = { seat, fig, state: 'seated' };
      fig.root.position.set(seat.x, seat.y, seat.z);
      fig.onboard = fig.focus = true;
      fig.seatPose = new SeatPose();
      fig.sit = fig.sitTarget = 1;
      fig.seatSide = side;
      let time = 0;
      function measure(key, value) {
        if (!Number.isFinite(value)) throw new Error(part.name + ' lost ' + key + ' at ' + time);
        if (!records[key] || value > records[key].value) records[key] = { n, time, side, value };
      }
      for (let k = -rate * 2; k <= end * rate; k++) {
        time = Math.max(0, k * dt);
        acting.prepare(d, rider, time, .57, dt, false);
        fig.seatPose.follow(fig, seat, dt, 0);
        fig.update(dt, time);
        if (k < 0) continue;
        for (let a = 0; a < 2; a++) {
          // Measure both limbs in the torso frame so the bus, the seat
          // and the turn of the shoulders do not count as arm speed.
          const { upper, elbow, wrist } = fig.sleeves[a], m = markers[a];
          point.copy(elbow.position).applyQuaternion(upper.quaternion).add(upper.position);
          if (k > 0) {
            measure('elbow', m.elbow.distanceTo(point) * rate);
            measure('shoulder', m.upper.angleTo(upper.quaternion) * rate);
          }
          m.elbow.copy(point);
          m.upper.copy(upper.quaternion);
          orientation.copy(upper.quaternion).multiply(elbow.quaternion);
          point.copy(wrist.position).applyQuaternion(orientation).add(m.elbow);
          orientation.multiply(wrist.quaternion);
          if (k > 0) {
            measure('hand', m.wrist.distanceTo(point) * rate);
            measure('palm', m.palm.angleTo(orientation) * rate);
          }
          m.wrist.copy(point);
          m.palm.copy(orientation);
          const cos = -point.set(0, -1, 0).applyQuaternion(wrist.quaternion).y;
          measure('wrist', Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI);
        }
        ticks++;
      }
    }
    // Linear speeds in metres per second, rotation in radians per second
    // and wrist flexion in degrees. Keep even the longest reaches gentle.
    // Rui lifts a hand from a sleeping cat more slowly than a passenger
    // lowering a pair of field glasses or reaching for a headset.
    const speed = n === 18 ? .67 : 1.5;
    for (const [key, limit] of Object.entries({ elbow: 1.75, hand: speed, shoulder: 8, palm: 8, wrist: 74.1 })) {
      const r = records[key];
      if (!maxima[key] || r.value > maxima[key].value) maxima[key] = r;
      if (!(r.value < limit)) issues.push({ key, ...r });
    }
    actor.light.dispose();
    fig.dispose();
  }
  console.log(ticks, 'seated motion samples', maxima);
  assert.ok(ticks > 0);
  assert.deepEqual(issues, []);
} finally {
  await server.close();
}
