// Run in a new browser page on the local Vite server. The conductor uses its
// deterministic clock and real decoded recordings. No speaker, seeking, skip
// command, replacement soundtrack or synthetic end-of-track event is involved.
export async function rehearse(first) {
  const { Conductor } = await import('/src/album/director.ts');
  const { Library } = await import('/src/album/library.ts');
  const { runningOrder } = await import('/src/album/sequence.ts');
  const { worldFor } = await import('/src/album/worlds/index.ts');
  const manifest = (await import('/src/waypoint/performances.json?raw')).default;
  const catalogue = (await import('/src/album/list.json')).default;
  const context = new OfflineAudioContext(2, 1, 44100);
  const library = new Library(catalogue, manifest);
  const start = runningOrder.indexOf(first);
  if (start < 0) throw Error('Opening song missing from the programme');
  const order = runningOrder.slice(start).concat(runningOrder.slice(0, start));
  const port = { context, output: context.destination, focus() {} };
  const conductor = new Conductor(library, port, worldFor, true);
  const result = { songs: 0, interludes: 0, cues: 0, ticks: 0, seconds: 0, stamps: 0 };
  const step = 1 / 60;

  conductor.select(first, 'all');
  try {
    for (const n of order) {
      await conductor.ready;
      conductor.update(step, true);
      const opening = conductor.frame;
      const captions = conductor.text?.cues;
      if (conductor.warning || opening?.number !== n || !opening.destination || !captions?.length) {
        throw Error('Could not board ' + n + ' ' + conductor.warning);
      }
      result.songs++;
      result.seconds += opening.duration;
      let lines = 0;
      let last = 0;
      let seen;
      let view = false;
      // Limit a stalled or looping player to the actual duration plus one tick.
      const limit = Math.ceil(opening.duration / step) + 1;
      for (let i = 0; conductor.frame && i < limit; i++) {
        const frame = conductor.frame;
        if (frame.preview || frame.paused || frame.number !== n || conductor.warning) {
          throw Error('Playback lost at ' + n + ' / ' + frame.time);
        }
        if (!Number.isFinite(frame.time) || frame.time < last || frame.time > last + step + 1e-5) {
          throw Error('Clock jumped at ' + n + ' / ' + frame.time);
        }
        if (!Number.isFinite(frame.energy) || frame.energy < 0 || frame.energy > 1.00001) {
          throw Error('Invalid level at ' + n + ' / ' + frame.time);
        }
        if (frame.cue && seen !== frame.cue.start) {
          const cue = captions[lines];
          if (frame.cue.start !== cue?.start || frame.cue.text !== cue.text) {
            throw Error('Wrong cue at ' + n + ' / ' + lines);
          }
          seen = frame.cue.start;
          lines++;
        }
        if (conductor.outlook > 0.999 && frame.blend > 0.85) view = true;
        last = frame.time;
        conductor.update(step, true);
        result.ticks++;
      }
      if (conductor.frame || lines !== captions.length || !view || Math.abs(last - opening.duration) > step + 1e-5) {
        throw Error('Incomplete ' + n + ', cues ' + lines + '/' + captions.length + ', window view ' + view);
      }
      result.cues += lines;
      if (library.log.finished(n)) result.stamps++;
      if (result.songs === order.length) break;

      const next = order[result.songs];
      let wait = 0;
      while (conductor.current === n && wait < 24 * 60) {
        conductor.update(step, true);
        wait++;
      }
      if (Math.abs(wait * step - 18) > 2 * step || conductor.current !== next) {
        throw Error('Unexpected handoff from ' + n + ' to ' + conductor.current + ' after ' + wait * step + ' seconds');
      }
      result.interludes++;
      if (result.songs % 10 === 0) console.info('Completed ' + result.songs + ' automatic handoffs');
    }
    return result;
  } finally {
    conductor.dispose();
  }
}
