import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Decode every local clip and check the actual cue boundaries, independently
// of automatic playback policy. No microphone, OS speech or speaker output.
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(quietPage);
  await page.route('**/audio-test.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Silent sound test</title>' }),
  );
  await page.goto(server.resolvedUrls.local[0] + 'audio-test.html');
  const results = await page.evaluate(async () => {
    const { lines, supportingCast } = await import('/src/story/lines.ts');
    const { Sound } = await import('/src/core/audio.ts');
    const { cast } = await import('/src/story/route.ts');
    const check = (v, k) => {
      if (!v) throw Error(k);
    };
    const { LipSync } = await import('/src/passengers/speech.ts');
    const { cues: baked } = await import('/src/passengers/visemes.ts');
    const mouth = new LipSync();
    const actors = new Set([...supportingCast, ...cast.map((n) => n.id)]);
    let samplesRead = 0,
      performances = 0,
      silences = 0;
    const decoder = new OfflineAudioContext(1, 1, 24000);
    let cues = 0,
      seconds = 0;
    const files = [...Object.keys(lines), 'atrium', 'water', 'updraft'];
    for (const n of cast)
      check(lines[n.id]?.hello && lines[n.id]?.hint && lines[n.id]?.solved, 'Missing dialogue for ' + n.name);
    for (const id of files) {
      const res = await fetch('/sound/' + id + '.mp3');
      check(res.ok, id + ' HTTP ' + res.status);
      const audio = await decoder.decodeAudioData(await res.arrayBuffer());
      const items = lines[id] ? Object.entries(lines[id]) : [['bed', [id, 0, audio.duration]]];
      let end = 0;
      const pcm = audio.getChannelData(0);
      for (const [key, [text, start, length]] of items) {
        const label = id + '.' + key;
        check(text.trim().length && length > 0.3 && start >= end - 0.01, label + ' has invalid or overlapping times');
        end = start + length;
        check(end < audio.duration + 0.05, label + ' falls off the end of the reel');
        let peak = 0,
          samples = 0;
        for (let k = Math.floor(start * audio.sampleRate); k < Math.min(pcm.length, end * audio.sampleRate); k += 9) {
          const v = Math.abs(pcm[k]);
          peak = Math.max(peak, v);
          if (v > 0.002) samples++;
        }
        check(peak > 0.012 && samples > 80, label + ' is silent');
        if (actors.has(id)) {
          const frames = Math.ceil(length * 25);
          check(baked[label]?.length === 3 * frames, label + ' needs updated mouth timing');
          mouth.start(id, key);
          let peakJaw = 0,
            text = 0,
            closed = 0,
            voiced = 0;
          for (let i = 0; i < frames; i++) {
            const at = (i + 0.005) / 25;
            mouth.match({ elapsed: () => at });
            mouth.sample(0.04);
            const { jaw, teeth, rounding } = mouth;
            check(
              jaw >= 0 && jaw <= 1 && teeth >= 0 && teeth <= 1 && Math.abs(rounding) <= 1,
              label + ' invalid mouth shape',
            );
            peakJaw = Math.max(jaw, peakJaw);
            const first = Math.floor((start + at + 0.012) * audio.sampleRate);
            const last = first + Math.ceil(0.048 * audio.sampleRate);
            let energy = 0;
            for (let k = first; k < last; k += 5) energy += pcm[k] ** 2;
            const rms = Math.sqrt((energy * 5) / (last - first));
            if (jaw < 0.061) closed++;
            if (rms < 0.0003) {
              check(jaw < 0.162 && teeth < 0.133, label + ' moving through a silent pause');
              silences++;
            }
            if (rms > peak * 0.087) {
              text++;
              if (jaw > 0.083 || teeth > 0.105) voiced++;
            }
            samplesRead++;
          }
          check(
            peakJaw > 0.26 && voiced > text * 0.7 && closed > 0,
            label + ' missing articulation ' + [peakJaw, voiced, text, closed].join(' '),
          );
          mouth.sample(0.04);
          check(!mouth.active && mouth.jaw === 0, label + ' never came to rest');
          performances++;
        }
        if (lines[id]) {
          cues++;
          seconds += length;
        }
      }
    }
    // quietPage has disconnected the final destination even when exercising
    // the unmuted signal path. No audible fallback should ever be requested.
    const sound = new Sound();
    sound.start();
    check(sound.ctx, 'Missing audio context');
    sound.radioOn = false;
    sound.enter(false);
    sound.cue('nell', 'welcome');
    check(sound.speaking, 'Nell never queued');
    sound.hush();
    check(!sound.speaking, 'Voice did not stop');
    sound.announce = false;
    for (let i = 1; i <= 11; i++) check(lines.stops[sound.say(i)], 'Missing road announcement ' + i);
    check(!sound.speaking, 'Disabled announcements still queued');
    sound.announce = true;
    sound.enter(false, false);
    sound.cue('nell', 'welcome');
    check(!sound.speaking, 'Character voice control ignored');
    sound.say(1);
    check(sound.speaking, 'Announcement switch was coupled to the cast');
    sound.setMuted(true);
    check(!sound.speaking, 'Mute did not cut the voice');
    sound.setMuted(false);
    sound.enter(true, true);
    const gestures =
      'step crunch slush jump flap land splash fence duck press sniff wood paper china purr journal punchCall track gear lamp glass soup bump steam whale arch sail stamp gate clock crystal roll switch water button star wind'.split(
        ' ',
      );
    sound.setMuted(true);
    sound.cue('dawn', 'play');
    check(!sound.speaking, 'Mute ignored');
    await sound.ctx.close();
    // Check the rendered effect, including its envelope. This offline context
    // can only return PCM samples to memory and has no device output.
    for (const name of [...gestures, 'muted']) {
      const ctx = new OfflineAudioContext(1, 24000, 24000);
      const fx = new Sound();
      fx.ctx = ctx;
      fx.master = ctx.createGain();
      fx.master.connect(ctx.destination);
      fx.noise = ctx.createBuffer(1, 48000, 24000);
      const wave = fx.noise.getChannelData(0);
      for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(i * i * 0.17);
      fx.muted = name === 'muted';
      // The greeting is a real sample. Offline rendering can finish before
      // the first network/decode task, so wait for the actual voice node.
      if (name === 'punchCall') {
        const makeSource = ctx.createBufferSource.bind(ctx);
        const scheduled = new Promise((resolve, reject) => {
          const safety = setTimeout(() => reject(new Error('Pip did not answer')), 5000);
          ctx.createBufferSource = () => {
            const node = makeSource();
            const start = node.start.bind(node);
            node.start = (...when) => {
              start(...when);
              clearTimeout(safety);
              resolve(node.buffer.duration);
            };
            return node;
          };
        });
        fx.fx(name);
        check((await scheduled) > 0.5, 'Pip greeting is incomplete');
      } else {
        fx.fx(fx.muted ? 'press' : name);
      }
      const pcm = (await ctx.startRendering()).getChannelData(0);
      let energy = 0;
      for (const v of pcm) energy += v * v;
      check(fx.muted ? energy === 0 : Number.isFinite(energy) && energy > 0.002, 'Unexpected waveform for ' + name);
    }
    // A constant on each strip makes crosstalk unambiguous. Verify the
    // attenuation of each strip, overall trim and the real gain ramp.
    const { Faders, factoryMix, volume } = await import('/src/core/preferences.ts');
    let strips = 0;
    for (const strip of ['effects', 'speech', 'ambient', 'music']) {
      for (const value of [0, 25, 100]) {
        const ctx = new OfflineAudioContext(1, 16000, 24000);
        const mix = factoryMix();
        mix[strip] = value;
        mix.overall = 50;
        const faders = new Faders(ctx, ctx.destination, mix);
        const signal = ctx.createConstantSource();
        signal.offset.value = 0.8;
        signal.connect(faders[strip]);
        signal.start(0);
        // A different strip's gain cannot affect this signal.
        for (const key of Object.keys(mix)) if (key !== 'overall' && key !== strip) mix[key] = 0;
        faders.set(mix);
        const samples = (await ctx.startRendering()).getChannelData(0);
        check(
          samples.every((x) => Math.abs(x - 0.8 * volume(value) * 0.25) < 0.00001),
          strip + ' isolation at ' + value,
        );
        strips++;
      }
      const ctx = new OfflineAudioContext(1, 16000, 24000);
      const f = new Faders(ctx, ctx.destination, factoryMix());
      const signal = ctx.createConstantSource();
      signal.connect(f[strip]);
      signal.start();
      f.set({ ...factoryMix(), [strip]: 0 });
      const samples = (await ctx.startRendering()).getChannelData(0);
      check(
        samples[0] > 0.96 && samples[430] < 0.45 && samples[430] > 0.26 && Math.abs(samples[13000]) < 0.00001,
        strip + ' level ramp',
      );
    }
    const {Reels,birdCues} = await import('/src/story/reels.ts');
    for (const name of Object.keys(birdCues)) {
      const ctx=new OfflineAudioContext(1,40000,24000);
      const dry=ctx.createGain();
      const bird=new Reels(ctx,dry);
      bird.inside=true;
      bird.talk=false;
      await bird.call(name,ctx.destination,1);
      const result=await ctx.startRendering();
      const data=result.getChannelData(0);
      const peak=data.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
      check(peak>.085 && peak<.28,name+' bad level '+peak);
      check(data.slice(0,500).every(x=>Math.abs(x)<.007),name+' missing lead in');
      check(data.slice(32500).every(x=>Math.abs(x)<.0005),name+' runs into the next call');
    }
    window.AudioContext = undefined;
    const silent = new Sound();
    silent.start();
    silent.enter(true);
    silent.cue('nell', 'welcome');
    silent.fx('step');
    check(!silent.speaking, 'Silent fallback would block the story');
    check(Object.keys(baked).length === performances, 'Orphaned facial animation');
    check(silences > 100, 'No silent pauses sampled');
    return {
      cues,
      performances,
      samplesRead,
      silences,
      seconds: Math.round(seconds),
      files: files.length + 1,
      gestures: gestures.length + Object.keys(birdCues).length,
      strips,
    };
  });
  assert.deepEqual(errors, []);
  assert(results.cues >= 225);
  console.log('Silent audio verification ·', results);
} finally {
  await browser?.close();
  await server.close();
}
