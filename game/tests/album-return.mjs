// Run the real aisle and foot controllers in bus space without a renderer.
// Only the outdoor world that Stroll allocates on construction is absent.
import assert from 'node:assert/strict';
import { Box3, Euler, Group, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  plugins: [{
    name: 'on-board-only',
    load(id) {
      if (id.endsWith('/src/borough/stroll.ts')) return 'export class Stroll { active=false; drive(){} dispose(){} }';
    },
  }],
});
const load = name => server.ssrLoadModule('/src/' + name + '.ts');
const dt = 1 / 60;
try {
  const { Foot } = await load('manhattan/foot');
  const { CabFit } = await load('manhattan/seating');
  const { ReliefDriver } = await load('manhattan/reliefDriver');
  const { Aisle } = await load('album/saloon/aisle');
  const { ReturnWalk } = await load('album/saloon/return');
  const { bench, uprights } = await load('bus/saloon');
  Object.assign(globalThis, { innerWidth: 1352, innerHeight: 760 });

  function scene(side = -1, z = .418) {
    const window = { x: side * (z === bench[10] ? .912 : .944), y: .42, z, taken: false };
    const inside = { x: side * (z === bench[10] ? .456 : .503), y: .42, z, taken: true };
    const body = new Group(), cabin = new Group();
    body.add(cabin);
    const d = {
      voyage: { performance: true, canLeave: true },
      relief: new ReliefDriver(), model: { seats: [inside, window], body, cabin }, coach: { people: [] },
      bus: { steer: .38 }, status: 'approach', index: 0, stages: 12, active: true, notice() {},
    };
    const input = {
      lookX: 0, lookY: 0, throttle: 0, reverse: 0, steer: 0, controls() { return this; }, clear() {},
    };
    const foot = d.foot = new Foot(d, { fx() {} });
    foot.aisleView = new Aisle(d, () => {});
    const fit = new CabFit(undefined, { depth: 11, aim: -4, field: 7 });
    const walk = new ReturnWalk(d, fit);
    const camera = new PerspectiveCamera(73, innerWidth / innerHeight, .069, 1900);
    assert.ok(foot.stand());
    foot.window(side);
    assert.equal(foot.passengerSeat, window);
    const handoffs = [];
    const position = () => {
      foot.camera(camera);
      return {
        eye: camera.position.clone(), dir: camera.getWorldDirection(new Vector3()), lens: camera.fov,
      };
    };
    function tick(reduced = false, behind = false) {
      foot.step(dt, input, reduced, false, behind);
      const pose = position();
      walk.after(reduced, () => {
        handoffs.push(pose);
        assert.ok(foot.take(), 'only an operator in the aisle can take the wheel');
      });
      foot.aisleView?.handover();
      return pose;
    }
    return { d, foot, input, walk, tick, position, handoffs, window, inside, fit };
  }

  // The passenger must rise into the footwell and round the occupied
  // cushion. A cut straight to the wheel misses both aisle checkpoints.
  for (const side of [-1, 1]) {
    const { d, foot, walk, tick, position, handoffs, window, inside } = scene(side);
    let prev = position(), crossed = false, passed = false;
    assert.ok(walk.begin());
    assert.ok(!window.visitor && inside.taken && !foot.sitting);
    for (let i = 0; i < 510 && walk.active; ++i) {
      assert.equal(d.relief.position, 'aisle', 'March keeps driving up to the fitted eye');
      const pose = tick(), { eye } = pose;
      assert.ok(eye.distanceTo(prev.eye) < .055, 'continuous forward steps');
      assert.ok(pose.dir.angleTo(prev.dir) < .056, 'ease out of the window view');
      assert.ok(Math.abs(pose.lens - prev.lens) < 3, 'no lens cut');
      if (Math.abs(eye.x - inside.x) < .04 && eye.z > -.3) {
        assert.ok(eye.y > 1.98 && eye.z < inside.z - .29, 'clear the seatmate before crossing');
        crossed = true;
      }
      if (Math.abs(eye.x) < .28 && Math.abs(eye.z + 2) < .045 && eye.y > 2) passed = true;
      prev = pose;
    }
    assert.ok(crossed && passed && inside.taken);
    assert.equal(d.relief.position, 'wheel');
    assert.equal(handoffs.length, 1);
    const [{ eye, dir, lens }] = handoffs;
    assert.ok(eye.distanceTo(new Vector3(-.706, 1.843, -4.093)) < .003, 'user seat depth');
    const target = new Vector3(-.38 * 1.22, .21 - 10 * Math.tan(Math.PI / 45) - 1.843, -10);
    assert.ok(dir.angleTo(target) < .002, 'road, steering and user pitch line up');
    assert.equal(lens, 83);
    tick();
    assert.equal(handoffs.length, 1, 'exactly one takeover');
  }

  const changed = {
    walk: ({ input }) => input.throttle = 1,
    gamepad: ({ input }) => input.steer = -.8,
    look: ({ input }) => input.lookX = .2,
    tilt: ({ input }) => input.lookY = -.18,
    turn: ({ foot, input }) => foot.use('camera', input),
    reset: ({ foot, input }) => foot.use('reset', input),
    wheel: ({ foot }) => foot.take(),
    seat: ({ foot }) => foot.window(-1),
    cancel: ({ walk }) => walk.cancel(),
    alight: ({ d }) => d.relief.exitRequested = true,
    navigation: () => {},
    end: ({ d }) => d.active = false,
    dispose: ({ foot }) => foot.dispose(),
  };
  // Standing or booking the next window releases the old reservation
  // immediately. The body may still be next to the previous seatmate.
  for (const retarget of [false, true]) {
    const { d, walk, foot, tick, input, position, inside } = scene();
    if (retarget) {
      const seat = { x: .944, y: .42, z: 2.027, taken: false };
      d.model.seats.push(seat);
      assert.ok(foot.reserveWindow({ seat, eye: position().eye, aiming: false, fov: 73, step() {}, release() {} }));
    } else foot.use('enter', input);
    assert.ok(walk.begin());
    for (let i = 0; i < 70; i++) {
      const { eye } = tick();
      if (Math.abs(eye.x - inside.x) < .04)
        assert.ok(eye.z < inside.z - .36, 'step round the original neighbour even after a seat change');
    }
  }
  for (const [name, change] of Object.entries(changed)) {
    const trip = scene();
    const { walk, tick, handoffs, d } = trip;
    assert.ok(walk.begin());
    for (let i = 0; i < 82; i++) tick();
    change(trip);
    tick(false, name === 'navigation');
    assert.equal(walk.active, false, name + ' must interrupt the guide');
    walk.after(true, () => assert.fail('late callback after ' + name));
    assert.equal(handoffs.length, 0, name);
    assert.equal(d.relief.position, name === 'wheel' ? 'wheel' : 'aisle', name);
  }
  for (const elapsed of [0, 112]) {
    const { walk, tick, handoffs, d } = scene();
    assert.ok(walk.begin());
    for (let i = 0; i < elapsed; i++) tick();
    tick(true);
    assert.equal(d.relief.position, 'wheel', 'reduced motion takes the wheel on this tick');
    assert.equal(handoffs.length, 1);
  }
  for (const state of ['street', 'wheel', 'inactive', 'exiting']) {
    const { d, walk, window } = scene();
    if (state === 'inactive') d.active = false;
    else if (state === 'exiting') d.relief.exitRequested = true;
    else d.relief.position = state;
    assert.equal(walk.begin(), false, 'do not start while ' + state);
    assert.ok(window.visitor);
  }

  // A portrait player can be in the front stepwell looking all the way
  // back at the passengers. Give the head time to lead the turn.
  {
    Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 });
    const { d, foot, walk, tick, input, fit, handoffs } = scene();
    assert.ok(foot.take() && foot.stand());
    fit.edit('height', 11);
    fit.edit('depth', -8);
    fit.edit('field', 12);
    fit.edit('aim', 4);
    d.status = 'parked';
    d.bus.steer = -.63;
    input.lookX = -foot.yaw;
    input.throttle = 1;
    for (let i = 0; i < 45; i++) tick();
    input.throttle = 0;
    input.lookX = -2.8;
    let pose = tick();
    assert.ok(foot.z < -3.8 && walk.begin());
    for (let i = 0; i < 250 && walk.active; ++i) {
      const prev = pose;
      pose = tick();
      assert.ok(pose.dir.angleTo(prev.dir) < .056, 'no whip pan from the front stepwell');
    }
    assert.equal(handoffs.length, 1);
    assert.equal(d.status, 'parked');
    assert.ok(pose.eye.distanceTo(new Vector3(-.706, 1.953, -4.283)) < .003);
    const drop = 1430 / innerHeight - .63;
    const target = new Vector3(.63 * 1.22, .32 + 10 * Math.tan(Math.PI / 45) - drop - 1.953, -10);
    assert.ok(pose.dir.angleTo(target) < .002, 'preserve handheld cab angle');
    assert.ok(Math.abs(pose.lens - (91 + 4 * drop + 12)) < .001);
    Object.assign(globalThis, { innerWidth: 1352, innerHeight: 760 });
  }

  // The two pilots have the same articulated arms. Keep both gloves on
  // the moving wheel as the spectral coat clears the first-person eye.
  const { Pilot } = await load('bus/driver');
  const { roofEye } = await load('bus/cockpit');
  for (const interrupt of [false, 'turn', 'move', 'cancel']) {
    const { d, foot, walk, input, tick, handoffs } = scene();
    const driver = new Pilot(true), march = new Pilot(true, true), reference = new Pilot(true);
    d.model.driver = driver.root;
    const wheel = new Group();
    d.model.prepareGrip = () => march.offerGrip(driver, wheel);
    driver.root.visible = false;
    d.model.body.add(driver.root, march.root);
    const aisle = foot.aisleView = new Aisle(d, () => {});
    const gloves = ['Left', 'Right'].map(side => march.root.getObjectByName(side + ' driving glove'));
    const coat = march.root.getObjectByProperty('isMesh', true).material;
    const meshes = () => {
      const list = [];
      march.root.traverse(o => { if (o.isMesh) list.push(o); });
      return list;
    };
    const original = meshes();
    const real = gloves.map(o => driver.root.getObjectByName(o.name));
    const before = real.map(o => o.parent.position.clone());
    function heldAt(opacity) {
      march.root.updateMatrixWorld(true);
      const parts = meshes();
      for (const glove of gloves) {
        const grip = parts.find(o => o.geometry === glove.geometry && o.material.colorWrite && o.material.visible && o.material.opacity > opacity);
        assert.ok(grip && grip.matrixWorld.equals(glove.matrixWorld), 'both gloves stay on the moving rim');
      }
    }
    let held = 0, time = 0;
    function spin() {
      time += dt;
      wheel.rotation.z = time * 1.9;
      reference.update(time, dt, wheel.rotation.z, 0, 0, 0);
    }
    assert.ok(walk.begin());
    for (let i = 0; i < 480 && walk.active; i++) {
      spin();
      march.update(time, dt, wheel.rotation.z, 0, 0, 0);
      const { eye } = tick();
      if (!walk.active || eye.distanceTo(roofEye) >= .29) continue;
      assert.equal(coat.visible, false, 'no collar across the lens');
      heldAt(.86);
      held++;
      if (interrupt && held === 13) {
        // During the final sit the wheel must inherit the grip, even
        // if the driver begins steering a fraction of a second early.
        // Only an explicit cancellation leaves March in the seat.
        if (interrupt !== 'cancel') {
          assert.ok(walk.settlingAtWheel);
          if (interrupt === 'turn') input.lookX = .02;
          else input.steer = .9;
          continue;
        }
        walk.cancel();
        for (let j = 0; j < 42; j++) {
          spin();
          march.update(time, dt, wheel.rotation.z, 0, 0, 0);
          const { eye } = tick();
          assert.ok(!walk.active && d.relief.operating, 'the guide stops immediately and March keeps driving');
          heldAt(eye.distanceTo(roofEye) < .3 ? .86 : .28);
        }
      }
    }
    assert.ok(held >= 13);
    assert.equal(handoffs.length, interrupt === 'cancel' ? 0 : 1);
    assert.equal(foot.cabOverlap, 0, 'the lens settles after either outcome');
    assert.deepEqual(meshes(), original, 'no duplicate arms left behind');
    if (interrupt === 'cancel') assert.ok(real.every((o, i) => o.parent.position.equals(before[i])));
    else {
      assert.ok(reference.changingGrip, 'arrive midway through a regrip');
      for (let i = 0; i < 30; i++) {
        for (const hand of real) {
          const goal = reference.root.getObjectByName(hand.name);
          assert.ok(hand.parent.position.distanceTo(goal.parent.position) < .0001,
            'inherit March’s exact grip on a turn and through the following tick');
          const fingers = goal.geometry.attributes.position.array;
          assert.ok(hand.geometry.attributes.position.array.every((v,j) => v === fingers[j]),
            'finish any regrip already in motion');
        }
        spin();
        driver.update(time, dt, wheel.rotation.z, 0, 0, 0);
      }
    }
    aisle.restore();
    const visibleParts = original.filter(o => o.material.colorWrite);
    assert(visibleParts.length >= 12 && coat.visible && visibleParts.every(o => o.material === coat));
    // The depth-only pass must match the parts that were returned,
    // including the gloves. It cannot stand in for a visible hand above.
    const shells = original.filter(o => !o.material.colorWrite);
    assert.equal(shells.length, visibleParts.length);
    for (const shell of shells) {
      assert(shell.parent.material === coat && shell.geometry === shell.parent.geometry);
      assert(shell.renderOrder < shell.parent.renderOrder);
    }
  }

  // A person entering through the front may reach our row while we
  // stand. It is the player's path that yields, never the NPC's booking.
  const { saloonLine } = await load('bus/runner');
  let passing = { distance: Infinity };
  for (const side of [1, -1]) for (const movingSide of [1, -1]) {
    for (const start of [-.56, -.9, -1.42, -1.88, -2.35, -2.67, -3.2, -4]) {
      const { d, tick, walk, handoffs } = scene(side, -1.198);
      const root = new Group(), seat = { x: movingSide * .503, z: 4.394, taken: true };
      d.model.cabin.add(root);
      const rider = { state: 'boarding', seat, fig: { root } };
      const person = { rider };
      if (movingSide < 0) d.coach.extra = person;
      else d.coach.people.push(person);
      root.rotation.y = Math.PI;
      assert.ok(walk.begin());
      for (let i = 0; i < 540 && walk.active; i++) {
        const z = start - 1.2 + i * dt * 1.38;
        root.position.set(saloonLine(z), .42, z);
        const { eye } = tick();
        const distance = Math.hypot(eye.x - root.position.x, eye.z - z - .095);
        if (distance < passing.distance) passing = { distance, side, movingSide, start, i };
      }
      assert.equal(handoffs.length, 1, 'resume after the queue clears');
      assert.equal(rider.seat, seat);
    }
  }
  console.log('Closest boarding passenger', passing);
  assert.ok(passing.distance > .30, 'give a walking passenger room in the aisle');

  // Use the same animated skeletons as the coach. Include the hats,
  // luggage, glasses and gloves in the measurement, not just head centres.
  const { cast, traveler } = await load('album/travelers/cast');
  const { SeatPose } = await load('bus/seatPose');
  const { screens } = await load('album/saloon/screens');
  const point = new Vector3();
  // Include the full brass frame and back cover of each angled screen.
  const cabinet = new Box3(new Vector3(-.312, -.146, -.055), new Vector3(.312, .146, .002));
  const glass = screens.map(s => new Matrix4()
    .makeRotationFromEuler(new Euler(.51, .154 * Math.sign(s.x), 0, 'YXZ')).setPosition(s.x, s.y, s.z).invert());
  let post = Infinity, headroom = Infinity;
  for (const row of [1, 2, 3, 4, 5, 6, 9, 10]) for (const side of [-1, 1]) {
    if (side > 0 && (row === 3 || row === 4)) continue;
    for (const shared of [false, true]) {
      const { walk, tick, inside, handoffs } = scene(side, bench[row]);
      inside.taken = shared;
      assert.ok(walk.begin());
      for (let i = 0; i < 540 && walk.active; i++) {
        const { eye } = tick();
        for (const [x, z] of uprights) post = Math.min(post, Math.hypot(eye.x - x, eye.z - z));
        for (const inverse of glass) headroom = Math.min(headroom, cabinet.distanceToPoint(point.copy(eye).applyMatrix4(inverse)));
      }
      assert.equal(handoffs.length, 1);
    }
  }
  console.log('Nearest upright and screen case', post, headroom);
  assert.ok(post > .22 && headroom > .105, 'round the doorposts and duck under the screens');
  let closest = { distance: Infinity };
  for (const [number, part] of cast) {
    const actor = traveler(part);
    const { fig, acting } = actor;
    const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
    const count = mesh.geometry.attributes.position.count;
    const action = part.score.reduce((best, current) => (current[2] ?? 0) > (best[2] ?? 0) ? current : best);
    for (const [side, z] of [[-1, .418], [1, 4.394]]) {
      const { d, walk, inside, tick, handoffs } = scene(side, z);
      const rider = { state: 'seated', fig, seat: inside };
      d.coach.extra = { rider };
      d.model.cabin.add(fig.root);
      fig.root.position.set(inside.x, inside.y, inside.z);
      fig.onboard = fig.focus = true;
      fig.seatPose = new SeatPose();
      fig.sitTarget = fig.sit = 1;
      fig.seatSide = side;
      const animate = (t, dt) => {
        acting.prepare(d, rider, t, .54, dt, false);
        fig.seatPose.follow(fig, inside, dt);
        fig.update(dt, t);
      };
      for (let i = 0; i < 22; i++) animate(action[0] + i / 20, 1 / 20);
      assert.ok(walk.begin());
      for (let i = 0; i < 480 && walk.active; ++i) {
        const { eye } = tick();
        if (i > 66) continue;
        animate(action[0] + 1.1 + i * dt, dt);
        if (i % 10 !== 0) continue;
        fig.root.updateMatrixWorld(true);
        let gap = Infinity;
        for (let j = 0; j < count; ++j) {
          mesh.getVertexPosition(j, point).applyMatrix4(mesh.matrixWorld);
          gap = Math.min(gap, eye.distanceToSquared(point));
        }
        if (gap < closest.distance ** 2) closest = { number, side, i, distance: Math.sqrt(gap) };
      }
      assert.equal(handoffs.length, 1);
      assert.ok(inside.taken);
    }
    actor.light.dispose();
    fig.dispose();
  }
  console.log(cast.size, 'guests on both sides, closest animated surface', closest);
  assert.ok(closest.distance > .105, 'the lens stays outside all seated guests and their belongings');
} finally {
  await server.close();
}

