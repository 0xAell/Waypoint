import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

import { open } from './album-saloon-fixture.mjs';

await shift(async page => {
  await open(page);
  assert.equal(await page.evaluate(() => board(-1) && album.look('screen')), true,
    'Hand the wheel to March and reserve a left window');
  const position = await page.evaluate(() => {
    const { city, draw, THREE } = waypoint;
    advance(7);
    draw();
    const { foot, relief, model } = duty;
    const reservations = model.seats.filter(s => s.visitor);
    const chair = reservations[0];
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(), city.street.camera);
    const hit = ray.intersectObject(model.body).find(({ object }) => {
      for (let o = object; o; o = o.parent) if (!o.visible) return false;
      return !object.material.transparent;
    });
    window.screenMap = hit?.object.material.map;
    return {
      position: relief.position, marching: relief.seconds > 5, seated: album.seated && foot.sitting,
      reservations: reservations.length, window: chair?.x < -.7 && !chair.taken,
      atSeat: Math.abs(foot.x - chair?.x) < .01 && Math.abs(foot.z - chair?.z) < .2,
      text: lettering.get(screenMap?.image)?.map(t => t.text).join(' '),
    };
  });
  assert.deepEqual({ ...position, text: undefined }, {
    position: 'aisle', marching: true, seated: true, reservations: 1, window: true, atSeat: true, text: undefined,
  });
  assert.match(position.text ?? '', /The next stop is East Library\./, 'The current sentence belongs on a visible TV');

  // Keep the speakers on separate rows, including after a mid-line seek.
  // Check measured glyphs rather than a snapshot of the private layout data.
  const voices = [
    'The northbound service will arrive in five minutes.',
    'The southbound service follows shortly.',
  ];
  const cues = await page.evaluate(voices => {
    const { image } = screenMap;
    const read = values => {
      lettering.delete(image);
      Object.assign(frame, values);
      album.update(frame, .016, false);
      return lettering.get(image) || [];
    };
    const all = rows => rows.map(t => t.text).join(' ');
    const cue = {text: voices.join('\n'), start: 61.2, end: 65.8};
    const rows = read({ time: 63.8, cue, paused: true, progress: .638 });
    return {
      rows: rows.filter(t => voices.some(v => v.includes(t.text))),
      pause: all(rows),
      repeated: read({ energy: .31 }).length,
      after: all(read({ time: 65.8, paused: false, next: {start: 87, end: 89, text: 'Staff only'} })),
      back: all(read({ time: 61.2 })),
      preview: all(read({ preview: true, paused: true, cue: null })),
      instrumental: all(read({ preview: false, paused: false, timing: 'instrumental' })),
      noText: all(read({ timing: 'missing' })),
      untimed: all(read({ timing: 'untimed' })),
      end: all(read({ time: 100, timing: 'timed', next: null, paused: true })),
    };
  }, voices);
  assert.equal(cues.rows.map(t => t.text).join(' '), voices.join(' '), 'Neither voice may be lost or merged');
  assert.ok(cues.rows.length >= 2 && cues.rows.length <= 4);
  for (const [i, row] of cues.rows.entries()) {
    assert.ok(row.height >= 48 && row.scale > .97, 'Letters must have open counters on a phone');
    if (i) assert.ok(row.y - cues.rows[i - 1].y > row.height, 'Separate baselines for simultaneous voices');
  }
  assert.match(cues.pause, /paused/i);
  assert.equal(cues.repeated, 0);
  assert.doesNotMatch(cues.after, /northbound|southbound|Staff only/);
  assert.match(cues.back, /northbound/);
  assert.match(cues.preview, /silent|preview/i);
  assert.match(cues.instrumental, /instrumental/i);
  assert.match(cues.noText, /no captions|captions unavailable/i);
  assert.match(cues.untimed, /untimed|no timed/i);
  assert.match(cues.end, /end/i);

  const directions = [
    'NORTHBOUND DEPARTURE FROM THE HOSPITAL ENTRANCE.',
    'USE THE SOUTHBOUND STOP FOR RETURN SERVICE.',
  ];
  const long = await page.evaluate(text => {
    const title = 'An especially detailed announcement for passengers on the eastbound service to the library';
    const compact = duty.model.body.getObjectByName('Cab reader').material.map.image;
    const token = 'W'.repeat(99);
    const paint = (body, time) => {
      lettering.delete(screenMap.image);
      lettering.delete(compact);
      Object.assign(frame, { titleEn: title, time, paused: false, cue: { text: body, start: 10, end: 16 } });
      album.update(frame, .02, false);
      const tv = lettering.get(screenMap.image) ?? [], cab = lettering.get(compact) ?? [];
      const rows = list => list.filter(t => body.includes(t.text));
      return { title: tv.filter(t => title.includes(t.text)), tv: rows(tv), cab: rows(cab) };
    };
    const pair = paint(text, 11);
    const single = paint(token, 12);
    const initial = paint('W'.repeat(253), 10.01);
    const final = paint('W'.repeat(253), 15.98);
    const resume = paint('W'.repeat(253), 10.01);
    return { title, token, pair, single, first: initial.tv, last: final.tv, resume: resume.tv };
  }, directions.join('\n'));
  assert.equal(long.pair.title.map(t => t.text).join(' '), long.title);
  assert.ok(long.pair.title.every(t => t.scale >= .95), 'Wrap long titles instead of squeezing the letters');
  for (const display of ['tv', 'cab']) {
    const pair = long.pair[display], token = long.single[display];
    assert.equal(pair.map(t => t.text).join(' '), directions.join(' '), `${display} must show both directions in order`);
    assert.ok(pair.length <= 4 && pair.every(t => t.width <= 1320));
    assert.notEqual(pair[0].ink, pair.at(-1).ink, 'Distinguish simultaneous voices');
    assert.equal(token.map(t => t.text).join(''), long.token);
    assert.ok(token.length <= 4 && token.every(t => t.width <= 1320));
  }
  assert.notDeepEqual(long.first, long.last, 'Exceptionally long text can advance through multiple pages');
  assert.deepEqual(long.first, long.resume, 'A seek always restores the correct page');

  const gap = await page.evaluate(() => {
    const { foot, model } = duty;
    const record = () => lettering.get(screenMap.image)?.map(t => t.text).join(' ') ?? '';
    const oldSeat = foot.passengerSeat;
    lettering.delete(screenMap.image);
    album.update(null, .016, false);
    waypoint.draw();
    const route = record();
    const stop = duty.runningTo.stop.name;
    const visible = model.body.getObjectByName('Passenger televisions').parent.visible;
    lettering.delete(screenMap.image);
    album.update(null, .016, false);
    const still = record();
    Object.assign(frame, { id: 'fixture-two', titleEn: 'Return', number: 8, time: 4, cue: null, progress: .04 });
    album.update(frame, .016, false);
    return { route, stop, visible, still, restart: record(), kept: foot.passengerSeat === oldSeat };
  });
  assert.ok(gap.kept && gap.visible && gap.route.includes(gap.stop) && gap.route.includes('13M'),
    'Keep the same physical set and show the live service between songs');
  assert.equal(gap.still, '');
  assert.match(gap.restart, /Return/);

  await page.keyboard.press('b');
  const returned = await page.evaluate(() => {
    advance(.3);
    waypoint.draw();
    return [waypoint.city.duty === duty, duty.relief.position, duty.foot.sitting, album.seated,
      duty.model.seats.some(s => s.visitor), waypoint.input.onFoot, waypoint.city.view];
  });
  assert.deepEqual(returned, [true, 'wheel', false, false, false, false, 0]);
  await page.evaluate(() => album.dispose());
});
