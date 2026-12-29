import assert from 'node:assert/strict';
import { Matrix4, Quaternion, Vector3 } from 'three';

// The model stores each rigid part in its own bone's local frame. Compare
// actual fingers against the body of the camera in that same frame.
function photographer(b) {
  const palms = [];
  b.root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { skinIndex, position } = o.geometry.attributes;
    for (const { wrist } of b.sleeves) {
      const joint = o.skeleton.bones.indexOf(wrist);
      const points = [];
      for (let i = 0; i < position.count; i++)
        if (skinIndex.getX(i) === joint) points.push(new Vector3().fromBufferAttribute(position, i));
      assert(points.length > 50);
      palms.push({ wrist, points });
    }
  });
  assert.equal(palms.length, 2);
  const local = new Matrix4(),
    inverse = new Matrix4(),
    v = new Vector3();
  return () => {
    b.root.updateMatrixWorld(true);
    inverse.copy(b.extras.camera.matrixWorld).invert();
    for (const { wrist, points } of palms) {
      local.multiplyMatrices(inverse, wrist.matrixWorld);
      let gap = Infinity;
      for (const p of points) {
        v.copy(p).applyMatrix4(local);
        const x = Math.abs(v.x) - 0.102,
          y = Math.abs(v.y) - 0.0635,
          z = Math.abs(v.z) - 0.038;
        const d = Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(0, Math.max(x, y, z)) - 0.015;
        gap = Math.min(gap, d);
      }
      assert(gap >= -0.004 && gap < 0.003, 'Lens support gap ' + gap);
    }
  };
}

export async function rehearsal(server) {
  const { SPECIALS } = await server.ssrLoadModule('/src/passengers/rules.ts');
  const { cast } = await server.ssrLoadModule('/src/story/route.ts');
  const { lines } = await server.ssrLoadModule('/src/story/lines.ts');
  const { CloseUp } = await server.ssrLoadModule('/src/inside/portraits.ts');
  const dt = 1 / 30;
  let ticks = 0,
    takes = 0,
    contacts = 0,
    maxTurn = 0;
  for (const [i, { id }] of cast.entries()) {
    const actor = SPECIALS.find((x) => x.id === id).figure();
    const measure = i === 5 ? photographer(actor) : null;
    const camera = new CloseUp();
    const previous = [new Quaternion(), new Quaternion()];
    let t = 0.22 * i;
    const roll = (time, what, cut = false) => {
      for (let f = 0; f < time; f += dt) {
        if (actor.acting) camera.step(dt, actor.reduced, i);
        actor.talk = 0.71 + 0.175 * Math.sin(t * 3.2);
        actor.update(dt, t + i);
        for (let side = 0; side < 2; side++) {
          const { wrist, upper, elbow } = actor.sleeves[side];
          const q = wrist.quaternion;
          assert([q, upper.quaternion, elbow.quaternion].every((r) => Math.abs(r.lengthSq() - 1) < 0.0001));
          const turn = q.angleTo(previous[side]) / dt;
          if (f > 0 || cut) {
            assert(turn < 18, id + ' ' + what + ' at ' + f.toFixed(3) + ' s, wrist ' + turn + ' radians per second');
            maxTurn = Math.max(maxTurn, turn);
          }
          previous[side].copy(q);
        }
        if (measure && camera.reading.lift > 0.9999 && !cut) {
          measure();
          ++contacts;
        }
        ++ticks;
        t += dt;
      }
    };
    actor.focus = true;
    actor.acting = camera.reading;
    const script = Object.entries(lines[id]).filter(([key]) => !['greet', 'warning', 'happy', 'sad'].includes(key));
    for (const [key, [, , seconds]] of script) {
      if (i === 8) actor.extras.pumpkin.visible = ['solved', 'after', 'relic'].includes(key);
      actor.lips.start(id, key);
      camera.speak(key, seconds);
      roll(seconds + 0.2, key);
      ++takes;
    }
    // A replay, a skip at full extension and a change to reduced motion.
    for (const [idx, [key, [, , seconds]]] of script.entries()) {
      actor.reduced = idx >= 4;
      camera.speak(key, seconds);
      roll([1.25, 0.68, 0.19, 0.45][idx % 4], key, true);
    }
    actor.acting = undefined;
    actor.focus = false;
    actor.reduced = false;
    actor.talk = 0;
    actor.update(2, t);
    roll(4.8, 'roadside');
    actor.dispose();
  }
  assert(takes >= 67 && contacts > 70);
  console.log(
    'Rehearsal',
    takes,
    'scenes,',
    ticks,
    'frames,',
    contacts,
    'frames supporting the camera, peak wrist speed',
    maxTurn.toFixed(2),
    'rad/s',
  );
}
