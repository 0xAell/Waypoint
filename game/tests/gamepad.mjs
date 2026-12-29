import assert from 'node:assert/strict';

export async function connect(page) {
  await page.evaluate(() => {
    const gamepad = {
      index: 1,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      mapping: 'standard',
    };
    const wire = { visible: true, blocked: false, gamepad };
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => {
        if (wire.blocked) throw Error('Gamepad disabled in frame');
        return wire.visible ? [null, gamepad] : [];
      },
    });
    const controller = waypoint.controller;
    const sample = (buttons = {}, axes = [], frames = 1, dt = 1 / 60) => {
      for (let i = 0; i < 17; i++) {
        const b = gamepad.buttons[i];
        b.value = buttons[i] ?? 0;
        b.pressed = b.value > 0.5;
      }
      gamepad.axes = [0, 1, 2, 3].map((i) => axes[i] ?? 0);
      for (let i = 0; i < frames; i++) controller.update(dt);
    };
    const tap = (id) => {
      sample({ [id]: 1 });
      sample();
    };
    const focus = () => document.activeElement?.outerHTML.slice(0, 97);
    const check = (condition, message) => {
      if (!condition) throw Error([message, g.mode, j.phase, focus()].join(' · '));
    };
    const seek = (selector) => {
      for (let i = 0; i < 140; i++) {
        if (document.activeElement?.matches(selector)) return;
        tap(5);
      }
      throw Error('Cannot focus ' + selector + ' from ' + j.phase + ' · ' + focus());
    };
    Object.assign(window, { sample, tap, seek, check, focusText: focus, wire, e: waypoint.input });
  });
}

