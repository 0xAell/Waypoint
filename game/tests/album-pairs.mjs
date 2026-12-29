import { serveTests } from './album-server.mjs';
import assert from 'node:assert/strict';
await serveTests(async (load) => {
  const { Library } = await load('library');
  const data = [
    { number: 1, id: 'one' },
    { number: 2, id: 'two' },
  ];
  const example = (s, name = '001.m4a') => new File([s], name);
  const restore = { n: 1, id: 'one', kind: 'sound', length: 50, content: example('saved').slice() };
  const echo = { n: 2, id: 'wrong-id', kind: 'words', cues: [{ start: 1, end: 2, text: 'Unrelated' }] };
  const account = {
    load: async () => [restore, echo],
    save: async () => {
      throw Error('Out of space');
    },
    forget: async () => {
      throw Error('Busy');
    },
  };
  const lib = new Library(data, null, account);
  await lib.restored;
  assert.equal(lib.length(1), 50);
  assert.equal(lib.cap(2), undefined);
  assert.equal(lib.kept.size, 1);
  let skipped = await lib.attach([example('invalid')], undefined, { keep: true, probe: async () => NaN });
  assert.equal(skipped.missed, 1);
  assert.equal(lib.length(1), 50);
  skipped = await lib.attach([example('invalid')], undefined, { keep: true, probe: async () => 0.11 });
  assert.equal(skipped.missed, 1);
  const next = await lib.attach([example('valid')], undefined, { keep: true, probe: async () => 33 });
  assert.equal(next.saveFailed, true);
  assert.equal(lib.length(1), 33, 'Storage failure leaves the new selection playable for this session');
  await assert.rejects(lib.forget(1));
  assert.equal(lib.kept.size, 1, 'Do not show a deletion if it did not commit');
  const taken = [];
  const store = { load: async () => [], save: async (rows) => taken.push(...rows), forget: async () => {} };
  const one = new Library(data, null, store);
  await one.restored;
  const ok = await one.attach([example('valid', 'My personal name.mp3')], 2, {
    keep: true,
    probe: async () => 181.4,
  });
  assert.equal(ok.records, 1);
  assert.equal(taken.length, 1);
  const saved = taken[0];
  assert.equal(saved.id, 'two');
  assert.equal(saved.n, 2);
  assert.equal(saved.kind, 'sound');
  assert.equal(saved.content.name, undefined);
  assert.equal(await saved.content.text(), 'valid');
  const cue = 'WEBVTT\n\n00:00.000 --> 00:01.000\nSample words';
  await one.attach([example(cue, '002.vtt')], undefined, { keep: false });
  assert.equal(taken.length, 1);
  console.log('Record imports · correct ID, failed storage, decode gate and explicit retention verified.');
});
