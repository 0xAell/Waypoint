import assert from 'node:assert/strict';

export async function paperRound(server) {
  const { BackStep, halts, footOffset } = await server.ssrLoadModule('/src/inside/backStep.ts');
  const { Walker, obstacles } = await server.ssrLoadModule('/src/inside/quays.ts');
  const { Dispatch } = await server.ssrLoadModule('/src/inside/dispatch.ts');
  const { drops, trajectory, airborne, pocketX, openY, wholeRound, roundCount } =
    await server.ssrLoadModule('/src/news/round.ts');
  const { Passage } = await server.ssrLoadModule('/src/story/route.ts');
  const { shopFloor } = await server.ssrLoadModule('/src/inside/addresses.ts');
  const trees = obstacles.filter((t) => t.r > 1 && t.x < 0);
  for (const k of drops) {
    const { plot, door } = shopFloor(k.shop);
    assert(Math.abs(k.z - (plot.z - Math.sin(plot.yaw) * door)) < 1e-6);
    assert(Math.abs(k.x - (plot.x + Math.sin(plot.yaw) * 0.164)) < 1e-6);
  }
  const thresholds = [-1.99, -1, -0.46, 0, 0.46, 0.814, 1.11, Infinity];
  let fair = 0,
    rides = 0,
    landings = 0,
    attempts = 0,
    arc = 0;
  let maxRush = 0,
    clear = 50,
    skid = 50;
  const timings = [1 / 20, 1 / 30, 1 / 60, 1 / 120];
  for (let stage = 1; stage <= 3; stage++) {
    for (let start = 0; start <= stage; start++)
      for (let end = 0; end <= stage; end++) {
        if (start === end) continue;
        for (const dt of timings)
          for (const reduced of [false, true])
            for (const threshold of thresholds) {
              const p = new Walker(() => {}),
                car = new Dispatch(-1);
              p.place(stage);
              p.reset(halts[start]);
              car.z = p.z + footOffset;
              car.speed = 0;
              const f = new BackStep(car, start, stage, p, () => {});
              f.send(end, true);
              const r = f.paper,
                total = 2 * Math.abs(start - end);
              assert.equal(r.stops.length, total);
              let time = 0;
              const count = Array(total).fill(0);
              while (!f.done && time < 46) {
                f.tick(dt, reduced);
                if (r.aiming) count[r.finished] += dt;
                if (r.ready && r.gauge >= threshold) {
                  const ok = r.aiming;
                  r.send();
                  assert(r.toss, 'A throw should be available');
                  const toss = { ...r.toss };
                  assert.equal(toss.t, 0);
                  r.send();
                  assert.deepEqual(r.toss, toss);
                  assert.equal(toss.kind === 'hit', ok);
                  for (let k = 0; k <= 64; k++) {
                    toss.t = (airborne * k) / 64;
                    const spot = trajectory(toss);
                    const gap = Math.min(...trees.map((t) => Math.hypot(spot.x - t.x, spot.z - t.z)));
                    if (ok) clear = Math.min(clear, gap);
                    else skid = Math.min(skid, gap);
                    arc++;
                  }
                  if (ok) {
                    const where = trajectory(toss);
                    assert(Math.abs(where.z - toss.address.z) < 1e-6);
                    assert(Math.abs(where.x - (toss.address.x + pocketX)) < 1e-6);
                    assert(Math.abs(where.y - openY) < 1e-6);
                    landings++;
                  }
                  attempts++;
                }
                time += dt;
              }
              assert(f.done && r.done && r.finished === total, 'Unresolved round');
              const hits = Math.abs(threshold) <= 1;
              assert.equal(
                r.score,
                hits ? total : 0,
                'Bad score ' + JSON.stringify({ start, end, dt, reduced, threshold, total, score: r.score }),
              );
              assert.equal(roundCount(r.delivered), r.score);
              if (hits) assert.equal(r.delivered, r.covered);
              if (!Number.isFinite(threshold)) {
                for (const window of count) {
                  const min = reduced ? 1.1 : 0.58;
                  assert(window >= min, 'Flag raised for only ' + window + 's');
                  fair++;
                }
              }
              maxRush = Math.max(maxRush, time);
              rides++;
            }
      }
  }
  for (let i = 0; i < 4; i++) {
    const s = new Passage(null);
    s.boarded = true;
    for (let k = 0; k < 3 * i; k++) {
      s.complete(k);
      if (k % 3 === 2) s.arrive(3);
    }
    const a = s.snapshot();
    assert.equal(s.stage, i);
    for (const n of [-3, undefined, null, '2', true, 0.22, 128, 64, 1e5]) {
      assert.equal(new Passage({ ...a, subscribers: n }).subscribers, 0);
    }
    for (let n = 0; n <= wholeRound; n++) {
      const save = new Passage({ ...a, subscribers: n });
      assert.equal(save.subscribers, n & ((1 << (2 * i)) - 1));
      assert.equal(new Passage(save.snapshot()).subscribers, save.subscribers);
    }
  }
  console.log(
    'Paper round',
    rides,
    'runs ·',
    landings,
    'hits in',
    attempts,
    'throws ·',
    arc,
    'arc samples ·',
    fair,
    'timing windows ·',
    clear.toFixed(2),
    'm minimum trunk distance · misses',
    skid.toFixed(2),
    'm ·',
    maxRush.toFixed(2),
    's',
  );
  assert(clear > 0.516);
  assert(skid > 0.514);
}
