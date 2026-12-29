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
  const { Calibration, WheelKit } = await load('manhattan/rig');
  const wheel = { index: 2, mapping: '', connected: true, axes: [0.05, 0, 0.3], buttons: [] };
  const pedals = { index: 0, mapping: '', connected: true, axes: [1, 0, -1], buttons: [{ value: 0 }] };
  const standard = {
    index: 1,
    mapping: 'standard',
    connected: true,
    axes: [0, 0],
    buttons: Array(17).fill({ value: 0 }),
  };
  Object.defineProperty(wheel, 'id', {
    get() {
      throw Error('Wheel setup read identifying data');
    },
  });
  const pads = [pedals, standard, wheel];
  let rig = new Calibration();
  assert(!rig.record([standard]));
  assert(rig.message.includes('wheel'));
  assert(rig.record(pads));
  assert.equal(rig.step, 1);
  assert(!rig.record(pads));
  assert.equal(rig.step, 1);
  wheel.axes[0] = 0.85; // inverted steering
  pedals.axes[0] = -0.45;
  assert(!rig.record(pads), 'simultaneous pedal and steering motion');
  pedals.axes[0] = 1;
  assert(rig.record(pads));
  assert(!rig.record(pads), 'Both locks on same side');
  wheel.axes[0] = -0.88;
  assert(rig.record(pads));
  assert(!rig.record(pads), 'Left on full lock');
  wheel.axes[0] = 0.05;
  pedals.axes[0] = -1;
  assert(rig.record(pads));
  assert(!rig.record(pads), 'Conflicting pedal mappings');
  pedals.axes[0] = 1;
  pedals.axes[2] = 0.8;
  assert(rig.record(pads));
  assert(!rig.record(pads), 'Must release pedals before activation');
  pedals.axes[2] = -1;
  assert(rig.record(pads));
  const result = rig.done;
  assert(result);
  const kit = new WheelKit(result);
  assert.deepEqual(kit.sample(pads), { rim: 0, power: 0, brake: 0 });
  wheel.axes[0] = -0.88;
  pedals.axes[0] = 0.02;
  assert(kit.sample(pads).rim === -1 && Math.abs(kit.sample(pads).power - 0.49) < 0.05);
  kit.secure();
  assert.equal(kit.sample(pads).power, 0, 'Gate throttle on resuming');
  pedals.axes[0] = 1;
  kit.sample(pads);
  pedals.axes[0] = -0.94;
  assert(kit.sample(pads).power > 0.95);
  wheel.axes[0] = 0.05;
  assert.equal(kit.sample([standard, wheel]), undefined, 'Pedals unplugged');
  pedals.axes[0] = NaN;
  assert.equal(kit.sample(pads), undefined, 'Malformed pedal');
  pedals.axes[0] = 1;
  // One combined axis and normal wheel with a centre offset.
  rig = new Calibration();
  for (const [x, y] of [
    [0.05, 0],
    [-0.94, 0],
    [1, 0],
    [0.05, 0.995],
    [0.05, -0.98],
    [0.05, 0],
  ]) {
    wheel.axes = [x, y, 0.3];
    assert(rig.record([wheel]));
  }
  const shared = new WheelKit(rig.done);
  shared.sample([wheel]);
  wheel.axes[1] = -0.98;
  assert.deepEqual(shared.sample([wheel]), { rim: 0, power: 0, brake: 1 });
  wheel.axes[1] = 0.94;
  assert(shared.sample([wheel]).power > 0.91 && shared.sample([wheel]).brake === 0);
  rig = new Calibration();
  for (const x of [0.05, -0.8, 0.98]) {
    wheel.axes = [x, 0, 0.3];
    assert(rig.record([wheel]));
  }
  wheel.axes[0] = 0.05;
  assert(rig.keys());
  assert(rig.record([wheel]));
  assert(!rig.done.power && !rig.done.brake);
  const lone = new WheelKit(rig.done);
  wheel.axes[0] = -0.799;
  assert.equal(lone.sample([wheel]).rim, 1);
  wheel.connected = false;
  assert.equal(lone.sample([wheel]), undefined);
  console.log('Wheel alone, two devices, reversed axis, split pedals, combined rocker, neutral lock and disconnect');
} finally {
  await server.close();
}
