// Real AudioContext clocks advance in between simulation callbacks. Keep a
// bookmark and its listening ranges on the very same sample before closing.
import { serveTests } from './album-server.mjs';
import assert from 'node:assert/strict';

await serveTests(async (load) => {
  const [{ Conductor }, { Sleeve }] = await Promise.all([load('director'), load('sequence')]);
  const duration = 138;
  const item = { id: 'one', number: 117, artist: 'Example', title: 'One', titleEn: 'One' };
  const where = () => ({ name: 'Platform', accent: '#efe' });
  const wire = () => ({
    connect(n) {
      return n;
    },
    start() {},
    stop() {},
    disconnect() {},
    gain: { setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, value: 1 },
  });
  for (const task of ['close', 'menu', 'dispose', 'request', 'seek', 'preview']) {
    let saved,
      reads = 0,
      now = 0,
      moving = false;
    const storage = {
      getItem: () => saved ?? null,
      setItem: (k, v) => {
        saved = v;
      },
    };
    const port = {
      focus() {},
      output: {},
      context: {
        state: 'running',
        createBufferSource: wire,
        createGain: wire,
        get currentTime() {
          reads++;
          const t = now;
          if (moving) now += 0.01;
          return t;
        },
      },
    };
    const open = async (resume) => {
      const log = new Sleeve(storage);
      const lib = {
        log,
        list: [item],
        available: [117],
        has: () => true,
        track: () => item,
        revision: () => 1,
        length: () => duration,
        cut: async () => ({ length: duration, buffer: task === 'preview' ? null : { duration } }),
      };
      const c = new Conductor(lib, port, where);
      c.select(117, 'once', resume ? log.mark.time : 0, 0, !!resume);
      await c.ready;
      c.update(0.001, true);
      return c;
    };
    const c = await open(false);
    now = 10;
    c.update(1 / 60, true);
    now = 10.02;
    reads = 0;
    moving = task === 'close';
    if (task === 'menu') c.pause();
    else if (task === 'dispose') c.dispose();
    else if (task === 'request') c.putNext(117);
    else if (task === 'seek') c.seek(30);
    else c.flush();
    moving = false;
    if (task === 'preview') {
      assert.equal(c.sleeve.mark, null);
      assert.ok(!c.sleeve.finished(117));
      continue;
    }
    if (task === 'close') assert.equal(reads, 1, 'one clock sample per flush');
    const data = JSON.parse(saved);
    assert.equal(data.bookmark.time, task === 'seek' ? 30 : 10.02);
    assert.equal(data.partial[0][2][0][1], 10.02, 'uncredited audio immediately before ' + task);
    const b = await open(true);
    now += 139;
    b.update(0.016, true);
    assert.equal(b.sleeve.finished(117), task !== 'seek', 'incorrect stamp after ' + task);
    b.dispose();
  }
  console.log(
    'Credit ends at the exact saved sample before tab close, pause, quit, request or seek. No preview or skipped section credited.',
  );
});
