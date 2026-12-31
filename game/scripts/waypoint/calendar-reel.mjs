// Shoot alternate views of a December service without touching a save.
// Supply the one-walk frame folder to reuse the continuous opening shot.
// Only the published local game, existing master and its own timings are used.
import { shift } from '../../tests/through-harness.mjs';
import { install, cut } from './calendar-camera.mjs';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2] || 'offline/December');
const footage = process.argv[3];
const frames = join(out, 'frames');
const args = process.argv.slice(4);
const rehearsal = args.includes('--proof');
const only = args.filter(x => !x.startsWith('--'));
const each = rehearsal ? 24 : 1;
const width = rehearsal ? 864 : 1920,
  height = (width * 9) / 16;
const name = i => 'f' + String(i).padStart(4, '0') + '.jpg';
const n = Math.ceil(cut.at(-1)[0] * 60);
await mkdir(frames, { recursive: true });
const shots = Array.from({ length: n }, (_, i) => cut.findLast(x => x[0] <= i / 60 + 0.0001));
for (const track of ['sleeve', 'paper', 'line', 'park', 'hall']) {
  const pick = i => shots[i]?.[1] === track && (!only.length || only.includes(track) || only.includes(shots[i][2]));
  const expose = i => pick(i) && (!(i % each) || shots[i] !== shots[i + 1] || shots[i] !== shots[i - 1]);
  const start = shots.findIndex((_, i) => pick(i));
  const end = shots.findLastIndex((_, i) => pick(i));
  if (start < 0) continue;
  if (track === 'sleeve') {
    if (footage && footage !== '-')
      for (let i = 0; i <= end; i++) if (expose(i)) await copyFile(join(footage, name(i)), join(frames, name(i)));
    continue;
  }
  const log = [];
  console.log('Shooting', track, 'frames', start, end);
  await shift(
    async page => {
      await page.evaluate(() => {
        const city = waypoint.city,
          start = city.start.bind(city);
        city.start = (a, b, s, ...more) => start(a, b, s ?? 13001248, ...more);
        waypoint.negative(innerWidth, innerHeight);
        waypoint.run(0.05);
        waypoint.draw();
      });
      await page.locator('.wp-play').click();
      const first = await page.evaluate(async () => {
        await waypoint.city.night.conductor.ready;
        await document.fonts.ready;
        const { sill } = await import('/src/album/worlds/post/grounds.ts');
        const { origin: garden, surfaceY: ice } = await import('/src/album/worlds/winter/veranda.ts');
        const { wordmark } = await import('/src/waypoint/lettering.ts');
        const plate = new Image();
        const svg = wordmark('calendar').replace('<svg ', '<svg width="1827" height="378" ');
        plate.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        await plate.decode();
        const film = document.createElement('canvas');
        film.width = innerWidth;
        film.height = innerHeight;
        const c = film.getContext('2d');
        window.titleCard = (raw, t) => {
          c.drawImage(raw, 0, 0);
          c.save();
          c.scale(film.width / 1920, film.height / 1080);
          const fade = x => {
            x = Math.max(0, Math.min(1, x));
            return x * x * (3 - 2 * x);
          };
          c.globalAlpha = fade((t - 134.7) / 0.9) * 0.83;
          c.fillStyle = '#08141d';
          c.fillRect(0, 0, 1920, 1080);
          c.globalAlpha = fade((t - 134.93) / 0.91);
          const w = 986 + 37 * fade((t - 134.96) / 3.88);
          c.drawImage(plate, 960 - w / 2, 402, w, (w * 126) / 609);
          c.globalAlpha = fade((t - 135.34) / 0.68);
          c.textAlign = 'center';
          c.fillStyle = '#f1cf8b';
          c.font = '500 31px Georgia,serif';
          c.fillText('117   ·   CALENDAR ROAD', 960, 337);
          c.fillStyle = '#fff0d4';
          c.font = 'italic 33px Georgia,serif';
          c.fillText('билборды   ·   в последних числах декабря', 960, 703);
          c.restore();
          return film;
        };
        return { sill, garden, ice };
      });
      await page.evaluate(install, { cut, track, first });
      for (let i = 0; i <= end; i++) {
        if (!expose(i) && i % 24 !== 0) continue;
        const shot = await page.evaluate(([frame, show]) => window.expose(frame, show), [i + 1, expose(i)]);
        if (!shot) continue;
        const { jpeg, ...row } = shot;
        if (i % 120 === 0 || i === start || i === end || shots[i] !== shots[i - 1])
          console.log(track, i, JSON.stringify(row));
        assert.equal(row.shot, shots[i][2]);
        assert.equal(row.number, 117);
        assert(Math.abs(row.at - i / 60) < 0.095);
        log.push([i, row]);
        await writeFile(join(frames, name(i)), Buffer.from(jpeg, 'base64'));
      }
    },
    { viewport: { width, height } },
    false,
    false,
  );
  await writeFile(join(out, track + '.json'), JSON.stringify(log));
}
console.log('Done', only.join(' ') || 'all shots', n);
