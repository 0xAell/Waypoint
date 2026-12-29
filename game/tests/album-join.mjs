// Share a particular seat from the other side of the coach. Keep the
// physical guest available while the bus is in motion, without seeking.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1280, 720, async (page) => {
  await page.evaluate(() => film.board({ record: 117, seed: 4, sky: 2, at: 24.5 }));
  await page.evaluate(() => {
    waypoint.city.minimal = false;
    waypoint.city.view = 3;
    waypoint.run(0.13);
  });
  const act = async (key, label, time) => {
    const v = await page.evaluate(
      ({ key, time }) => {
        const { city: c, run } = waypoint,
          d = c.duty,
          n = c.night;
        const b = (k) => document.querySelector('.night-rail [data-night="' + k + '"]');
        if (key) {
          const el = b(key);
          if (!el || el.hidden || el.disabled) return { missing: key };
          el.click();
        }
        run(time);
        waypoint.draw();
        const seat = d.foot.passengerSeat;
        const local = b('guest'),
          switcher = b('switch');
        return {
          button: local.checkVisibility() && !local.hidden ? local.getAttribute('aria-label') : '',
          call: switcher.checkVisibility() && !switcher.hidden ? switcher.getAttribute('aria-label') : '',
          book: d.model.seats.filter((s) => s.visitor).length,
          side: Math.sign(seat?.x || 0),
          guest: n.saloon.neighbor?.name,
          attention: n.travelers.visit?.passenger.acting.player,
          visible: !n.rail.dim,
          performing: n.conductor.performing,
          number: n.frame?.number,
          t: n.frame?.time,
          mode: n.saloon.looking,
          guide: n.saloon.current?.inPlace,
          walk: d.relief.position,
        };
      },
      { key, time },
    );
    console.log(label, v);
    if (out) await page.screenshot({ path: out + '/' + label + '.jpg', quality: 91 });
    assert.equal(v.number, 117);
    assert.ok(v.performing);
    assert.equal(v.book, v.walk === 'wheel' ? 0 : 1);
    return v;
  };
  const local = await act(null, 'local', 0.18);
  assert.equal(local.guest, 'Marek Vale');
  const other = await act('lighter', 'opposite', 5);
  assert.equal(other.guest, undefined);
  assert.equal(other.side, -local.side);
  assert.match(other.button, /Join Marek/);
  const walk = await act('guest', 'meet', 0.19);
  assert.equal(walk.side, local.side);
  const welcome = await page.evaluate(() => {
    const { city: c, run, THREE: T } = waypoint, n = c.night, d = c.duty;
    const cam = new T.PerspectiveCamera(73, innerWidth / innerHeight, .069, 1900);
    let held = 0, settled = 0, turn = 0, last, copy = false, returned = false;
    n.rail.seenMove = performance.now() - 7450;
    for (let i = 0; i < 330; i++) {
      run(1 / 60);
      d.model.body.updateWorldMatrix(true, false);
      d.foot.camera(cam);
      const aim = cam.getWorldDirection(new T.Vector3());
      if (last) turn = Math.max(turn, aim.angleTo(last));
      last = aim;
      if (!n.saloon.settledNeighbor) continue;
      settled++;
      // A landmark is slipping behind this side of the coach when the
      // guest looks away. The next cue brings the view back to the TV.
      if (settled > 34) {
        const ride = n.saloon.current;
        ride.scene.azimuth = 1.89;
        ride.panorama = Math.max(0, Math.min(1, 1 - (settled - 114) / 95));
      }
      const face = n.saloon.neighbor.face.getWorldPosition(new T.Vector3());
      face.y += .068;
      face.project(cam);
      const near = Math.abs(face.x) < .4 && Math.abs(face.y) < .44 && Math.abs(face.z) < 1;
      if (near && n.travelers.visit.passenger.acting.player > .65) held++;
      returned = settled > 150 && !near;
      if (settled === 34) {
        // A scenic ride has no recording. Supply a test cue just to the
        // readout and verify the visible caption sits below both eyes.
        const f = n.conductor.frame;
        n.conductor.frame = { ...f, cue: { start: f.time, end: f.time + 2, text: 'Next stop' } };
        n.rail.step(0, true, false, false);
        const label = n.rail.node.querySelector('.nr-copy');
        copy = label.checkVisibility() && label.getBoundingClientRect().top > (1 - face.y) * .5 * innerHeight;
        n.conductor.frame = f;
      }
    }
    return { held, turn, copy, returned, mode: n.saloon.looking };
  });
  console.log('Companion in the seated lens', welcome);
  assert.ok(welcome.held > 35 && welcome.turn < .06, 'meet the eyes for a beat from the actual chair');
  assert.ok(welcome.copy && welcome.returned && welcome.mode === 'auto', 'keep the caption and resume Auto');
  const joined = await act(null, 'back', 0);
  assert.ok(joined.visible, 'The controls should wake when the greeting is ready');
  assert.equal(joined.guest, local.guest);
  assert.ok(joined.guide);
  assert.ok(joined.t > local.t + 9.9);
  const look = await act('guest', 'hello', 3.4);
  assert.equal(look.mode, 'guest');
  assert(look.attention > 0.65, 'No acknowledgement when we look up from the TV');
  const details = await act('guest', 'detail', 3.4);
  assert.equal(details.mode, 'detail');
  const wheel = await act('wheel', 'cab', 0.35);
  assert.match(wheel.call, /Join Marek/);
  const aboard = await act('switch', 'along', 6);
  assert.equal(aboard.guest, local.guest);
  assert.ok(aboard.guide);

  const choices = await page.evaluate(() => {
    const { city: c, run, input } = waypoint, n = c.night, s = n.saloon, foot = c.duty.foot;
    const join = (view = 'auto') => {
      n.command('lighter');
      run(4);
      if (!s.invitation) throw Error('Marek has no open window seat');
      n.command(view);
      n.command('guest');
      run(1 / 60);
    };
    const arrived = () => {
      for (let i = 0; i < 260 && !s.settledNeighbor; i++) run(1 / 60);
      if (!s.settledNeighbor) throw Error('No arrival beside Marek');
      run(.26);
    };
    join();
    arrived();
    input.lookX = .08;
    run(1 / 60);
    const yaw = foot.yaw;
    run(3);
    const free = s.looking === 'free' && Math.abs(yaw - foot.yaw) < .001;
    join();
    n.command('window');
    arrived();
    run(2);
    const manual = s.looking === 'window' && foot.yaw > 1;
    const retained = [];
    for (const view of ['screen', 'window', 'free', 'film']) {
      join(view);
      arrived();
      retained.push(s.looking);
      if (s.looking === 'film' && foot.yaw < -1) throw Error('Guest took over the film');
    }
    c.settings.reduced = true;
    join();
    const instant = !!s.settledNeighbor && s.looking === 'auto' && foot.yaw > -1;
    c.settings.reduced = false;
    return { free, manual, retained, instant };
  });
  console.log('Passenger view through Join', choices);
  assert.deepEqual(choices, { free: true, manual: true, retained: ['screen', 'window', 'free', 'film'], instant: true });

  const reply = await page.evaluate(async () => {
    await film.board({ record: 98, seed: 4, at: 23, seek: 38, actions: [[.7, 'night lighter']] });
    const { city: c, run } = waypoint, n = c.night, foot = c.duty.foot;
    const guest = n.saloon.neighbor, seat = foot.passengerSeat;
    if (!guest || seat.x < 0) throw Error('Missing postman beside the right window');
    const acting = n.travelers.visit.passenger.acting;
    n.command('guest');
    run(3);
    n.command('guest');
    run(11.5);
    const offset = seat.z - foot.z, together = acting.beside;
    n.command('guest');
    run(1.5);
    return { offset, together, looking: n.saloon.looking, answer: acting.welcome, same: n.saloon.neighbor === guest };
  });
  console.log('The postman at the right window', reply);
  assert.ok(reply.offset > .27 && reply.together && reply.same, 'the letter close-up preserves the first meeting');
  assert.ok(reply.looking === 'guest' && reply.answer > 2, 'the postman answers when we look up');
});
console.log('Shared free window at speed without a skipped phrase.');
