import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';
import { connect } from './gamepad.mjs';

async function reach(page, scope) {
  const initial = page.viewportSize();
  let n = 0;
  for (const [width, height] of layouts) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(async (selector) => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const el = document.querySelector(selector);
      const sheet = el.querySelector('.bindings-sheet') ?? el;
      const list = [...el.querySelectorAll('button, input')];
      const errors = [];
      if (sheet.scrollWidth > sheet.clientWidth + 1) errors.push('horizontal scroll');
      for (const b of list) {
        b.scrollIntoView({ block: 'nearest' });
        const v = b.getBoundingClientRect();
        const target = document.elementFromPoint(v.x + v.width / 2, v.y + v.height / 2)?.closest('button,input');
        if (
          target !== b ||
          v.x < -0.1 ||
          v.y < -0.1 ||
          v.right > innerWidth + 0.1 ||
          v.bottom > innerHeight + 0.1 ||
          b.clientWidth + 1 < b.scrollWidth ||
          b.clientHeight + 1 < b.scrollHeight ||
          v.height < 30
        )
          errors.push([b.textContent.slice(0, 28), v.toJSON(), target?.className]);
      }
      return [errors, list.length];
    }, scope);
    assert.deepEqual(result[0], [], scope + ' ' + width + 'x' + height + ' ' + JSON.stringify(result[0]));
    n += result[1];
  }
  await page.setViewportSize(initial);
  return n;
}

export async function preferences(page, reload) {
  const el = (selector) => page.locator(selector);
  const press = (selector) => el(selector).click({ timeout: 5000 });
  const toggle = (key) => press('[data-choice-key="' + key + '"]');
  const close = async () => {
    await page.keyboard.press('Escape');
    await el('dialog[open]').waitFor({ state: 'detached', timeout: 4000 });
  };
  await press('.tune-card');
  let targets = 0;
  for (const key of ['read', 'road', 'mix']) {
    await press('[data-page="' + key + '"]');
    targets += await reach(page, '.preferences');
  }
  const music = '[data-level="music"]';
  await el(music).focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await el(music).inputValue(), '95');
  await connect(page);
  await page.evaluate(() => {
    sample();
    tap(14);
    tap(14);
    tap(15);
  });
  assert.equal(await el(music).inputValue(), '90');
  await press('[data-zero]');
  assert.equal(await el(music).inputValue(), '100');
  await el('[data-level="effects"]').focus();
  await page.keyboard.press('Home');
  assert.equal(await el('[data-level="effects"]').inputValue(), '0');
  await press('[data-page="road"]');
  await toggle('steady');
  await toggle('touch');
  await press('[data-page="read"]');
  await toggle('wait');
  await toggle('contrast');
  await toggle('captions');
  await toggle('hints');
  const before = await el('.reading-proof').evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
  await press('[data-size="extra"]');
  assert((await el('.reading-proof').evaluate((b) => parseFloat(getComputedStyle(b).fontSize))) > before * 1.32);
  await close();
  assert(await el('.tune-card').evaluate((b) => b === document.activeElement));
  await reload();
  assert(await el('html.legible.quiet-hud.steady.manual-dialogue.touch.caption-fx[data-text-size=extra]').count());
  await page.evaluate(() => waypoint.hud.onGuide(3));
  await press('[data-access]');
  await press('[data-page="mix"]');
  assert.equal(await el('[data-level="effects"]').inputValue(), '0');
  await press('[data-page="road"]');
  await toggle('reduced');
  await press('[data-dismiss]');
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-access'));
  assert.equal(
    await el('[data-setting="reduced"]').getAttribute('aria-pressed'),
    String(await page.evaluate(() => g.profile.settings.reduced)),
  );
  await press('.guide .resume');
  await page.evaluate(() => {
    j.enter();
    r(13);
  });
  const intro = () => page.evaluate(() => [j.phase, j.index, j.caption.hidden]);
  assert.deepEqual(await intro(), ['intro', 0, false]);
  await press('.film-btns [data-do="next"]');
  await page.evaluate(() => r(10));
  assert.deepEqual(await intro(), ['intro', 1, false]);
  await page.evaluate(() => {
    act('next');
    r(10);
  });
  assert.deepEqual(await intro(), ['intro', 2, false]);
  await press('.film-btns [data-do="take-scarf"]');
  await page.evaluate(() => {
    act('skip');
    r(0.6);
  });
  assert(await el('.learn').isHidden());
  await page.waitForFunction(() => !document.querySelector('.sound-caption').textContent, null, { timeout: 4000 });
  await page.evaluate(() => {
    waypoint.audio.fx('whale');
  });
  await el('.sound-caption.on').waitFor({ timeout: 3000 });
  assert.match(await el('.sound-caption').textContent(), /whale/i);
  assert.equal(await page.evaluate(() => waypoint.audio.muted), true);
  await page.evaluate(() => j.pause());
  targets += await reach(page, '.tea-break');
  await press('.tea-break [data-do="options"]');
  await toggle('hints');
  await toggle('captions');
  await close();
  assert(await page.evaluate(() => j.paused));
  await press('.tea-resume');
  assert(!(await page.evaluate(() => j.paused)));
  await page.evaluate(() => {
    act('book');
    act('tab:3');
  });
  const switcher = el('.office [data-do="option:reduced"]');
  const beforeSwitch = await switcher.getAttribute('aria-checked');
  await switcher.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    (v) => document.activeElement?.getAttribute('aria-checked') === String(v === 'false'),
    beforeSwitch,
    { timeout: 4000 },
  );
  await switcher.click();
  assert.equal(await switcher.getAttribute('aria-checked'), beforeSwitch);
  await press('.office [data-do=options]');
  await press('[data-page=mix]');
  await toggle('muted');
  await close();
  assert.equal(await el('.office [data-do="option:muted"] b').textContent(), 'Off');
  await page.evaluate(() => {
    localStorage.setItem(
      'waypoint-preferences-v1',
      '{"version":1,"access":{"size":"junk","wait":4},"mix":{"music":-28,"speech":"max","effects":55}}',
    );
  });
  await reload();
  assert(await el('html[data-text-size=normal]:not(.manual-dialogue)').count());
  await press('.tune-card');
  await press('[data-page=mix]');
  assert.deepEqual(
    await el('[data-level]').evaluateAll((items) => items.map((b) => b.valueAsNumber)),
    [100, 100, 55, 100, 100],
  );
  console.log(
    'Options and pause · ' +
      targets +
      ' targets · ' +
      layouts.length +
      ' sizes · keyboard, pad, captions, read pace, restore, invalid settings',
  );
}
