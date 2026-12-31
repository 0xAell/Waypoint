import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const data = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty,
      f = d.fleet;
    const fleet = f.all.filter((a) => a.shuttle);
    const m = fleet[0],
      r = m.shuttle.route;
    const { Crossing } = await import('/src/manhattan/giveWay.ts');
    const { vehicle } = await import('/src/borough/landing.ts');
    const person = new Crossing();
    const driver = m.shuttle;
    const conflict = person
      .update(
        {
          x: m.x - 4.56 * Math.sin(m.yaw) + 1.57 * Math.cos(m.yaw),
          z: m.z - 4.56 * Math.cos(m.yaw) - 1.57 * Math.sin(m.yaw),
        },
        1 / 60,
      )
      .limit(m, 7.81);
    f.draw(m, 0.46, false);
    const live = f.group.getObjectByName('Crosstown · ' + driver.north);
    const lateral = vehicle(m);
    let open = false;
    for (let n = 0; n < 1800 && !open; n++) {
      f.step(d.bus, d.s, d.lat, d.roadTime + n / 15, 1 / 15);
      if (driver.door > 0.99) {
        f.draw(m, 0.6, false);
        open = !!live && live.visible && live.userData.door > 0.99;
      }
    }
    const platforms = c.street.platforms;
    platforms.draw(f, m, false, false, false);
    if (!platforms.people.size) throw Error('No riders for the stopping service');
    for (const { person, skin } of platforms.people.values()) {
      if (!skin.skeleton.bones.includes(person.pupils)) throw Error('Missing shuttle passenger eyes');
    }
    const { x, z, yaw } = m,
      b = d.bus;
    b.x = x + 7.43 * Math.sin(yaw);
    b.z = z + 7.43 * Math.cos(yaw);
    b.yaw = yaw;
    b.v = 8;
    f.step(b, d.s, d.lat, d.roadTime, 1 / 60);
    f.draw(b, 0.5, false);
    const wreck = f.incident.bodies.get(m);
    return {
      count: fleet.length,
      conflict,
      lateral,
      open,
      wreck: !!wreck,
      mass: wreck?.mass,
      physical: wreck?.hz,
      shape: !!live?.visible,
      damage: live?.damage,
    };
  });
  console.log(data);
  assert.equal(data.count, 6);
  assert.equal(data.lateral.hz, 3.65);
  assert.equal(data.conflict, 0);
  assert(data.open && data.shape);
  assert(data.wreck && data.mass > 6000 && data.physical === 3.65);
  assert(data.damage > 0);
});
