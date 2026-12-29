// Bake only the release's own short game effects into the cut. The live
// browser never has to play anything. A seeded noise source keeps the breaths
// of the pneumatic doors and the two trolley axles consistent from take to take.
import fs from 'node:fs';
import { join } from 'node:path';

export async function foley(page, folder) {
  const tracks = await page.evaluate(async () => {
    const { lines, birdCues } = {
      ...(await import('/src/story/lines.ts')),
      ...(await import('/src/story/reels.ts')),
    };
    const { Sound } = await import('/src/core/audio.ts');
    const rate = 24000;
    const jobs = {};
    let seed = 7013;
    const random = Math.random;
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    try {
      for (const noise of [
        'door',
        'ticket',
        'airbrake',
        'coin',
        'shutter',
        'step',
        'paper',
        'stamp',
        'purr',
        'flap',
        'land',
        'track',
        'gear',
        'china',
        'wood',
        'sail',
        'clock',
        'jump',
        'soup',
        'whale',
        'water',
        'press',
        'journal',
        'roll',
        'engine',
      ]) {
        const ctx = new OfflineAudioContext(1, rate * (noise === 'engine' ? 8 : 2), rate);
        const fx = new Sound();
        fx.ctx = ctx;
        fx.master = ctx.createGain();
        fx.master.connect(ctx.destination);
        fx.noise = ctx.createBuffer(1, 2 * rate, rate);
        const white = fx.noise.getChannelData(0);
        for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
        if (noise === 'engine') {
          // The same three low-pass-filtered cylinders as Sound.start() at idle.
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 220;
          filter.Q.value = 2;
          filter.connect(fx.master);
          for (const ratio of [1, 1.006, 0.5]) {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = 42 * ratio;
            const gain = ctx.createGain();
            gain.gain.value = (ratio === 0.5 ? 0.5 : 0.26) * 0.13;
            osc.connect(gain).connect(filter);
            osc.start();
          }
        } else if (['door', 'ticket', 'airbrake', 'coin', 'shutter'].includes(noise)) fx.play(noise);
        else fx.fx(noise);
        const pcm = (await ctx.startRendering()).getChannelData(0);
        const bytes = new Uint8Array(
          new Int16Array(pcm.map((v) => Math.round(32767 * Math.max(-1, Math.min(1, v))))).buffer,
        );
        if (!bytes.some(Boolean)) throw Error('No effect ' + noise);
        let stage = '';
        for (let n = 0; n < bytes.length; n += 8192) stage += String.fromCharCode(...bytes.subarray(n, n + 8192));
        jobs[noise] = btoa(stage);
      }
    } finally {
      Math.random = random;
    }
    return { jobs, lines, birdCues };
  });
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(join(folder, 'speech.json'), JSON.stringify({ lines: tracks.lines, birdCues: tracks.birdCues }));
  for (const [id, raw] of Object.entries(tracks.jobs))
    fs.writeFileSync(join(folder, id + '.s16'), Buffer.from(raw, 'base64'));
  console.log('Foley · ' + Object.keys(tracks.jobs).length + ' local effects, rendered offline');
}
