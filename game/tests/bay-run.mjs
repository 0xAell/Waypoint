import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
// Use the panel valves, a slow thumbstick and the shoulder views, never
// move the vehicle by assigning its pose. Complete each exercise on paint.
await shift(async (p) => {
  for (const [line, weather] of [
    [0, 0],
    [1, 1],
    [2, 3],
    [1, 2],
  ]) {
    const done = await p.evaluate(
      async ([line, weather]) => {
        const { city: c, input, draw, run } = waypoint;
        const act = (k) => c.act(k);
        c.choose('', true);
        act('choose-' + line);
        act('sky-' + weather);
        act('school');
        if (!c.cab.panel.querySelector('[data-city="learn"]')) throw Error('School missing from dispatch');
        const { score, stations } = await import('/src/manhattan/shunting.ts');
        act('learn');
        const d = c.duty,
          { school: q, bus: b, gear: g } = d;
        function check(v, where) {
          if (!v)
            throw Error(
              where +
                ' ' +
                JSON.stringify({
                  q: q?.sequence,
                  b: b.v,
                  g: g.range,
                  flash: d.flash,
                  stop: d.index,
                  time: d.time,
                  remaining: d.gap.longitudinal,
                  status: d.status,
                  park: d.setBrake,
                }),
            );
        }
        const brake = (v) => {
          input.stick.forward = 0;
          input.stick.back = v;
        };
        check(d.operation.detailed && q.live && d.index === 0 && d.time === 0, 'Cold start');
        act('starter');
        run(2);
        act('brakeTest');
        run(2);
        check(d.operation.checked && d.status === 'approach', 'Service brake');
        brake(1);
        run(0.2);
        act('selectD');
        act('slow');
        run(0.3);
        check(g.range === 'D' && !d.setBrake, 'Roll');
        const drive = (to, dir) => {
          let still = 0;
          for (let n = 0; n < 850; n++) {
            const left = (to + d.gap.longitudinal) * dir;
            const aim = Math.min(1.64, Math.max(0, left * 1.45));
            const v = b.v * dir;
            brake(Math.min(1, Math.max(0, (v - aim) * 1.36)));
            input.stick.forward = Math.min(0.67, Math.max(0, (aim - v) * 0.9));
            if (left < 0.29) {
              brake(1);
              if (Math.abs(b.v) < 0.05) still++;
            }
            run(1 / 15);
            if (still >= 11) return;
          }
          check(false, 'Stalled');
        };
        drive(stations.a, 1);
        check(q.sequence.step === 1, 'Front stop');
        draw();
        for (const key of ['BracketLeft', 'BracketRight']) {
          input.held.add(key);
          run(0.56);
          draw();
          input.held.delete(key);
          run(0.38);
        }
        act('selectR');
        run(0.2);
        draw();
        check(g.range === 'R' && q.sequence.eye === 3 && d.clearance.reversing, 'Mirrors');
        drive(stations.b, -1);
        check(q.sequence.step === 2, 'Rear stop');
        act('selectD');
        act('two');
        run(0.18);
        drive(0, 1);
        check(d.gap.exact && q.live && d.time === 0, 'At curb');
        act('doors');
        run(0.4);
        check(!q.live && d.status === 'loading' && d.calls.length === 1 && d.time > 0.3 && q.slip, 'Serve');
        draw();
        const grade = score(q.slip);
        check(d.flash.includes('Curb school'), 'No grade on arrival');
        check(grade >= 92, 'Accuracy ' + grade + ' ' + JSON.stringify(q.slip));
        check(d.calls[0].meter.assists === 0, 'Aids during yard movement');
        brake(0);
        const info = { grade, ...q.slip };
        act('bags');
        run(110, () => d.index === 1 && d.status === 'loading');
        check(d.index === 1 && d.status === 'loading' && !d.crashes && !d.missed, 'Continue with March');
        return info;
      },
      [line, weather],
    );
    assert.deepEqual([done.cones, done.eyes, done.exact, done.lamp], [0, 3, true, true]);
    console.log('Curb school', line, weather, JSON.stringify(done));
  }
});
