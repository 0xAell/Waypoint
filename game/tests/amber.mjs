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
  // Sweep the last second around a changing light in a vehicle actually
  // accelerating from (or returning to) a stop. No score threshold changes.
  const { services, alignment, dock, elevation } = await load('manhattan/line');
  const { lights } = await load('manhattan/schedule');
  const { academy, drive } = await load('manhattan/instructor');
  const { Driveline } = await load('manhattan/driveline');
  const { BusPhysics } = await load('bus/physics');
  const { Colliders } = await load('world/colliders');
  const dt = 1 / 60,
    map = alignment(services[0]),
    signals = lights(services[0], map);
  const human = { throttle: 1, steer: 0, brake: 0 };
  let worst = 0,
    reds = 0,
    stuck = 0,
    n = 0,
    hits = 0,
    paused = 0,
    harsh = [],
    rough = 0;
  const approach = (startT, wet, load, range) => {
    const col = new Colliders(),
      b = new BusPhysics(map, { ground: (_x, z) => elevation(z) + 0.16 }, col),
      gear = (b.transit = new Driveline());
    let s = map.stops[0],
      t = startT;
    b.wetness = wet;
    b.ice = wet > 0.8 ? 0.53 : 0;
    b.passengers = load;
    if (range) {
      // Enough room from the start for the coach to reach its cruising speed.
      s = map.wrap(signals[2].s - range - 5.64);
    }
    b.place(s, dock(map, s));
    b.locked = true;
    for (let i = 0; i < 32; i++) b.update(dt, { steer: 0, brake: 1, throttle: 0 });
    b.locked = false;
    let light,
      first,
      entered = false,
      stopped = false,
      peak = 0;
    for (let j = 0; j < 60 * 32; j++) {
      t += dt;
      const adv = academy(map, signals, s, b, map.stops[1], t);
      light ??= adv.signal;
      if (light !== adv.signal) {
        entered = true;
        break;
      }
      const u = drive(b, map, s, map.stops[1], human, adv, true, true);
      if (adv.color === 'amber' && !first) first = [+adv.distance.toFixed(2), +b.v.toFixed(2)];
      u.throttle *= gear.ratio;
      b.update(dt, u);
      gear.update(dt, b.v, b.throttle, b.brake, b.backing);
      const q = map.project(b.x, b.z);
      const ds = map.delta(s, q.s);
      peak = Math.min(peak, b.gLong);
      if (ds >= 0 && ds > adv.distance + 1e-8 && ds < 2 && adv.color === 'red') reds++;
      if (adv.color === 'red' && adv.wait && b.v > 0.15 && adv.distance < 0.39 * b.v + (b.v * b.v) / 7.88 + 1.15)
        hits++;
      if (adv.color === 'green' && adv.distance > 3 && adv.safe < 0.15) paused++;
      if (adv.color === 'red' && b.v < 0.01 && adv.distance < 5) {
        stopped = true;
        break;
      }
      s = q.s;
    }
    if (peak < -3.38) {
      rough++;
      if (harsh.length < 4) harsh.push([+startT.toFixed(3), wet, range, first, +peak.toFixed(2)]);
    }
    if (!stopped && !entered) stuck++;
    worst = Math.min(worst, peak);
    n++;
  };
  for (const wet of [0.08, 0.74, 0.84]) {
    for (const range of [0, 55, 126]) {
      const light = range
        ? signals[2]
        : academy(map, signals, map.stops[0], { v: 0, wetness: wet }, map.stops[1], 0).signal;
      const amber = light.green - light.offset;
      const end = range ? range * 0.106 + 4 : 7.5;
      for (let i = 0; i <= end; i += 0.2) approach(amber - i, wet, n % 3 === 0 ? 22 : 4, range);
    }
  }
  console.log(JSON.stringify({ n, stuck, reds, worst, hits, paused, rough, harsh }));
  assert.equal(stuck + reds + hits + paused + rough, 0);
} finally {
  await server.close();
}
