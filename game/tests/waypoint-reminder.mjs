// Cal boards at E 92. Inez has the very same stop. Only Cal asked for a heads-up.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(
  async page => {
    const advance = (s, gate = '') =>
      page.evaluate(
        ([s, gate]) => {
          const w = waypoint,
            d = w.city.duty,
            index = d?.index;
          const ok = () =>
            gate === 'pole'
              ? d.gap.can && d.status === 'approach' && d.bus.v < 0.055
              : gate === 'clear'
                ? d.status === 'loading' && d.parked && d.operation.canClose
                : gate === 'ask'
                  ? d.notes.asked
                  : gate === 'away'
                    ? d.index !== index
                    : gate === 'last'
                      ? d.notes.requested(d.index, d.guidance.remaining)
                      : false;
          w.run(s, ok);
          w.draw();
          if (gate && !ok()) throw Error(gate + ' blocked at ' + d.index + ' ' + d.status + ' ' + d.s);
        },
        [s, gate],
      );
    const inspect = () =>
      page.evaluate(() => {
        const { city: c, THREE: T } = waypoint,
          d = c.duty,
          n = d.notes,
          b = c.street.console.box;
        const stub = d.model.station.getObjectByName('Passenger reminder');
        const glass = d.model.station.getObjectByName('Run box · display');
        const place = (o, x = 0, y = 0) => {
          const p = o.localToWorld(new T.Vector3(x, y, 0)).project(c.street.camera);
          return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
        };
        const on = stub?.visible;
        return {
          name: n.patron,
          to: n.alertText,
          asked: n.asked,
          helped: n.helped,
          remaining: d.guidance.remaining,
          paper: on ? place(stub) : null,
          ink: stub?.userData.legend,
          button: place(glass, 0.057, -0.021),
          door: b.second,
          clock: b.third,
          flash: d.flash,
          warning: d.rough + d.crashes + d.red + d.missed + d.tows,
          console: c.street.console.busy,
          // Keep the accessible status node even when the paper carries the text.
          duplicate: !!document.querySelector('.ms-letter[data-city=remind]')?.offsetWidth,
          overlay: getComputedStyle(document.querySelector('.ms-road .ms-note')).clipPath === 'none',
          events: d.coach.company.responses.filter(x => x.event === 'thanks').map(x => x.name),
          hand: d.model.gesture.active?.key,
        };
      });
    const press = async xy => {
      const [x, y] = xy;
      const { width, height } = page.viewportSize();
      assert(x >= 0 && x < width && y >= 0 && y < height);
      await page.touchscreen.tap(x, y);
      await advance(0.19);
    };
    await page.evaluate(() => {
      const c = waypoint.city,
        begin = c.start.bind(c);
      c.start = (line, sky, _seed, ...args) => begin(line, sky, 87, ...args);
    });
    await advance(0.04);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await advance(0.62);
    await page.keyboard.press('b');
    await advance(9.24);
    assert.equal((await inspect()).paper, null);
    for (const idx of [1, 2]) {
      await page.keyboard.down('w');
      await advance(84, 'pole');
      await page.keyboard.up('w');
      await advance(0.25);
      const stop = await inspect();
      assert.equal(stop.door, 'OPEN DOORS');
      await press(stop.button);
      if (idx === 1) {
        await advance(24, 'ask');
        await advance(1);
        const asked = await inspect();
        assert.equal(asked.name, 'Cal', 'Use the name on the actual ticket');
        assert.equal(asked.to, 'Neue Galerie');
        assert(asked.paper && /Cal/.test(asked.ink) && /Neue Galerie/.test(asked.ink));
        assert(!asked.overlay);
        assert.equal(asked.door, 'BOARDING');
        await press(asked.paper);
        assert.equal((await inspect()).helped, false, 'too soon');
      }
      await advance(50, 'clear');
      await advance(0.25);
      const ready = await inspect();
      assert.equal(ready.door, 'CLOSE DOORS');
      await press(ready.button);
      await advance(15, 'away');
      await advance(0.42);
      assert.equal((await inspect()).helped, false);
    }
    await page.keyboard.down('w');
    await advance(62, 'last');
    await advance(0.24);
    for (const [width, height] of [
      [1350, 772],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await advance(0.2);
      const a = await inspect();
      console.log(width, height, a.paper, a.clock, a.remaining);
      assert(a.remaining > 60 && a.remaining <= 112);
      assert.equal(a.clock, 'REMIND');
      assert(a.paper && a.paper[0] > width * 0.5 && a.paper[0] < width && a.paper[1] > height * 0.435);
      assert(!a.helped && !a.console);
      assert(!a.duplicate,'Single physical reminder in the clean touch view');
    }
    const ready = await inspect();
    await press(ready.paper);
    const called = await inspect();
    assert(called.helped && !called.console && !called.overlay);
    assert.deepEqual(called.events, ['Cal']);
    assert.equal(called.hand, 'announce');
    assert.equal(called.clock, 'REMIND', 'Keep the key lit until the finger reaches it');
    await advance(0.7);
    assert.match((await inspect()).ink, /Thank/);
    await press(ready.button);
    await advance(3.1);
    const done = await inspect();
    assert(!done.paper && done.clock !== 'REMIND' && done.helped && !done.console);
    await advance(90, 'pole');
    await page.keyboard.up('w');
    await advance(0.3);
    const stop = await inspect();
    assert.equal(stop.door, 'OPEN DOORS');
    assert.equal(stop.warning, 0);
    console.log('Cal thanked Evelyn on the approach. Doors remained independent.');
  },
  { hasTouch: true },
  false,
  false,
);
