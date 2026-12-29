import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const report = await p.evaluate(async () => {
    const { voices } = await import('/src/manhattan/voices.ts');
    const { CabMix } = await import('/src/company/mix.ts');
    const context = new OfflineAudioContext(2, 48000 * 10, 48000);
    const mix = new CabMix(context, context.destination);
    const rms = (x) => Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length);
    let count = 0,
      summed = 0;
    for (const role of ['march', 'board']) {
      const reel = await mix.load(role);
      if (!reel || reel.numberOfChannels !== 1) throw Error('Missing ' + role);
      const x = reel.getChannelData(0);
      let prev = 0;
      for (const [k, [offset, length, text, mouth]] of Object.entries(voices)) {
        if ((role === 'march') !== !!mouth) continue;
        if (offset < prev || !text || offset + length > reel.duration || length < 1.3 || length >= 5.5)
          throw Error(k + ' invalid slice');
        const wave = x.subarray(Math.round(48000 * offset), Math.round(48000 * (offset + length)));
        if (rms(wave) < 0.012 || rms(wave.subarray(0, 480)) > 0.003 || rms(wave.subarray(-480)) > 0.003)
          throw Error(k + ' content or splice');
        if (mouth && (!mouth.includes('f') || Math.abs(mouth.length - 24 * length) > 1.3)) throw Error(k + ' envelope');
        prev = offset + length;
        count++;
        summed += length;
      }
    }
    const pose = { x: 0, z: -3.07, yaw: 0, distance: 0, inside: false, position: 'aisle' };
    mix.hear({ serial: 1, id: -2, voice: 'march', key: 'hands', x: -0.71, z: -4.2, elapsed: 0 }, pose, true);
    const pause = context.suspend(3.34);
    const after = context.suspend(5.45);
    const render = context.startRendering();
    await pause;
    mix.hear({ serial: 2, id: -1, voice: 'board', key: 'u61', x: 0, z: -1.2, elapsed: 0 }, pose, true);
    await context.resume();
    await after;
    mix.stop();
    await context.resume();
    const data = await render;
    const measure = (ch, a, b) => rms(data.getChannelData(ch).subarray(a * 48000, b * 48000));
    return {
      count,
      seconds: Math.round(summed),
      left: measure(0, 0, 3),
      right: measure(1, 0, 3),
      pa: [measure(0, 3.4, 5.4), measure(1, 3.4, 5.4)],
      muted: measure(0, 6, 10),
    };
  });
  assert.equal(report.count, 42);
  assert.ok(report.left > report.right * 1.52);
  assert.ok(report.pa[1] > 0.009 && Math.abs(report.pa[1] - report.pa[0]) < 0.0005);
  assert.equal(report.muted, 0);
  const trace = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 1, 7, undefined, false, 'local');
    const d = c.duty;
    c.act('doors');
    run(35);
    if (c.sound.muted) c.act('mute');
    await Promise.all(['board', 'march'].map((id) => c.sound.crew.load(id)));
    c.act('bags');
    run(0.72);
    draw();
    const ok = (b, msg) => {
      if (!b) throw Error(msg);
    };
    ok(c.pa.line?.key === 'hands' && c.sound.crew.speaking, 'Missing handover');
    ok(c.cab.get('.ms-conversation').textContent.includes('Price'), 'No readable handover');
    const time = c.pa.line.elapsed;
    c.act('pause');
    run(1);
    ok(time === c.pa.line.elapsed && !c.sound.crew.speaking, 'Handover escaped pause');
    c.act('resume');
    run(0.15);
    ok(c.sound.crew.speaking, 'Missed resumed line');
    const heard = [],
      who = d.coach.company;
    let prior = '',
      peak = 0;
    for (let i = 0; i < 400; i++) {
      run(0.05);
      const here = who.line?.key || c.pa.line?.key;
      if (here && prior !== here) heard.push(here);
      prior = here;
      peak = Math.max(peak, c.pa.jaw);
      ok(!who.line || !c.pa.line, 'Overlapping dialogue');
      ok(!c.sound.seats.speaking || !c.sound.crew.speaking, 'Audio conflict');
      if (here === 'd92' && c.pa.line.elapsed > 0.6) break;
    }
    ok(heard.length >= 3 && heard[0] === 'hands' && heard.includes('d92'), 'Missing player, rider or PA ' + heard);
    ok(peak > 0.47 && c.sound.crew.speaking, 'Cab silent or expression frozen');
    c.act('mute');
    run(0.12);
    ok(!c.sound.crew.speaking, 'Address escaped mute');
    c.act('rear');
    run(0.2);
    ok(!c.pa.line && !c.sound.crew.speaking, 'Address escaped into story');
    return heard;
  });
  console.log('March / company / PA', trace, report);
});
