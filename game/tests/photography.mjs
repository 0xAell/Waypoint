import { checkPrint } from './prints.mjs';
import assert from 'node:assert/strict';

/** A real roll of photographs, including the retake, the mounted prints
 * and one malicious string where there ought to be a JPEG. */
export async function photography(page, checkButtons, prepare, url, layouts) {
  await page.evaluate(() => localStorage.clear());
  await prepare(page, url);
  const tap = async (code) => {
    await page
      .locator('[data-do="' + code + '"]:visible')
      .first()
      .tap();
  };
  const leave = async (code) => {
    await page.evaluate((key) => {
      act(key);
      r(0.11);
    }, code);
  };
  const visit = async (code, phase, after = 0.18) => {
    await page.evaluate(
      ([key, state, n]) => {
        act(key);
        until(state);
        r(n);
      },
      [code, phase, after],
    );
  };
  const finder = async (job) => {
    assert.deepEqual(
      await page.evaluate(() => [j.phase, j.field.cam.job, j.field.cam.choice.id, j.field.cam.choice.reason]),
      ['camera', job, job, ''],
    );
  };
  const develop = async (job, roll) => {
    await tap('camera:shoot');
    const proof = await page.evaluate(() => {
      waypoint.draw();
      const copy = j.field.pending;
      if (!copy) throw Error(j.field.warn || 'No proof');
      const { full, data } = copy;
      const pixels = full.getContext('2d').getImageData(0, Math.floor(full.height * 0.5), full.width, 1).data;
      return [
        full.width,
        full.height,
        data.matches ?? -1,
        data.data.length,
        new Set(pixels).size,
        j.world.prints.progress,
      ];
    });
    assert.ok(
      proof[0] >= 1280 && proof[0] / proof[1] === 1.6 && proof[3] < 192001 && proof[4] > 50,
      JSON.stringify(proof),
    );
    assert.equal(proof[2], job, 'Unexpected subject');
    assert.equal(proof[5], roll);
  };
  const invitation = await page.evaluate(() => {
    act('finder');
    const locked = j.phase;
    for (let k = 0; k < 3; k++) j.pass.complete(k);
    j.arrive(3);
    for (let k = 3; k < 6; k++) j.pass.complete(k);
    act('walk');
    act('photos');
    const before = j.phase;
    act('meet-cards');
    until('talk');
    const heard = [];
    for (let k = 0; k < 8; k++) {
      heard.push(j.cue);
      act('next');
    }
    return [locked, before, j.phase, heard, j.pass.press.visited, j.pass.press.invited, j.pass.press.reviewed];
  });
  assert.deepEqual(invitation, [
    'walk',
    'photos',
    'photos',
    ['hello', 'shop', 'drawing', 'ask', 'cards', 'wonder', 'list', 'wait'],
    true,
    true,
    false,
  ]);
  assert.equal(await page.locator('.contact-photo .die-cut').count(), 4);
  // At the first possible time to earn the lens the later district is
  // still closed. The view from this side of the line must work too.
  await visit('photo-walk:2', 'camera', 0.56);
  await finder(2);
  assert.equal(await page.evaluate(() => j.field.cam.check()), 2);
  await leave('camera:album');
  await page.evaluate(() => {
    j.arrive(3);
    act('walk');
    act('photos');
  });
  await visit('photo-walk:0', 'camera');
  await finder(0);
  await checkButtons(page, '.darkroom');
  // On a handheld screen a narrow strip of picture used to disappear
  // underneath the dials. The exposure must exactly match the aperture.
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const ok = await page.evaluate(() => {
      r(0.045);
      const gate = document.querySelector('.glass-mat').getBoundingClientRect(),
        box = j.field.cam.frame;
      const bad = [...document.querySelectorAll('.dial')].filter((b) => {
        const a = b.getBoundingClientRect();
        return a.width > 0 && a.left < gate.right && a.right > gate.left && a.top < gate.bottom && a.bottom > gate.top;
      });
      return [
        bad.map((b) => b.dataset.do),
        [gate.left - box.left, gate.width - box.width, gate.top - box.top].every((x) => Math.abs(x) < 0.5),
        j.field.cam.check(),
      ];
    });
    assert.deepEqual(ok, [[], true, 0], 'Aperture ' + width + '×' + height + ' ' + JSON.stringify(ok));
  }
  await page.setViewportSize({ width: 1240, height: 770 });
  const hidden = await page.evaluate(async () => {
    const T = waypoint.THREE;
    const w = j.world,
      c = j.field.cam;
    const screen = new T.Mesh(new T.BoxGeometry(8, 8, 0.08), new T.MeshBasicMaterial());
    r(0.1);
    screen.position.copy(w.camera.position).lerp(c.target.centre, 0.312);
    screen.quaternion.copy(w.camera.quaternion);
    w.scene.add(screen);
    screen.updateMatrixWorld();
    const missed = c.check() === undefined && c.choice.reason === 'blocked';
    screen.removeFromParent();
    screen.geometry.dispose();
    screen.material.dispose();
    r(0.06);
    return [missed, c.check()];
  });
  assert.deepEqual(hidden, [true, 0]);
  await page.keyboard.press('g');
  await page.keyboard.press('t');
  await page.keyboard.press('l');
  await page.keyboard.press('f');
  await page.keyboard.press('=');
  assert.deepEqual(
    await page.evaluate(() => {
      r(0.23);
      const { cam, grid } = j.field;
      return [cam.freeze, grid, cam.stock, cam.ev, cam.scale > 1];
    }),
    [true, true, 1, 1, true],
  );
  await page.keyboard.press('r');
  await page.evaluate(() => r(0.1));
  await develop(0, 0);
  await checkButtons(page, '.print-review');
  await tap('camera:again');
  await page.evaluate(() => r(0.24));
  await finder(0);
  await develop(0, 0);
  await tap('camera:mount');
  await tap('camera:album');
  await page.evaluate(() => {
    act('photo-walk:1');
    r(0.06);
    act('finder');
    r(0.2);
  });
  assert.ok(await page.evaluate(() => j.world.street.trolleys.every((t) => t.service.portraitStop === undefined)));
  await leave('camera:album');
  for (const i of [1, 2]) {
    await visit('photo-walk:' + i, 'camera', i === 1 ? 13 : 0.23);
    await finder(i);
    await develop(i, i);
    await tap('camera:mount');
    await tap(i === 1 ? 'camera:album' : 'camera:return');
  }
  const captions = await page.evaluate(async () => {
    until('talk');
    const lines = [];
    for (let k = 0; k < 5; k++) {
      const pic = document.querySelector('.copy-at-shop');
      if (pic) await pic.decode();
      const label = pic && pic.complete && pic.naturalWidth >= 320 ? pic.dataset.contact : null;
      lines.push([j.cue, label]);
      act('next');
    }
    until('camera');
    r(0.54);
    return lines;
  });
  assert.deepEqual(captions, [
    ['boat', '0'],
    ['parcel', '1'],
    ['clock', '2'],
    ['waitPip', null],
    ['still', null],
  ]);
  await tap('camera:pose');
  await page.evaluate(() => r(0.51));
  await finder(3);
  assert.deepEqual(await page.evaluate(() => [j.field.cam.selfie, j.field.cam.pose]), [true, 1]);
  await checkButtons(page, '.darkroom');
  await develop(3, 3);
  const [download] = await Promise.all([page.waitForEvent('download'), tap('camera:save')]);
  assert.match(download.suggestedFilename(), /Pip.*\.jpg$/i);
  assert.equal(await download.failure(), null);
  await checkPrint(download);
  await download.delete();
  await tap('camera:mount');
  await visit('camera:finish', 'talk');
  assert.deepEqual(
    await page.evaluate(() => {
      const k = j.cue;
      act('next');
      const c = j.cue;
      act('next');
      r(0.2);
      return [k, c, j.phase, j.pass.press.delivered];
    }),
    ['visor', 'copy', 'picture', true],
  );
  await checkButtons(page, '.from-album');
  await tap('read-card:3');
  await checkButtons(page, '.from-album');
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const shape = await page.evaluate(() => {
      const paper = document.querySelector('.postcard-back').getBoundingClientRect();
      return [paper.width, paper.height, paper.top, paper.bottom];
    });
    assert.ok(
      shape[0] > 181 && shape[2] >= 0 && shape[3] < height,
      'Postcard ' + width + '×' + height + ' ' + JSON.stringify(shape),
    );
  }
  await page.setViewportSize({ width: 1240, height: 770 });
  await prepare(page, url);
  const saved = await page.evaluate(async () => {
    act('photos');
    const mounts = [...document.querySelectorAll('.contact-photo img')];
    await Promise.all(mounts.map((f) => f.decode()));
    const { validShot, Roll, bookSlot } = await import('/src/story/film.ts');
    const prev = localStorage.getItem(bookSlot);
    const raw = JSON.parse(prev);
    const bad = [
      'javascript:0',
      'data:image/svg+xml,<svg/>',
      'data:image/jpeg;base64,//"',
      raw[0].data + ' '.repeat(192005),
    ];
    const forged = bad.some((data) => validShot({ ...raw[0], data }));
    const malformed = validShot({ ...raw[0], stock: 99 }) || validShot({ ...raw[0], town: -1 });
    raw[2].data = bad[1];
    localStorage.setItem(bookSlot, JSON.stringify(raw));
    const dirty = new Roll().progress;
    localStorage.setItem(bookSlot, prev);
    const clone = new Roll();
    const overwritten = clone.mount(1, { ...clone.at(0), matches: 0 });
    clone.remove(2);
    return [
      j.pass.press.delivered,
      j.pass.press.reviewed,
      j.world.prints.progress,
      mounts.length,
      new Set(mounts.map((s) => s.src)).size,
      dirty,
      forged,
      malformed,
      overwritten,
      clone.progress,
    ];
  });
  assert.deepEqual(saved, [true, true, 3, 4, 4, 2, false, false, false, 3]);
  await page.waitForFunction(() => j.world.bus.postcard.root.visible);
  await visit('visor', 'visor', 2.91);
  const clip = await page.evaluate(() => {
    const shot = waypoint.game.model.body.getObjectByName('Souvenir print');
    const same = j.world.bus.postcard.root.getObjectByName('Souvenir print');
    const board = same.material.map;
    return [board.image.width, board.image.height, board === shot.material.map, j.world.view, j.cue];
  });
  assert.ok(clip[0] >= 320 && clip[1] * 8 === clip[0] * 5);
  assert.deepEqual(clip.slice(2), [true, 'visor', 'saved']);
  for (const [width, height] of [
    [320, 568],
    [480, 300],
    [844, 390],
    [1240, 770],
  ]) {
    await page.setViewportSize({ width, height });
    const clear = await page.evaluate(() => {
      r(0.035);
      const w = j.world;
      const print = w.bus.postcard.root.getObjectByName('Souvenir print');
      const card = document.querySelector('.subtitle').getBoundingClientRect();
      const p = new waypoint.THREE.Vector3();
      const a = print.geometry.getAttribute('position');
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a, i).applyMatrix4(print.matrixWorld).project(w.camera);
        if (Math.abs(p.x) > 0.96 || p.y > 0.96 || (0.5 - p.y * 0.5) * innerHeight > card.top) return false;
      }
      return true;
    });
    assert.equal(clear, true, 'Clipped cab souvenir at ' + width + '×' + height);
  }
  await leave('walk');
  await page.keyboard.press('v');
  await page.evaluate(() => {
    j.field.cam.move(0, 1.2);
    r(0.51);
  });
  await develop(-1, 3);
  await tap('camera:keep');
  await page.evaluate(() => {
    const roll = j.world.prints;
    for (let i = 5; i < 10; i++) roll.mount(i, j.field.pending.data);
  });
  await tap('camera:again');
  await page.evaluate(() => r(0.26));
  await develop(-1, 3);
  await tap('camera:choose');
  await checkButtons(page, '.replace-print');
  await tap('camera:replace-7');
  await tap('camera:album');
  await tap('show-card:7');
  await tap('ask-clear:7');
  await tap('clear-card:7');
  assert.deepEqual(
    await page.evaluate(() => [j.phase, j.world.prints.personal, j.world.prints.progress, j.world.prints.firstVacancy]),
    ['photos', 5, 3, 7],
  );
  await page.evaluate(() => {
    act('book');
    act('confirm');
  });
  await page.locator('.return-slip [data-do="erase"]').click();
  await page.waitForFunction(() => j.phase === 'intro');
  assert.deepEqual(
    await page.evaluate(() => {
      r(0.25);
      return [
        j.world.bus.postcard.root.visible,
        waypoint.game.model.body.getObjectByName('Visor postcard').visible,
        j.world.prints.progress,
        j.pass.press.delivered,
      ];
    }),
    [false, false, 0, false],
  );
  console.log(
    'Postcards · guided and free photography, sightlines, all 4 letters, film, freeze, poses, retakes, JPEG, 10 slots, safe reload and ' +
      layouts.length +
      ' sizes',
  );
}
