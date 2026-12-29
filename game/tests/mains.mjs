import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.evaluate(() => {
    waypoint.city.link('#13M/works');
    waypoint.city.act('tickets');
    waypoint.draw();
  });
  assert.equal(await p.locator('[data-city="trip-works"]').getAttribute('aria-pressed'), 'true');
  for (const [line, sky, seed, mode] of [
    [0, 0, 7, 'local'],
    [1, 2, 45, 'rush'],
    [2, 3, 481, 'request'],
  ]) {
    const data = await p.evaluate(
      async ({ line, sky, seed, mode }) => {
        const { city: c, run, draw, input } = waypoint;
        const { readTape } = await import('/src/manhattan/recorder.ts');
        const { readRelief } = await import('/src/manhattan/relief.ts');
        const ok = (x, why) => {
          if (!x) throw Error(why);
        };
        c.start(line, sky, seed, undefined, false, 'works', false, mode);
        const d = c.duty,
          { works: w, crew, route: r, bus: b } = d;
        const at = () => w.progress(d.s);
        ok(!d.voyage.plan.kind, 'changed world');
        const gate = crew.guards[0];
        ok(d.district.col.overlaps(gate, 0), 'missing barrier');
        c.act('bags');
        run(1700, () => at() >= -91 && at() <= -90);
        ok(at() >= -91 && at() <= -90, 'did not reach works');
        ok(d.postedLimit === 25, 'outer limit');
        c.act('bags');
        c.steering = c.training = true;
        let count = 0,
          max = 0,
          gap = 1e3;
        run(105, () => {
          input.stick.forward = 0.87;
          return at() >= -52;
        });
        ok(at() >= -52 && at() < -50 && d.postedLimit === 15, 'missed approach ' + [at(), b.v, d.status]);
        input.clear();
        c.act('bags');
        ok(d.relief.operating, 'no handover');
        run(150, () => {
          if (at() >= 80) return true;
          if (Math.abs(at()) < 20) {
            count++;
            gap = Math.min(gap, r.at(d.s).hw - d.lat - b.hx - 2.65);
          }
          if (d.postedLimit === 15) max = Math.max(b.v * 2.23694, max);
          return false;
        });
        ok(at() >= 80 && d.postedLimit === 25, 'no return');
        ok(
          crew.markers.every((m) => !m.fallen),
          'fallen marker',
        );
        ok(gap > 0.31 && gap < 1.45, 'curb clearance ' + gap);
        ok(max < 15.5, 'excess speed ' + max);
        draw();
        let checkpoint;
        run(2200, () => {
          if (!checkpoint && d.status === 'loading' && d.parked && c.atCurb()) {
            const q = readRelief();
            if (q?.calls.some((x) => x.meter?.road && readTape(x.meter.road).some((t) => t.limit === 15)))
              checkpoint = q;
          }
          return d.index === d.stages && d.relief.atDoor(d);
        });
        const q = d.score();
        const answer = {
          line,
          mode,
          from: w.start,
          to: w.end,
          steps: count,
          clearance: +gap.toFixed(2),
          speed: +max.toFixed(2),
          calls: q.calls,
          exact: q.exact,
          miss: q.missed,
          red: q.red,
          tows: q.tows,
          crash: q.crashes,
          penalty: q.speeding,
        };
        ok(
          q.calls === d.stages + 1 && !q.missed && !q.red && !q.tows && !q.crashes && !q.speeding,
          JSON.stringify(answer),
        );
        if (checkpoint) {
          c.start(line, sky, seed, checkpoint);
          ok(c.duty.works.mid === w.mid && c.duty.index === checkpoint.index, 'lost site on relief');
        } else ok(w.mid > r.length - 450, 'no checkpoint on ' + mode);
        const current = c.duty.crew;
        c.start(line, sky, seed, undefined, false, 'local');
        ok(
          !current.root.parent &&
            !crew.root.parent &&
            !d.district.col.all.includes(gate) &&
            !d.district.col.overlaps(gate, 0) &&
            !c.duty.works,
          'stale barrier',
        );
        return answer;
      },
      { line, sky, seed, mode },
    );
    console.log(JSON.stringify(data));
  }
});
