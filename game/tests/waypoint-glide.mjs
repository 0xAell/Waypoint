import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import * as T from 'three';

const app = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const load = path => app.ssrLoadModule('/src/' + path + '.ts');

test('Both skaters use the whole sheet without cutting a corner or changing speed at the splice', async () => {
  const { oval, sweep } = await load('album/worlds/winter/sweep');
  const state = {},
    delta = sweep / 8192;
  let prior = { ...oval(0, state) },
    turn = 0,
    wide = 0,
    deep = 0;
  for (let i = 1; i <= 16384; i++) {
    const now = oval(i * delta, state);
    assert(Math.hypot(now.x - prior.x, now.z - prior.z) / delta > 0.9998);
    assert(Math.hypot(now.x - prior.x, now.z - prior.z) / delta < 1.0002);
    const step = Math.atan2(Math.sin(now.yaw - prior.yaw), Math.cos(now.yaw - prior.yaw));
    assert(step >= -1e-8 && step < delta * 0.31);
    turn += step;
    assert(Math.abs(now.curve - prior.curve) < delta * 0.26);
    wide = Math.max(wide, Math.abs(now.x));
    deep = Math.max(deep, Math.abs(now.z));
    Object.assign(prior, now);
  }
  assert(Math.abs(turn - Math.PI * 4) < 1e-5);
  assert(wide >= 8 && wide <= 8.67 && deep > 3.34 && deep < 3.83);
});

test('A glide always carries weight on steel and alternates feet on the same continuous pair of arcs', async () => {
  const { motion, frame } = await load('album/worlds/winter/sweep');
  const out = frame();
  const dt = 1 / 120;
  for (const side of [-1, 1]) {
    const highest = [0, 0];
    let last,
      fastest = 0,
      strain = 0,
      lean = 0;
    for (let i = 0; i < 7200; i++) {
      const g = motion(dt * i, side, out);
      const height = g.feet.map(ankle => ankle.lift);
      assert(Math.min(...height) === 0);
      const a = g.feet[0],
        b = g.feet[1];
      assert(Math.hypot(a.x - b.x, a.z - b.z) > 0.169);
      for (const [j, foot] of g.feet.entries()) {
        highest[j] = Math.max(highest[j], foot.lift);
        strain = Math.max(strain, Math.hypot(foot.x - (2 * j - 1) * 0.096, foot.z, foot.lift + 0.147 - g.hip));
      }
      lean = Math.max(lean, g.bank);
      if (last) {
        fastest = Math.max(fastest, Math.hypot(last.x - g.x, last.z - g.z) / dt);
        assert(Math.abs(last.y - g.hip) < 0.0031, 'No knee pop');
      }
      last = { x: g.x, z: g.z, y: g.hip };
    }
    assert(highest.every(y => y > 0.085 && y < 0.19));
    assert(
      fastest < 5.2 && lean > 0.21 && lean < 0.52 && strain < 0.756,
      JSON.stringify({ fastest, lean, strain }),
    );
  }
});

test('The articulated pair share a hand, their irons touch the surface, and the reflected shadows follow their skates', async () => {
  const { skater } = await load('album/worlds/winter/dress');
  const { Partners } = await load('album/worlds/winter/partners');
  const { steel } = await load('album/worlds/winter/sweep');
  const feet = Array.from({ length: 4 }, () => new T.Vector3());
  const pair = new Partners(skater(-1), skater(1), feet);
  const partners = [pair.inner, pair.outer];
  const palms = [new T.Vector3(), new T.Vector3()];
  const p = new T.Vector3(),
    s = new T.Vector3();
  let worst = 0,
    nearest = 100,
    low = 0,
    high = 0,
    reach = 0;
  try {
    for (let step = 0; step < 60 * 36; step++) {
      pair.pose(step / 60, false);
      for (const [i, f] of partners.entries()) {
        f.root.updateMatrixWorld(true);
        const hand = f.sleeves[1 - i].wrist;
        palms[i].set(0, -0.079, 0).applyMatrix4(hand.matrixWorld);
        let down = 100;
        for (const [j, { shoe }] of f.legs.entries()) {
          p.set(0, -steel, -0.029).applyMatrix4(shoe.matrixWorld);
          const shadow = feet[2 * i + j];
          assert(
            Math.hypot(p.x - shadow.x, p.z + shadow.y, p.y - shadow.z) < 0.0001,
            'A shadow follows the actual steel',
          );
          reach = Math.max(reach, Math.abs(p.x) / 9.82, Math.abs(p.z) / 5.46);
          for (const z of [-0.159, 0.086]) {
            s.set(0, -steel, z).applyMatrix4(shoe.matrixWorld);
            down = Math.min(down, s.y);
            high = Math.max(high, s.y);
          }
        }
        low = Math.max(low, Math.abs(down));
      }
      worst = Math.max(worst, palms[0].distanceTo(palms[1]));
      nearest = Math.min(nearest, palms[0].distanceTo(palms[1]));
    }
    assert(low < 0.0001 && high > 0.1 && high < 0.207 && reach < 1, JSON.stringify({ low, high, reach }));
    assert(nearest > 0.019 && worst < 0.056, 'A joined pair: ' + JSON.stringify({ nearest, worst }));
  } finally {
    partners.forEach(f => f.dispose());
  }
});

