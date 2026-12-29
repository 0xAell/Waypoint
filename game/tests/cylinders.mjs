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
  const { Driveline } = await load('manhattan/driveline');
  const m = new Driveline();
  m.range = 'D';
  let dt = 1 / 60;
  function press(pedal, speed = 12) {
    const u = m.effort(dt, speed, 12500, 0.15, 0, pedal, false);
    m.update(dt, speed, 0, pedal, false);
    return u;
  }
  const first = press(1);
  assert(first.braking < 0 && first.braking > -3, 'A treadle cannot supply instant line pressure');
  assert(m.frontChamber > m.backChamber && m.backChamber > 0 && m.cylinder < 33);
  const flash = m.cylinder;
  for (let i = 0; i < 28; i++) press(1);
  const held = press(1);
  assert(m.cylinder > 83 && Math.abs(held.forwardBalance - 0.58) < 0.005);
  const before = m.psi,
    back = m.rearPsi;
  for (let i = 0; i < 89; i++) press(1);
  assert.equal(m.psi, before);
  assert.equal(m.rearPsi, back);
  const letgo = press(0);
  assert(letgo.braking < -0.8 && letgo.braking > held.braking, 'Disc pressure does not vanish at release');
  for (let i = 0; i < 25; i++) press(0);
  assert(m.cylinder < 0.55);
  m.rearPsi = 62;
  m.engine = false;
  for (let i = 0; i < 39; i++) press(1);
  const weak = press(1);
  assert(m.frontChamber > 80 && m.backChamber < 60 && weak.forwardBalance > held.forwardBalance + 0.07);
  assert(weak.braking > held.braking && weak.braking < held.braking * 0.68);
  assert(!m.spring);
  console.log('Dual treadle', { first, flash, held, letgo, weak });
  for (let i = 0; i < 45; i++) m.update(dt, 0, 0, 0.2, false);
  assert(Math.abs(m.cylinder - 17) < 0.5, 'Secured coach must support the same brake check');
} finally {
  await server.close();
}
