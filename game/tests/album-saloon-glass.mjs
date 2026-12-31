import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { open } from './album-saloon-fixture.mjs';

await shift(async page => {
  await open(page);
  const fittings = await page.evaluate(async () => {
    const { screenFor } = await import('/src/album/saloon/index.ts');
    const { city, draw, THREE: T } = waypoint;
    const { model, foot } = duty;
    const body = model.body;
    const glass = body.getObjectByName('Passenger televisions');
    const shell = body.getObjectByName('Saloon receivers');
    const reader = body.getObjectByName('Cab reader');
    const camera = city.street.camera;
    const ray = new T.Raycaster();
    const locate = (m, i) => {
      const matrix = m.matrixWorld.clone();
      if (m.isInstancedMesh) {
        const local = new T.Matrix4();
        m.getMatrixAt(i, local);
        matrix.multiply(local);
      }
      return matrix;
    };
    const measure = (m, i = null) => {
      const { width, height } = m.geometry.parameters;
      const matrix = locate(m, i);
      const project = (x, y) => new T.Vector3(width * x, height * y, 0).applyMatrix4(matrix).project(camera);
      const size = [];
      const obscured = [];
      const meshes = [];
      body.traverseVisible(o => {
        if (o.isMesh && o.material.visible && (!o.material.transparent || o.material.opacity > .8)) meshes.push(o);
      });
      for (const x of [-.49, 0, .49]) for (const y of [-.49, 0, .49]) {
        const p = project(x, y);
        size.push(p);
        ray.setFromCamera(p, camera);
        const first = ray.intersectObjects(meshes, false)[0];
        if (first?.object !== m || (i !== null && first.instanceId !== i)) {
          obscured.push(first?.object.name || first?.object.parent.name || '(unidentified)');
        }
      }
      const cap = lettering.get(m.material.map.image).findLast(t => t.text.includes('East Library'))?.height;
      const capPixels = Math.abs(project(0, cap / 600).y - project(0, 0).y) * innerHeight / 2;
      const extent = Math.max(...size.map(p => Math.max(Math.abs(p.x), Math.abs(p.y))));
      return { obscured, extent, capPixels };
    };
    draw();
    const bracket = body.getObjectByName('Television brackets');
    const anchor = bracket ? new T.Box3().setFromBufferAttribute(bracket.geometry.attributes.position) : null;
    const bounds = new T.Box3().setFromBufferAttribute(shell.geometry.attributes.position);
    const strip = body.getObjectByName('Reading lamps');
    const colour = () => strip.material.color.clone();
    album.update(null, 0, false);
    const cityLamp = colour();
    album.update(frame, 2, false);
    const recordingLamp = colour();
    album.update({ ...frame, paused: true, energy: 1 }, 2, false);
    const held = recordingLamp.equals(colour());
    album.update({ ...frame, energy: 0 }, .1, true);
    const quiet = colour();
    album.update({ ...frame, energy: 1 }, .1, true);
    const steady = quiet.equals(colour());
    album.update(frame, .1, false);
    let inset = 1, shoulder = 0, lowest = 3;
    for (let i = 0; i < glass.count; i++) {
      const transform = new T.Matrix4();
      shell.getMatrixAt(i, transform);
      const box = bounds.clone().applyMatrix4(transform);
      inset = Math.min(inset, Math.abs(box.min.x), Math.abs(box.max.x));
      shoulder = Math.max(shoulder, box.max.y);
      lowest = Math.min(lowest, box.min.y);
    }

    city.settings.reduced = true;
    window.checkSeat = (side, seat) => {
      const old = model.seats.map(s => s.taken);
      if (seat) for (const s of model.seats) s.taken = s !== seat;
      const seated = board(side);
      if (seat) model.seats.forEach((s, i) => { s.taken = old[i]; });
      if (seat?.stowed) {
        if (seated || foot.passengerSeat === seat) throw new Error('Sat on a folded bench');
        return { folded: true };
      }
      if (!seated || (seat && seat !== foot.passengerSeat)) throw new Error('No seat at ' + seat?.z);
      album.look('screen');
      advance(.06);
      draw();
      const p = screenFor(foot.passengerSeat);
      for (let i = 0; i < glass.count; i++) {
        const local = new T.Matrix4();
        glass.getMatrixAt(i, local);
        if (new T.Vector3().setFromMatrixPosition(local).distanceTo(p) < .001) return measure(glass, i);
      }
      throw new Error('Seat has no real television');
    };
    return {
      reader: measure(reader), inset, shoulder, lowest, bracket: !!anchor && anchor.min.y < 1.2 && anchor.max.y >= 2.5,
      lamp: !recordingLamp.equals(cityLamp) && held && steady,
    };
  });
  console.log('Physical clearances (m)', fittings);
  assert.ok(fittings.inset >= .43 && fittings.shoulder <= 2.4 && fittings.lowest > 2.08,
    'The aisle and standing headroom stay clear');
  assert.deepEqual(fittings.reader.obscured, [], 'The fare register must not hide the reading surface');
  assert.ok(fittings.reader.extent < .94);
  assert.ok(fittings.bracket && fittings.lamp, 'A physical bracket and reading light belong to the installation');

  for (const [width, height] of [[1366, 768], [844, 390], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const samples = await page.evaluate(() => [checkSeat(-1), checkSeat(1)]);
    console.log(width, height, samples);
    for (const sample of samples) {
      assert.deepEqual(sample.obscured, [], 'Unobstructed glass on both sides');
      assert.ok(sample.extent < .94, 'Leave room for the case');
      assert.ok(sample.capPixels >= 14, 'Text reads from the actual chair');
    }
  }
  const {others,folded,restored} = await page.evaluate(() => {
    const model=duty.model;
    const places=model.seats.filter(s => Math.abs(s.x) > .7 && !s.taken);
    const test=s=>({ x:s.x, z:s.z, ...checkSeat(Math.sign(s.x),s) });
    const folded=places.filter(s=>s.stowed);
    const others=places.filter(s=>!s.stowed).map(test);
    const refused=folded.map(test);
    // The long aisle borrows the rear bench. Check its sightlines as
    // well, once the real seat frames have been put back into service.
    model.rearLounge(false);
    const restored=folded.map(test);
    return {others,folded:refused,restored};
  });
  console.log('Fallback seats',others,'stowed',folded.length,'restored',restored);
  assert.ok(others.length && folded.length && folded.every(x=>x.folded));
  assert.ok(restored.length===folded.length && restored.every(r=>!r.folded));
  assert.ok(others.concat(restored).every(s => !s.obscured.length && s.extent < .95 && s.capPixels > 13),
    'Fallback seats also need a complete view');
  await page.evaluate(() => album.dispose());
});
