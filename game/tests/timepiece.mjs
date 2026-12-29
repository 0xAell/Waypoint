import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const result = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    const { keepDuty, readRelief, valid } = await import('/src/manhattan/relief.ts');
    c.start(0, 1, 7, undefined, false, 'local');
    const d = c.duty,
      m = d.model;
    run(0.1);
    const uv = m.station.getObjectByName('Instruments and telltales').geometry.attributes.uv;
    function check(ok, msg) {
      if (!ok) throw Error(msg);
    }
    function display() {
      // The two regular telltales occupy vertices 150–157. Read the live
      // print itself so a logical flag with a stale texture also fails.
      check(uv.count === 158 + 4 * 14, 'Missing trip, clock or telltale strip');
      const read = (i) => Math.round(uv.getX(158 + i * 4) * 1152);
      const row = (i) => Math.round((1 - uv.getY(158 + i * 4)) * 576);
      return [Array.from({ length: 9 }, (_, i) => read(i)), [9, 10, 11, 12, 13].map(row)];
    }
    function digits() {
      const [first] = display();
      const trip = String(Math.floor(d.running / 16.09344) % 10000).padStart(4, '0');
      const clock = new Date(1000 * d.clock).toISOString().slice(11, 16);
      const time = (trip + clock).split('').map((v) => 340 + (v === ':' ? 10 : Number(v)) * 36);
      check(
        first.every((got, i) => got === time[i]),
        'Clock and odometer ' + JSON.stringify({ first, time }),
      );
      return [clock, trip];
    }
    const call = () => {
      m.indicate(d);
      return display()[1]
        .map((y) => (y === 522 ? 1 : 0))
        .join('');
    };
    check(call() === '00000', 'Unexpected light at starting gate ' + call());
    const a = digits();
    const old = uv.version;
    for (let i = 0; i < 60; i++) m.indicate(d);
    check(uv.version === old, 'Unnecessary graphics upload');
    d.turn = -1;
    d.blink = 0.19;
    d.setBrake = true;
    d.stopRequest = true;
    d.gear.rearPsi = 51;
    check(call() === '11110', 'One circuit low must light AIR ' + call());
    d.operation.hazards = true;
    d.gear.rearPsi = 104;
    d.setBrake = d.stopRequest = false;
    check(call() === '10001', 'Hazards take priority ' + call());
    d.operation.hazards = false;
    d.blink = 0;
    d.running = 6750.53;
    d.time = 60.1 * 61;
    call();
    const b = digits();
    const wrist = (pilot) => {
      const hand = pilot.root.getObjectByName('Service watch');
      check(hand, 'Missing mechanical hands');
      const pos = hand.geometry.attributes.position;
      // Third vertex on each hand is its tip. Evaluate time against its geometry.
      return [43200, 3600, 60].map((period, i) => {
        const t = i * 4 + 2;
        return Math.cos(Math.atan2(pos.getX(t), pos.getY(t)) - (Math.floor(d.clock) / period) * 2 * Math.PI);
      });
    };
    const one = wrist(m.attendant);
    m.handover(true);
    m.indicate(d);
    const two = wrist(m.alternate);
    m.handover(false);
    d.time = 0;
    d.running = 0;
    c.act('bags');
    run(200, () => d.index === 1 && d.status === 'loading' && d.parked);
    run(0.2);
    draw();
    check(keepDuty(d), 'Checkpoint required');
    const save = readRelief(),
      trip = digits(),
      measured = d.running;
    check(
      save.running === measured && save.running > 100 && d.score().metres === Math.round(measured),
      'Mileage checkpoint',
    );
    check(!valid({ ...save, running: -2 }) && !valid({ ...save, running: Infinity }), 'Corrupt mileage');
    c.start(0, 1, 7, save);
    check(c.duty.running === measured, 'Trip was reset on relief');
    return { a, b, trip, metres: Math.round(measured), one, two };
  });
  assert.ok([...result.one, ...result.two].every((cos) => cos > 0.99999));
  assert.equal(result.b[1], '0419');
  console.log('Cab clock, both wrists, signal lamps, mileage and restart', JSON.stringify(result));
});
