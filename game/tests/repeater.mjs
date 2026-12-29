import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const codes = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    run(0.3);
    draw();
    const { duty: d, street: s } = c,
      { bus: b, fleet: f } = d,
      res = [];
    const sample = f.all.find((c) => c.speed > 1);
    for (const side of [-1, 1]) {
      const pod = s.model.body.getObjectByName(side < 0 ? 'Left traffic repeater' : 'Right traffic repeater');
      if (!pod) throw Error('Mirror is missing the warning lamp');
      const nav = c.cab.road.querySelector(side < 0 ? '.ms-left' : '.ms-right');
      const read = () => {
        run(0.14);
        draw();
        res.push([nav.dataset.watch ?? '', pod.visible, pod.visible && pod.material.color.g > 1]);
      };
      const before = f.all;
      f.all = [
        { ...sample, x: b.x + Math.cos(b.yaw) * side * 3.14, z: b.z - Math.sin(b.yaw) * side * 3.14, yaw: b.yaw, v: 9 },
      ];
      d.turn = 0;
      read();
      d.signal(side);
      read();
      f.all = [];
      run(0.21);
      read();
      f.all = before;
    }
    return res;
  });
  for (let i = 0; i < 2; i++)
    assert.deepEqual(codes.slice(i * 3, (i + 1) * 3), [
      ['alongside', true, true],
      ['alongside', true, false],
      ['', false, false],
    ]);
  console.log('Twin blind zone repeaters and accessible mirror cues', codes);
});
