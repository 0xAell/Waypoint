import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';

await shift(
  async page => {
    await page.evaluate(() => {
      waypoint.run(0.06);
      waypoint.draw();
    });
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const view = await page.evaluate(() => {
      const g = waypoint,
        c = g.city,
        w = c.duty.voyage.performance.worlds;
      const rolls = [],
        speaker = g.audio.motion.sky,
        sound = speaker.play;
      speaker.play = function (hit, level) {
        rolls.push([w.world.seconds, hit.amount, level]);
        sound.call(this, hit, level);
      };
      for (let i = 0; i < 56; i++) {
        g.run(0.2);
        if (i % 8 === 1 || i > 52) g.draw();
      }
      const sky = w.world.site.root.getObjectByName('Midwinter · 1');
      const camera = c.street.camera;
      const at = sky.position.clone().project(camera);
      const canvas = document.createElement('canvas');
      canvas.width = 652;
      canvas.height = 364;
      const image = canvas.getContext('2d', { willReadFrequently: true });
      const sample = on => {
        sky.visible = on;
        g.draw();
        image.drawImage(g.renderer.domElement, 0, 0, 652, 364);
        return image.getImageData(0, 0, 652, 364).data;
      };
      const a = sample(false),
        b = sample(true);
      let changed = 0,
        light = 0;
      for (let y = 0; y < 200; y++)
        for (let x = 0; x < 652; x++) {
          const i = (y * 652 + x) * 4;
          const r = b[i] - a[i],
            l = b[i + 1] - a[i + 1],
            s = b[i + 2] - a[i + 2];
          if (r + l + s > 45) changed++;
          light = Math.max(light, r + l + s);
        }
      speaker.play = sound;
      return [at.x, at.y, changed, light, w.world.seconds, rolls];
    });
    console.log('Rooftop sightline', view);
    assert.equal(view[5].length, 1);
    const [[at, amount, level]] = view[5];
    assert(
      at > 10.73 && at < 11.02 && amount > 0.64 && level <= 0.25 && level > 0.1,
      'One distant roll behind closed windows',
    );
    assert(view[0] > -0.81 && view[0] < 0.1 && view[1] > 0.12 && view[1] < 0.87);
    assert(
      view[2] > 165 && view[2] < 9400 && view[3] > 96,
      'Light stays in the sky between the roofs and window frame',
    );

    const ear = await page.evaluate(async () => {
      const { SkyRoll } = await import('/src/voyage/skyRoll.ts');
      const rate = 44100,
        ctx = new OfflineAudioContext(2, rate * 5, rate),
        noise = new SkyRoll(ctx, ctx.destination);
      const sample = (time, pan = 0, amount = 1) =>
        ctx.suspend(time).then(() => {
          if (pan == null) noise.stop();
          else noise.play({ pan, amount });
          return ctx.resume();
        });
      const work = [sample(0.3, -0.82), sample(1.9, 0.82, 0.28), sample(3.4, 0.6), sample(3.58, null)];
      const rendered = await ctx.startRendering();
      await Promise.all(work);
      let peak = 0;
      const rms = ch => {
        const data = rendered.getChannelData(ch);
        for (const v of data) peak = Math.max(peak, Math.abs(v));
        return [0.1, 0.32, 1.61, 1.92, 3.435, 3.77, 4.81].map(t => {
          let sum = 0;
          for (const v of data.subarray(t * rate, (t + 0.127) * rate)) sum += v * v;
          return Math.sqrt(sum / (rate * 0.127));
        });
      };
      const left = rms(0),
        right = rms(1);
      return { left, right, peak };
    });
    console.log('Delayed street sound, unconnected to speakers', ear);
    const { left: l, right: r, peak } = ear;
    assert(l[1] > 0.003 && l[1] < 0.037 && peak < 0.12);
    assert(l[1] > r[1] * 3 && r[3] > l[3] * 3);
    assert(r[3] / l[1] > 0.18 && r[3] / l[1] < 0.37 && r[4] > 0.001);
    for (const ch of [l, r]) assert(Math.max(ch[0], ch[2], ch[5], ch[6]) < 0.00005);
  },
  { viewport: { width: 1440, height: 900 } },
  false,
  false,
);
