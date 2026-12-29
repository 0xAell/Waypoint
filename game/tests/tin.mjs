import assert from 'node:assert/strict';

export async function tin(server) {
  const { stations, timetable, levers, Winding, phase, lapSeconds, pegs, depart, sign, pointsTo, forks } =
    await server.ssrLoadModule('/src/tin/routes.ts');
  const { tracks, carAt } = await server.ssrLoadModule('/src/tin/rails.ts');
  // Validate the physical endpoints, clearance of the switches at throw
  // time and continuity through every bend, in both directions.
  for (const stop of stations) {
    let previous = carAt(stop, 0);
    const start = previous;
    for (let i = 1; i <= 600; i++) {
      const p = carAt(stop, i / 600);
      assert(p.travel >= previous.travel - 1e-10);
      assert(Math.hypot(p.x - previous.x, p.z - previous.z) < 0.089, stop);
      assert(Math.cos(p.yaw - previous.yaw) > 0.964, stop);
      assert(Math.abs(p.x) < 5 && Math.abs(p.z) < 2.8);
      previous = p;
    }
    assert(Math.hypot(previous.x - start.x, previous.z - start.z) < 1e-6);
    assert.equal(previous.speed, 0);
    const held = carAt(stop, (phase.arrive + phase.leave) / 2);
    assert(Math.hypot(held.x - sign[stop][0], held.z - sign[stop][1]) < 0.00001, stop);
    assert.equal(held.speed, 0);
    assert(carAt(stop, phase.central).travel > 1.58);
    assert(carAt(stop, phase.side).travel > tracks[stop].fork + 0.51, stop);
  }
  const counts = [];
  let runs = 0;
  for (const [round, { stops }] of timetable.entries()) {
    let solved = 0;
    for (const peg of pegs(round))
      for (let mask = 0; mask < 8; mask++) {
        const model = new Winding();
        const start = () => {
          model.start(round);
          model.mask = mask;
          model.peg = peg;
        };
        start();
        const event = [];
        model.wind();
        model.tick(0.4);
        for (const i of levers) model.turn(i);
        model.pin();
        assert.equal(model.mask, mask);
        assert.equal(model.peg, peg);
        model.rewind();
        assert(!model.locked);
        assert.equal(model.visited.length, 0);
        model.wind();
        let reference = mask;
        for (let i = 0; i < (round === 3 ? 25 : stops.length); i++) {
          const lap = depart(reference, peg);
          assert.equal(model.step.start, reference);
          assert.equal(model.display, reference);
          const progress = (t) => model.tick(t * lapSeconds, (e) => event.push(e));
          progress(0.2);
          assert.equal(model.display, lap.afterCentral);
          progress(0.28);
          assert(model.waiting);
          assert.equal(model.display, lap.after);
          assert.equal(model.visited.at(-1), lap.stop);
          progress(0.520001);
          reference = lap.after;
          if (round !== 3 && lap.stop !== stops[i]) {
            assert.equal(event.at(-1), 'miss');
            assert(model.wrong);
            assert(!model.done);
            assert.equal(model.misses, 1);
            assert.equal(model.display, mask);
            break;
          }
        }
        if (round === 3) {
          assert.equal(model.visited.length, 4);
          assert(model.active);
          continue;
        }
        assert(!model.active);
        if (model.done) {
          assert.equal(event.at(-1), 'end');
          assert.deepEqual(model.visited, stops);
          solved++;
        }
        const expect = { done: model.done, stops: [...model.visited] };
        start();
        model.fast = true;
        model.wind();
        model.tick(30);
        assert.deepEqual({ done: model.done, stops: model.visited }, expect);
        start();
        // A hint must describe a move the user can actually make. Following
        // one hint at a time must reach a valid route from any legal setup.
        for (let moves = 0; moves < 5; moves++) {
          const hint = model.advice;
          if (hint.startsWith('Ready')) break;
          if (hint.includes('Move the peg')) model.pin();
          else {
            const i = forks.findIndex((name) => hint.startsWith('Point ' + name + ' '));
            assert(i >= 0, hint);
            model.turn(i);
            assert(hint.endsWith(pointsTo(model.mask, i) + '.'), hint);
          }
        }
        model.wind();
        for (let t = 0; t < 1200 && model.active; t++) model.tick(1 / 60);
        assert(model.done);
        runs++;
      }
    if (round !== 3) counts.push(solved);
  }
  assert.deepEqual(counts, [2, 1, 1]);
  console.log('Half Fare ·', runs, 'timetables with working hints, 32 Sunday runs and 4 track sweeps');
}
