// Weather at the glass follows the scene. Steering and tyre grip follow
// the timetable. Cueing a sunny record must not release a parked brake.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(
  async page => {
    await page.evaluate(() => {
      waypoint.run(0.04);
      waypoint.draw();
    });
    await page.locator('.wp-play').click();
    await page.evaluate(async () => {
      const { city: c } = waypoint;
      await c.night.conductor.ready;
      waypoint.run(0.62);
      waypoint.draw();
    });
    await page.keyboard.press('b');
    await page.evaluate(() => {
      waypoint.run(9.24);
      waypoint.draw();
    });
    const ride = async (number, mode = 1, reduced = false) =>
      page.evaluate(
        async ({ number, mode, reduced }) => {
          const { city: c, run, draw } = waypoint,
            d = c.duty,
            a = d.model.windshield,
            n = c.night,
            p = n.conductor;
          c.settings.reduced = reduced;
          d.operation.wiper = mode;
          if (n.frame?.number !== number) {
            p.select(number, 'all', 16);
            await p.ready;
            run(9);
            draw();
          }
          let far = 0,
            low = 2,
            leak = 0;
          for (let i = 0; i < 121; i++) {
            run(0.05);
            far = Math.max(far, a.left.rotation.z);
            low = Math.min(low, a.left.rotation.z);
            leak = Math.max(leak, Math.abs(a.left.rotation.z + a.right.rotation.z));
          }
          draw();
          const u = a.glass.material.uniforms,
            s = a.window.material.uniforms;
          return {
            number: n.frame.number,
            air: d.voyage.performance.worlds.world.setting.air,
            off: a.left.rotation.z,
            far,
            low,
            leak,
            auto: a.glass.visible,
            side: a.window.visible,
            amount: u.amount.value,
            frost: u.freeze?.value,
            sideFrost: s.freeze?.value,
            wet: d.bus.wetness,
            ice: d.bus.ice,
            wiper: d.operation.wiper,
            seed: d.seed,
            brake: d.setBrake,
            time: u.seconds.value,
            place: n.frame.blend,
          };
        },
        { number, mode, reduced },
      );
    const snow = await ride(117);
    console.log('Snow', snow);
    assert.equal(snow.air, 'snow');
    assert(
      snow.auto && snow.side && snow.far > 1.46 && snow.low < 0.09,
      'Automatic wipers missed the snow outside our window',
    );
    assert.equal(snow.frost, 1);
    assert.equal(snow.sideFrost, 1);
    const rain = await ride(85);
    console.log('Rain', rain);
    assert.equal(rain.air, 'rain');
    assert(rain.auto && rain.side && rain.far > 1.46 && rain.low < 0.09);
    assert(rain.amount > snow.amount);
    assert.equal(rain.frost, 0);
    const off = await ride(85, 0);
    assert(off.auto && off.off < 0.08, 'manual Off finishes the current stroke');
    const sunny = await ride(110);
    assert.equal(sunny.air, 'seeds');
    assert(!sunny.auto && !sunny.side && sunny.off < 0.08, 'A dry sky left the sensor wet');
    const fast = await ride(110, 3);
    assert(!fast.auto && fast.far > 1.46 && fast.off !== sunny.off, 'Dry manual test');
    const quiet = await ride(83, 1, true);
    assert(quiet.auto && quiet.frost === 1 && quiet.far < 0.08 && quiet.time === 0);
    const again = await ride(83);
    assert(again.auto && again.far > 1.46, 'Auto should resume after reduced motion');
    for (const frame of [snow, rain, off, sunny, fast, quiet, again]) {
      assert.equal(frame.leak, 0);
      assert.equal(frame.seed, snow.seed);
      assert.equal(frame.wet, snow.wet);
      assert.equal(frame.ice, snow.ice);
      assert.equal(frame.brake, snow.brake);
      assert.equal(frame.place, 1);
    }
    console.log('Two snowfalls, a downpour, dry air, reduced motion and both wiper overrides passed.');
  },
  {},
  false,
  false,
);
