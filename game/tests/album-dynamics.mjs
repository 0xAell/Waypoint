// Offline unity and separation checks. A single DC reference avoids
// requiring any private recordings, microphones or output devices.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page, url) => {
  await page.goto(url);
  const report = await page.evaluate(async () => {
    const { Faders, factoryMix, makeReturns } = await import('/src/core/preferences.ts');
    async function render({ mix = {}, muted = false, street = 0, record = 0, silence = false, ride }) {
      const ctx = new OfflineAudioContext(2, 48000, 48000);
      const out = makeReturns(ctx, muted);
      const f = new Faders(ctx, out.street, { ...factoryMix(), ...mix }, out.turntable);
      if (ride) f.balance(ride, true);
      f.recording(true);
      for (const [channel, level] of [
        [f.record, record],
        [f.effects, street],
      ]) {
        const src = ctx.createConstantSource();
        src.offset.value = level;
        src.connect(channel);
        src.start();
      }
      if (silence) out.mute(true);
      const pcm = await ctx.startRendering();
      const channel = pcm.getChannelData(0);
      return {
        tail: channel.at(-1),
        peak: channel.reduce((p, v) => Math.max(p, Math.abs(v)), 0),
        stereo: channel.every((v, i) => v === pcm.getChannelData(1)[i]),
      };
    }
    return {
      quiet: await render({ record: 0.06 }),
      loud: await render({ record: 0.72 }),
      muted: await render({ muted: true, record: 0.72, street: 1.2 }),
      softened: await render({ silence: true, record: 0.72, street: 1.2 }),
      dial: await render({ mix: { overall: 50, music: 50 }, record: 0.72 }),
      solo: await render({ record: 0.72, street: 0.6, ride: { song: 100, street: 0 } }),
      bus: await render({ record: 0.72, street: 0.6, ride: { song: 0, street: 20 } }),
      low: await render({ record: 0.72, ride: { song: 50, street: 100 } }),
      road: await render({ street: 0.6 }),
      blend: await render({ record: 0.72, street: 0.6 }),
      crowd: await render({ record: 2, street: 2 }),
    };
  });
  const { quiet, loud, muted, softened, dial, road, blend, crowd } = report;
  assert.ok(
    Object.values(report).every((p) => p.stereo && p.peak < 0.99),
    JSON.stringify(report),
  );
  assert.ok(Math.abs(quiet.tail * 12 - loud.tail) < 0.0001 && Math.abs(loud.tail - 0.54) < 0.0001);
  assert.ok(Math.abs(dial.tail * 16 - loud.tail) < 0.00001);
  assert.equal(muted.peak, 0);
  assert.ok(softened.peak > 0.2 && Math.abs(softened.tail) < 0.0001);
  assert.ok(road.tail > 0.001 && Math.abs(loud.tail + road.tail - blend.tail) < 0.0001);
  console.log(
    'Residual coach at solo, residual song at zero, 50% song fader',
    report.solo.tail - loud.tail,
    report.bus.tail - road.tail,
    report.low.tail / loud.tail,
  );
  assert.ok(Math.abs(report.solo.tail - loud.tail) < 0.0001);
  assert.ok(Math.abs(report.bus.tail - road.tail) < 0.0001);
  assert.ok(Math.abs(report.low.tail * 4 - loud.tail) < 0.0001);
  assert.ok(crowd.peak > 0.94 && crowd.peak < 0.99);
  console.log(
    'Uncompressed recording',
    (loud.tail / quiet.tail).toFixed(3),
    '× change for 12× input, isolated faders, mute and peak guard',
    crowd.peak.toFixed(4),
  );
});
