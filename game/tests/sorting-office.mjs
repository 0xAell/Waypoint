import assert from 'node:assert/strict';

export async function deliveries(server) {
  const { Flight } = await server.ssrLoadModule('/src/air/courier.ts');
  const { Passage } = await server.ssrLoadModule('/src/story/route.ts');
  const { marks, seconds, stronger } = await server.ssrLoadModule('/src/air/ratings.ts');
  const p = new Passage(null);
  const book = () => JSON.parse(JSON.stringify(p.snapshot()));
  p.complete(0);
  p.complete(2);
  p.arrive(2);
  p.complete(5);
  for (let i = 0; i < 3; i++) p.deliver(i, 4);
  const legacy = book();
  assert.equal(legacy.sorties, undefined);
  assert.deepEqual(new Passage(legacy).snapshot(), legacy);
  let flights = 0;
  const times = [[], [], []];
  for (const course of [0, 1, 2])
    for (const hz of [30, 60, 120])
      for (const mode of ['glide', 'leave', 'manual', 'preflight']) {
        const f = new Flight();
        f.reset(course, mode !== 'manual');
        assert.equal(f.proof, undefined);
        for (let i = 0; i < hz * 73 && !f.home; i++) {
          if (mode === 'leave' && f.marks.length === 11) f.assist = false;
          if (mode === 'preflight' && i === 1) f.assist = false;
          const target = f.next;
          f.step(1 / hz, { right: 0, up: 0, target, boost: false });
        }
        assert(f.home);
        const entry = f.proof;
        const help = ['glide', 'leave'].includes(mode);
        assert.equal(entry.guided, help, mode + ' ' + course);
        assert.equal(entry.strip.length, 13);
        assert.equal(marks(entry).score, f.score);
        assert.equal(marks(entry).best, f.combo);
        assert.equal(marks(entry).centres, f.marks.filter((hit) => hit === 'centre').length);
        assert(entry.ticks > 3000 && entry.ticks < 6000);
        if (!help) times[course].push(entry.ticks);
        assert.equal(f.score, 13);
        const improved = p.deliver(course, f.score, entry);
        if (hz === 30 && ['manual', 'glide'].includes(mode)) assert(improved);
        assert.equal(p.deliver(course, f.score, entry), false);
        assert.equal(p.deliver(course, f.score, { ...entry, ticks: entry.ticks + 400 }), false);
        assert.equal(p.mail[course], 13);
        for (let i = 0; i < 240; i++) f.step(1 / hz, { right: 0, up: 0, boost: false });
        assert.deepEqual(f.proof, entry);
        ++flights;
      }
  assert(times.every((scores) => Math.max(...scores) - Math.min(...scores) < 6));
  const record = book();
  assert.equal(record.sorties.length, 3);
  for (const pair of record.sorties) {
    assert(pair.solo && !pair.solo.guided && pair.glide && pair.glide.guided);
    assert.equal(pair.solo.strip, 'CCCCCCCCCCCCC');
  }
  assert.deepEqual(new Passage(record).snapshot(), record);
  const base = record.sorties[0].solo;
  assert.equal(stronger({ ...base, ticks: 3600 }, base), true);
  assert.equal(stronger({ ...base, strip: 'SSSSSSSSSSSSS', ticks: 3600 }, base), false);
  assert.equal(stronger({ ...base, strip: 'CCCCCCCCCCCCM', ticks: 3500 }, { ...base, strip: 'SSSSSSSSSSSSS' }), false);
  assert.equal(seconds(5123), '51.23 s');
  for (const invalid of [
    { strip: 'CCCCCCC' },
    { strip: 'CCCCCCCCCCCCx' },
    { ticks: -3 },
    { ticks: 1 },
    { ticks: 840000 },
    { ticks: 4.51 },
    { guided: 'false' },
    { guided: true },
  ]) {
    const bad = structuredClone(record);
    Object.assign(bad.sorties[0].solo, invalid);
    assert.equal(new Passage(bad).snapshot().sorties[0].solo, undefined);
  }
  const bad = structuredClone(record);
  bad.mail[0] = 9;
  assert.deepEqual(new Passage(bad).snapshot().sorties[0], {});
  p.reset();
  assert(!book().sorties);
  console.log(
    'Posted ' +
      flights +
      ' timed letters · solo, Glide, handover, centring, tie-break, legacy scores and invalid records',
  );
}
