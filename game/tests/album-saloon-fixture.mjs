import assert from 'node:assert/strict';

export async function open(page) {
  const started = await page.evaluate(() => {
    const { city, run, draw } = waypoint;
    city.link('#ride/13M/local/local');
    city.start(0, 2, 29, undefined, false, 'local');
    run(.2);
    draw();
    return [city.live, city.duty.relief.position, city.duty.model.seats.some(s => s.visitor)];
  });
  assert.deepEqual(started, [true, 'wheel', false]);

  // Exercise the service handoff on a real dispatched bus. Keep this harness
  // independent of the transport, library and dispatch buttons.
  const attached = await page.evaluate(async () => {
    const { city, input, run } = waypoint;
    const duty = city.duty;
    let AlbumSaloon;
    try {
      ({ AlbumSaloon } = await import('/src/album/saloon/index.ts'));
    } catch (err) {
      return err.message;
    }
    // Observe the lettering actually painted on the plane the player sees.
    const lettering = new WeakMap();
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.width !== 1440 || this.canvas.height !== 600) return paint.call(this, text, ...args);
      const list = lettering.get(this.canvas) || [];
      const { width, actualBoundingBoxAscent, actualBoundingBoxDescent } = this.measureText(text);
      list.push({ text: String(text), x: args[0], y: args[1], ink: this.fillStyle, width,
        scale: args[2] ? Math.min(1, args[2] / width) : 1,
        height: actualBoundingBoxAscent + actualBoundingBoxDescent });
      lettering.set(this.canvas, list);
      return paint.call(this, text, ...args);
    };
    const frame = {
      id: 'fixture', number: 7, artist: 'Local test', title: 'Outward', titleEn: 'Outward',
      destination: 'East Library', time: 11, duration: 100, progress: .11, blend: 1, energy: .24,
      paused: false, preview: false, timing: 'timed', accent: '#8de4cf',
      cue: { text: 'The next stop is East Library.', start: 10, end: 14 }, next: null,
    };
    const album = new AlbumSaloon(duty, city.street.camera);
    const board = (side, near) => {
      if (!album.seat(side, near)) return false;
      input.handOff();
      input.onFoot = true;
      city.glance = city.read = 0;
      city.view = 3;
      return true;
    };
    const advance = seconds => run(seconds, () => {
      album.update(frame, 1 / 60, city.settings.reduced);
    });
    album.update(frame, 0, false);
    Object.assign(window, { album, duty, frame, board, advance, lettering });
    return true;
  });
  assert.equal(attached, true, 'Attach the passenger service to the live shift');
}
