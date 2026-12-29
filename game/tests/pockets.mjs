import assert from 'node:assert/strict';
import { supports } from './handovers.mjs';

export async function gifts(page) {
  const state = await page.evaluate(() => {
    j.pass.reset();
    j.enter();
    j.act('skip');
    j.act('tab:1');
    j.act('gift:3');
    const locked = j.phase === 'book' && !j.content.querySelector('[data-do="gift:3"]');
    j.pass.served.add(2);
    j.pass.served.add(5);
    j.act('tab:1');
    j.act('gift:2');
    return [locked, j.pocket.index];
  });
  assert.deepEqual(state, [true, 2]);
  const hold = await page.evaluate(supports);
  assert.equal(hold.length, 10);
  for (const grip of hold)
    assert.ok(grip.mm != null && grip.worst > -2.6 && Math.abs(grip.mm) < 2.6, 'Grip ' + JSON.stringify(grip));
  console.log('Giving', hold.length, 'gifts, maximum distance', Math.max(...hold.map((h) => Math.abs(h.mm))), 'mm');
  const stats = () => page.evaluate(() => [j.pocket?.index, j.pocket?.reverse, j.pocket?.enlarged]);
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await stats(), [5, false, false]);
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await stats(), [2, false, false]);
  await page.keyboard.press('f');
  await page.keyboard.press('z');
  assert.deepEqual(await stats(), [2, true, true]);
  await page.locator('.pocket-space').click();
  assert.deepEqual(await stats(), [2, false, true]);
  const b = await page.locator('.pocket-space').boundingBox();
  await page.mouse.move(b.x + b.width * 0.25, b.y + b.height * 0.59);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.74, b.y + b.height * 0.346, { steps: 6 });
  await page.mouse.up();
  assert.deepEqual(await stats(), [2, false, true]);
  const turn = await page.evaluate(() => {
    waypoint.run(0.741);
    return Math.abs(j.pocket.hinge.rotation.y);
  });
  assert(turn > 0.9);
  await page.keyboard.press('Escape');
  assert(await page.locator('[data-do="gift:2"]').evaluate((b) => b === document.activeElement));
  await page.evaluate(() => {
    j.pass.stage = 3;
    for (let i = 0; i < 10; i++) j.pass.served.add(i);
    j.act('tab:1');
  });
  let frames = 0;
  for (const [width, height] of [
    [1440, 810],
    [1280, 800],
    [1024, 768],
    [844, 390],
    [768, 768],
    [768, 1024],
    [568, 320],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(r));
      const problems = [];
      for (let i = 0; i < 10; i++)
        for (let k = 0; k < 2; k++) {
          j.act(k ? 'flip-gift' : 'gift:' + i);
          const box = j.pocket;
          const card = j.content.querySelector('.pocket-copy');
          const panel = j.content.querySelector('.pocket-space').getBoundingClientRect();
          const problem = (key) => problems.push([i, k, key]);
          if (card.scrollWidth > card.clientWidth + 1 || card.scrollHeight > card.clientHeight + 1)
            problem(['overflow', card.scrollHeight - card.clientHeight, card.scrollWidth - card.clientWidth]);
          if (Math.min(panel.height, panel.width) < 162) problem('stage');
          if (box.index !== i || box.reverse !== !!k || box.enlarged) problem('state');
          for (const b of j.content.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (
              r.left < 0 ||
              r.right > innerWidth ||
              r.bottom > innerHeight ||
              r.top < 0 ||
              r.width < 30 ||
              r.height < 30
            )
              problem(b.dataset.do);
          }
          box.step(0.524, false);
          box.frame(innerWidth, innerHeight);
          box.camera.updateMatrixWorld();
          const centre = new waypoint.THREE.Vector3().project(box.camera);
          if (
            Math.abs(((1 + centre.x) * innerWidth) / 2 - panel.left - 0.5 * panel.width) > 1 ||
            Math.abs(((1 - centre.y) * innerHeight) / 2 - panel.top - 0.5 * panel.height) > 1
          )
            problem('stale camera');
        }
      return problems;
    });
    assert.deepEqual(problems, [], width + 'x' + height + ': ' + JSON.stringify(problems.slice(0, 4)));
    frames += 20;
  }
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = await page.evaluate(() => {
    const errors = [];
    const w = j.world;
    for (let i = 0; i < 10; i++) {
      w.focus = j.npc = i;
      w.set('talk');
      j.dialog(['relic'], 'reward');
      waypoint.run(0.133);
      const before = j.content.textContent;
      const line = w.portrait.line;
      const act = (code) => j.content.querySelector('[data-do="' + code + '"]').click();
      act('gift:' + i);
      if (j.pocket?.index !== i || j.content.querySelector('.next-item')) errors.push([i, 'wrong gift']);
      j.act('gift:' + ((i + 1) % 10));
      if (j.pocket?.index !== i) errors.push([i, 'leak']);
      j.key('KeyZ');
      j.key('KeyF');
      waypoint.run(0.25);
      act('close-case');
      if (
        j.phase !== 'talk' ||
        before !== j.content.textContent ||
        j.content.dataset.auto !== 'no' ||
        w.portrait.line !== line ||
        w.locals[i].body.lips.active ||
        !document.activeElement.matches('.answers .primary')
      )
        errors.push([i, 'resuming']);
      act('voice');
      if (w.portrait.line !== line + 1) errors.push([i, 'replay']);
      j.advance();
      if (j.phase !== (i === 9 ? 'pick' : 'walk')) errors.push([i, 'lost the next step', j.phase]);
    }
    return errors;
  });
  assert.deepEqual(errors, []);
  console.log('Keepsakes', frames, 'layouts, both sides, locked gifts, focus, drag, zoom, keyboard and click');
}
