import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const result = await p.evaluate(async () => {
    const { Sound } = await import('/src/core/audio.ts');
    const s = new Sound();
    const ctx = { currentTime: 0, state: 'running' };
    let writes = 0;
    const parameter = {
      setTargetAtTime: () => {
        writes++;
      },
    };
    const out = { gain: parameter };
    Object.assign(s, {
      ctx,
      radioOn: false,
      muted: false,
      engine: {
        osc: [{ frequency: parameter }],
        filter: { frequency: parameter },
        gain: out,
        squeal: out,
        rumble: out,
      },
      wind: out,
      crickets: out,
      radio: out,
    });
    const update = () => s.update(4, 0.5, 0, 0, 0, true, 1350);
    update();
    const first = writes;
    for (let i = 0; i < 14400; i++) update();
    const stopped = writes;
    for (let i = 0; i < 1440; i++) {
      ctx.currentTime += 1 / 1440;
      update();
    }
    const tick = writes;
    ctx.state = 'suspended';
    ctx.currentTime += 2;
    update();
    const suspended = writes;
    ctx.state = 'running';
    ctx.currentTime += 1 / 60;
    update();
    const resumed = writes;
    s.muted = true;
    ctx.currentTime += 0.5;
    update();
    return { first, stopped, tick, suspended, resumed, writes };
  });
  console.log('mixer writes', result);
  assert(result.first > 0);
  assert.equal(result.first, result.stopped);
  assert(result.tick > result.first * 45 && result.tick <= result.first * 122);
  assert.equal(result.suspended, result.tick);
  assert.equal(result.suspended + result.first, result.resumed);
  assert.equal(result.resumed, result.writes);
});
