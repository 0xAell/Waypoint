import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const info = await page.evaluate(() => {
    const { city: c, run, draw, input } = waypoint;
    const ok = (v, m) => {
      if (!v) throw Error(m);
    };
    const act = (k) => input.onAction(k);
    c.start(0, 0, 7, undefined, false, 'break');
    const d = c.duty,
      model = d.model;
    const shell = model.body.getObjectByName('Coach panels and fittings').geometry;
    const index = shell.index.array.slice(),
      changed = () => index.reduce((n, v, i) => n + (v !== shell.index.array[i]), 0);
    const at = (t) => {
      run(96, () => d.voyage.age >= t);
      draw();
    };
    act('bags');
    at(3);
    const event = model.body.getObjectByName('Loose work');
    ok(event?.visible, 'no in-world repair');
    ok(model.body.getObjectByName('Dropping panel')?.rotation.x > 0.05, 'cabin ceiling stayed closed');
    ok(d.coach.company.context.event === 'break', 'no warning');
    ok(d.gear.loss > 0.035, 'physical issue absent');
    at(8);
    act('bags');
    at(12);
    const loose = changed();
    const badge = model.body.getObjectByName('Flying badge');
    ok(loose > 5000 && badge?.position.z < -6, 'coach did not release its own metalwork');
    ok(d.gear.loss > 0.21 && d.gear.loss < 0.6, 'fault in drive torque');
    ok(d.coach.company.context.focus, 'nobody follows the fault');
    at(17);
    ok(d.coach.company.context.event === 'repair', 'repair cues late');
    const ghost = event.getObjectByName('March at work');
    ok(ghost?.visible && ghost.position.z < -5.6, 'March missing');
    ok(d.voyage.assisted && d.voyage.snapshot().steady === 4, 'steady hands did not earn a faster repair');
    const head = ghost.getObjectByName('Silas · portrait');
    const gaze = head.getWorldPosition(head.position.clone()).project(c.street.camera);
    ok(gaze.x > 0.475 && gaze.x < 0.85, 'mullion hides the face at the wheel, projected x ' + gaze.x);
    const place = ghost.position.clone();
    act('bags');
    run(0.2);
    draw();
    ok(!ghost.visible, 'Silas behind the wheel and in front of the bus simultaneously');
    act('bags');
    at(21.2);
    ok(ghost.visible && ghost.position.distanceTo(place) > 0.12, 'stationary mechanic');
    const old = (model.damage.wear = 12);
    at(35);
    run(0.1);
    draw();
    ok(changed() === 0 && !event.parent && !model.body.getObjectByName('Flying badge'), 'missing parts');
    ok(d.voyage.spent && model.damage.wear === old && d.gear.loss === 0, 'repair changed unrelated damage');
    ok(d.crashes === 0 && d.missed === 0, 'road incidents during exercise');
    const seats = d.coach.seated;
    c.start(1, 1, 81, undefined, false, 'break');
    act('bags');
    run(100, () => c.duty.voyage.age > 11);
    draw();
    ok(changed() === loose, 'did not reproduce the same damage');
    c.start(0, 2, 7, undefined, false, 'local');
    run(0.1);
    draw();
    ok(
      changed() === 0 && !model.body.getObjectByName('Loose work') && !c.duty.gear.loss,
      'loose parts after change of assignment',
    );
    return { indices: loose, seats, assist: d.voyage.assisted };
  });
  console.log(
    'Factory parts, gasket, safety torque limit, one mechanic, reassembly, previous damage and switching duties',
    info,
  );
});
