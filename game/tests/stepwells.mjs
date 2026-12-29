import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 3, 7, undefined, false, 'local');
    const d = c.duty,
      m = d.model,
      w = m.stepwells;
    Object.assign(window, {
      c,
      d,
      m,
      w,
      run,
      draw,
      ok: (a, msg) => {
        if (!a) throw Error(msg);
      },
    });
    run(0.15);
    c.act('desk');
    draw();
  });
  await p.keyboard.press('Quote');
  await p.evaluate(() => {
    run(3);
    draw();
    ok(w && w.rear === 1 && w.front === 0, 'Rear command did not independently open the centre pair');
    ok(
      d.status === 'loading' && d.bus.locked && !d.parked,
      'Rear-only loading must hold the bus, without an open front exit',
    );
    ok(d.coach.waiting > 0 && !d.coach.boardings, 'A rider reached a shut entrance');
    ok(
      m.leaves.slice(0, 2).every((l) => l.pivot.rotation.y === 0) &&
        m.leaves.slice(2).every((l) => Math.abs(l.carrier.position.z) > 0.3),
      'Panel geometry is disconnected',
    );
    c.act('rearDoor');
    run(1);
    ok(w.rear === 1 && d.lockedStep === 'front', 'An empty exit dispatched before the entry queue');
  });
  await p.keyboard.press('Semicolon');
  await p.evaluate(() => {
    run(0.22);
    draw();
    ok(w.front > 0 && w.front < 1 && w.rear === 1, 'Front opening lost the rear valve');
    c.act('frontDoor');
    run(0.9);
    ok(w.front === 1, 'Boarders lost their entrance');
    c.act('rearDoor');
    run(1);
    ok(w.rear === 0 && w.front === 1 && d.status === 'loading' && d.bus.locked, 'Operator could not conserve heat');
    run(70, () => d.coach.clear);
    ok(d.coach.clear && d.parked && d.calls.length === 1, 'Ordinary boarding failed with rear shut');
    c.act('frontDoor');
    run(0.29);
    ok(!m.doorTarget && w.front < 1 && w.front > 0 && d.status === 'closing', 'Last door did not start departure');
    c.act('frontDoor');
    run(1.9);
    ok(
      m.doorTarget && w.front === 1 && w.rear === 0 && d.status === 'loading' && d.calls.length === 1,
      'Interlock did not permit reopening without double counting',
    );
    c.act('doors');
    run(0.89);
    ok(m.doors === 0 && d.status === 'closing' && d.bus.locked, 'Air dumped before the last leaf sealed');
    run(0.5);
    ok(d.index === 1 && d.status === 'approach', 'Could not move off');
    waypoint.input.stick.forward = 1;
    run(3);
    c.act('rearDoor');
    c.act('frontDoor');
    run(0.87);
    ok(!m.doorTarget && d.bus.v > 0.25, 'A valve opened in motion');
    waypoint.input.clear();
  });
  await p.evaluate(() => {
    const park = () => {
      d.s = d.stop.s;
      d.lat = d.route.at(d.s).hw - 1.26 - 0.22;
      d.bus.place(d.s, d.lat);
    };
    park();
    c.act('doors');
    run(72, () => d.parked);
    ok(d.parked && d.index === 1, 'Checkpoint stop');
    c.act('rearDoor');
    run(1.1);
    ok(c.atCurb(), 'Snapshot before page hide');
    const q = JSON.parse(localStorage.getItem('waypoint-relief-v1'));
    const before = d.coach.boardings;
    c.start(0, 3, 7, q, false, 'local');
    const after = c.duty;
    run(0.1);
    ok(
      !after.model.stepwells.rear &&
        after.model.stepwells.front === 1 &&
        after.parked &&
        before === after.coach.boardings,
      'The open rear pair returned after a reload',
    );
    c.act('rearDoor');
    run(0.88);
    c.act('frontDoor');
    run(0.88);
    ok(after.parked && !after.model.stepwells.front && after.model.stepwells.rear, 'No rear-only hold');
    c.act('exit');
    run(5, () => after.foot.walk.active);
    ok(after.model.stepwells.front === 1 && after.foot.walk.active, 'Operator left through a closed step');
  });
  const result = await p.evaluate(() => {
    const log = [];
    c.start(2, 0, 7, undefined, false, 'local', false, 'rush');
    const d = c.duty,
      m = d.model,
      w = m.stepwells,
      q = d.coach;
    const park = () => {
      d.s = d.stop.s;
      d.lat = d.route.at(d.s).hw - 1.26 - 0.22;
      d.bus.place(d.s, d.lat);
    };
    let tested = 0;
    for (let i = 0; i <= d.stages; i++) {
      park();
      c.act('frontDoor');
      ok(d.status === 'loading', 'Failed to berth at ' + i);
      const off = q.rearExits,
        waiting = q.waiting,
        boarded = q.boardings,
        out = q.exits;
      run(25);
      ok(!w.rear && q.rearExits === off, 'Passengers passed the closed rear door');
      if (off) {
        ok(q.gettingOff === off && d.lockedStep === 'rear', 'Front exits stalled behind closed rear doors');
        c.act('frontDoor');
        run(0.75);
        ok(d.status === 'loading' && w.front === 1, 'Stranded an alighter');
        if (++tested === 2) {
          c.act('bags');
          run(70, () => d.status === 'closing');
          ok(d.status === 'closing' && w.rear > 0.96, 'Mr March failed to complete the half-served stop');
          c.act('bags');
        } else {
          c.act(tested % 2 ? 'doors' : 'rearDoor');
          run(0.72);
          ok(w.rear > 0.99 && !d.queued, 'Combined command did not release the required exit');
          c.act('rearDoor');
          run(0.7);
          ok(w.rear === 1 || !q.rearExits, 'Rear closed on an alighter');
        }
      }
      run(80, () => q.clear && !d.operation.edge);
      ok(q.clear && q.boardings - boarded === waiting && d.calls.length === i + 1, 'Missing riders at ' + i);
      log.push([i, waiting, off, q.exits - out]);
      if (d.status === 'loading') c.act('doors');
      run(4, () => d.status === 'finished' || d.index > i);
      ok(d.status === 'finished' || d.index > i, 'Door deadlock ' + i);
    }
    return { log, board: q.boardings, exit: q.exits, tested, status: d.status };
  });
  console.log('Independent door duty', result);
  assert.equal(result.status, 'finished');
  assert.equal(result.board, result.exit);
  assert.ok(result.tested >= 2);
});
