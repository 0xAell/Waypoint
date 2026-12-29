// In-car, exterior, stage and visitor poses using one uncut running
// coach. Only the record clock moves when auditioning a distant shot.
import assert from 'node:assert/strict';
import { studio } from '../scripts/album/studio.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
const path = process.env.WAYPOINT_ALBUM_EVIDENCE;
const list = process.argv.slice(2).map(Number);
if (!list.length) list.push(117, 119, 109, 1, 68, 75, 101, 14, 118, 52, 48, 98);
if (path) await mkdir(path, { recursive: true });
const width = Number(process.env.WAYPOINT_TEST_WIDTH || 896);
const height = Number(process.env.WAYPOINT_TEST_HEIGHT || Math.round((width * 9) / 16));
await studio(width, height, async (page) => {
  const kinds = new Set(),
    results = [];
  for (const n of list) {
    const info = await page.evaluate((n) => film.board({ record: n, at: 26, seed: 4, ride: true }), n);
    const cuts = await page.evaluate(() => {
      const { city: c, run } = waypoint;
      const { conductor: p, rail, saloon: s } = c.night;
      c.minimal = false;
      run(0.1);
      const before = p.frame.time;
      const button = rail.node.querySelector('button[data-night="film"]');
      if (!button) throw Error('Missing seat control');
      button.click();
      run(0.13);
      if (
        !s.seated ||
        s.looking !== 'film' ||
        !p.frame ||
        Math.abs(p.frame.time - before) > 0.18 ||
        button.getAttribute('aria-pressed') !== 'true'
      )
        throw Error(
          'Lost the ride ' +
            JSON.stringify([
              c.live,
              s.seated,
              s.looking,
              p.frame?.time,
              before,
              button.getAttribute('aria-pressed'),
            ]),
        );
      const seen = new Set();
      return p.editList.filter((shot) => {
        if (seen.has(shot.kind)) return false;
        seen.add(shot.kind);
        return true;
      });
    });
    for (const shot of cuts) {
      const sample = await page.evaluate(({ start, end, kind }) => {
        const { city: c, run } = waypoint;
        const { conductor: p, saloon: s, rail } = c.night;
        p.seek((start + end) * 0.5);
        run(0.21);
        waypoint.draw();
        const a = c.street.camera;
        const opt = s.film.optics;
        if (!opt || !s.outside || !s.seated || s.looking !== 'film')
          throw Error(
            'No film lens ' + kind + ' ' + JSON.stringify([p.frame?.number, p.frame?.time, p.currentShot]),
          );
        const prev = { p: a.position.clone(), q: a.quaternion.clone(), f: a.fov };
        const copy = rail.node.querySelector('.nr-copy');
        const missed = p.frame?.cue?.text && !copy.textContent;
        let framing;
        if (s.film.shotName === 'visitor') {
          const guest = s.neighbor;
          const point = (o) => o.getWorldPosition(o.position.clone()).project(a);
          const head = point(guest.face),
            item = point(guest.item);
          framing = [head.x, head.y, item.x, item.y];
        }
        run(0.0166667);
        waypoint.draw();
        return {
          framing,
          applied: s.film.shotName,
          fov: a.fov,
          focus: opt.focus,
          move: a.position.distanceTo(prev.p),
          turn: a.quaternion.angleTo(prev.q),
          zoom: Math.abs(a.fov - prev.f),
          missed,
          episode: p.frame?.number,
        };
      }, shot);
      kinds.add(sample.applied);
      assert.equal(sample.episode, n);
      assert.ok(
        sample.fov > 7 && sample.fov < 112 && sample.focus > 0.33 && sample.focus < 200,
        JSON.stringify(sample),
      );
      assert.ok(sample.move < 0.67 && sample.turn < 0.11 && sample.zoom < 2.5, JSON.stringify(sample));
      assert.ok(!sample.missed, JSON.stringify(sample));
      if (sample.framing) {
        const [x, y, propX, propY] = sample.framing;
        assert.ok(
          Math.abs(x) < 0.81 && Math.abs(y) < 0.76 && Math.abs(propX) < 0.94 && Math.abs(propY) < 0.985,
          JSON.stringify(sample),
        );
      }
      results.push(sample);
      if (path) {
        const image = await page.evaluate(() => film.take({}, 0, 'image/webp', 0.92));
        await writeFile(
          path + '/' + String(n).padStart(3, '0') + '-' + shot.kind + '.webp',
          Buffer.from(image, 'base64'),
        );
      }
    }
    const check = await page.evaluate(() => {
      const { city: c, run } = waypoint,
        { conductor: p, saloon: s } = c.night;
      p.seek(1.2);
      run(0.17);
      if (s.film.optics || s.looking !== 'film') return 'no reading break';
      c.night.command('window');
      run(0.16);
      if (s.looking !== 'window' || s.film.optics) return 'no exit';
      c.night.command('film');
      p.seek((p.editList[0].start + p.editList[0].end) / 2);
      run(0.13);
      const t = p.frame.time;
      c.night.command('wheel');
      run(0.23);
      if (s.film.optics || s.seated || !p.frame || p.frame.time < t || p.frame.time - t > 0.31) return 'handoff';
      return 'ok';
    });
    assert.equal(check, 'ok', n + ' ' + check);
    console.log(n, info.name, cuts.length);
  }
  console.log(
    'Moving lenses',
    results.length,
    [...kinds].join(','),
    'max turn',
    Math.max(...results.map((s) => s.turn)).toFixed(4),
    'rad',
  );
  if (list.length > 5)
    assert.ok(['march', 'street', 'visitor', 'front', 'bridge', 'portrait'].every((k) => kinds.has(k)));
});
