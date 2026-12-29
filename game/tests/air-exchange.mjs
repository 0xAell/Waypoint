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
  const { CabAir, capacity, validAir } = await load('manhattan/air');
  assert(Math.abs(capacity(0) - 4.85) < 0.08 && Math.abs(capacity(20) - 17.3) < 0.15);
  const specimen = { mode: 4, wiper: 2, film: 0.02, pane: 21, moisture: 9.22 };
  assert(validAir(specimen));
  for (const bad of [
    { mode: null },
    { mode: 5 },
    { film: 1.01 },
    { pane: Infinity },
    { moisture: NaN },
    { moisture: -1 },
    { wiper: 0.5 },
  ]) {
    assert(!validAir({ ...specimen, ...bad }));
  }
  const winter = new CabAir(-3, 13),
    rain = new CabAir(9, 20),
    warm = new CabAir(15, 20);
  const off = 3,
    defrost = 4;
  function tick(q, seconds, mode, air, outdoor, people, rain, open = 0, engine = true) {
    let before;
    for (let i = 0; i < seconds * 60; i++) {
      before = q.film;
      q.update(1 / 60, mode, air, outdoor, people, rain, open, engine, 10);
      assert(Math.abs(q.film - before) < 0.016, 'film cannot pop');
      assert(q.film >= 0 && q.film <= 1 && q.wet >= 0 && q.wet <= 1);
    }
    return { film: q.film, humidity: q.wet, demand: q.demand, glass: q.pane, water: q.moisture };
  }
  const soaked = tick(winter, 180, off, 15, -3, 19, 0.8);
  const wet = tick(rain, 165, off, 19, 9, 24, 1);
  const dry = tick(warm, 90, off, 20, 15, 0, 0);
  assert(soaked.film > 0.4 && wet.film > 0.19);
  assert(dry.film < 0.06);
  const stopped = tick(winter, 12, defrost, 15, -3, 12, 1, 0, false);
  assert(stopped.film >= soaked.film - 0.06 && stopped.demand < 0.001);
  const clear = tick(winter, 24, defrost, 16, -3, 15, 0.8);
  assert(clear.film < 0.07 && clear.glass > soaked.glass + 4 && clear.demand > 1);
  const auto = tick(rain, 90, 0, 20, 9, 17, 1);
  assert(auto.film < 0.1 && auto.water < wet.water);
  const before = rain.moisture;
  const open = tick(rain, 12, 3, 20, 9, 17, 1, 1);
  assert(open.water < before);
  const other = new CabAir(15, 18);
  const ta = tick(other, 60, 3, 22, 17, 22, 0.8);
  const first = new CabAir(15, 18);
  for (let i = 0; i < 1200; i++) first.update(0.05, 3, 22, 17, 22, 0.8, 0, true, 10);
  assert(Math.abs(ta.water - first.moisture) < 0.01 && Math.abs(ta.film - first.film) < 0.01);
  console.log(
    'Window, winter off / defrost, rain off / auto',
    [soaked, clear, wet, auto].map((e) => Object.values(e).map((n) => n.toFixed(2))),
  );
} finally {
  await server.close();
}
