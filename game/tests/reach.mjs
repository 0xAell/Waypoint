import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';

// Use the same dispatch, command and clock as the game. Watch both hands
// in three dimensions. A lever movement is not proof that anyone reached it.
await shift(async (p) => {
  const out = await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    c.start(0, 0, 82, undefined, false, 'local');
    const coach = c.duty.model,
      a = coach.attendant;
    const project = new T.Matrix4(),
      p = new T.Vector3();
    const hub = new T.Matrix4().makeRotationX(-0.914).setPosition(0, 0.849, -0.611).invert();
    function check(message, ok) {
      if (!ok) throw Error(message);
    }
    function observe(key) {
      let worst = 1,
        contact = 1,
        ticks = 0,
        lost = 0,
        free = 0,
        velocity = 0;
      let last;
      for (let i = 0; i < 67; i++) {
        run(1 / 60);
        const h = coach.gesture;
        const who = coach.alternate.root.visible ? coach.alternate : a;
        const [l, r] = who.arms;
        const active = h?.active;
        if (active && active.key !== key)
          throw Error('Unexpected action ' + active.key + ' while expecting ' + key);
        const arm = key.startsWith('select') || key === 'starter' ? r : l;
        const still = arm === r ? l : r;
        const at = p.copy(still.tip.position).applyMatrix4(hub);
        if (Math.hypot(Math.hypot(at.x, at.y) - 0.23, at.z) > 0.001) {
          free++;
        }
        if (last) velocity = Math.max(velocity, last.distanceTo(arm.tip.position) * 60);
        last = arm.tip.position.clone();
        if (!active) continue;
        ticks++;
        const part = arm.tip.children[0].geometry.attributes.position;
        arm.tip.updateMatrix();
        project.multiplyMatrices(hub, arm.tip.matrix);
        for (let j = 0; j < part.count; j++) {
          p.fromBufferAttribute(part, j).applyMatrix4(project);
          worst = Math.min(worst, Math.hypot(Math.hypot(p.x, p.y) - 0.23, p.z) - 0.018);
        }
        if (key === 'starter') {
          const turn = coach.controls.root.getObjectByName('Ignition barrel');
          check('No ignition barrel', turn);
          const angle = turn.rotation.z;
          check('Starter moving before contact', h.travel > 0 || Math.abs(angle + 0.87 * active.from) < 1e-6);
          check('Starter failed to rotate', h.travel < 1 || Math.abs(angle + 0.87 * active.to) < 1e-6);
          const tag = coach.controls.root.getObjectByName('Ignition key');
          turn.updateMatrix();
          tag.updateMatrix();
          const barrel = new T.Matrix4().copy(turn.matrix).invert().multiply(arm.tip.matrix);
          const loop = new T.Matrix4().copy(tag.matrix).invert().multiply(arm.tip.matrix);
          let clearance = 1,
            index = 1,
            thumb = 1,
            bow = 1;
          for (const [digit, start, end] of arm.glove.pieces) {
            for (let j = start; j < end; j++) {
              p.fromBufferAttribute(part, j).applyMatrix4(barrel);
              if (Math.abs(p.x) < 0.014 && Math.abs(p.z) < 0.012) {
                if (digit === 'index') index = Math.min(index, p.y - 0.0095);
                if (digit === 'thumb') thumb = Math.min(thumb, -p.y - 0.0095);
              }
              bow = Math.min(bow, Math.max(Math.abs(p.x) - 0.0205, Math.abs(p.y) - 0.0095, Math.abs(p.z) - 0.014));
              p.fromBufferAttribute(part, j).applyMatrix4(loop);
              clearance = Math.min(
                clearance,
                Math.max(Math.abs(p.x) - 0.0165, Math.abs(p.y + 0.046) - 0.0285, Math.abs(p.z - 0.003) - 0.0045),
              );
            }
          }
          check('Clipped key ' + [angle, bow, i], bow > -0.0004);
          check('Clipped tag ' + [angle, clearance, i], clearance > -0.0004);
          if (h.touch === 1)
            check('Grasp slipped ' + [index, thumb], Math.max(Math.abs(index), Math.abs(thumb)) < 0.0002);
        }
        if (key.startsWith('select') && h.touch === 1) {
          const caps = coach.controls.root.getObjectByName('Transmission keys');
          const q = caps.geometry.attributes.position;
          let front = -1;
          for (let i = active.index * (q.count / 3); i < (active.index + 1) * (q.count / 3); i++)
            front = Math.max(front, q.getZ(i));
          check('Finger missed key face', Math.abs(front - h.goal.z) < 0.0005);
        }
        if (h.touch === 1) {
          const at = p.copy(h.pad).applyMatrix4(arm.tip.matrix);
          const shade = coach.controls.shade.contact;
          check('Missing contact shade on ' + key, shade && shade.point.distanceTo(at) < 0.00001);
          contact = Math.min(contact, at.distanceTo(h.goal));
          if (at.distanceTo(h.goal) > 0.001) lost++;
        }
      }
      check('No physical stroke on ' + key, ticks > 18);
      check('Rim let go on ' + key, !free);
      check('Fingertip missed ' + key, contact < 0.001 && !lost);
      check('Penetrated the rim on ' + key + ' by ' + worst, worst > -0.0016);
      check('Jumped during ' + key + ' at ' + velocity + ' m/s', velocity < 5);
      check('Did not return to wheel', !coach.gesture.active);
      check('Shade remained on ' + key, coach.controls.shade.contact.point.z > 2);
      if (key === 'indicator')
        check('Stalk did not follow signal', Math.abs(coach.controls.stalks.left + c.duty.turn * 0.14) < 0.0001);
      if (key === 'retard')
        check(
          'Retarder stalk did not follow the dial',
          Math.abs(coach.controls.stalks.right + c.duty.gear.retarder * 0.115) < 0.0001,
        );
      return { key, ticks, worst: Math.round(worst * 10000) / 10, contact, speed: +velocity.toFixed(2) };
    }
    run(0.34);
    draw();
    c.act('doors');
    const rows = [observe('doors')];
    c.act('hazards');
    rows.push(observe('hazards'));
    c.act('vent');
    rows.push(observe('vent'));
    c.act('retard');
    rows.push(observe('retard'));
    c.act('lights');
    rows.push(observe('lights'));
    c.act('wiper');
    rows.push(observe('wiper'));
    c.act('one');
    rows.push(observe('indicator'));
    c.act('two');
    rows.push(observe('indicator'));
    c.act('two');
    rows.push(observe('indicator'));
    c.act('beam');
    rows.push(observe('beam'));
    c.start(0, 3, 7, undefined, false, 'local');
    c.act('rearDoor');
    rows.push(observe('rearDoor'));
    c.act('frontDoor');
    rows.push(observe('frontDoor'));
    c.start(0, 0, 82, undefined, true, 'local');
    run(0.3);
    draw();
    c.act('selectD');
    run(0.1);
    check('Rejected command moved hand', !coach.gesture.active);
    for (const engine of [true, false, true]) {
      c.act('starter');
      rows.push(observe('starter'));
      run(2);
      check('Unexpected engine state', c.duty.gear.engine === engine);
    }
    c.duty.operation.checked = true;
    c.duty.gear.psi = 118;
    c.act('doors');
    run(40, () => c.duty.parked);
    check('First stop never cleared', c.duty.parked);
    c.act('doors');
    run(4);
    check('Expected a secured departure', c.duty.index === 1 && c.duty.setBrake);
    c.steering = true;
    for (const k of ['selectR', 'selectN', 'selectD']) {
      c.act(k);
      rows.push(observe(k));
    }
    check('Selecting Drive steered the parked coach', c.duty.setBrake && Math.abs(c.duty.bus.steer) < 0.0001);
    // An explicit steering input still belongs to the seated driver.
    waypoint.input.stick.steer = -0.5;
    run(0.4);
    const held = c.duty.bus.steer;
    waypoint.input.stick.steer = 0;
    run(0.55);
    check('Park brake disabled manual steering', held < -0.1);
    check('Assistance moved the parked wheel', Math.abs(c.duty.bus.steer - held) < 0.0001);
    c.act('slow');
    rows.push(observe('panelPark'));
    check('Automatic lock while still on the parking valve', Math.abs(c.duty.bus.steer - held) < 0.0001);
    waypoint.input.stick.forward = 1;
    run(1.18);
    check('Wheel assist did not resume on departure', c.duty.bus.steer > 0.02);
    waypoint.input.stick.forward = 0;
    // Quick service has no converter creep. Closing the last door should
    // leave the stripe at noon until the driver actually moves away.
    c.start(0, 0, 7, undefined, false, 'local');
    c.act('doors');
    run(40, () => c.duty.parked);
    c.act('doors');
    run(4);
    check('Steered while waiting for power', c.duty.index === 1 && Math.abs(c.duty.bus.steer) < 0.0001);
    waypoint.input.stick.forward = 1;
    run(0.66);
    check('Quick steering failed to resume', c.duty.bus.steer > 0.02);
    waypoint.input.stick.forward = 0;
    c.start(0, 0, 72, undefined, false, 'local');
    c.act('bags');
    run(40, () => !!coach.gesture.active);
    check(
      'Relief driver never reached for the doors',
      coach.alternate.root.visible && coach.gesture.active?.key === 'doors',
    );
    rows.push(observe('doors'));
    // The passenger lift interlock can reject a touch. Only accepted
    // changes should occupy the hand.
    c.start(0, 1, 7, undefined, true, 'local');
    const trip = c.duty;
    c.act('bags');
    run(580, () => trip.status === 'loading' && trip.index === trip.coach.company.access.from);
    c.act('bags');
    run(1.65);
    c.act('ramp');
    run(0.2);
    check('Reached for rejected plate', !coach.gesture.busy);
    c.act('knee');
    rows.push(observe('knee'));
    run(1);
    c.act('ramp');
    rows.push(observe('ramp'));
    c.start(0, 0, 74, undefined, false, 'local');
    run(0.2);
    c.act('doors');
    run(0.23);
    c.act('pause');
    const t = coach.gesture.age;
    run(1);
    check('Moving off the wheel in pause', t === coach.gesture.age);
    c.act('resume');
    run(0.1);
    c.act('bags');
    run(0.08);
    check('New driver inherited the old reach', !coach.gesture.active);
    c.start(0, 0, 73, undefined, false, 'local');
    c.act('lights');
    run(0.18);
    c.act('horn');
    c.act('wiper');
    let peak = 0,
      conflicted = false;
    for (let i = 0; i < 108; i++) {
      run(1 / 60);
      const h = coach.controls.horn;
      peak = Math.max(peak, h.touch);
      if (h.lift > 0 && coach.gesture.busy) conflicted = true;
    }
    check('Horn overlapped or disappeared', peak === 1 && !conflicted);
    c.settings.reduced = true;
    c.act('doors');
    run(0.2);
    check('Reduced motion played', !coach.gesture.busy && !coach.gesture.lift);
    return rows;
  });
  console.table(out);
  assert.equal(new Set(out.map((r) => r.key)).size, 17);
});
