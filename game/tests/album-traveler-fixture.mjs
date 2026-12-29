// Exercise a real city duty. The invented clock has no sound source, lyrics
// or private text. All browser callers run under the silent shift harness.
export async function install(page) {
  await page.evaluate(async () => {
    const { AlbumTravelers } = await import('/src/album/travelers/index.ts');
    const { city, run } = waypoint;
    function trip(number, seed = 782, sky = 2, route = 0) {
      window.currentTrip?.album?.dispose();
      city.start(route, sky, seed, undefined, false, 'local', false, 'local');
      const d = city.duty;
      const album = new AlbumTravelers(d);
      const frame = {
        number, id: 'fixture-' + number, title: 'Flight', titleEn: 'Flight', artist: 'Night School',
        time: 0, duration: 241, progress: 0, blend: 0, energy: 0, paused: false,
        preview: true, timing: 'untimed', cue: null, next: null, accent: '#e8ab63', destination: 'Embankment',
      };
      function advance(span, stop, view) {
        let tick = 0;
        run(span, () => {
          const f = trip.frame;
          if (f && !f.paused) {
            f.time += 1 / 60;
            f.progress = Math.min(1, f.time / f.duration);
            f.blend = Math.max(0, Math.min(1, f.time / 5, (f.duration - f.time) / 5));
            f.energy = f.preview ? 0 : .31 + .24 * Math.sin(1.4 * f.time);
          }
          album.update(f, 1 / 60, trip.reduced, trip.platform);
          tick++;
          view?.(d.coach.extra?.rider, tick);
          return stop?.(d.coach.extra?.rider);
        });
        return tick / 60;
      }
      const trip = { d, album, frame, advance, reduced: false };
      window.currentTrip = trip;
      return trip;
    }
    window.trip = trip;
  });
}