export async function gamepad(page, reload) {
  await connect(page);
  await page.evaluate(() => {
    const active = () => document.documentElement.classList.contains('gamepad');
    wire.blocked = true;
    sample({ 0: 1 });
    wire.blocked = false;
    wire.gamepad.mapping = '';
    sample({ 0: 1 });
    check(g.mode === 'title' && !active(), 'Ignore unsupported pads');
    wire.gamepad.mapping = 'standard';
    sample({}, [0.08, 0.1, 0.08, -0.11], 20);
    check(!active(), 'Ignore stick drift');
    tap(8);
    check(
      active() && document.querySelector('.bindings-card[open] [data-pad-ready]')?.textContent === 'Gamepad connected',
      'Open controls',
    );
    sample({ 7: 0.63 }, [0, 0, 0.2, 0.85]);
    check(
      document.querySelector('[data-pulse="7"].live') &&
        document.querySelector('[data-stick="1"]').getAttribute('transform') !== 'translate(0 0)',
      'Live readout',
    );
    sample();
    seek('[data-slot="0"]');
    tap(0);
    tap(3);
    check(document.querySelector('[data-slot="0"] kbd')?.textContent === 'Y', 'Swap interact');
    check(document.querySelector('[data-slot="3"] kbd')?.textContent === 'A', 'Swap journal');
    tap(0);
    tap(9);
    check(!document.querySelector('.key-capture') && document.querySelector('.bindings-card[open]'), 'Cancel capture');
    seek('[data-panel="feel"]');
    tap(0);
    seek('[data-tune="southpaw"]');
    tap(0);
    tap(1);
    check(!document.querySelector('dialog[open]'), 'Close controls');
  });
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('gamepad')), false);
  await reload();
  await connect(page);
  await page.evaluate(() => {
    document.querySelector('#hud .story-start').focus()
    sample({ 0: 1 }, [], 40);
    check(j.phase === 'intro' && j.index === 0, 'One press, one intro line');
    sample();
    tap(0);
    check(j.index === 1, 'Step forward');
    sample({}, [0, 0, 0, -1]);
    sample();
    r(0.1);
    check(j.phase === 'walk', 'Walk from intro');
    const z = j.driver.z;
    sample({}, [0.42, 0.3, 0.0, -0.64]);
    const x = e.controls().throttle;
    check(x > 0.48 && x < 0.62 && e.stick.x > 0 && e.stick.y > 0, 'Stick swap and radial response');
    r(0.36);
    sample();
    check(j.driver.z < z && e.lookX < 0, 'Movement and look on foot');
    const key = document.querySelector('.learn [data-hint=J]');
    check(key.textContent === 'A', 'Mapped journal hint');
    tap(0);
    check(j.phase === 'book', 'Open journal with remapped button');
    tap(15);
    check(document.activeElement.dataset.do === 'tab:1', 'D-pad moves to next chapter');
    tap(0);
    check(document.querySelector('[data-do="tab:1"].selected'), 'Open ledger');
    tap(1);
    check(j.phase === 'walk', 'Close journal');
    tap(2);
    r(0.15);
    check(j.driver.y > 0, 'Wingbeat');
    tap(9);
    check(j.paused && document.activeElement.dataset.do === 'resume', 'Pause selects safe action');
    seek('[data-do="locker"]');
    tap(0);
    check(!!document.querySelector('dialog[open] .case-page'), 'Reach save desk');
    tap(1);
    tap(9);
    check(!document.querySelector('dialog[open]') && !j.paused, 'Close save and unpause');
    sample({}, [0, 0, 0.7, -0.5]);
    wire.visible = false;
    sample();
    check(e.controls().throttle === 0 && e.controls().steer === 0 && j.paused, 'Unplug clears input and pauses');
    wire.visible = true;
    tap(9);
    check(!j.paused, 'Reconnect');
    tap(8);
    seek('[data-defaults]');
    tap(0);
    seek('[data-revert]');
    tap(0);
    seek('[data-panel="feel"]');
    tap(0);
    seek('[data-defaults]');
    tap(0);
    seek('[data-revert]');
    tap(0);
    tap(1);
    tap(9);
    check(!j.paused && document.querySelector('.learn [data-hint=J]').textContent === 'Y', 'Restore play layout');
    sample({}, [0.71, -0.71, 0.8, 0.3]);
    check(Math.abs(Math.hypot(e.stick.steer, e.stick.forward) - 1) < 1e-6, 'Round stick gate');
    sample();
    tap(12);
    check(!!document.activeElement.closest('.mission,.near'), 'Pick walking target');
    tap(1);
    sample();
    check(!document.activeElement.closest('.mission,.near'), 'Clear target');
    sample({}, [0, -0.82]);
    waypoint.controller.pad.blur();
    sample({ 0: 1 }, [0, -1]);
    check(e.stick.forward === 0, 'Refocus requires neutral');
    sample();
    sample({}, [0, -0.9]);
    check(e.stick.forward > 0.7, 'Release restores input');
    sample();
  });
  console.log(
    'Gamepad · standard layout, live readout, swaps, radial gate, journal, walking, saves, unplug and focus recovery',
  );
  await page.evaluate(() => {
    landing(2);
    sample();
    tap(4);
    check(j.phase === 'camera', 'Take out camera');
    tap(2);
    check(j.field.cam.selfie, 'Self portrait');
    r(0.05);
    const before = j.field.cam.zoom;
    sample({ 7: 0.75 }, [], 35);
    sample();
    r(0.05);
    check(j.field.cam.zoom > before, 'Repeat trigger zoom');
    tap(5);
    check(j.field.cam.freeze, 'Hold the scene');
    tap(4);
    check(j.field.cam.pose !== 0, 'Pose');
    tap(15);
    check(j.field.cam.stock !== 0, 'Change film');
    tap(1);
    check(j.phase === 'walk', 'Put camera away');
    act('air');
    r(0.1);
    r(40, () => j.phase === 'post');
    sample();
    check(j.phase === 'post' && document.activeElement.matches('.air-ticket'), 'Select air route');
    tap(0);
    check(j.phase === 'air', 'Take off');
    sample({ 0: 1 }, [0.7, -0.7]);
    r(0.22);
    check(e.space && j.air.flight.boost > 0 && e.controls().steer < 0, 'Glide and boost');
    sample();
    tap(2);
    check(j.air.flight.assist, 'Let Marigold steer');
    tap(1);
    check(j.phase === 'post', 'Back to routes');
    tap(1);
    check(j.phase === 'walk', 'Return to ground');
    for (let i = 0; i < 9; i++) j.pass.notes.add(i);
    j.pass.press.visited = true;
    j.pass.press.turned = true;
    j.typeset();
    sample();
  });
  await page.waitForSelector('.chase button:enabled', { timeout: 6000 });
  await page.evaluate(() => {
    sample();
    seek('[data-position="0"]');
    const order = JSON.stringify(j.pass.press.order);
    tap(0);
    tap(15);
    tap(0);
    check(order !== JSON.stringify(j.pass.press.order), 'Swap tickets');
    tap(3);
    check(order === JSON.stringify(j.pass.press.order), 'Undo ticket');
    tap(2);
    check(document.querySelectorAll('.chase .match').length === 2, 'Hint');
    tap(1);
    landing(0);
    j.npc = 1;
    j.play();
    r(0.6);
    sample();
    check(j.phase === 'game' && j.workshop.task === 'pipe', 'Open puzzle');
    seek('[data-pad="1"]');
    const start = j.workshop.joints[1];
    tap(0);
    check(j.workshop.joints[1] !== start, 'Use a pipe');
    tap(3);
    check(j.workshop.joints[1] === start, 'Reset puzzle');
    tap(1);
    r(0.2);
    check(j.phase !== 'game', 'Leave bench');
    act('title');
    sample();
    seek('.practice-start');
    tap(0);
    check(g.mode === 'drive', 'Start driving');
    sample({ 7: 0.71 }, [-0.79, 0, 0.62, 0]);
    r(0.2);
    check(
      e.controls().throttle > 0.68 && e.controls().throttle < 0.72 && e.controls().steer > 0.68 && e.lookX < 0,
      'Analog steering',
    );
    sample({ 2: 1 });
    check(e.controls().brake === 1 && !e.controls().reverse, 'Brake without reverse');
    sample({ 6: 0.45 });
    check(e.controls().reverse > 0 && e.controls().reverse < 0.48, 'Brake and reverse');
    sample();
    const view = g.view;
    sample({ 3: 1 }, [], 28);
    check(view !== g.view, 'Change view');
    sample();
    tap(9);
    check(g.mode === 'paused', 'Driving pause');
    tap(1);
    check(g.mode === 'drive', 'Resume driving');
    wire.visible = false;
    sample();
    check(g.mode === 'paused', 'Unplug stops bus');
  });
  console.log(
    'Gamepad · camera, boost, assist, ticket swaps, hint, 3D puzzle, steering, braking, reverse, camera cycle and road pause',
  );
}

