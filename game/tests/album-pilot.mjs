import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';
import { skinProbe } from './album-traveler-depth.mjs';

const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
try {
  const { traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { pilot } = await server.ssrLoadModule('/src/album/travelers/pilot.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  const { fig, acting, light } = traveler(pilot);
  const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
  const { bones } = mesh.skeleton, { skinIndex, skinWeight } = mesh.geometry.attributes;
  const e = fig.extras, local = new Matrix4(), p = new Vector3();
  const { affected, tip } = skinProbe(mesh, p);
  const wings = [e.paperL, e.paperR].map(affected);
  const ship = affected(e.submarine);
  const stars = Array.from({ length: 12 }, (_, j) => e['port' + j]);
  assert.equal(new Set(stars).size, 12);
  for (const star of stars) assert.ok(affected(star).length > 16, 'each port carries its own printed star');
  const fingers = fig.sleeves.map(a => [a.thumb, a.index].map(joint =>
    affected(a.wrist).filter(i => bones[skinIndex.getY(i)] === joint && skinWeight.getY(i) > .5)));
  const cuffs = fig.sleeves.map(a => affected(a.elbow).filter(i => mesh.geometry.attributes.position.getY(i) < -.145));

  // Test both pads against the moving sheet. A correct distance from
  // the infinite plane alone would also allow a grip out in empty air.
  let pressure = 0, speed = 0, bend = 0, contacts = 0;
  function pinch(t) {
    for (let k = 0; k < 2; ++k) {
      const d = fig.sleeves[k].side;
      local.copy((k ? e.paperR : e.paperL).matrixWorld).invert();
      const pads = fingers[k].map((vertices, j) => {
        let nearest = Infinity;
        for (const i of vertices) {
          const { x, y, z } = tip(i).applyMatrix4(local);
          if (d * x < 0 || d * x * .186 > z * .111 || z > .171 + d * x * .015 / .111) continue;
          nearest = Math.min(nearest, (j ? -y : y) - .00042);
        }
        pressure = Math.max(pressure, Math.abs(nearest));
        contacts++;
        assert.ok(Math.abs(nearest) < .0004, `hand ${d}, pad ${j} at ${t}s has ${nearest * 1000} mm gap`);
        return nearest;
      });
      assert.ok(pads[0] + pads[1] > -.00042, 'thumb and forefinger keep the paper between them');
      for (const i of cuffs[k]) {
        const { x, y, z } = tip(i).applyMatrix4(local);
        assert.ok(y < -.00042 || d * x < 0 || d * x * .186 > z * .111 || z > .171 + d * x * .015 / .111,
          `the trailing corner catches on cuff ${d} at ${t}s`);
      }
    }
  }

  for (const [side, row, reduced] of [[-1, 4, false], [1, 2, false], [-1, 9, false], [1, 9, true]]) {
    const seat = { x: .503 * side, y: deck, z: bench[row], taken: true };
    const window = { ...seat, x: .944 * side, taken: false, visitor: true };
    const d = { model: { seats: [seat, window, { ...seat, z: bench[row - 1] }] } };
    const rider = { seat, fig, state: 'seated' };
    fig.root.position.set(seat.x, seat.y, seat.z);
    fig.onboard = fig.focus = true;
    fig.seatPose = new SeatPose();
    fig.sit = fig.sitTarget = 1;
    fig.seatSide = side;
    fig.reduced = reduced;
    const dt = 1 / 30;
    function step(t) {
      acting.prepare(d, rider, t, .57, dt, reduced);
      fig.seatPose.follow(fig, seat, dt, 0);
      fig.update(dt, t);
      fig.root.updateMatrixWorld(true);
    }
    function seek(t) {
      for (let i = 0; i < 90; ++i) step(t);
      pinch(t);
      local.copy(e.item.matrixWorld).invert();
      const span = wings.reduce((sum, panel) =>
        sum + Math.max(...panel.map(i => Math.abs(tip(i).applyMatrix4(local).x))), 0);
      const deck = Math.max(...ship.map(i => tip(i).applyMatrix4(local).y));
      const lights = stars.filter(s => s.scale.x > .5).length;
      return { span, deck, lights };
    }

    const high = seek(94.5), low = seek(30.9), second = seek(112.8);
    assert.ok(high.deck > .009 && low.deck < 0 && second.deck < 0, 'submarine clears the keel and stows before flight');
    assert.equal(high.lights, 12);
    assert.equal(low.lights, 0);
    assert.equal(seek(91.8).lights, 6);
    assert.equal(seek(88.3).lights, 0);
    assert.ok(seek(35).span > low.span + .048 && second.span > seek(107.8).span + .048,
      'the paper opens on both climbs');
    assert.ok(Math.abs(seek(94.5).span - high.span) < 1e-6, 'same fold after a backwards seek');

    // Keep the real seat and reach solver running across changes of look.
    const last = fig.sleeves.map(() => new Vector3());
    for (let k = -90; k <= 166.394 * 30; ++k) {
      const t = Math.max(0, k * dt);
      step(t);
      if (k < 0) continue;
      local.copy(fig.torso.matrixWorld).invert();
      for (let j = 0; j < 2; ++j) {
        const { wrist } = fig.sleeves[j];
        p.setFromMatrixPosition(wrist.matrixWorld).applyMatrix4(local);
        if (k > 0) speed = Math.max(speed, p.distanceTo(last[j]) / dt);
        last[j].copy(p);
        bend = Math.max(bend, Math.acos(-p.set(0, -1, 0).applyQuaternion(wrist.quaternion).y) * 180 / Math.PI);
      }
      if (k % 23 === 0) pinch(t);
    }
  }
  assert.ok(speed < .75 && bend < 74.1, `peak wrist speed ${speed} m/s, bend ${bend} degrees`);
  console.log(pilot.name, contacts, 'pad contacts, maximum offset', (pressure * 1000).toFixed(2),
    'mm, wrist speed', speed.toFixed(3), 'm/s, bend', bend.toFixed(1), 'degrees');
  light.dispose();
  fig.dispose();
} finally {
  await server.close();
}
