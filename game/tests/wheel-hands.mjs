// A centre marker can be exactly on the rim while the hand itself floats.
// Measure the actual moving surface on the correct side of each spoke.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { DrivingHand } = await server.ssrLoadModule('/src/bus/drivingHand.ts');
  for (const side of [-1, 1]) {
    const hand = new DrivingHand(side);
    const mesh = hand.root.children[0],
      geo = mesh.geometry;
    const { position: p, normal: n } = geo.attributes;
    const rest = p.array.slice();
    const radial = (i) => Math.hypot(side * 0.23 + p.getX(i), p.getY(i)) - 0.23;
    const distance = (i) => Math.hypot(radial(i), p.getZ(i)) - 0.018;
    const ranges = hand.pieces;
    const contacts = [];
    for (const [name, start, end] of ranges) {
      let min = 1,
        outer = -1,
        inner = 1;
      for (let i = start; i < end; i++) {
        assert(Number.isFinite(n.getX(i) + n.getY(i) + n.getZ(i)));
        min = Math.min(distance(i), min);
        outer = Math.max(p.getZ(i), outer);
        inner = Math.min(p.getZ(i), inner);
      }
      if (name === 'thumb') {
        assert(inner > 0.007 && outer > 0.06, 'Thumb on driver side');
      } else if (name !== 'palm') {
        assert(inner < -0.025 && outer > 0.014, 'Fingers enclose the far side of the rim');
      }
      contacts.push([name, Math.round(min * 10000) / 10]);
    }
    console.log('Surface clearances at rest (mm)', side, contacts);
    assert.equal(contacts.length, 6);
    assert(
      contacts.every(([, v]) => v >= -0.5 && v < 2.25),
      'No floating fingers or deep cuts',
    );
    let motion = 0;
    for (const f of [0.1, 0.2, 0.4, 0.6, 0.8, 1]) {
      hand.pose(f, 0);
      for (let i = 0; i < p.count; i++) motion = Math.max(motion, Math.abs(p.getX(i) - rest[i * 3]));
    }
    assert(motion > 0.032, 'Fingers must unwrap when passing the wheel');
    hand.pose(0, 1);
    const [x, y, z] = hand.press.toArray();
    assert(z < -0.052 && Math.abs(x) < 0.073 && Math.abs(y) < 0.062);
    hand.pose(0, 0);
    assert.deepEqual(p.array, rest);
    assert(p.count < 4000, 'Keep the two new palms inexpensive');
    console.log('Glove', side, 'vertices', p.count, 'unroll', motion, 'pad', [x, y, z]);
  }
  // Sample a horn stroke at twice high-refresh display speed. A peak
  // between frames can miss the rim at 60 Hz and still cut it at 120 Hz.
  const T = await server.ssrLoadModule('three');
  const { Pilot } = await server.ssrLoadModule('/src/bus/driver.ts');
  const { helm } = await server.ssrLoadModule('/src/bus/instruments.ts');
  const { HornStroke } = await server.ssrLoadModule('/src/bus/handwheel.ts');
  const driver = new Pilot(true);
  const hand = driver.arms[1].tip;
  const body = hand.children[0].geometry.attributes.position;
  const hub = new T.Matrix4().makeRotationX(helm.axis).setPosition(0, helm.height, helm.z).invert();
  const proj = new T.Matrix4(),
    v = new T.Vector3(),
    prev = new T.Vector3(),
    tip = new T.Vector3();
  for (const turn of [-0.49, 0, 0.84]) {
    const stroke = new HornStroke(new T.Group());
    const hz = 240,
      dt = 1 / hz;
    driver.update(0, 0, 0, 0, 0, 0);
    driver.hands.grips[1].reset(turn);
    driver.update(0, 0, 0, 0, 0, 0);
    prev.copy(hand.position);
    let worst = 1,
      overlap = 0,
      high = 0,
      contact = 1,
      surface = 1,
      critical,
      speed;
    stroke.tap();
    for (let i = 0; i <= hz * 0.55; i++) {
      stroke.update(dt);
      driver.update(i * dt, dt, 0, 0, 0, 0, stroke);
      hand.updateMatrix();
      proj.multiplyMatrices(hub, hand.matrix);
      const rate = hand.position.distanceTo(prev) * hz;
      if (rate > high) {
        high = rate;
        speed = i;
      }
      prev.copy(hand.position);
      let rim = 1,
        low = 1;
      for (let j = 0; j < body.count; j++) {
        v.fromBufferAttribute(body, j).applyMatrix4(proj);
        const r = Math.hypot(v.x, v.y);
        const clear = Math.hypot(r - helm.radius, v.z) - 0.018;
        if (r < 0.05) surface = Math.min(surface, v.z - stroke.height);
        if (v.z < low) {
          low = v.z;
          tip.copy(v);
        }
        rim = Math.min(rim, clear);
      }
      if (stroke.touch === 1) contact = Math.min(contact, tip.distanceTo(v.set(0, 0, stroke.height)));
      if (rim < worst) {
        worst = rim;
        critical = i;
      }
      if (rim < -0.0015) overlap++;
    }
    console.log('Horn clearance', turn, { worst, critical, overlap, high, speed, surface, contact });
    assert(worst > -0.0015 && !overlap, 'Glove penetrates the rim');
    assert(surface > -0.0005 && contact < 0.0001, 'Index pad riding through the button');
    assert(high < 4, 'Wrist snaps out of the grip');
  }
} finally {
  await server.close();
}
