// Keep the optics as continuous as the physical motion when the two
// drivers change places. Inspect the actual meshes on every drawn frame.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1024, 576, async (page) => {
  const { motion, shots } = await page.evaluate(async (capture) => {
    await film.board({ record: 119, seed: 4, sky: 2, at: 23, seek: 23 });
    const { city: c, run, draw, renderer } = waypoint,
      n = c.night,
      d = c.duty,
      m = d.model;
    c.showConsole();
    c.view = 3;
    n.saloon.look('guest');
    run(2.4);
    n.saloon.look('detail');
    run(2);
    const motion = [],
      shots = {};
    function frame(id, snap) {
      draw();
      const front = m.windscreen[0],
        side = m.glassMat,
        mirror = m.finish.wing.glass;
      if (snap && capture) shots[id] = renderer.domElement.toDataURL('image/jpeg', 0.91).split(',')[1];
      const tint = front.visible ? front.material.opacity : 0;
      const beam = m.beams[0].visible ? m.beamMat.uniforms.k.value : 0;
      const wing = mirror.visible ? mirror.material.opacity : 0;
      motion.push({ id, tint, side: side.opacity, beam, wing, road: d.s, driver: !d.relief.operating });
    }
    frame('seat', false);
    n.command('walk');
    let i = 0;
    while (d.relief.operating && i < 480) {
      run(1 / 60);
      i++;
      if (n.returnWalk.reach > 0 || !d.relief.operating) frame('in' + i, i % 10 === 0 || !d.relief.operating);
    }
    if (d.relief.operating) throw Error('Never got to the cab');
    run(0.1);
    frame('cab', true);
    const grip = m.attendant.hands;
    const cuffs = ['Left', 'Right'].map((side) => m.alternate.root.getObjectByName(side + ' driving glove'));
    let held = 0;
    n.command('switch');
    for (let j = 0; j < 100; ++j) {
      run(1 / 60);
      if (j < 12) {
        const both = cuffs.every((glove) => {
          let visible = false;
          m.alternate.root.traverseVisible((o) => {
            if (o.geometry === glove.geometry && o.material?.visible && o.material.opacity > 0.87) visible = true;
          });
          return visible;
        });
        if (both) held++;
      }
      if (j <= 60 || j % 9 === 0) frame('out' + j, j % 18 === 0);
    }
    run(5);
    frame('aisle', false);
    if (held !== 12 || m.alternate.hands !== grip)
      throw Error('Gloves visible on ' + held + '/12 early steps. Same grip ' + (m.alternate.hands === grip));
    if (n.saloon.aisle.hands) throw Error('Release borrowed sleeves once the camera is clear');
    return { motion, shots };
  }, !!out);
  if (out) {
    for (const [name, data] of Object.entries(shots))
      await writeFile(out + '/' + name + '.jpg', Buffer.from(data, 'base64'));
    await writeFile(out + '/optics.json', JSON.stringify(motion, null, 2));
  }
  const inside = motion.slice(0, motion.findIndex((v) => v.id === 'cab') + 1);
  const outside = motion.slice(inside.length - 1);
  const deltas = {};
  for (const k of ['tint', 'beam', 'wing'])
    deltas[k] = Math.max(...inside.slice(1).map((v, i) => Math.abs(v[k] - inside[i][k])));
  for (const k of ['tint', 'beam'])
    deltas[k] = Math.max(deltas[k], ...outside.slice(1).map((v, i) => Math.abs(v[k] - outside[i][k])));
  console.log('Front glass, lamp intensity and mirror changes per frame', deltas, 'samples', motion.length);
  console.log(motion.filter((v) => ['seat', 'cab', 'out0', 'out3', 'out36', 'aisle'].includes(v.id)));
  assert.ok(inside.length > 50);
  assert.ok(
    motion.every((v) => v.side === 0.16),
    'the windows keep the same coating',
  );
  assert.ok(
    inside[0].tint === 0.16 && inside.at(-1).tint === 0 && motion.at(-1).tint === 0.16,
    'clear only at the wheel',
  );
  assert.ok(inside.at(-1).wing === 1 && motion.at(-1).wing === 0, 'roadside glass is live in the driving seat');
  assert.ok(
    deltas.tint < 0.013 && deltas.beam < 0.058 && deltas.wing < 0.085,
    'lighting should ease into the driving position',
  );
});
