import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const initial = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 3, 17, undefined, false, 'local');
    const { duty: d } = c,
      o = d.operation;
    Object.assign(window, { c, run, draw, d, o });
    c.act('desk');
    c.act('vent');
    c.act('vent');
    c.act('vent');
    run(57);
    draw();
    const glass = d.model.body.getObjectByName('Mist on inner screen');
    return { mode: o.mode, panel: o.panel, saturated: o.air?.film, visible: glass?.visible };
  });
  assert.equal(initial.mode, 3);
  assert(initial.visible && initial.saturated > 0.35, 'Heat off has no effect on cold glazing');
  await p.keyboard.press('Comma');
  await p.keyboard.press('Period');
  const cleared = await p.evaluate(() => {
    run(1.6);
    draw();
    const trial = [o.wiper, o.mode, o.air.demand];
    const saved = o.snapshot();
    const group = d.model.body.getObjectByName('Mist on inner screen');
    run(34);
    draw();
    return { trial, film: o.air.film, visible: group.visible, inside: d.gear.extraKW, saved: saved.climate?.mode };
  });
  assert.deepEqual(cleared.trial, [2, 4, 2.04]);
  assert(cleared.film < 0.01 && !cleared.visible && cleared.inside > 2 && cleared.saved === 4);
  await p.keyboard.press('Period');
  assert.equal(await p.evaluate(() => o.mode), 0, 'Failed to return to AUTO');
  await p.evaluate(() => {
    c.start(0, 0, 7, undefined, false, 'local');
    run(0.25);
    draw();
  });
  assert.equal(await p.evaluate(() => c.duty.model.body.getObjectByName('Mist on inner screen').visible), false);
  console.log('Cold screen, demist and reset', initial, cleared);
});