// --browser also exercises the NightService command in the assembled game.
// The studio advances the same fixed 60 Hz clock with all outputs muted.
if (process.argv.includes('--browser')) {
  const { studio } = await import('../scripts/album/studio.mjs');
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
  await studio(1024, 576, async page => {
    const { report, shots } = await page.evaluate(async capture => {
      await film.board({ record: 119, seed: 4, sky: 2, at: 23, seek: 23 });
      const { city: c, run, draw, THREE: T, renderer } = waypoint;
      const n = c.night, d = c.duty, f = d.foot, body = d.model.body, cam = c.street.camera;
      c.showConsole();
      c.view = 3;
      const guest = n.saloon.neighbor;
      if (!guest || !n.saloon.look('guest')) throw Error('No seated companion');
      run(2.4);
      n.saloon.look('detail');
      run(2);
      const march = body.getObjectByName('Silas March');
      const coat = march.getObjectByProperty('isMesh', true).material;
      const gloves = ['Left', 'Right'].map(side => march.getObjectByName(side + ' driving glove'));
      const shots = {};
      function print(id) {
        draw();
        if (capture) shots[id] = renderer.domElement.toDataURL('image/jpeg', .90).split(',')[1];
      }
      function pose() {
        const inverse = new T.Matrix4().copy(body.matrixWorld).invert();
        return {
          eye: cam.position.clone().applyMatrix4(inverse),
          direction: cam.getWorldDirection(new T.Vector3()).transformDirection(inverse),
          fov: cam.fov,
        };
      }
      print('000-detail');
      const first = n.frame.time;
      const report = { distance: 100, step: 0, turn: 0, zoom: 0, ticks: 0, clipped: false, held: 0 };
      let last = pose();
      const walk = n.rail.node.querySelector('[data-night="walk"]');
      if (!walk || walk.disabled || !walk.checkVisibility()) throw Error('No way to follow the aisle to the cab');
      walk.click();
      if (!n.returnWalk?.active || f.sitting) throw Error('The walk command must release the chair');
      const points = [21, 44, 72, 132, 191, 210, 226, 241, 254];
      for (let i = 1; i <= 520; ++i) {
        run(1 / 60);
        const arrived = !d.relief.operating;
        if (arrived) print('wheel');
        else if (capture && points.includes(i)) print(String(i).padStart(3, '0'));
        else {
          body.updateWorldMatrix(true, false);
          f.camera(cam);
        }
        const p = pose();
        report.step = Math.max(report.step, p.eye.distanceTo(last.eye));
        report.turn = Math.max(report.turn, last.direction.angleTo(p.direction));
        report.zoom = Math.max(report.zoom, Math.abs(last.fov - p.fov));
        report.ticks = i;
        last = p;
        if (arrived) {
          report.grip = Math.max(...gloves.map(glove =>
            glove.parent.position.distanceTo(d.model.driver.getObjectByName(glove.name).parent.position)));
          break;
        }
        if (!n.returnWalk.active) throw Error('Return lost the aisle');
        const head = body.worldToLocal(guest.face.getWorldPosition(new T.Vector3()));
        report.distance = Math.min(report.distance, p.eye.distanceTo(head));
        if (p.eye.distanceTo(new T.Vector3(-.706, 1.843, -4.203)) < .29) {
          if (coat.visible) report.clipped = true;
          for (const glove of gloves) {
            let held = false;
            march.traverseVisible(o => {
              if (o.isMesh && o.geometry === glove.geometry && o.material.colorWrite && o.material.visible && o.material.opacity > .86)
                held = true;
            });
            if (!held) throw Error('Lost grip on the wheel');
          }
          report.held++;
        }
      }
      report.same = d === c.duty && n.frame.number === 119 && n.frame.time > first + 2 &&
        n.conductor.performing && n.travelers.guest === guest && guest.seat.taken;
      report.cab = d.relief.position === 'wheel' && !march.visible && d.model.driver.visible &&
        !d.model.seats.some(seat => seat.visitor) && !n.returnWalk.active && !waypoint.input.onFoot;
      return { report, shots };
    }, !!out);
    if (out) {
      await mkdir(out, { recursive: true });
      for (const [key, bytes] of Object.entries(shots))
        await writeFile(join(out, key + '.jpg'), Buffer.from(bytes, 'base64'));
      await writeFile(join(out, 'walk.json'), JSON.stringify(report, null, 2));
    }
    console.log('From a real guest to the wheel', report);
    assert.ok(report.same && report.cab && report.ticks > 120 && report.ticks < 520);
    assert.ok(!report.clipped && report.distance > .32, 'no visible driver or seatmate clipping');
    assert.ok(report.held >= 5 && report.grip < .0001, 'the wheel stays held through the handoff');
    assert.ok(report.step < .055 && report.turn < .06 && report.zoom < 3, 'no cut at the cab');
    const changed = await page.evaluate(() => {
      const { city: c, run } = waypoint, n = c.night;
      n.command('switch'); run(6);
      n.command('walk'); run(.54);
      if (!n.returnWalk.active) return false;
      n.command('switch'); run(6);
      const changed = !n.returnWalk.active && n.saloon.seated && c.duty.relief.operating;
      n.command('walk'); run(1);
      return changed && n.returnWalk.active;
    });
    assert.ok(changed, 'a request to sit again cancels the first takeover');
    const retreat = await page.evaluate(() => {
      const { city: c, input, run, draw } = waypoint, n = c.night, d = c.duty, m = d.model;
      const optics = () => {
        draw();
        const pane = m.windscreen[0], wing = m.finish.wing.glass;
        return [pane.visible ? pane.material.opacity : 0, wing.visible ? wing.material.opacity : 0,
          m.beams[0].visible ? m.beamMat.uniforms.k.value : 0];
      };
      for (let i = 0; i < 480 && n.returnWalk.active && n.returnWalk.reach < .82; i++) run(1 / 60);
      const before = optics();
      input.lookX = .02;
      run(1 / 60);
      const after = optics();
      if (n.returnWalk.active || !d.relief.operating) throw Error('Looking around should cancel the walk');
      run(.8);
      const clear = optics();
      n.command('walk');
      if (!n.returnWalk.active) throw Error('A cancelled walk can start again');
      return { before, after, clear };
    });
    console.log('Glass, mirror and beam while turning away from the wheel', retreat);
    const { before, after, clear } = retreat;
    assert.ok(before[1] > .95 && clear[1] === 0 && clear[0] === .16, 'clear the cab fully');
    assert.ok([.013, .085, .058].every((limit, i) => Math.abs(after[i] - before[i]) < limit),
      'no jump in tint, mirrors or headlamp scatter on interruption');
    await page.keyboard.press('b');
    assert.ok(await page.evaluate(() => {
      waypoint.run(1 / 60);
      const c = waypoint.city;
      return !c.night.returnWalk.active && c.duty.relief.position === 'wheel' && c.night.frame?.number === 119;
    }), 'B still takes the wheel immediately');
  });
}
