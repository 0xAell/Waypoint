import assert from 'node:assert/strict';

// Sample the animated actor, including the real surfaces of the soles.
// A constant-speed step should keep the planted toe on the same stone.
export async function pipRig(page) {
  const data = await page.evaluate(async () => {
    const { Pip } = await import('/src/inside/pip.ts');
    const { Walker } = await import('/src/inside/quays.ts');
    const T = window.waypoint.THREE;
    const actor = new Pip(new T.Group()),
      p = new Walker(() => {});
    const m = new T.Matrix4(),
      pt = new T.Vector3(),
      end = new T.Vector3();
    const stats = {
      frames: 0,
      planted: 0,
      min: 5,
      slide: 0,
      rift: 0,
      heel: 0,
      reach: 0,
      draws: 0,
      triangles: 0,
      radius: 0,
      blink: 1,
      open: 0,
      height: 0,
    };
    const distance = (a, b) => (stats.rift = Math.max(stats.rift, a.distanceTo(b)));
    const check = () => {
      stats.frames++;
      actor.root.updateMatrixWorld(true);
      for (const [j, side] of [-1, 1].entries()) {
        const leg = actor.legs[j];
        const { shin, thigh, foot } = leg;
        pt.set(0, 0.069, -0.014).applyMatrix4(foot.matrix);
        distance(pt, shin.position);
        pt.set(0, 0.113, 0).applyMatrix4(shin.matrix);
        distance(pt, thigh.position);
        pt.set(0, 0.191, 0).applyMatrix4(thigh.matrix);
        end.set(side * 0.115, 0.252, 0.013).applyMatrix4(actor.torso.matrix);
        distance(pt, end);
        const link = actor.cleats.ends[j];
        pt.set(0, 0.1, 0).applyMatrix4(link.matrix);
        end.set(side * 0.138, -0.006, -0.001).applyMatrix4(actor.bag.matrix);
        distance(pt, end);
        stats.reach = Math.max(stats.reach, thigh.scale.y);
      }
    };
    actor.head.traverseVisible((node) => {
      if (!node.isMesh) return;
      stats.draws++;
      const position = node.geometry.attributes.position;
      stats.triangles += (node.geometry.index?.count ?? position.count) / 3;
      for (let k = 0; k < position.count; k++) {
        pt.fromBufferAttribute(position, k).applyMatrix4(node.matrixWorld);
        if (!Number.isFinite(pt.lengthSq())) throw Error('Bad head vertex');
      }
    });
    for (const speed of [1.38, 2.84, 4.364]) {
      p.reset({ x: 0, z: 5 });
      p.vz = -speed;
      p.phase = 0;
      const old = [null, null];
      for (let i = 0; i < 460; i++) {
        const dt = 1 / 120;
        p.z -= speed * dt;
        p.pace(speed * dt);
        actor.update(p, i * dt, dt);
        check();
        if (i < 84) continue;
        for (let j = 0; j < 2; j++) {
          const foot = actor.feet[j],
            mesh = foot.children[0],
            vertices = mesh.geometry.attributes.position;
          const a = mesh.matrixWorld.elements;
          let lowest = 5;
          for (let k = 0; k < vertices.count; k++) {
            const y = a[1] * vertices.getX(k) + a[5] * vertices.getY(k) + a[9] * vertices.getZ(k) + a[13];
            lowest = Math.min(lowest, y);
          }
          stats.min = Math.min(stats.min, lowest);
          if ((p.phase + j) % 2 < 0.32) {
            stats.planted++;
            stats.heel = Math.max(stats.heel, Math.abs(lowest));
            pt.set(0, 0.025, -0.176).applyMatrix4(foot.matrixWorld);
            if (old[j]) stats.slide = Math.max(stats.slide, pt.distanceTo(old[j]));
            old[j] = pt.clone();
          } else old[j] = null;
        }
      }
    }
    for (let i = 0; i < 240; i++) {
      const t = i / 60;
      p.y = 1.25 * Math.abs(Math.sin(t * 2.35));
      p.vy = Math.cos(t * 2.35) * 6;
      p.flap = 0.5 + 0.49 * Math.cos(t * 8.3);
      p.bank = 0.19 * Math.sin(5 * t);
      p.angle = t * 2;
      actor.update(p, t, 1 / 60);
      check();
      actor.ride(t, p.flap, p.bank, 0.4 * Math.sin(t), i / 240, false);
      check();
      actor.onPlatform(t, 1 / 60, t, false, i < 120 ? 1 : -1);
      stats.blink = Math.min(stats.blink, actor.face.glance.z);
      stats.open = Math.max(stats.open, actor.face.glance.z);
      check();
      actor.sitForCamera(0, 0.5 * Math.sin(2 * t), i % 4, t, 1 / 60, false);
      check();
      m.makeRotationY(-actor.root.rotation.y);
      if (i % 12 === 0) {
        end.setFromMatrixPosition(actor.root.matrixWorld);
        actor.head.traverseVisible((o) => {
          if (!o.isMesh) return;
          const v = o.geometry.attributes.position;
          for (let k = 0; k < v.count; k += 3) {
            pt.fromBufferAttribute(v, k).applyMatrix4(o.matrixWorld).sub(end).applyMatrix4(m);
            stats.radius = Math.max(stats.radius, Math.abs(pt.x));
            stats.height = Math.max(stats.height, pt.y);
          }
        });
      }
    }
    return stats;
  });
  const message = JSON.stringify(data);
  assert.ok(data.frames === 2340 && data.planted > 250, message);
  assert.ok(data.rift < 1e-5 && data.min >= -0.001 && data.heel < 0.003 && data.slide < 0.0008, message);
  assert.ok(data.reach < 1.19 && data.radius < 0.476 && data.height < 1.61, message);
  assert.ok(data.triangles < 31000 && data.draws <= 7 && data.blink === 0 && data.open === 1, message);
  console.log('Pip', data.frames, 'poses ·', data.planted, 'planted soles ·', data.triangles, 'head triangles');
  return data;
}