/** Run through real frame callbacks too. Reading only from simulation
 * ticks would strand a controller on the first still title or dialog. */
export async function livePad(page) {
  await connect(page);
  await page.evaluate(() => {
    g.profile.settings.reduced = true;
    window.pressOnWire = (id) => {
      if (id < 0) {
        for (const b of wire.gamepad.buttons) {
          b.pressed = false;
          b.value = 0;
        }
      } else {
        wire.gamepad.buttons[id].value = 1;
        wire.gamepad.buttons[id].pressed = true;
      }
    };
    waypoint.manual(false);
  });
  const hold = async (id, test) => {
    await page.evaluate((id) => pressOnWire(id), id);
    await page.waitForFunction(test);
    await page.evaluate(() => pressOnWire(-1));
    await page.waitForFunction(() => waypoint.controller.pad.values.every((v) => v === 0));
  };
  await hold(8, () => document.querySelector('.bindings-card[open]'));
  await hold(15, () => document.activeElement?.matches('[data-panel="feel"]'));
  await hold(0, () => document.querySelector('[data-tune]'));
  await hold(1, () => !document.querySelector('dialog[open]'));
  await page.evaluate(() => {
    document.querySelector('.story-start').focus();
  });
  await hold(0, () => j.active);
  await hold(9, () => j.paused);
  await hold(1, () => !j.paused);
  await page.evaluate(() => waypoint.manual(true));
  console.log('Gamepad · active polling on reduced-motion title, controls, story, pause and resume');
}
