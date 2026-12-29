import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const result = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const ok = (v, reason) => {
      if (!v) throw new Error(reason);
    };
    const result = [];
    for (const kind of ['tide', 'past', 'future', 'ember', 'alpine']) {
      c.start(0, 0, 7, undefined, false, kind);
      c.act('bags');
      const d = c.duty,
        st = c.street;
      run(130, () => d.voyage.age > 12);
      draw();
      const alt = d.voyage.visitors;
      if (kind === 'alpine') {
        ok(!alt && st.fleet.group.visible, 'snow traffic missing');
        continue;
      }
      ok(alt && !st.fleet.group.visible, 'Manhattan cars overlap ' + kind);
      const counts = alt.status();
      ok(counts.bodies === st.fleet.population.length && counts.bodies >= 12, 'invisible colliders ' + kind);
      ok(counts.heads === counts.bodies, 'traffic without lights');
      ok(counts.place === kind, 'look leaked');
      if (kind === 'tide') {
        ok(counts.afloat > 1, 'vehicles fully submerged');
        ok(counts.pads > 0, 'pedestrians need dry footing');
      }
      result.push(counts);
      c.act('exit');
      run(8);
      draw();
      ok(!d.voyage.visitors && st.fleet.group.visible, 'retired traffic left behind');
    }
    return result;
  });
  console.log('Alternate traffic follows live chassis and pedestrian schedules', result);
});
