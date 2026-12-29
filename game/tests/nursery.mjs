import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (p) => {
  const result = await p.evaluate(() => {
    const ok = (x, msg) => {
      if (!x) throw Error(msg);
    };
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'whales');
    const d = c.duty,
      v = d.voyage;
    const at = (t) => run(99, () => v.age >= t);
    const ctx = () => d.coach.company.context;
    c.act('bags');
    at(3);
    draw();
    const calf = d.model.body.getObjectByName('Moon calf');
    ok(
      calf && calf.visible && calf.position.z > 2 && calf.layers.isEnabled(1),
      'the creature is missing from the saloon mirror',
    );
    const start = calf.position.z;
    ok(ctx().event !== 'whales', 'premature comment about an invisible adult');
    at(8);
    const grown = d.district.scene.getObjectByName('Sounding');
    ok(
      grown?.visible && grown.isSkinnedMesh && grown.skeleton.bones.length >= 12,
      'expected articulated, airborne adult',
    );
    ok(grown.position.y - d.bus.y > 5, 'flight too low');
    const mist = d.district.scene.getObjectByName('Blow');
    ok(mist && mist.geometry.drawRange.count > 0, 'no condensation above the crown');
    const a = grown.skeleton.bones[8].rotation.x;
    ok(ctx().focus?.z < start && ctx().event === 'whales', 'no moving reaction target');
    const head = d.foot;
    const prior = head.z;
    head.z = calf.position.z;
    run(0.034);
    ok(calf.position.y >= 2.33, 'calf flew through the standing driver');
    head.z = prior;
    at(10.6);
    draw();
    ok(Math.abs(a - grown.skeleton.bones[8].rotation.x) > 0.001, 'rig is frozen');
    ok(calf.position.z < -2.3 && calf.position.y > 1.3 && calf.position.y < 2.5, 'calf failed to reach front');
    const pos = calf.position.clone();
    c.act('pause');
    run(2);
    draw();
    ok(pos.distanceTo(calf.position) < 0.0001, 'cutscene kept moving during pause');
    c.act('pause');
    at(22);
    ok(calf.position.z > 1, 'calf should turn away from glass');
    at(39);
    ok(calf.parent === d.district.scene && calf.visible && calf.position.y - d.bus.y > 4, 'no reunion');
    ok(!calf.layers.isEnabled(1), 'exterior layer leaks into saloon mirror');
    at(49);
    draw();
    ok(calf.position.y > grown.position.y + 2.8, 'final pass lost in the adult silhouette');
    ok(d.relief.operating && d.coach.seated > 0 && d.bus.v >= 0, 'hand-off or fares lost');
    at(63);
    run(0.1);
    draw();
    ok(!grown.parent && !calf.parent && v.spent && ctx().event === 'ordinary' && !ctx().focus, 'whales stranded');
    c.start(0, 2, 7, undefined, false, 'whales');
    const d2 = c.duty;
    c.act('bags');
    run(100, () => d2.voyage.age > 11);
    const other = d2.model.body.getObjectByName('Moon calf');
    c.start(1, 1, 12, undefined, false, 'local');
    run(0.12);
    draw();
    ok(!!other && !other.parent && !c.duty.district.scene.getObjectByName('Sounding'), 'new trip inherited a pod');
    return { entry: start, spine: grown.skeleton.bones.length, stations: d.calls.length, crashes: d.crashes };
  });
  assert.equal(result.crashes, 0);
  console.log('Calf in rear-view mirror, moving spine, return, reunion, road service and cleanup', result);
});
