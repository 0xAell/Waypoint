import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { shift } from './through-harness.mjs';

assert.ok(existsSync('src/company/mix.ts'), 'The cabin is silent');
await shift(async (p) => {
  const stats = await p.evaluate(async () => {
    const { speech } = await import('/src/company/script.ts');
    const { clips, durations, envelopes } = await import('/src/company/recordings.ts');
    const { SeatMix, acoustics } = await import('/src/company/mix.ts');
    const ctx = new OfflineAudioContext(2, 48000 * 4, 48000);
    const m = new SeatMix(ctx, ctx.destination);
    const ok = (test, msg) => {
      if (!test) throw Error(msg);
    };
    const actors = [...new Set(speech.map((row) => row.voice))];
    let seconds = 0;
    const errors = [];
    for (const actor of actors) {
      const audio = await m.load(actor);
      ok(audio && audio.numberOfChannels === 1, 'Missing voice ' + actor);
      const wave = audio.getChannelData(0);
      const pieces = speech.filter((x) => x.voice === actor);
      let end = 0;
      for (const row of pieces) {
        const key = row.key;
        const c = clips[key],
          len = durations[key];
        ok(!!c && len === c.length && c.voice === actor, key + ' · cue mismatch');
        ok(c.offset >= end && c.offset + c.length <= audio.duration, key + ' · outside recording');
        end = c.offset + c.length;
        const samples = wave.subarray(Math.round(c.offset * 48000), Math.round(end * 48000));
        let peak = 0,
          rms = 0,
          edges = 0;
        for (let i = 0; i < samples.length; i++) {
          const n = Math.abs(samples[i]);
          peak = Math.max(peak, n);
          rms += n * n;
          if (i < 310 || i > samples.length - 310) edges = Math.max(edges, n);
        }
        rms = Math.sqrt(rms / samples.length);
        if (peak > 0.99 || peak < 0.045 || rms < 0.013 || edges > 0.06) errors.push([key, peak, rms, edges]);
        const samplesOfMouth = Array.from(envelopes[key] || []);
        ok(
          samplesOfMouth.length >= 10 &&
            Math.min(...samplesOfMouth) >= 0 &&
            Math.max(...samplesOfMouth) > 0.35 &&
            Math.max(...samplesOfMouth) <= 1,
          key + ' · lip animation unavailable',
        );
        seconds += len;
      }
      ok(m.cached <= 4, 'Every speaker retained after leaving');
    }
    const seat = {
      ...speech[0],
      id: 4,
      serial: 7,
      name: 'Vera',
      x: 1.02,
      z: -2.2,
      y: 1.5,
      elapsed: 0.07,
      duration: durations[speech[0].key],
    };
    await m.load(seat.voice);
    const corridor = { x: 0, z: -2.6, yaw: 0, distance: 0, position: 'aisle', inside: false };
    const far = { ...corridor, position: 'street', distance: 80 };
    const right = acoustics(seat, corridor),
      left = acoustics(seat, { ...corridor, yaw: Math.PI });
    const softly=acoustics({...seat,soft:true},corridor)
    ok(Math.abs(softly.gain/right.gain-.86)<1e-6&&softly.pan===right.pan,'Quieter observation not attenuated in place')
    ok(right.pan > 0 && left.pan < 0, 'Listener rotation did not affect the stereo field');
    ok(acoustics(seat, far).gain === 0, 'Voice carries to the other end of the city');
    ok(acoustics(seat, { ...far, distance: 2, inside: true }).gain === 0, 'Voice audible inside a shop');
    m.hear(seat, corridor, true);
    ok(m.speaking, 'Warm start missed a line');
    // A stale decode finishing later cannot speak over a replacement.
    const cold = speech.find((t) => !m.present(t.voice));
    const coldLoad = m.load(cold.voice);
    m.hear({ ...seat, ...cold, serial: 8 }, corridor, true);
    m.hear(null, corridor, true);
    await coldLoad;
    ok(!m.speaking, 'Speaker still audible after leaving the bus');
    await m.load(seat.voice);
    m.hear({ ...seat, serial: 9 }, corridor, true);
    const hold = ctx.suspend(1.28);
    const render = ctx.startRendering();
    await hold;
    m.hear({ ...seat, serial: 9, elapsed: 1.35 }, corridor, false);
    const audibleAfterMute = Number(m.speaking);
    await ctx.resume();
    const out = await render;
    const samples = out.getChannelData(0);
    const rms = (s) => Math.sqrt(s.reduce((x, y) => x + y * y, 0) / s.length);
    const before = rms(samples.slice(8000, 55000)),
      after = rms(samples.slice(77000));
    ok(before > 0.003 && after < 0.000001, 'Voice did not play and stop cleanly ' + [before, after]);
    m.close();
    return { actors, clips: speech.length, seconds: Math.round(seconds), errors, audibleAfterMute, before, after };
  });
  assert.equal(stats.audibleAfterMute, 0);
  assert.equal(stats.clips, 186);
  assert.equal(stats.actors.length, 6);
  assert.deepEqual(stats.errors, []);
  console.log('Cabin dialogue', stats);
  await p.evaluate(() => {
    const c = waypoint.city;
    c.start(0, 0, 7);
    c.act('doors');
    waypoint.run(35);
    if (c.sound.muted) c.act('mute');
    Object.assign(window, { c, d: c.duty });
  });
  await p.evaluate(async () => {
    const co = d.coach.company;
    const who = co.responses.find((r) => r.voice);
    if (!who) throw Error('No rider with a speaking role');
    await c.sound.seats.load(who.voice);
    c.act('bags');
    waypoint.run(6, () => !!co.line);
    if (!co.line) throw Error('Missing reaction at handover');
    await c.sound.seats.load(co.line.voice);
    waypoint.run(0.2);
    waypoint.draw();
    const caption = c.cab.get('.ms-conversation');
    if (!caption.textContent.includes(co.line.text) || caption.hidden || !c.sound.seats.speaking)
      throw Error('Speech and caption not synchronized');
    const pause = co.line.elapsed;
    c.act('pause');
    waypoint.run(4);
    c.act('mute');
    if (c.sound.seats.speaking || co.line.elapsed !== pause) throw Error('Still talking through pause');
    c.act('resume');
    waypoint.run(0.23);
    if (c.sound.seats.speaking || caption.hidden) throw Error('Must be able to read the line muted');
    c.act('mute');
    waypoint.run(0.15);
    c.act('rear');
    waypoint.run(0.1);
    if (c.sound.seats.speaking || co.line) throw Error('Two conversations at once');
  });
  console.log('Driver and seated captions, muted pause and handover to the Long Aisle');
});
