import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const aim = await p.evaluate(() => {
    const { city: c, run, draw, input, THREE: T } = waypoint;
    c.start(0, 1, 24, undefined, true, 'local', true);
    const d = c.duty,
      q = d.coach,
      cam = c.street.camera;
    c.act('starter');
    run(2.8);
    input.stick.hold = true;
    run(1.11);
    input.stick.hold = false;
    run(0.4);
    c.act('doors');
    run(25, () => !!q.reader.active);
    if (!q.reader.active) throw Error('No transfer request');
    c.act('desk');
    input.lookX = -1.02;
    input.lookY = 0.39;
    run(0.32);
    draw();
    const head = d.model.root.getObjectByName('Fare window');
    if (!head) throw Error('No physical register');
    Object.assign(window, { d, q, head });
    const pos = head.getWorldPosition(new T.Vector3());
    const projection = pos.clone().project(cam);
    const ray = new T.Raycaster();
    ray.setFromCamera(projection, cam);
    ray.far = cam.position.distanceTo(pos);
    const obstacle = ray.intersectObject(d.model.root, true).find((h) => {
      if (h.distance > ray.far - 0.001 || h.object === head || h.object.userData.glass) return false;
      for (let x = h.object; x; x = x.parent) if (!x.visible) return false;
      return true;
    });
    if (obstacle) throw Error('Obstructed register ' + obstacle.object.name);
    const x = ((1 + projection.x) * innerWidth) / 2,
      y = ((1 - projection.y) * innerHeight) / 2;
    return { x, y, status: head.userData.legend, front: document.elementFromPoint(x, y).tagName };
  });
  assert.equal(aim.front, 'CANVAS', JSON.stringify(aim));
  assert.match(aim.status, /DATE/);
  await p.mouse.click(aim.x, aim.y);
  const x = await p.evaluate(() => {
    waypoint.run(0.91);
    waypoint.draw();
    const read = head.userData.legend,
      receipt = q.reader.record;
    waypoint.run(31, () => q.clear);
    waypoint.draw();
    return { read, receipt, paid: q.paid, tap: q.tap, report: head.userData.legend };
  });
  console.log(aim, x);
  assert.equal(x.receipt.by, 'driver');
  assert.match(x.read, /VALID/);
  assert.equal(x.paid + x.tap, 5);
  assert(x.report.includes(String(x.paid)) && x.report.includes(String(x.tap)));
});