test('There is one pair by the Night Office, with a reduced-motion pose, distance culling and clean retirement', async () => {
  const { World } = await load('album/worlds/world');
  const { calendarRoad } = await load('album/worlds/songs/calendar-road');
  const { ground } = await load('album/worlds/ground');
  const { origin, surfaceY } = await load('album/worlds/winter/veranda');
  const w = new World(calendarRoad, 0);
  let retired = 0;
  try {
    ground(w);
    for (const _ of calendarRoad.build(w)) void _;
    const floor = w.site.root.getObjectByName('December pair');
    assert(floor && floor.children.length === 2);
    const meshes = [];
    floor.traverse(o => {
      if (o.isSkinnedMesh) meshes.push(o);
    });
    assert.equal(meshes.length, 2);
    for (const m of meshes) {
      assert(m.layers.isEnabled(27));
      const g = m.geometry;
      const full = g.drawRange.count;
      m.onBeforeShadow();
      assert(g.drawRange.count < full * 0.47, 'Avoid threading every eyelid in the shadow pass');
      m.onAfterShadow();
      assert.equal(g.drawRange.count, full);
      assert.equal(full, g.userData.fullCount);
      m.geometry.addEventListener('dispose', () => retired++);
    }
    const root = floor.children[0];
    const position = (time, reduce = false) => {
      w.t = time;
      w.reduced = reduce;
      for (const f of w.site.move) f();
      floor.updateMatrixWorld(true);
      return root.getWorldPosition(new T.Vector3());
    };
    w.site.focus.set(origin.x, surfaceY, origin.z);
    const a = position(0);
    assert(floor.visible && Math.abs(a.y - surfaceY) < 1e-5);
    const listener = { x: origin.x + 6.74, z: origin.z, yaw: Math.PI / 2 };
    const left = w.outing.skates(listener);
    assert(left && left.pan < -0.04);
    assert(a.distanceTo(position(1)) > 2);
    const right = w.outing.skates(listener);
    assert(right.pan > 0.37 && right.amount > 0 && right.amount < 1);
    const reverse = w.outing.skates({ ...listener, yaw: -Math.PI / 2 });
    assert(reverse.pan < -0.37);
    assert(reverse.amount < right.amount);
    assert(!w.outing.skates({ ...listener, x: origin.x + 24 }));
    assert(a.distanceTo(position(17, true)) < 1e-6);
    assert(!w.outing.skates(listener), 'A still scene is silent');
    w.site.focus.z += 146;
    position(2);
    assert(!floor.visible);
  } finally {
    w.site.dispose();
  }
  assert.equal(retired, 2);
});

test('Only an iron that is touching the ice can draw a fresh cut. A seek leaves no chord across the sheet', async () => {
  const { Pencil } = await load('album/worlds/winter/cuts');
  const feet = Array.from({ length: 4 }, (_, i) => new T.Vector3(0, i, i * 0.039));
  const marks = new Pencil();
  const step = (t, x) => {
    for (const blade of feet) blade.x = x;
    marks.take(feet, t);
  };
  step(0, -2);
  assert.equal(marks.ink.geometry.drawRange.count, 0);
  step(0.05, -1.81);
  assert.equal(marks.ink.geometry.drawRange.count, 6, 'Exactly one strip segment');
  step(0.1, -1.63);
  assert.equal(marks.ink.geometry.drawRange.count, 12);
  const p = marks.ink.geometry.getAttribute('position');
  assert(Math.abs(p.getX(0) + 2) < 0.03 && Math.abs(p.getX(6) + 1.63) < 0.03);
  assert(Math.abs(p.getZ(0)) < 0.03 && Math.abs(p.getZ(7)) < 0.03);
  step(0.8, 1.8);
  assert.equal(marks.ink.geometry.drawRange.count, 0);
  step(0.85, 2);
  assert.equal(marks.ink.geometry.drawRange.count, 6);
  step(0.75, -4);
  assert.equal(marks.ink.geometry.drawRange.count, 0);
  for (let i = 1; i <= 840; i++) {
    step(0.75 + i * 0.04, -4 + 0.139 * i);
  }
  assert.ok(p.count < 3500 && marks.ink.geometry.drawRange.count <= p.count * 1.5);
  const out = Array.from(p.array);
  assert(Math.min(...out.filter((_, i) => !(i % 3))) > 10);
  marks.take(feet, 0);
  assert(!marks.ink.visible);
  marks.ink.geometry.dispose();
  marks.ink.material.dispose();
});
