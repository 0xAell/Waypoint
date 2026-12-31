// Follow the same two boots across the sill in both directions. The
// glove should bear weight against an actual rail while your eye is moving.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(10);
      waypoint.draw();
    });
    // Take the line all the way to the forward edge of the quarter-light.
    // The prior post hit the middle of the pane even though a full-height
    // grab and both step animations worked.
    const sight = await page.evaluate(async () => {
      const { roofEye } = await import('/src/bus/cockpit.ts');
      const { stepRail } = await import('/src/bus/footboard.ts');
      let gap = Infinity;
      for (const side of [-0.035, 0, 0.035])
        for (const sway of [-0.025, 0, 0.025]) {
          const x = roofEye.x + side,
            z = roofEye.z + sway;
          const dx = 1.225 - x,
            dz = -5.46 - z;
          const clearance = (dz * (stepRail.x - x) - dx * (stepRail.z - z)) / Math.hypot(dx, dz);
          gap = Math.min(gap, clearance - 0.023); // raised collars
        }
      return gap;
    });
    assert(sight > 0.015, 'Keep the full quarter-light visible while steering');
    console.log('Sightline margin in mm', Math.round(1000 * sight));
    await page.keyboard.press('q');
    await page.evaluate(() => {
      waypoint.run(110, () => waypoint.city.duty.foot.walk.active);
      waypoint.draw();
    });
    async function pass(side) {
      const r = await page.evaluate(s => {
        const g = waypoint,
          c = g.city,
          d = c.duty,
          f = d.foot,
          T = g.THREE;
        const model = d.model,
          body = model.body,
          cam = c.street.camera;
        const info = { held: 0, shown: 0, onScreen: 0, drift: 0, min: 10, max: 0, shift: 0, boots: 0, slip: 0 };
        let previous, contact;
        const tip = new T.Vector3(),
          p = new T.Vector3(),
          local = new T.Matrix4();
        g.run(1 / 60);
        g.draw();
        for (let i = 0; i < 200 && f.crossingStep; i++) {
          g.run(1 / 60);
          g.draw();
          const arm = f.support?.acting;
          info.boots++;
          if (!arm?.root.visible) {
            previous = undefined;
            continue;
          }
          if (arm.side !== s) throw Error('Wrong hand for this crossing');
          info.shown++;
          const { upper, lower, glove } = arm;
          info.drift = Math.max(
            info.drift,
            Math.abs(upper.scale.y * 0.237 - 0.314),
            Math.abs(lower.scale.y * 0.237 - 0.314),
          );
          const { x, z, radius } = f.support.rail;
          const mesh = glove.root.children[0],
            a = mesh.geometry.attributes.position;
          local.copy(body.matrixWorld).invert().multiply(mesh.matrixWorld);
          const palm = tip.setFromMatrixPosition(local);
          if (previous) info.shift = Math.max(info.shift, previous.distanceTo(palm));
          previous = palm.clone();
          const dist = Math.hypot(palm.x - x, palm.z - z);
          if (dist < 0.23) {
            const pad = glove.pieces.slice(1, 5);
            let highest = 0;
            for (const [, start, end] of pad) {
              let gap = Infinity;
              for (let j = start; j < end; j++) {
                p.fromBufferAttribute(a, j).applyMatrix4(local);
                gap = Math.min(gap, Math.hypot(p.x - x, p.z - z) - radius);
              }
              info.min = Math.min(info.min, gap);
              highest = Math.max(highest, gap);
            }
            if (dist < 0.0001) {
              info.held++;
              info.max = Math.max(info.max, highest);
              if (!contact) contact = palm.clone();
              info.slip = Math.max(info.slip, palm.distanceTo(contact));
              p.copy(palm).applyMatrix4(body.matrixWorld).project(cam);
              if (Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.96 && p.z < 1) info.onScreen++;
            }
          }
        }
        return { ...info, clear: !f.support?.acting?.root.visible };
      }, side);
      console.log(side, r);
      assert(r.held >= 10, 'Use the fixed rail as the body crosses the rising step');
      assert(r.onScreen >= 4 && r.shown >= r.held + 9, 'Reach before closing the fingers');
      assert(r.slip < 0.0005 && r.max < 0.003, 'All four fingers around the post, with no sliding');
      assert(r.min > -0.003, 'Do not pull the fingers through brass');
      assert(r.shift < 0.1 && r.drift < 0.0001, 'No jumping wrist or stretching the arm');
      assert(r.clear, 'Free both hands on the pavement and in the aisle');
    }
    await pass(-1);
    await page.keyboard.press('e');
    await pass(1);
  },
  { viewport: { width: 1000, height: 656 } },
  false,
  false,
);
