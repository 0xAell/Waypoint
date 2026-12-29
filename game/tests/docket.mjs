import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const sheets = await p.evaluate(() => {
    const { city: c, game: g, run, draw } = waypoint;
    const image = (m) => m.wheel.parent.parent.getObjectByName('Line card, ticket stock and mug').material.map.image;
    const depot = image(g.model);
    const copy = depot.toDataURL();
    const paper = [];
    const old = CanvasRenderingContext2D.prototype.fillText;
    const jobs = [];
    let ink = [];
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (this.canvas.width === 1024 && this.canvas.height === 768) ink.push([this.canvas, String(args[0])]);
      return old.apply(this, args);
    };
    try {
      for (let i = 0; i < 3; i++) {
        ink = [];
        c.start(i, i, 79, undefined, true, 'local');
        const d = c.duty,
          leaf = image(d.model);
        run(0.26);
        draw();
        const labels = ink.filter(([canvas]) => canvas === leaf).map(([, text]) => text);
        const missing = [
          d.line.code,
          d.line.name.toUpperCase(),
          ...d.timetable.flatMap(({ stop, due }) => [
            stop.name,
            new Date((d.start + due) * 1000).toISOString().slice(11, 19),
          ]),
        ].filter((word) => !labels.includes(word));
        const snapshot = leaf.toDataURL();
        jobs.push({ code: d.line.code, shared: leaf === depot, same: paper.includes(snapshot), missing });
        paper.push(snapshot);
      }
    } finally {
      CanvasRenderingContext2D.prototype.fillText = old;
    }
    return { jobs, original: copy === depot.toDataURL() };
  });
  assert(sheets.original);
  for (const job of sheets.jobs) {
    assert(!job.shared, job.code + ' overwrote the depot');
    assert.deepEqual(job.missing, []);
    assert(!job.same);
  }
  console.log('All three timetables at the right time, including terminal. Depot separate.');
});
