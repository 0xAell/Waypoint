import assert from 'node:assert/strict';

export function budget(FrameBudget) {
  const state = new FrameBudget();
  const run = (fps, seconds, focus = true) => {
    let changed = 0;
    for (let k = 0; k < Math.round(fps * seconds); k++) if (state.frame(1 / fps, focus)) changed++;
    return changed;
  };
  // Never judge an unfocused tab. A single slow upload, keyboard or
  // compositor stall shouldn't spoil the sharpness of the next scene.
  assert.equal(run(4, 25, false), 0);
  assert.equal(run(60, 2), 0);
  assert.equal(state.frame(1.5, true), false);
  assert.equal(run(30, 10), 0);
  assert.equal(state.scale, 1);
  assert.equal(run(21, 3), 1);
  assert.ok(state.multisample && !state.mirrors);
  assert.equal(run(12, 14), 2);
  assert.ok(!state.multisample && state.small);
  assert.equal(state.scale, 0.64);
  assert.equal(run(60, 5), 0);
  assert.equal(run(60, 15), 3);
  assert.equal(state.scale, 1);
  // Repeatedly missing the top tier gives progressively longer waits.
  assert.equal(run(15, 3), 1);
  assert.equal(run(60, 8), 0);
  assert.equal(run(60, 5), 1);
  assert.equal(run(15, 3), 1);
  assert.equal(run(60, 13), 0);
  state.reset();
  assert.equal(state.scale, 1);
  assert.equal(run(2, 65), 3);
  state.reset();
  console.log('Frame budget · stalls, 30 Hz cap, background, recovery and retry backoff');
}
