import { studio } from '../scripts/album/studio.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const output = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (output) await mkdir(output, { recursive: true });
await studio(1352, 760, async (page) => {
  await page.evaluate(() => film.board({ record: 119, seed: 4, sky: 2, at: 16.2 }));
  const report = await page.evaluate(async (screenshots) => {
    const { city: c, run, THREE: T } = waypoint,
      n = c.night,
      d = c.duty;
    const station = d.model.station,
      log = n.library.log;
    const photos = {};
    const inspect = (label, offset = 0) => {
      if (!screenshots) return;
      photos[label] = film.take(
        {
          space: 'cabin',
          lens: [-0.34 - offset, 1.56, -4.99, -0.29, 1.29, -5.15, 29, 0],
          focus: 0.325,
          iris: 0,
          vignette: 0.1,
        },
        0,
        'image/jpeg',
        0.97,
      );
    };
    const mesh = () => station.getObjectByName('Last ticket');
    const test = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    log.heard(117, 1, 138, 138);
    run(0.12);
    test(!mesh(), 'A skipped second was credited');
    inspect('paper');
    log.heard(117, 0, 1, 138);
    run(0.075);
    const leaf = mesh();
    test(leaf?.isMesh, 'A complete listen should leave a ticket on the duty book');
    const mat = leaf.material,
      map = mat.map,
      sheet = map.image,
      shape = leaf.geometry;
    test(mat.alphaTest > 0 && sheet instanceof HTMLCanvasElement, 'Printed paper has no cutaway');
    let gen = map.version,
      dispose = 0;
    for (const o of [mat, map, shape]) o.addEventListener('dispose', () => dispose++);
    const world = new T.Vector3(),
      corners = shape.getAttribute('position');
    const room = [9, 9, 9, 9, 9];
    // Measure the actual bent mesh through the entire settling motion.
    for (let k = 0; k <= 60; k++) {
      station.updateWorldMatrix(true, true);
      for (let i = 0; i < corners.count; i++) {
        const point = station.worldToLocal(leaf.localToWorld(world.fromBufferAttribute(corners, i)));
        const margins = [point.x - 0.319, 0.523 - point.x, point.z + 1.009, -0.882 - point.z, point.y - 0.8702];
        margins.forEach((v, j) => (room[j] = Math.min(v, room[j])));
      }
      run(1 / 60);
    }
    inspect('tucked');
    test(map.version === gen, 'Reuploaded an unchanged sheet');
    test(Math.min(...room) > 0.0003, 'Sheet goes through the clipboard ' + room.join('/'));
    n.conductor.seek(221);
    run(0.5);
    inspect('wish', 0.042);
    const seed = n.wish.subject;
    test(!!seed, 'Expected the late dandelion');
    const p = seed.geometry.getAttribute('position');
    let floor = 10;
    for (let i = 0; i < p.count; i += 2) {
      station.worldToLocal(seed.localToWorld(world.fromBufferAttribute(p, i)));
      floor = Math.min(floor, world.y);
    }
    test(floor > 0.87135, 'Seed cuts into the slip ' + floor);
    log.heard(92, 0, 129, 129);
    run(0.5);
    test(
      leaf === mesh() && map === leaf.material.map && map.image === sheet && gen < map.version,
      'A second ticket did not reuse its stock',
    );
    gen = map.version;
    n.conductor.seek(68);
    run(1);
    inspect('another');
    test(!log.finished(119) && gen === map.version, 'Seek earned an extra ticket');
    n.command('wheel');
    // Keep the clip on show for the length of the walk, then fold
    // it away before testing the driver's view of the running order.
    const trip = run(9, () => d.relief.position === 'wheel');
    test(trip < 9 && !n.returnWalk.active, 'The driver did not reach the cab');
    run(1);
    inspect('clear');
    test(d.relief.position === 'wheel' && !leaf.visible, 'Ticket covers active route sheet');
    n.command('switch');
    run(2);
    test(d.relief.operating && leaf.visible, 'No ticket after the driver returns to the cabin');
    c.quit();
    test(dispose === 3 && !leaf.parent?.parent && !mesh(), 'Paper remained on ordinary shift');
    return { room, floor, photos, dispose };
  }, !!output);
  assert.equal(report.dispose, 3);
  console.log(
    'Margins in millimetres',
    report.room.map((v) => (v * 1000).toFixed(2)),
    'seed height',
    report.floor,
  );
  if (output)
    for (const [title, b64] of Object.entries(report.photos))
      await writeFile(output + '/' + title + '.jpg', Buffer.from(b64, 'base64'));
});
