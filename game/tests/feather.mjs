import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, run, input, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty;
    Object.assign(window, { c, d, input, b: d.bus, m: d.gear, run, draw });
    c.training = false;
    c.steering = false;
    c.act('doors');
    run(33, () => d.parked);
    c.act('doors');
    run(3);
  });
  const seq = async (n = 0.5) =>
    await p.evaluate((n) => {
      run(n);
      draw();
      const fill = (type) => document.querySelector('.ms-pedals [data-axis=' + type + ']')?.style.transform;
      return {
        v: b.v,
        press: m.cylinder,
        brake: b.brake,
        gas: b.throttle,
        steer: b.steer,
        actual: [fill('brake'), fill('power')],
      };
    }, n);
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  const pull = await seq(3);
  assert(pull.gas >= 0.23 && pull.gas < 0.45, 'Missing shunt pedal ' + JSON.stringify(pull));
  assert(pull.actual[1]?.startsWith('scaleX(0.'));
  await p.keyboard.down('a');
  const turn = await seq(1);
  assert(turn.steer > 0.035 && turn.steer < 0.17);
  await p.keyboard.up('a');
  await p.keyboard.up('Shift');
  const full = await seq(3);
  assert(full.gas > 0.97 && full.v > pull.v);
  await p.keyboard.up('w');
  await p.keyboard.down('Shift');
  await p.keyboard.down('s');
  const ease = await seq(0.52);
  assert(ease.press > 6 && ease.press < 21 && ease.brake < 0.2 && ease.actual[0]?.startsWith('scaleX(0.'));
  await p.keyboard.down('Space');
  const hard = await seq(0.41);
  assert(hard.press > 78 && hard.gas === 0 && hard.brake === 1, 'Emergency always wins');
  await p.keyboard.up('s');
  await p.keyboard.up('Shift');
  await p.keyboard.up('Space');
  const clocks = await p.evaluate(() => {
    c.start(0, 0, 1, undefined, true, 'local');
    window.d = c.duty;
    window.m = d.gear;
    m.psi = 101;
    m.rearPsi = 79;
    run(0.5);
    draw();
    const find = (name) => d.model.root.getObjectByName(name).rotation.z;
    return [find('Reservoir psi'), find('Rear reservoir psi')];
  });
  assert(clocks[1] - clocks[0] > 0.4);
  console.log('Feathering and actual travel', { pull, turn, full, ease, hard, clocks });
});
