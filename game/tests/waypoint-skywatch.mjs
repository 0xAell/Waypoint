// Use a stopped bus so an ordinary street glance cannot mask the high one.
import assert from 'node:assert/strict';
import { coach } from './album-listeners-fixture.mjs';

await coach(({ board, song }) => {
  const show = (option = '') => {
    const a = board(
      [
        ['June', -0.944, 3],
        ['Kit', 0.944, 3],
      ],
      true,
    );
    const { context, bus, tick } = a;
    bus.v = 0;
    bus.yaw = option === 'return' ? 0 : Math.PI;
    bus.z = -2904;
    bus.x = -3.8;
    context.position = 'aisle';
    context.viewing = true;
    for (let i = 0; i < 270; i++) tick(song(i / 30));
    context.reduced = option === 'reduced';
    const salvo = { x: 106, y: 83, z: -2870, at: 10.48 };
    context.display = option === 'ordinary' ? undefined : [salvo];
    if (option === 'far') salvo.z += 820;
    if (option === 'behind') salvo.z -= 189;
    if (option === 'other') salvo.x = -105;
    if (option === 'blind') a.seats.push({ x: -1.009, z: a.seats[0].z, taken: true });
    const seen = new Set();
    let peak = 0,
      turn = 0,
      frames = 0,
      smile = 0,
      first = Infinity,
      last = 0;
    for (let i = 0; i < 220; i++) {
      const t = 9 + i / 30;
      if (option === 'leave' && i === 67) context.display = undefined;
      const p = tick(song(t));
      if (!p || p.q.listening.kind !== 'display') continue;
      seen.add(p.part.name);
      const look = p.performance;
      peak = Math.max(peak, look.pitch);
      turn = Math.max(turn, -look.yaw * Math.sign(p.q.x));
      smile = Math.max(smile, look.smile);
      first = Math.min(first, t);
      last = t;
      frames++;
    }
    a.end();
    return { seen: [...seen], peak, turn, smile, first, last, frames };
  };
  const june = show();
  console.log(june);
  assert.deepEqual(june.seen, ['June']);
  assert(june.first > 10.47 && june.last < 13.57 && june.frames >= 49);
  assert(june.peak > 0.23 && june.turn > 0.72 && june.smile > 0.21, 'eyes up, turns to the glass and smiles');
  assert.deepEqual(show('other').seen, ['Kit']);
  assert.deepEqual(show('return').seen, ['Kit']);
  assert(show('leave').last < 11.24);
  for (const why of ['far', 'behind', 'blind', 'ordinary', 'reduced']) assert.equal(show(why).frames, 0, why);
});
