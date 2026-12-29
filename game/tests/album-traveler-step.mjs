import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';

// As in company-step, omit the canvas shadow texture in this CPU test.
// Keep the real floor, sill, grade, plate, joints and skinned garments.
const shadow = { name: 'shadow', enforce: 'pre', load(id) {
  if (id.endsWith('/src/world/props.ts')) return 'export const softSprite=null';
} };
const server = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null }, plugins: [shadow],
});
try {
  const { cast, traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { Footsteps } = await server.ssrLoadModule('/src/bus/stepwell.ts');
  const worst = {}, dt = 1 / 60, probe = new Vector3(), relative = new Matrix4(), fwd = new Vector3();
  const duty = { model: { seats: [] } };
  let crossings = 0, samples = 0;
  for (const [number, part] of cast) {
    const actor = traveler(part), f = actor.fig;
    const foot = new Footsteps(f), cabin = new Group();
    const mesh = f.root.getObjectByProperty('isSkinnedMesh', true);
    const { skinIndex, position } = mesh.geometry.attributes;
    const { bones } = mesh.skeleton;
    const soles = [];
    f.root.updateMatrixWorld(true);
    for (const { shoe } of f.legs) {
      const index = bones.indexOf(shoe);
      for (let i = 0; i < skinIndex.count; i++) {
        if (skinIndex.getX(i) !== index) continue;
        const local = shoe.worldToLocal(mesh.getVertexPosition(i, probe).applyMatrix4(mesh.matrixWorld));
        if (local.y < -.08) soles.push(i);
      }
    }
    assert.ok(soles.length >= 72, 'the rendered soles must be present on both boots');
    const hem = [], lap = bones.indexOf(f.extras.lap);
    if (f.extras.lap) for (let i = 0; i < skinIndex.count; i++)
      if (skinIndex.getX(i) === lap && position.getY(i) < -.469) hem.push(i);
    cabin.add(f.root);
    const p = f.root.position;
    const r = { fig: f, state: 'boarding' };
    for (const entering of [true, false]) {
      for (const height of [.17, .261, .169]) {
        const plate = height === .169;
        cabin.userData.ramp = Number(plate);
        foot.cross(cabin, -4.45, entering, height);
        f.onboard = true;
        f.seatPose = new SeatPose();
        f.root.rotation.y = (entering ? 1 : -1) * Math.PI / 2;
        r.state = entering ? 'boarding' : 'leaving';
        const speed = f.pace = plate ? 1.36 : 2.04;
        let unsupported = 0;
        const prior = [];
        for (let j = 0; j <= 2.34 / (speed * dt); j++) {
          p.x = entering ? 2.73 - j * dt * speed : .39 + j * dt * speed;
          p.z = -4.45;
          f.doorway = p.x > .49;
          actor.acting.prepare(duty, r, 7, .2, dt, false);
          foot.plant();
          f.seatPose.follow(f, null, dt);
          f.update(dt, j * dt);
          actor.acting.onStep(f, plate);
          f.root.updateMatrixWorld(true);
          function record(metric, value) {
            if (!worst[metric] || worst[metric].value < value)
              worst[metric] = { value: +value.toFixed(4), number, entering, height, x: +p.x.toFixed(3) };
          }
          if (j < 7) continue;
          relative.copy(f.root.matrixWorld).invert();
          let minimum = Infinity;
          // Sample both rendered welts. At least one heel or toe needs
          // support throughout a normal walking step.
          for (const i of soles) {
            const q = mesh.getVertexPosition(i, probe).applyMatrix4(mesh.matrixWorld).applyMatrix4(relative);
            minimum = Math.min(minimum, (q.y - (f.footing?.rise(q.x, q.z) ?? 0)) * f.scale);
          }
          if (plate) for (const [i, leg] of f.legs.entries()) {
            const angle = leg.shin.rotation.x;
            if (prior[i] !== undefined) record('knee', Math.abs(angle - prior[i]) / dt);
            prior[i] = angle;
          }
          unsupported = minimum > .032 ? unsupported + 1 : 0;
          record('unsupported', unsupported * dt);
          record('lift', minimum);
          record('below', -minimum);
          for (let i = 0; i < hem.length; i += 3) {
            const q = mesh.getVertexPosition(hem[i], probe).applyMatrix4(mesh.matrixWorld).applyMatrix4(relative);
            record('cloth', -(q.y - (f.footing?.rise(q.x, q.z) ?? 0)) * f.scale);
          }
          const object = f.extras.item.getWorldPosition(fwd);
          const distance = Math.min(...f.sleeves.map(a => object.distanceTo(a.wrist.getWorldPosition(probe))));
          record('reach', distance);
          samples++;
        }
        crossings++;
      }
    }
    foot.dispose();
    actor.light.dispose();
    f.dispose();
  }
  console.log('Step and plate', crossings, 'crossings', samples, 'samples', worst);
  assert.ok(worst.unsupported.value < .11, 'no prolonged gap under both feet');
  assert.ok(worst.below.value < .012, 'soles clear the threshold');
  assert.ok(worst.knee.value < 27, 'one plate step cannot straighten an entire knee in a single tick');
  assert.ok(!worst.cloth || worst.cloth.value < .017, 'fabric clears the sill');
  assert.ok(worst.reach.value < .239, 'a hand stays alongside the prop on the step');
} finally {
  await server.close();
}
