import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const results = await p.evaluate(() => {
    const { city: c, input, draw, run } = waypoint;
    const rows = [];
    const ok = (v, message) => {
      if (!v) throw new Error(message);
    };
    for (const [line, sky, seed, manual] of [
      [0, 0, 7, false],
      [1, 1, 872, true],
      [2, 2, 33, false],
    ]) {
      c.start(line, sky, seed, undefined, manual, 'tide');
      const d = c.duty,
        b = d.bus,
        v = d.voyage,
        h = b.keel;
      input.onAction('bags');
      run(120, () => d.index === 1);
      const boardedBeforeWater = d.coach.boardings;
      const coach = d.model.body,
        world = d.district.scene;
      run(50, () => v.lift > 0.93);
      ok(d.status === 'approach' && v.lift > 0.93 && h.share > 0.9 && b.ballast > 1500, 'did not displace');
      ok(d.coach.boardings === boardedBeforeWater && !d.model.doors, 'opened the doors while afloat');
      ok(d.coach.company.context.water > 0.32 && d.coach.company.context.event === 'boat', 'dry seats');
      draw();
      const deck = coach.getObjectByName('Backwash · saloon'),
        outside = world.getObjectByName('Backwash · street');
      ok(
        deck?.visible && outside?.visible && deck.layers.isEnabled(1),
        'missing water on the roadway or in the mirror',
      );
      const age = v.age;
      c.act('pause');
      run(15);
      ok(age === v.age, 'grew flood on pause');
      c.act('pause');
      if (!manual && line === 0) {
        run(40, () => b.v > 5);
        c.act('bags');
        c.view = 1;
        input.stick.hold = true;
        run(4);
        ok(v.lift > 0.4 && b.v === 0, 'no emergency hold while afloat');
        input.stick.hold = false;
        c.act('bags');
      }
      let metres = 0,
        heel = 0;
      run(200, () => {
        if (d.status === 'loading') ok(v.moored && b.ballast === 0 && !h.share, 'passengers asked to swim');
        if (h.share > 0.85) {
          metres += Math.abs(b.v) / 60;
          heel = Math.max(heel, Math.abs(b.roll));
        }
        return v.spent && d.index >= 3;
      });
      ok(metres > 55 && heel > 0.019, 'insufficient tide run');
      ok(d.crashes + d.tows + d.red + d.missed === 0, 'relief did not handle the keel at ' + line + '/' + seed);
      ok(v.spent && b.ballast === 0 && h.share === 0 && d.district.scenery.visible, 'no touchdown');
      ok(
        !coach.getObjectByName('Backwash · saloon') && !world.getObjectByName('Backwash · street'),
        'left flood resources behind',
      );
      rows.push({ line, sky, metres: Math.round(metres), heel, passengers: boardedBeforeWater });
    }
    return rows;
  });
  console.log('Three landings with no passengers lost, tow, impact or traffic violation', results);
});
