import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

/** Visit all ten pavement stops with the regular simulation. Keep the
 * aperture tests out of the autopilot so they can exercise every offer. */
export async function passengers(page) {
  const initial = page.viewportSize();
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>.dialog,.dialog *, .dialog *::before { transition:none!important; animation:none!important }</style>',
    );
    g.start(1);
    g.horn();
    r(0.1);
    if (!g.model.controls.horn.lift) throw Error('Horn does not move with the driver');
    window.pavement = (i, night = 1) => {
      g.start(night);
      const { leg, to, def } = g.pending[i];
      g.riders.forEach((r) => r.dispose());
      g.riders = [];
      g.queue = [];
      g.leg = leg;
      g.s = g.bayCentre(leg);
      g.lat += g.route.at(g.stopS(leg)).hw - g.route.at(g.stopS(0)).hw;
      g.bus.place(g.s, g.lat);
      g.traffic.clear(g.s, 30);
      g.traffic.update(0, g.bus, g.s, g.lat);
      g.spawnWaiting(leg);
      g.shift = g.sched[leg] - 2;
      g.refreshLine();
      r(0.14);
      g.toggleDoors();
      r(25, () => g.mode === 'dialog');
      if (g.mode !== 'dialog' || g.talkingTo.def !== def || g.talkingTo.to !== to)
        throw Error('Offer missing for ' + def.id);
      const t = g.shift;
      r(0.5);
      if (g.shift !== t) throw Error('Clock advanced during the fare request');
      if (!g.talkingTo.fig.lips.active) throw Error('No lip movement for ' + def.id);
      return def.name;
    };
    for (let i = 0; i < 10; i++) {
      const name = pavement(i);
      const root = document.querySelector('.dialog.on');
      if (root.querySelector('h2').textContent !== name || !root.querySelector('.d-listen').hidden)
        throw Error('Wrong ticket or replay available on mute');
      const { to, def } = g.pending[i];
      const sum = root.querySelector('.d-cost').textContent;
      if (!(
        sum.includes(def.fare ? '$' + def.fare : 'Free ride') &&
        sum.includes('$' + def.tip) &&
        root.querySelector('.d-strip small').textContent === to - g.leg + ' stop' + (to - g.leg === 1 ? '' : 's')
      ))
        throw Error('Fare or stop mixup');
      const fig = g.talkingTo.fig;
      root.querySelector(i % 2 ? '.yes' : '.no').click();
      if (fig.lips.active || g.mode !== 'drive' || !root.inert || !!g.log.length === !!(i % 2))
        throw Error('Wrong answer');
    }
    pavement(0);
    const voice = document.querySelector('.d-listen');
    const actor = g.talkingTo.fig;
    g.hud.offerVoice(true);
    if (voice.hidden) throw Error('No voice repeat control');
    actor.lips.stop();
    voice.click();
    if (!actor.lips.active) throw Error('Replay did not restart');
    g.hud.offerVoice(false);
    g.choose(false);
    // Stage successive sitters at the same mark in the open doorway.
    window.models = g.pending;
  });
  let n = 0,
    scroll = 0;
  for (const [width, height] of [
    ...layouts,
    [1170, 768],
    [710, 800],
    [853, 480],
    [1728, 990],
    [2560, 1080],
    [380, 412],
  ]) {
    await page.setViewportSize({ width, height });
    const [errors, more, roll] = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const errors = [];
      let n = 0,
        scroll = 0;
      // The camera frames the ticket before a transition ends. The
      // controls remain at the bottom when the paper has to scroll.
      const root = document.querySelector('.dialog');
      for (const size of [1, 1.35]) {
        document.documentElement.style.setProperty('--cap-scale', size);
        document.documentElement.classList.toggle('touch', size > 1);
        for (const { leg, def, to } of models) {
          g.hud.openDialog(
            def,
            leg,
            to,
            () => {},
            () => {},
            true,
          );
          const paper = root.querySelector('.d-main');
          const area = root.getBoundingClientRect();
          const fail = (...a) => {
            if (errors.length < 6) errors.push([def.id, size, ...a]);
          };
          if (
            paper.scrollWidth > paper.clientWidth + 1 ||
            root.scrollWidth > root.clientWidth + 1 ||
            area.bottom > innerHeight + 0.1 ||
            area.left < -0.1 ||
            area.right > innerWidth + 0.1 ||
            area.top < -0.1
          )
            fail('bounds', paper.scrollWidth, paper.clientWidth, Math.round(area.width), Math.round(area.height));
          if (paper.clientHeight < 100) fail('paper', paper.clientHeight);
          if (paper.scrollHeight > paper.clientHeight + 1) {
            scroll++;
            if (innerHeight >= 555 && innerWidth >= 335 && size === 1)
              fail('height', paper.scrollHeight, paper.clientHeight);
          }
          const { x, y } = g.hud.framing;
          const hx = innerWidth * (0.5 - x),
            hy = innerHeight * (0.5 - y);
          if (!(hx >= 78 && hy >= 36 && (hx + 55 < area.x || hy + 40 < area.y))) fail('head near paper', hx, hy);
          for (const b of root.querySelectorAll('button')) {
            const rect = b.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button');
            if (
              hit !== b ||
              rect.height < 39.9 ||
              rect.width < 39.9 ||
              b.scrollWidth > b.clientWidth + 1 ||
              b.scrollHeight > b.clientHeight + 1
            )
              fail('control', b.className, rect.width, rect.height, b.clientWidth, b.scrollWidth);
            n++;
          }
          g.hud.closeDialog();
        }
      }
      return [errors, n, scroll];
    });
    assert.deepEqual(errors, [], JSON.stringify([width, height, ...errors]));
    n += more;
    scroll += roll;
  }
  await page.setViewportSize(initial);
  await page.evaluate(() => {
    document.documentElement.style.removeProperty('--cap-scale');
    document.documentElement.classList.remove('touch');
    for (let i = 0; i < 10; i++) {
      pavement(i, 19);
      const root = document.querySelector('.dialog.on');
      if (root.querySelector('.d-strip strong').textContent !== g.hud.dots.children[g.talkingTo.to].title)
        throw Error('Destination on a later night');
      g.choose(false);
    }
  });
  console.log(
    `Passenger slips · 20 boardings, ${n} target checks, ${scroll} scrollable papers · replay, mute, clock and cabin gesture`,
  );
}
