import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { open } from './album-saloon-fixture.mjs';

await shift(async page => {
  await open(page);
  const motion = await page.evaluate(() => {
    const { city, THREE, draw } = waypoint;
    const camera = city.street.camera;
    const { foot, model } = duty;
    const prior = model.body.worldToLocal(camera.position.clone());
    let yaw = 0, fov = camera.fov;
    const max = { step: 0, turn: 0, zoom: 0, aisle: 0 };
    const relief = model.body.getObjectByName('Silas March');
    const head = relief.getObjectByName('Silas · portrait');
    const material = relief.getObjectByProperty('isMesh', true).material;
    let complete = true;
    const travel = side => {
      if (!board(side)) return false;
      for (let i = 0; i < 420; i++) {
        advance(1 / 60);
        foot.camera(camera);
        if (relief.visible && material.visible && material.opacity > .01 && !head.visible) complete = false;
        const pos = new THREE.Vector3(foot.x, foot.y, foot.z);
        const delta = foot.yaw - yaw;
        max.step = Math.max(max.step, pos.distanceTo(prior));
        max.turn = Math.max(max.turn, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))));
        max.zoom = Math.max(max.zoom, Math.abs(camera.fov - fov));
        if (pos.z > -3 && pos.z < 2.3 && Math.abs(pos.z - prior.z) > .015) {
          max.aisle = Math.max(max.aisle, Math.abs(pos.x));
        }
        prior.copy(pos);
        fov = camera.fov;
        yaw = foot.yaw;
      }
      draw();
      return true;
    };
    const frameView = () => {
      const glass = model.body.getObjectByName('Passenger televisions');
      const seat = foot.passengerSeat;
      const dimensions = glass.geometry.parameters;
      const match = [];
      for (let i = 0; i < glass.count; i++) {
        const local = new THREE.Matrix4();
        glass.getMatrixAt(i, local);
        const centre = new THREE.Vector3().setFromMatrixPosition(local);
        if (centre.x * seat.x <= 0 || centre.z > seat.z) continue;
        const matrix = new THREE.Matrix4().multiplyMatrices(glass.matrixWorld, local);
        const corners = [];
        for (const x of [-.5, .5]) for (const y of [-.5, .5]) {
          corners.push(new THREE.Vector3(dimensions.width * x, dimensions.height * y, 0).applyMatrix4(matrix).project(camera));
        }
        const xs = corners.map(q => q.x);
        const ys = corners.map(q => q.y);
        match.push({
          min: Math.min(...xs), max: Math.max(...xs), low: Math.min(...ys), high: Math.max(...ys),
          width: (Math.max(...xs) - Math.min(...xs)) / 2,
        });
      }
      return match.at(-1);
    };
    Object.assign(window, { frameView });
    const ok = travel(-1);
    const left = frameView();
    const second = travel(1);
    const right = frameView();
    album.look('screen');
    advance(2.5);
    draw();
    return { ok, second, max, left, right, close: frameView(),
      complete: complete && head.visible && relief.visible && material.visible && material.opacity > .6 };
  });
  console.log('Handoff and views', motion);
  assert.ok(motion.ok && motion.second);
  assert.ok(motion.complete, 'March must always appear as a complete figure during the handoff');
  assert.ok(motion.max.step < .08 && motion.max.turn < .06 && motion.max.zoom < 3, 'No cut from the cab or across the seats');
  assert.ok(motion.max.aisle < .23, 'Stay in the aisle until reaching the row');
  for (const view of [motion.left, motion.right, motion.close]) {
    assert.ok(view.min > -.96 && view.max < .96 && view.low > -.9 && view.high < .9, 'All four TV corners in view');
  }
  assert.ok(motion.left.min > -.12 && motion.right.max < .12, 'Leave the other half of the view open to the landscape');
  assert.ok(motion.left.width > .28 && motion.right.width > .28);
  assert.ok(motion.close.width > .58);

  const gaze = await page.evaluate(() => {
    const { foot } = duty;
    const { city, input } = waypoint;
    album.look('auto');
    advance(2.4);
    const interval = (begin, end, next, pause = false) => {
      frame.cue = null;
      frame.next = { text: 'East elevator', start: next, end: next + 2 };
      let far = 0, speed = 0, held = 0;
      for (let i = 0; i < (end - begin) * 60; i++) {
        frame.time = begin + i / 60;
        frame.progress = frame.time / frame.duration;
        const before = foot.yaw;
        advance(1 / 60);
        speed = Math.max(speed, Math.abs(foot.yaw - before));
        far = Math.max(far, Math.abs(foot.yaw));
        if (pause && i === 480) {
          frame.paused = true;
          const prior = foot.yaw;
          advance(3);
          held = Math.abs(prior - foot.yaw);
          frame.paused = false;
        }
      }
      return { far, speed, held, last: foot.yaw };
    };
    const long = interval(14, 27, 27.4, true);
    frame.time = 27.4;
    frame.cue = frame.next;
    advance(2);
    const short = interval(29.4, 31.4, 31.8);
    input.lookX = -.37;
    advance(.05);
    const free = [album.looking, foot.yaw];
    interval(32, 49, 49.4);
    free.push(album.looking, foot.yaw);
    city.settings.reduced = true;
    album.look('auto');
    advance(.1);
    const still = interval(14, 27, 27.4);
    album.look('window');
    advance(.1);
    const outward = foot.yaw;
    city.settings.reduced = false;
    album.look('screen');
    advance(2.5);
    const back = foot.yaw;
    city.act('camera');
    advance(.65);
    const manual = album.looking;
    const selected = foot.passengerSeat;
    const held = duty.model.seats.filter(s=>s.visitor && s!==selected);
    city.act('doors');
    advance(.75);
    // Folded seats in the last row stay reserved for the open passage.
    const stood = !!selected && !selected.visitor && !album.seated && !foot.sitting &&
      duty.model.seats.every(s=>!!s.visitor===held.includes(s));
    return { long, short, free, still, outward, back, manual, stood };
  });
  console.log('Glances, input and reduced motion', gaze);
  assert.ok(gaze.long.far > 1 && Math.abs(gaze.long.last) < .3, 'A panorama returns before the next caption');
  assert.ok(gaze.long.speed < .025 && gaze.long.held < .001, 'No jumps during automatic crossing or pause');
  assert.ok(gaze.short.far < .3, 'Keep reading through short breaks');
  assert.deepEqual(gaze.free, ['free', gaze.free[1], 'free', gaze.free[1]], 'Manual gaze cancels the director');
  assert.equal(gaze.still.speed, 0, 'No automatic panning in reduced motion');
  assert.ok(gaze.outward < -1 && gaze.back > 0);
  assert.equal(gaze.manual, 'free');
  assert.equal(gaze.stood, true);
  await page.evaluate(() => album.dispose());

  // Use the opening dispatch and a reserved companion cushion, independent
  // of the visitor artwork. Check the measured head position on every walk.
  await page.setViewportSize({ width: 1366, height: 768 });
  const opening = await page.evaluate(async () => {
    const { AlbumSaloon } = await import('/src/album/saloon/index.ts');
    const { city, run, draw, input, THREE: T } = waypoint;
    city.start(0, 2, 4, undefined, false, 'local');
    run(.2);
    draw();
    const d = city.duty;
    const saloon = new AlbumSaloon(d, city.street.camera);
    const aisle = d.model.seats.find(s => s.x === -.503 && s.z === .418);
    const guest = new T.Vector3(-.512, 1.718, .352);
    if (aisle.taken) throw new Error('The opening seat is unavailable');
    aisle.taken = true;
    const eye = new T.Vector3();
    const take = (side, near) => {
      if (!saloon.seat(side, near)) throw new Error('No room to sit');
      input.handOff();
      input.onFoot = true;
      city.view = 3;
      let closest = 100;
      for (let i = 0; i < 372; i++) {
        run(1 / 60);
        saloon.update(null, 1 / 60, false);
        eye.set(d.foot.x, d.foot.y, d.foot.z);
        closest = Math.min(closest, eye.distanceTo(guest));
      }
      draw();
      const place = d.foot.passengerSeat;
      return { closest, sameRow: place.z === aisle.z, atSeat: Math.abs(place.x - d.foot.x) < .01, side: Math.sign(place.x) };
    };
    const arrive = take(-1, aisle);
    const depart = take(1);
    const kept = aisle.taken && !aisle.visitor;
    const camera = city.street.camera;
    const { foot } = d;
    const fromScreen = ({ movement = false, reduced = false } = {}) => {
      city.settings.reduced = reduced;
      if (!take(-1, aisle).sameRow || !saloon.look('screen')) throw new Error('Unable to watch in 05L');
      run(1.5);
      draw();
      const seat = foot.passengerSeat;
      const released = () => !seat.visitor && !foot.seatGuide && !saloon.seated && saloon.looking === 'free' && aisle.taken;
      const prior = eye.set(foot.x, foot.y, foot.z).clone();
      let fov = camera.fov, tick = 0;
      const result = { read: fov, closest: 100, step: 0, zoom: 0 };
      if (!movement) {
        city.act('doors');
        result.released = released();
        foot.camera(camera);
        result.zoom = Math.abs(camera.fov - fov);
      }
      window.walkOut = frames => {
        for (let i = 0; i < frames; i++) {
          run(1 / 60);
          saloon.update(null, 1 / 60, reduced);
          foot.camera(camera);
          eye.set(foot.x, foot.y, foot.z);
          tick++;
          if (tick === 1) result.released ??= released();
          const gap = eye.distanceTo(guest);
          if (Math.abs(eye.x - guest.x) < .04) {
            result.across = (result.across ?? true) && eye.y > 2 && eye.z < guest.z - .18;
          }
          if (gap < result.closest) {
            result.closest = gap;
            result.tick = tick;
          }
          result.step = Math.max(result.step, eye.distanceTo(prior));
          result.zoom = Math.max(result.zoom, Math.abs(camera.fov - fov));
          prior.copy(eye);
          fov = camera.fov;
        }
        return { ...result, fov, pitch: foot.pitch, x: foot.x, y: foot.y, z: foot.z };
      };
    };
    Object.assign(window, { fromScreen, retarget() {
      fromScreen();
      const before = window.walkOut(10).fov;
      if (!saloon.seat(1)) throw new Error('Unable to change sides');
      foot.camera(camera);
      return { before, after: camera.fov };
    }, leaveFixture() {
      city.settings.reduced = false;
      saloon.dispose();
      aisle.taken = false;
    } });
    return { arrive, depart, kept };
  });
  console.log('Opening beside a companion', opening);
  assert.ok(opening.kept && opening.arrive.sameRow && opening.arrive.side === -1 && opening.depart.side === 1);
  assert.ok(opening.arrive.atSeat && opening.depart.atSeat);
  assert.ok(opening.arrive.closest > .33 && opening.depart.closest > .33, 'Pass in front of the occupied cushion');

  const stand = await page.evaluate(() => { fromScreen(); return walkOut(75); });
  await page.evaluate(() => fromScreen({ movement: true }));
  await page.keyboard.down('w');
  await page.evaluate(() => walkOut(5));
  await page.keyboard.up('w');
  const move = await page.evaluate(() => walkOut(70));
  const manual = await page.evaluate(() => {
    fromScreen();
    const before = walkOut(10).pitch;
    waypoint.input.lookY = .13;
    const after = walkOut(1).pitch;
    return { before, after, final: walkOut(54).pitch };
  });
  const retargeted = await page.evaluate(() => retarget());
  const still = await page.evaluate(() => { fromScreen({ reduced: true }); return walkOut(1); });
  await page.evaluate(() => leaveFixture());
  console.log('Standing directly from 05L screen', { stand, move, manual, retargeted, still });
  for (const walk of [stand, move, still]) {
    assert.ok(walk.released, 'Release the window immediately without disturbing its neighbour');
    assert.ok(Math.abs(walk.x) < .22 && Math.abs(walk.y - 2.047) < .01, 'Finish standing in the aisle');
    assert.ok(Math.abs(walk.read - 25.3) < .15 && walk.fov === 73, 'Leave the reading lens for the aisle lens');
    assert.ok(Math.abs(walk.pitch) < .15, 'Return an automatic upward gaze to the aisle');
  }
  assert.ok(move.z < stand.z - .08, 'Carry a short forward input through the sidestep');
  assert.ok(Math.abs(manual.before - manual.after - .13) < .001 && manual.after === manual.final,
    'Looking around while standing takes priority over the automatic gaze');
  assert.ok(retargeted.before > 26 && retargeted.before < 72 && retargeted.before === retargeted.after,
    'A mid-step seat change inherits the current lens');
  for (const walk of [stand, move]) {
    assert.ok(walk.across && walk.closest > .33 && walk.step < .055, 'Step up in front of the occupied cushion');
    assert.ok(walk.zoom < 3, 'Ease out of the screen lens even when standing immediately');
  }
});
