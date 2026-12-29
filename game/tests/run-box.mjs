import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const log = await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    const reports = [];
    const ink = [];
    const print = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (this.canvas.width === 512 && this.canvas.height === 184) ink.push([this.canvas, String(args[0])]);
      print.apply(this, args);
    };
    const lens = new T.Raycaster();
    for (let line = 0; line < 3; line++) {
      c.start(line, line, 9, undefined, false, 'local');
      c.act('picture');
      const d = c.duty;
      run(0.31);
      draw();
      if (!c.minimal) throw Error('HUD on');
      const glass = d.model.station.getObjectByName('Run box · display');
      if (!glass) throw Error('No physical stop indicator');
      const map = glass.material.map;
      const read = () =>
        ink
          .filter((v) => v[0] === map.image)
          .map((v) => v[1])
          .slice(-3);
      const first = read();
      for (let x = -2; x <= 2; x++)
        for (let y = -1; y <= 1; y++) {
          const loc = glass.localToWorld(new T.Vector3(x * 0.054, y * 0.035, 0));
          const cam = c.street.camera,
            coord = loc.clone().project(cam);
          if (Math.abs(coord.x) >= 0.985 || Math.abs(coord.y) >= 0.985) throw Error('Box clipped');
          lens.setFromCamera(coord, cam);
          const hit = lens.intersectObject(d.model.body, true).find((t) => {
            for (let v = t.object; v; v = v.parent) if (!v.visible) return false;
            return t.distance < cam.position.distanceTo(loc) - 0.001;
          });
          if (hit) throw Error('Box hidden by ' + (hit.object.name || hit.object.parent.name));
        }
      const version = map.version;
      run(0.25);
      if (map.version !== version) throw Error('Display mutating while still');
      c.act('doors');
      run(17, () => d.coach.clear && d.model.doors > 0.97);
      run(0.32);
      const curb = read();
      c.act('doors');
      run(7, () => d.index === 1);
      run(0.26);
      const leave = read();
      const turns = [];
      for (const t of d.plan.filter((t) => t.turn)) {
        d.s = d.route.wrap(t.s - 13);
        d.index = d.stages;
        d.status = 'approach';
        c.street.console.box.show(d);
        turns.push(read());
      }
      reports.push({ first, curb, leave, turns });
    }
    CanvasRenderingContext2D.prototype.fillText = print;
    return reports;
  });
  for (const { first, curb, leave, turns } of log) {
    assert.match(first[0], /5 AV/);
    assert.equal(first[1], 'HERE');
    assert.equal(curb[1], 'CLEAR');
    assert.match(leave[1], /FT$/);
    assert.match(leave[2], /^\d\d:\d\d$/);
    assert.equal(turns.length, 4);
    assert.match(turns[0][0], /^LEFT +E (79|59) ST$/);
    assert.match(turns[1][0], /^LEFT +MADISON$/);
    assert.match(turns[2][0], /^LEFT +E (96|79) ST$/);
    assert.match(turns[3][0], /^LEFT +5 AV$/);
  }
  console.log(
    'Physical locator clear from the cab across all three routes, twelve verified turns.',
    JSON.stringify(log[0]),
  );
});
