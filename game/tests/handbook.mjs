import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

export async function handbook(page) {
  const initial = page.viewportSize();
  await page.locator('.help').click();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const sheet = document.querySelector('img[data-riders]');
    sheet.loading = 'eager';
    await sheet.decode();
    if (sheet.naturalWidth !== 1600 || sheet.naturalHeight !== 640) throw Error('Portrait sheet missing');
  });
  const cases = [...layouts, [1280, 720], [1420, 850], [1920, 1080], [710, 600]];
  let targets = 0;
  for (const [width, height] of cases) {
    await page.setViewportSize({ width, height });
    const [errors, n] = await page.evaluate(async () => {
      const errors = [];
      const root = document.querySelector('.book'),
        leaf = root.querySelector('.book-page');
      let count = 0;
      for (const tab of root.querySelectorAll('[data-tab]')) {
        tab.click();
        await new Promise(requestAnimationFrame);
        if (leaf.scrollWidth > leaf.clientWidth + 1)
          errors.push(['overflow', tab.textContent, leaf.scrollWidth - leaf.clientWidth]);
        const area = leaf.getBoundingClientRect();
        if (area.height < 126) errors.push(['no space', area.height]);
        for (const b of root.querySelectorAll('button:not(:disabled)')) {
          b.scrollIntoView({ block: 'nearest', behavior: 'instant' });
          const rect = b.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button');
          if (
            hit !== b ||
            rect.x < -0.15 ||
            rect.y < -0.15 ||
            rect.right > innerWidth + 0.15 ||
            rect.bottom > innerHeight + 0.15 ||
            b.clientHeight + 1 < b.scrollHeight ||
            b.clientWidth + 1 < b.scrollWidth ||
            rect.width < 24 ||
            rect.height < 24
          )
            errors.push([
              'target',
              b.textContent.slice(0, 32),
              b.className,
              rect.toJSON(),
              b.scrollWidth,
              b.scrollHeight,
              hit?.outerHTML.slice(0, 45),
            ]);
          count++;
        }
        if (tab.dataset.tab === '1') {
          const nodes = root.querySelectorAll('.survey-dot'),
            spot = root.querySelector('.route-stub');
          if (nodes.length !== 11 || root.querySelectorAll('.station-list li').length !== 11) errors.push('stops');
          const svg = root.querySelector('.route-map');
          if (
            svg.querySelectorAll('use[href="#survey-check"]').length !== g.route.cameras.length ||
            svg.querySelectorAll('use[href="#survey-traffic"]').length !== g.route.signals.length
          )
            errors.push('missing road checks');
          for (const node of nodes) {
            const i = Number(node.dataset.station);
            const pin = g.route.at(g.route.stops[i]);
            const expected = new DOMPoint(pin.x, pin.z).matrixTransform(svg.getScreenCTM());
            const r = node.getBoundingClientRect();
            if (Math.hypot(r.x + r.width / 2 - expected.x, r.y + r.height / 2 - expected.y) > 2)
              errors.push(['map registration', i]);
            node.click();
            const listing = root.querySelector('.station-list [data-station="' + i + '"]');
            if (
              !spot.textContent.includes(listing.querySelector('span').textContent) ||
              listing.getAttribute('aria-pressed') !== 'true'
            )
              errors.push('wrong stop');
          }
        }
        if (tab.dataset.tab === '2') {
          const stamps = root.querySelectorAll('[data-sitter]');
          if (stamps.length !== 10) errors.push('passenger count');
          for (const stamp of stamps) {
            stamp.click();
            if (stamp.querySelector('span + span').textContent !== root.querySelector('.ride-paper h3').textContent)
              errors.push('wrong passenger');
            if (!getComputedStyle(stamp.querySelector('.sitter>i')).backgroundImage.includes('riders.webp'))
              errors.push('art');
          }
        }
        if (tab.dataset.tab === '0') {
          if (!root.querySelector('[data-topic="city"][aria-pressed=true]') || !root.querySelector('.help-page')?.textContent.includes('Reservoir walk')) errors.push('Missing first duty guide');
          for (const topic of root.querySelectorAll('[data-topic]')) {
            topic.click();
            if (!leaf.querySelector('.help-steps li') || topic.getAttribute('aria-pressed') !== 'true')
              errors.push('topic selection');
          }
        }
      }
      return [errors, count];
    });
    assert.deepEqual(errors, [], width + '×' + height + ' ' + JSON.stringify(errors.slice(0, 4)));
    targets += n;
  }
  await page.setViewportSize(initial);
  await page.locator('.book .resume').click();
  const labels = await page.evaluate(() => {
    const titles = [];
    for (let trip = 0; trip < 3; trip++) {
      g.dispatch(trip, false, () => {});
      r(0.3);
      waypoint.hud.onGuide();
      const current = document.querySelector('.route-stub h3');
      titles.push(current.textContent);
      if (current.textContent !== g.tour.chapter.destination) throw Error('Wrong route during dispatch');
      document.querySelector('.book .resume').click();
    }
    return titles;
  });
  assert.deepEqual(labels, ['Harbour Gate', 'Pinewood Edge', 'Central Station']);
  console.log(
    'Driver’s guide · ' +
      targets +
      ' controls at ' +
      cases.length +
      ' sizes · printed map registration, 11 stops, 10 sitters, 3 dispatch destinations',
  );
}
