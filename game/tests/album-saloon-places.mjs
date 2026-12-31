import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { open } from './album-saloon-fixture.mjs';

await shift(async page => {
  await open(page);
  const booking = await page.evaluate(() => {
    const { model, relief, foot } = duty;
    const { seats } = model;
    const old = seats.map(s => s.taken);
    for (const s of seats) s.taken = true;
    const full = [album.seat(), relief.position, foot.sitting, album.look('auto')];
    seats.forEach((s, i) => { s.taken = old[i]; });

    const left = seats.find(s => s.x < -.7 && s.z === .418);
    left.visitor = true;
    const aisle = seats.find(s => s.x < 0 && s.x > -.7 && s.z === 2.027);
    aisle.taken = true;
    const success = board(-1);
    const first = foot.passengerSeat;
    const noTheft = left.visitor && first !== left && first.z !== aisle.z;
    for (const s of seats) if (s.x > 0) s.taken = true;
    const refuse = !board(1) && first === foot.passengerSeat && first.visitor;
    delete left.visitor;
    seats.forEach((s, i) => { s.taken = old[i]; });
    const near = seats.find(s => s.x < 0 && s.x > -.7 && s.z === -1.198);
    near.taken = true;
    const across = board(undefined, near) && foot.passengerSeat.x > .7 && foot.passengerSeat.z === near.z;
    const pair = across && board(-1, near) && foot.passengerSeat.x < -.7 && foot.passengerSeat.z === near.z;
    const secure = seats.filter(s => s.visitor).length === 1 && near.taken;
    const revoke = foot.passengerSeat;
    revoke.taken = true;
    advance(.08);
    const conflict = !foot.sitting && !revoke.visitor && revoke.taken && !album.look('screen');
    seats.forEach((s, i) => { s.taken = old[i]; });
    waypoint.city.act('bags');
    advance(.5);
    waypoint.draw();
    return { full, success, noTheft, refuse, pair, secure, conflict, returned: relief.position };
  });
  console.log('Reservations', booking);
  assert.deepEqual(booking, {
    full: [false, 'wheel', false, false], success: true, noTheft: true, refuse: true,
    pair: true, secure: true, conflict: true, returned: 'wheel',
  });

  await page.evaluate(() => {
    board(-1);
    advance(.07);
    waypoint.draw();
  });
  await page.keyboard.down('w');
  const interrupted = await page.evaluate(async () => {
    const { THREE: T, city, draw } = waypoint;
    const { roofEye } = await import('/src/bus/cockpit.ts');
    const { model, foot } = duty;
    const ghost = model.body.getObjectByName('Silas March').getObjectByProperty('isMesh', true).material;
    const previous = new T.Vector3(foot.x, foot.y, foot.z);
    let step = 0, inside = false;
    for (let i = 0; i < 45; i++) {
      advance(1 / 60);
      const p = new T.Vector3(foot.x, foot.y, foot.z);
      if (p.distanceTo(roofEye) < .29 && ghost.visible && ghost.opacity > .01) inside = true;
      step = Math.max(step, previous.distanceTo(p));
      previous.copy(p);
    }
    draw();
    const result = { step, inside, stood: !album.seated && !model.seats.some(s => s.visitor),
      restored: ghost.visible && ghost.opacity > .6 };
    city.act('bags');
    advance(.45);
    draw();
    return result;
  });
  await page.keyboard.up('w');
  console.log('Manual movement before leaving the wheel', interrupted);
  assert.ok(interrupted.stood && interrupted.restored && !interrupted.inside && interrupted.step < .08);

  const rapid = await page.evaluate(() => {
    const { model, foot } = duty;
    const { city, draw, THREE: T } = waypoint;
    const camera = city.street.camera;
    const pilot = model.body.getObjectByName('Silas March');
    const head = pilot.getObjectByName('Silas · portrait');
    const material = pilot.getObjectByProperty('isMesh', true).material;
    let step = 0, zoom = 0, turn = 0, complete = true, valid = true;
    const p = model.body.worldToLocal(camera.position.clone()), angle = new T.Vector3();
    const cab = p.clone();
    const previous = camera.getWorldDirection(new T.Vector3());
    let fov = camera.fov;
    board(-1);
    for (let i = 0; i < 520; i++) {
      if (i === 8 || i === 15 || i === 44 || i === 94) board(i === 8 || i === 44 ? 1 : -1);
      if (i === 24 || i === 242 || i === 285) album.look('window');
      if (i === 56 || i === 250 || i === 306) album.look('screen');
      advance(1 / 60);
      if (i < 60 && i % 6 === 0) draw();
      else foot.camera(camera);
      camera.getWorldDirection(angle);
      step = Math.max(step, p.distanceTo(new T.Vector3(foot.x, foot.y, foot.z)));
      turn = Math.max(turn, previous.angleTo(angle));
      zoom = Math.max(zoom, Math.abs(fov - camera.fov));
      fov = camera.fov;
      previous.copy(angle);
      p.set(foot.x, foot.y, foot.z);
      if (pilot.visible && material.visible && material.opacity > .01 && (!head.visible || p.distanceTo(cab) < .22)) complete = false;
      if (model.seats.filter(s => s.visitor).length !== 1) valid = false;
    }
    draw();
    const rapid = { step, zoom, turn, complete, valid, left: foot.x < -.7, view: album.looking };
    city.act('doors');
    advance(1);
    const fromAisle = !foot.sitting && board(1);
    advance(5);
    return { ...rapid, fromAisle, right: foot.x > .7 };
  });
  console.log('Retargeting during handoff', rapid);
  assert.ok(rapid.valid && rapid.complete && rapid.left && rapid.fromAisle && rapid.right && rapid.view === 'screen');
  assert.ok(rapid.step < .058 && rapid.turn < .06 && rapid.zoom < 3,
    'Rapid changes preserve the walk, the current lens and the driver');

  const street = await page.evaluate(() => {
    const { city, run, draw } = waypoint;
    const { foot, relief } = duty;
    const seat = foot.passengerSeat;
    let secure = true;
    const wait = until => run(220, () => {
      album.update(null, 1 / 60, false);
      if (foot.sitting && (seat !== foot.passengerSeat || seat.taken || !seat.visitor)) secure = false;
      return until();
    });
    wait(() => duty.index >= 1 && duty.bus.v > 1);
    city.act('exit');
    const pending = !foot.sitting && !seat.visitor && !album.seat();
    wait(() => foot.walk.active);
    // Both feet must clear the step before a second boarding input.
    // Wait for the actual sill crossing, including the strides around the farebox.
    const clearStep=()=>{
      for(let ticks=0;foot.crossingStep && ticks<154;ticks++)advance(1/60);
      return !foot.crossingStep;
    };
    const curb=foot.crossingStep&&clearStep();
    draw();
    const outside = curb && relief.position === 'street' && !album.seat() && !album.look('screen');
    city.act('doors');
    const crossing = foot.crossingStep && !album.seat() && clearStep();
    const reboard = board(1);
    advance(6);
    draw();
    return { pending, secure, outside, crossing, reboard, reserved: foot.passengerSeat?.visitor };
  });
  console.log('Exit, stop and reboarding', street);
  assert.ok(Object.values(street).every(Boolean));

  const dispose = await page.evaluate(async () => {
    const { city, draw, run } = waypoint;
    const { model } = duty;
    const root = model.body.getObjectByName('Songs Between Stops');
    const resources = new Set();
    const enamel = model.body.getObjectByName('Saloon receivers').material;
    let harmed = false;
    enamel.addEventListener('dispose', () => { harmed = true; });
    root.traverse(o => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh) resources.add(o);
      if (o.material !== enamel) resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
      resources.add(o.geometry);
    });
    const counts = [];
    for (const resource of resources) {
      const i = counts.push(0) - 1;
      resource.addEventListener('dispose', () => { counts[i]++; });
    }
    album.dispose();
    album.dispose();
    album.update(frame, 1, false);
    const cleaned = !root.parent && !album.seat() && !album.look('window') && !duty.foot.sitting &&
      !model.seats.some(s => s.visitor) && !duty.foot.seatGuide;
    city.start(2, 1, 34, undefined, false, 'local');
    run(.3);
    draw();
    const second = city.duty;
    const fresh = second !== duty && model === second.model && !model.body.getObjectByName(root.name);
    const { AlbumSaloon } = await import('/src/album/saloon/index.ts');
    const next = new AlbumSaloon(second);
    next.update(frame, 0, false);
    city.act('bags');
    second.foot.window(1);
    run(.7);
    draw();
    const original = second.foot.passengerSeat;
    const yaw = second.foot.yaw;
    const borrowed = next.look('screen');
    run(1 / 60);
    const firstTurn = Math.abs(yaw - second.foot.yaw);
    run(3);
    draw();
    next.dispose();
    const preserved = original === second.foot.passengerSeat && original.visitor && !second.foot.seatGuide;
    city.act('bags');
    run(.9);
    draw();
    const clear = !model.seats.some(s => s.visitor) && !model.body.getObjectByName(root.name);
    // A route switch during the first step can dispose Duty before the
    // controller next updates. It reuses the same model immediately.
    const interrupted = new AlbumSaloon(second, city.street.camera);
    interrupted.seat(1);
    run(.07);
    interrupted.update(frame, .07, false);
    city.start(1, 0, 71, undefined, false, 'local');
    run(.3);
    draw();
    const ghost = model.body.getObjectByName('Silas March').getObjectByProperty('isMesh', true).material;
    const forced = !model.body.getObjectByName(root.name) && !model.seats.some(s => s.visitor)
      && !second.foot.aisleView && ghost.visible && !interrupted.seat();
    interrupted.dispose();
    return { counts, harmed, cleaned, fresh, borrowed, firstTurn, preserved, clear, forced };
  });
  console.log('Disposal across a shared bus', dispose);
  assert.ok(dispose.counts.length >= 8 && dispose.counts.every(count => count === 1) && !dispose.harmed);
  assert.ok(dispose.cleaned && dispose.fresh && dispose.borrowed && dispose.preserved && dispose.clear && dispose.forced);
  assert.ok(dispose.firstTurn < .06, 'Starting from an ordinary window chair must preserve the original angle');

  const passages = await page.evaluate(async () => {
    const { city, run, draw, THREE: T } = waypoint;
    const { AlbumSaloon } = await import('/src/album/saloon/index.ts');
    return [2.85, 3.55, 4, 5.55].map(delay => {
      city.start(0, 2, 29, undefined, false, 'local');
      run(.2);
      const d = city.duty;
      const service = new AlbumSaloon(d);
      city.act('bags');
      run(delay);
      if (!service.seat(1)) throw new Error('No right window');
      const eye = new T.Vector3(), prior = new T.Vector3(), head = new T.Vector3();
      let gap = Infinity, step = 0, passing = 0;
      for (let i = 0; i < 320; i++) {
        run(1 / 60);
        service.update(frame, 1 / 60, false);
        eye.set(d.foot.x, d.foot.y, d.foot.z);
        if (i) step = Math.max(step, eye.distanceTo(prior));
        prior.copy(eye);
        for (const { rider } of d.coach.people) {
          if (rider.state !== 'boarding' || rider.fig.root.parent !== d.model.cabin) continue;
          passing++;
          rider.fig.head.localToWorld(head.set(0, .095, -.04));
          d.model.body.worldToLocal(head);
          gap = Math.min(gap, head.distanceTo(eye));
        }
      }
      draw();
      service.dispose();
      return { delay, gap, step, passing };
    });
  });
  console.log('Passing a boarding queue', passages);
  assert.ok(passages.every(({ passing, gap, step }) => passing > 0 && gap > .29 && step < .08),
    'Give a boarding passenger room to pass without crossing their face');
});
