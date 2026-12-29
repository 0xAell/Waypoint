import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const result = await p.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    run(0.4);
    draw();
    const d = c.duty;
    const j = d.signals;
    const ped = j.ped;
    if (!ped) throw Error('No sidewalk signal displays');
    const track = d.grid.find((l) => l.x > 100 && l.street === 63);
    if (!track || d.plan.includes(track)) throw Error('Check away from the bus route');
    const k = ped.plates.findIndex((k) => k.lamp === track && !k.along);
    if (k < 0) throw Error('No signal at this crossing');
    const seq = [],
      side = [],
      range = [];
    const pane = ped.displays;
    for (let h = 0; h < track.period; h++) {
      const time = track.period + h - track.offset;
      j.update(time, track.x, track.z);
      const sample = ped.samples.findIndex((i) => i === k);
      if (sample < 0 || sample >= pane.count) throw Error('Missing on a short turn');
      seq.push(pane.geometry.attributes.symbol.getX(sample));
      const near = ped.sideSamples.findIndex((i) => i.lamp === track);
      if (near < 0) throw Error('No signal for the perpendicular traffic');
      side.push(ped.sideSignal.geometry.attributes.light.getX(near));
      range.push(pane.count);
      if (h % 16 === 0) draw();
    }
    j.update(0, -999, -999);
    if (pane.count || ped.sideSignal.count) throw Error('Hudson visible behind observer');
    return { seq, side, min: Math.min(...range), n: ped.plates.length };
  });
  assert.equal(result.n, 72 * 8);
  assert(result.seq.includes(0) && result.seq.includes(1) && result.seq.includes(4));
  assert(result.min >= 16);
  assert.equal(new Set(result.side).size, 3);
  console.log('Pedestrian faces', result.n, 'local', result.min, 'remote timing', result.seq.join(' '));
});
