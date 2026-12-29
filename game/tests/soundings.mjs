import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (page) => {
  const report = await page.evaluate(async () => {
    const { TravellingSound, orchestra } = await import('/src/voyage/acoustics.ts');
    const check = (a, s) => {
      if (!a) throw Error(s);
    };
    const ctx = new OfflineAudioContext(2, 48000 * 11, 48000);
    const voice = new TravellingSound(ctx, ctx.destination, ctx.destination);
    for (const file of Object.keys(orchestra)) {
      const buf = await voice.get(file);
      check(buf && buf.numberOfChannels === 1 && buf.duration > 4, 'Missing ' + file);
      check(buf.sampleRate === 48000, 'rate');
      if (orchestra[file].loop) {
        const data = buf.getChannelData(0);
        let pk = 0,
          rms = 0;
        for (const x of data) {
          pk = Math.max(pk, Math.abs(x));
          rms += x * x;
        }
        check(pk < 1 && Math.sqrt(rms / data.length) > 0.0075, 'loop level ' + file + ', ' + pk);
        const skip = Math.abs(data[data.length - 1] - data[0]);
        check(skip < Math.max(0.03, pk * 0.2), 'Click at loop point ' + file + ': ' + skip);
      }
    }
    const state = {
      throttle: 0.1,
      active: true,
      rpm: 680,
      speed: 0,
      wet: false,
      open: 0,
      voice: false,
      seat: -4.5,
      distance: 0,
      inside: false,
      side: 0,
      shift: 17,
      kind: null,
      ticket: 'whales',
      age: 0,
      lift: 0,
      blend: 0,
      door: 0,
      view: 0,
    };
    const blocks = [];
    // The sample graph remains fully independent of the live device.
    voice.update(state);
    check(voice.firing > 0 && voice.motor, 'no idle');
    const wait = (time, patch) =>
      ctx.suspend(time).then(() => {
        Object.assign(state, patch);
        voice.update(state);
        blocks.push([time, voice.firing]);
        return ctx.resume();
      });
    const play = [
      wait(1, { speed: 8, rpm: 1830, throttle: 0.98 }),
      wait(2, { kind: 'whales', age: 1.1, active: false, side: 0.76 }),
      wait(3, { age: 2.1, side: -0.76 }),
      wait(4, { kind: 'break', age: 1.1 }),
      wait(5, { kind: 'tide', age: 9, blend: 1, lift: 1, side: 0.22 }),
      wait(6, { wet: true, lift: 0.55 }),
      wait(7, { age: 24, kind: 'whales', wet: false, blend: 0, lift: 0 }),
      wait(8, { kind: null, active: true, inside: true, distance: 30, open: 1 }),
      ctx.suspend(9).then(() => {
        voice.stop();
        check(!voice.firing, 'sources survived reset');
        return ctx.resume();
      }),
    ];
    const out = await ctx.startRendering();
    await Promise.all(play);
    const pcm = out.getChannelData(0),
      r = out.getChannelData(1);
    const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
    const stats = Array.from({ length: 11 }, (_, i) =>
      [pcm, r].map((a) => rms(a.slice(Math.round((i + 0.17) * 48000), (i + 1) * 48000))),
    );
    let peak = 0;
    for (const a of [pcm, r]) for (const x of a) peak = Math.max(peak, Math.abs(x));
    return { stats, blocks, peak };
  });
  const drive = await page.evaluate(async () => {
    const { city: c, run } = waypoint;
    c.start(0, 0, 91, undefined, false, 'whales');
    if (c.sound.muted) c.act('mute');
    const { fleet, bus } = c.duty;
    const cars = fleet.all;
    fleet.all = [{ x: 8.3, z: -13.4, yaw: Math.PI, v: 10, kind: 'van' }];
    const ear = { x: 0, z: 0, yaw: 0 };
    const audio = c.sound.motion;
    const facing = fleet.approach(ear, 0, 0);
    const behind = fleet.approach(ear, Math.PI, 0);
    const still = fleet.approach(ear, Math.PI * 0.5, 0);
    const oncoming = fleet.approach(ear, 0, 10);
    const shoulder = fleet.approach(ear, -Math.PI * 0.5, 10);
    fleet.all = cars;
    run(0.09);
    await Promise.all(['diesel', 'governor', 'pneumatic', 'singing'].map((n) => audio.get(n)));
    run(0.2);
    const rpm = audio.motor;
    c.act('mute');
    const quiet = audio.firing === 0;
    return { rpm, quiet, facing, behind, still, oncoming, shoulder };
  });
  assert.ok(drive.facing?.side > 0.99 && drive.behind?.side < -0.99 && Math.abs(drive.still?.side) < 0.01);
  assert.ok(drive.rpm && drive.quiet);
  assert.equal(drive.oncoming, null);
  assert.equal(drive.shoulder, null, 'Turning head changes physical velocity');
  console.log('11s drive, calls, repairs, displacement and stop', report);
  const { stats, peak } = report;
  assert.ok(peak < 0.94, 'Clipping motor and field effects');
  assert.ok(stats[1][0] > stats[0][0] * 1.08, 'No load');
  assert.ok(
    stats.slice(0, 7).every(([l, r]) => l > 0.002 && r > 0.002),
    'No effect layer',
  );
  assert.ok(stats[8][0] < stats[1][0] * 0.32, 'Engine passes through masonry');
  assert.ok(stats[10][0] < 0.00001 && stats[10][1] < 0.00001, 'Audio survived change of scene');
});
