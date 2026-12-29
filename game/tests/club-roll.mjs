import assert from 'node:assert/strict';
import { createServer } from 'vite';
const s = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { FilmRoll, decodeShot, stock } = await s.ssrLoadModule('/src/manhattan/filmRoll.ts');
  const q = {
    created: 23463,
    id: '23463-6152-5',
    jpeg: 'data:image/jpeg;base64,/9j/2Q==',
    subject: 'The Met',
    detail: 'Line 13',
    route: '13M',
    minute: '20:31',
    negative: 'Amber',
  };
  assert.deepEqual(decodeShot(q), q);
  for (const at of [0, 93, 274]) {
    const plate = { ...q, record: 119, at };
    assert.deepEqual(decodeShot(plate), plate);
  }
  for (const data of [
    { record: 119 },
    { at: 24 },
    { record: 5, at: 0.53 },
    { record: 119, at: Infinity },
    { record: '19', at: 32 },
    { record: -1, at: 0 },
  ])
    assert.deepEqual(decodeShot({ ...q, ...data }), q, 'damaged metadata must not hide an earlier shot');
  for (const bad of [
    { jpeg: 'https://bad' },
    { jpeg: 'data:image/svg+xml;base64,/9j/2Q==' },
    { id: '" onload' },
    { jpeg: 'data:image/jpeg;base64,' + 'a'.repeat(3999999) },
    { route: 'x' },
    { created: NaN },
    { minute: 'quill' },
    { negative: '<em>' },
    { subject: '</p>' },
    { id: undefined },
    { subject: undefined },
  ]) {
    assert.equal(decodeShot({ ...q, ...bad }), undefined);
  }
  const roll = new FilmRoll();
  await roll.reload();
  assert.equal(roll.saved, false);
  for (let i = 0; i < stock; i++)
    assert.equal(await roll.keep({ ...q, created: 100 + i, id: '100-' + i + '-4' }), true);
  assert.equal(roll.frames.length, stock);
  assert.equal(roll.frames[0].created, 99 + stock);
  assert.equal(await roll.keep(q), false, 'full roll never overwrites an earlier plate');
  assert.equal(await roll.forget('bad'), false);
  const x = roll.frames.at(-1).id;
  assert.ok(await roll.forget(x));
  assert.ok(await roll.keep(q));
  await roll.reload();
  assert.equal(roll.frames[0].minute, '20:31');
  assert.ok(roll.frames.every((t) => t.id !== x));
  console.log('Local-only, bounded camera storage and malformed records checked');
} finally {
  await s.close();
}
