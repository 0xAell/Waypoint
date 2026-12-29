// Silence only. Inspect the fader contract and the metadata of a private
// pressing without copying recordings or resetting anyone's mixer choice.
import assert from 'node:assert/strict';
import { RecordPlayer, programmeTrim } from '../src/album/clock.ts';
import { readProgramme } from '../src/album/programme.ts';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
const db = (ratio) => 20 * Math.log10(ratio);
assert.ok(Math.abs(db(programmeTrim(-4.9, 3.2)) + 10.6) < 0.00001);
assert.ok(Math.abs(db(programmeTrim(-22, 0.5)) + 2.5) < 0.00001);
assert.equal(programmeTrim(-32, -8), 1);
for (const n of [NaN, undefined, Infinity, -Infinity]) {
  assert.equal(programmeTrim(n, 0), 0.5);
  assert.equal(programmeTrim(-15, n), 0.5);
}
const ramps = [];
const ctx = {
  currentTime: 60,
  createBufferSource: () => ({
    connect: (out) => out,
    start() {},
    stop() {
      this.onended?.();
    },
    disconnect() {},
  }),
  createGain: () => ({
    gain: {
      setValueAtTime() {},
      linearRampToValueAtTime(v) {
        ramps.push(v);
      },
      cancelAndHoldAtTime() {},
    },
    connect(out) {
      return out;
    },
    disconnect() {},
  }),
};
const deck = new RecordPlayer({ context: ctx, output: {}, focus() {} });
const record = { duration: 181 };
deck.load(record, 0, 4, true, 0.37);
ctx.currentTime += 1;
assert.equal(deck.time, 5);
deck.pause();
deck.play();
deck.seek(177);
assert.deepEqual(ramps, [0.37, 0, 0.37, 0, 0.37]);
deck.load(record, 0, 0, true, 8);
assert.ok(ramps.at(-1) <= 1);
const item = { id: 'blues', number: 1 };
const valid = { ...item, recorded: true, checksum: '0'.repeat(64), length: 181 };
const read = (trim) =>
  readProgramme([item], JSON.stringify({ version: 1, tracks: [{ ...valid, trim }] })).get(item.id);
assert.equal(read(0.4).trim, 0.4);
for (const bad of [0, 1.2, -1, '0.7', false, null]) assert.equal(read(bad).trim, undefined);
if (process.argv[2]) {
  const page = await readFile(join(process.argv[2], 'Play.html'), 'utf8');
  const list = JSON.parse(await readFile('src/album/list.json', 'utf8'));
  const data = page.match(/<script[^>]*id="waypoint-programme"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(data);
  const library = readProgramme(list, data);
  let count = 0,
    onTarget = 0,
    maxPeak = -Infinity;
  for (const item of library.values()) {
    if (!item.recorded) {
      assert.equal(item.trim, undefined);
      continue;
    }
    const path = join(process.argv[3] || '../staging', 'recordings', item.id + '.level.json');
    const info = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(info.sha256, item.checksum);
    assert.equal(item.trim, programmeTrim(info.lufs, info.truePeak));
    const lufs = info.lufs + db(item.trim),
      peak = info.truePeak + db(item.trim);
    assert.ok(lufs <= -15.499 && peak <= -1.999 && item.trim <= 1, item.id);
    if (Math.abs(lufs + 15.5) < 0.01) onTarget++;
    maxPeak = Math.max(maxPeak, peak);
    count++;
  }
  assert.ok(count > 0);
  console.log('Fixed gain per take', count, 'at target', onTarget, 'highest true peak', maxPeak.toFixed(1), 'dBTP');
}
console.log('A seek preserves song level. New sides are never boosted.');
