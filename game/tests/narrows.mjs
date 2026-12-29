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
  const { Recorder, readTape, validRibbon } = await load('manhattan/recorder');
  const log = new Recorder();
  for (let j = 0; j < 240; j++) log.add(0.5, 6.25, 0.5, 0, j % 3, j === 173 ? 15 : 25);
  const compressed = log.take();
  const tape = readTape(compressed);
  assert.equal(tape[86]?.limit, 15);
  assert.equal(tape[86]?.driver, 6);
  assert.equal(tape.filter((row) => row.limit === 15).length, 1);
  assert(!validRibbon({ ...compressed, tape: 'AAAI'.repeat(120) }));
  const { services, alignment, MPH } = await load('manhattan/line');
  const { patterned, choices } = await load('manhattan/patterns');
  const { lights, preview } = await load('manhattan/schedule');
  const { Platoon } = await load('manhattan/flow');
  const { ticket, isChoice } = await load('voyage/events');
  const { Colliders } = await load('world/colliders');
  const { siteFor, installWorks } = await load('manhattan/works');
  assert(isChoice('works'));
  assert.equal(ticket('works', 5, 11).kind, null);
  const col = new Colliders(),
    edge = { x: -20, z: 20, hx: 1.25, hz: 15, yaw: 0 };
  col.add(edge);
  assert(col.overlaps(edge, 0));
  col.remove(edge);
  col.remove(edge);
  assert(!col.overlaps(edge, 0));
  assert.equal(col.all.length, 0);
  let sites = 0,
    traffic = 0;
  for (const base of services)
    for (const mode of choices) {
      const line = patterned(base, mode),
        r = alignment(line),
        plan = lights(line, r);
      assert(!siteFor(r));
      const visited = new Set(),
        ways = new Set();
      for (let seed = 1; seed <= 75; seed++) {
        const site = installWorks(r, plan, seed);
        assert.equal(siteFor(r), site);
        if (visited.has(site.mid)) continue;
        visited.add(site.mid);
        ways.add(Math.sign(r.at(site.mid).tz));
        sites++;
        assert(r.stops.every((s) => Math.abs(r.delta(site.mid, s)) >= 106));
        assert.equal(site.shift(site.mid, 2.29), 2.29);
        assert.equal(site.limit(site.mid + 1) * MPH < 15, true);
        assert.equal(site.shift(site.mid - 75, 2.29), 0);
        assert.equal(site.shift(site.mid + 75, 2.29), 0);
        for (let x = -80; x <= 80; x += 0.5) {
          const s = site.mid + x;
          assert(Math.abs(r.at(s).curve) < 0.001);
          const a = 2.25 + site.shift(s, 2.29),
            b = 5.53 + site.shift(s, 2),
            c = 8.91 + site.shift(s, 1.2);
          if (Math.abs(x) < 22) assert(a >= 4.53);
          assert(b - a > 2.92 && c - b > 2.55 && c < r.at(s).hw * 2 - 3.67);
          assert(
            Math.abs(site.slope(s, 2.29) - (site.shift(s + 0.005, 2.29) - site.shift(s - 0.005, 2.29)) / 0.01) < 0.0001,
          );
          if (Math.abs(x) < 74) assert(preview(r, s) * MPH < 15);
        }
        if (visited.size < 3)
          for (const [inset, offset] of [
            [5.53, 2],
            [8.91, 1.2],
          ]) {
            const cars = new Platoon(r, plan, seed, inset);
            const car = cars.cars[0];
            cars.cars.length = 1;
            for (let q = -78; q <= 78; q++) {
              car.s = site.mid + q;
              cars.step(0, 0, 0, 90, 0);
              const a = r.at(car.s),
                off = a.hw - inset - site.shift(car.s, offset);
              assert(Math.abs(car.x - a.x + a.tz * off) < 0.0001);
              assert(
                Math.abs(Math.sin(car.yaw) - Math.sign(a.tz) * -1 * Math.sin(Math.atan(site.slope(car.s, offset)))) <
                  0.001,
              );
              traffic++;
            }
          }
        site.release();
        assert(!siteFor(r));
      }
      assert.equal(ways.size, 2, base.code + ' ' + mode);
    }
  console.log({ sites, traffic });
} finally {
  await server.close();
}
