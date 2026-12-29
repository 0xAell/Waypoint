import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Drive the first twelve rosters. Also turn away every special on the
// first night to check the walk from the conversation back to the street.
// Individual nights can be selected with e.g. node tests/carriage-service.mjs 3 6 -1
const requested = process.argv.slice(2).map(Number);
const nights = requested.length ? requested : [...Array.from({ length: 12 }, (_, i) => i + 1), -1];

async function service(night) {
  const { game: g, THREE: T, run, makeAutopilot } = window.waypoint;
  const { usesFront } = await import('/src/passengers/boarding.ts');
  const { BAY } = await import('/src/world/route.ts');
  const { StopProps } = await import('/src/world/props.ts');
  const { cabin } = g.model;
  const poles = g.route.stops.map(s => g.route.offset(s + StopProps.poleAhead, g.route.at(s).hw + BAY + .55));
  const boarded = new Set(), leaving = new Set(), jobs = new Set();
  const points = new WeakMap();
  const nearest = { inside: 10, outside: 10, post: 10 };
  const mm = d => Math.round(d * 1000);
  let frames = 0, open = -1, longest = 0, margin = Infinity, samples = 0;
  function fail(reason) {
    throw Error('Night ' + night + ', leg ' + g.leg + ', frame ' + frames + ' — ' + reason);
  }
  function tick() {
    frames++;
    if (open < 0 && g.phase === 'open') {
      open = frames;
      if (g.leg) margin = Math.min(margin, g.sched[g.leg] + 10 - g.shift);
    }
    if (open >= 0 && (g.phase !== 'open' || g.mode === 'report')) {
      longest = Math.max(longest, (frames - open) / 60);
      open = -1;
    }
    if (g.mode === 'report') return true;
    if (!g.riders.some(r => r.state === 'walking' || r.state === 'boarding' || r.state === 'leaving')) return false;
    cabin.updateWorldMatrix(true, false);
    samples++;
    let front = false;
    for (const r of g.riders) {
      const root = r.fig.root;
      const aboard = root.parent === cabin;
      if (root.quaternion.x ** 2 + root.quaternion.z ** 2 > 1e-10) fail('Tilted rider ' + r.role);
      if (r.state === 'boarding') {
        boarded.add(r);
        if (!r.def) jobs.add(r.role);
      }
      if (r.state === 'leaving') {
        leaving.add(r);
        if (usesFront(r.seat)) front = true;
      }
      if (!points.has(r)) points.set(r, new T.Vector3());
      const p = points.get(r).copy(root.position);
      if (aboard) p.applyMatrix4(cabin.matrixWorld);
      if (aboard && root.position.x < 1.18) continue;
      for (const q of poles) {
        const d = Math.hypot(p.x - q.x, p.z - q.z);
        nearest.post = Math.min(nearest.post, d);
        if (d < .41) fail(r.role + ' within ' + mm(d) + ' mm of the signpost centre');
      }
    }
    if (front && g.boarding) fail('Front exit blocked by an arrival');
    for (let i = 0; i < g.riders.length; i++) for (let j = 0; j < i; j++) {
      const a = g.riders[i], b = g.riders[j];
      if (a.state === 'seated' && b.state === 'seated') continue;
      const p = points.get(a), q = points.get(b);
      if (Math.abs(p.x - q.x) > 1 || Math.abs(p.z - q.z) > 1) continue;
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      const side = a.fig.root.parent === cabin && b.fig.root.parent === cabin ? 'inside' : 'outside';
      nearest[side] = Math.min(nearest[side], d);
      // On the pavement a walker can take a full stride. Check the
      // entire walk, including the last few steps beyond the shelter.
      if (d < (side === 'inside' ? .376 : .56)) {
        const who = r => r.role + ' ' + r.state + ' ' + r.fig.root.position.toArray().map(mm).join(',');
        fail(who(a) + ' and ' + who(b) + ' only ' + mm(d) + ' mm apart ' + side);
      }
    }
    return false;
  }
  g.start(Math.abs(night));
  g.autopilot = makeAutopilot({ accept: night > 0 });
  try {
    run(900, tick);
    if (g.mode !== 'report' || g.served !== 11 || g.onTime !== 11 || g.log.length !== 10 ||
        g.berths !== 11 || margin < 0 || samples < 1000 || boarded.size < 10 ||
        boarded.size !== leaving.size || g.model.seats.some(s => s.taken) ||
        g.money !== g.fares + g.tips + g.coinsGot + g.bonus + g.precision - g.fines)
      fail('Incomplete shift ' + JSON.stringify({ stops: g.served, onTime: g.onTime, margin, berths: g.berths,
        boarded: boarded.size, leaving: leaving.size, samples }));
    return { night, riders: boarded.size, jobs: [...jobs], samples, longest: +longest.toFixed(2),
      spare: +margin.toFixed(2), inside: mm(nearest.inside), outside: mm(nearest.outside), post: mm(nearest.post) };
  } finally { g.autopilot = null; }
}

const server = await createServer({
  logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true, args: [
    '--mute-audio', '--disable-speech-api',
    ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
  ] });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const errors = [], commuters = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  await page.addInitScript(quietPage);
  await page.addInitScript(() => localStorage.setItem('waypoint-profile-v1', JSON.stringify({
    settings: { muted: true, radio: false, announce: false, voices: false },
  })));
  await page.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());
  await page.goto(url + '?manual', { timeout: 90000 });
  await page.waitForFunction(() => !!window.waypoint, undefined, { timeout: 90000 });
  await page.evaluate(() => {
    if (window.speechSynthesis) throw Error('Speech available');
    waypoint.manual(true);
  });
  console.log('Night · riders · frames in motion · longest stop s · minimum spare s · inside / outside / post mm');
  for (const number of nights) {
    const { jobs, ...result } = await page.evaluate(service, number);
    jobs.forEach(job => commuters.add(job));
    console.log(Object.values(result).join(' · '));
  }
  if (!requested.length) assert.equal(commuters.size, 12);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
