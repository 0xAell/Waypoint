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
          let travel = 0,
            back = 0;
          let far = 0,
            low = 2,
            leak = 0;
          for (let i = 0; i < 121; i++) {
            run(0.05);
            travel = Math.max(travel, a.sweep ?? 0);
            back = Math.min(back, a.sweep ?? 0);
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
            travel,
            back,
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
    assert(snow.travel > 2.9 && snow.back < -2.9, 'Both strokes must drive the rubber sound');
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
    assert.equal(quiet.travel - quiet.back, 0);
    assert.equal(sunny.travel - sunny.back, 0);
    assert(fast.travel > 4.49 && fast.back < -4.49);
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
    // Render just the rubber. Nothing connects to the machine's speakers.
    const sweep = await page.evaluate(async () => {
      const { BladeSound } = await import('/src/voyage/blades.ts');
      const rate = 48000,
        ctx = new OfflineAudioContext(2, rate * 5, rate);
      const rubber = new BladeSound(ctx, ctx.destination);
      const at = (t, velocity, gain = 1, wet = true) =>
        ctx.suspend(t).then(() => {
          if (velocity == null) rubber.stop();
          else rubber.update(velocity, gain, wet, 0.1);
          return ctx.resume();
        });
      const actions = [
        at(0.2, 3),
        at(0.6, 0),
        at(1, -3),
        at(1.4, 0),
        at(1.8, 3, 0.2),
        at(2.2, 0),
        at(2.6, 4, 1, false),
        at(3, null),
        at(3.6, 3),
        at(4, 0),
        at(4.8, 0),
      ];
      const data = (await ctx.startRendering()).getChannelData(0);
      await Promise.all(actions);
      let pk = 0;
      for (const v of data) pk = Math.max(pk, Math.abs(v));
      return {
        pk,
        live: rubber.live,
        rms: [0.38, 0.8, 1.14, 1.64, 1.98, 2.76, 3.3, 3.77, 4.42].map(t => {
          let sum = 0;
          for (const v of data.subarray(t * rate, (t + 0.149) * rate)) sum += v * v;
          return Math.sqrt(sum / (0.149 * rate));
        }),
      };
    });
    console.log('Dry and wet contact, rear and front seats', sweep);
    const [out, top, back, rest, seat, dry, reset, againOut, quietEnd] = sweep.rms;
    assert(
      sweep.pk < 0.074 && out > 0.0015 && dry > 0.0015 && back > 0.0015 && againOut > 0.0015,
      'Quiet friction beneath the record',
    );
    assert(seat < out * 0.3 && seat > out * 0.11, 'Level tapers to the back row');
    assert(!sweep.live && Math.max(top, rest, reset, quietEnd) < 0.000085, 'No free-running noise');
    console.log('Two snowfalls, a downpour, dry air, reduced motion and both wiper overrides passed.');
  },
  {},
  false,
  false,
);
