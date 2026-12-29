import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';
import { cues } from './album-traveler-cues.mjs';
import { skinProbe } from './album-traveler-depth.mjs';

// Measure the actual skinned vertices, after posing the wrists and shoes.
// We only need the cabin frame here. Real-vehicle gait, entry and departure
// run in album-travelers.mjs with the duty, plate and ordinary riders.
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
const probe = new Vector3();
const issues = [];
// Signed distance at the grip. The closest part of each set of knuckles
// should touch the case. Soft fingertips may compress a few millimetres.
function contact(n, { x, y, z }, extras, index) {
  if (n === 1) return Math.max(Math.hypot(x, y) - .104, z - .012, -.03 - z);
  if (n === 5) {
    const mug = Math.max(Math.hypot(x, z) - (.05 + .14 * y), Math.abs(y) - .052);
    const loop = Math.hypot((Math.hypot((Math.abs(x) - .047) / .037, y / .034) - 1) * .035, z) - .0064;
    return Math.min(mug, loop);
  }
  if (n === 9) {
    const r = Math.hypot(Math.abs(x) - .054, y);
    const lens = extras.leftLens.position.z;
    return Math.min(Math.max(r - .045, z - .034, -.043 - z),
      Math.max(r - .05, z - lens + .017, lens - .032 - z),
      Math.max(r - .041, z - lens - .027, lens - .017 - z),
      Math.max(r - .034, z - .061, .034 - z));
  }
  if (n === 14) return Math.max(Math.abs(x) - .111, Math.abs(z) - .076, Math.abs(y - .17 * Math.abs(x)) - .017);
  if (n === 18 && index === 0)
    return Math.max((Math.hypot(x / .108, z / .075) - 1) * .1, Math.abs(y) - .057);
  if (n === 24 && index === 0)
    return Math.max(Math.abs(x) - .084, Math.abs(y) - .021, Math.abs(z) - .057);
  if (n === 27) {
    const width = extras.boardR.position.x + .057;
    return Math.max(Math.abs(x) - width, Math.abs(y) - .021, Math.abs(z) - .061);
  }
  if (n === 32) return Math.max(Math.abs(x) - .073, Math.abs(y) - .021, Math.abs(z) - .096);
  if (n === 39 || n === 65 || n === 88 || n === 93 || n === 114) {
    const edge = Math.hypot(x, z);
    if (n === 39) return Math.max(edge - .093, Math.abs(y) - .018,
      (edge - 1.86 * y - .11248) * .474, (edge + y - .104) * .707);
    const rim = Math.max(edge - .093, Math.abs(y) - .018, (edge - y - .105) * .707, (edge + .8 * y - .1034) * .781);
    if (n !== 65) return rim;
    const key = extras[index ? 'keyR' : 'keyL'].position;
    return Math.min(rim, Math.max((Math.hypot((x - key.x) / .007, (z - key.z) / .015) - 1) * .007,
      y - key.y, key.y - .003 - y));
  }
  if (n === 43) return Math.max(Math.hypot(x, z) - .022, Math.abs(y) - .063);
  if (n === 47) {
    const copper = Math.max(Math.hypot(x, z) - .081, Math.abs(y - .002) - .043);
    const ear = Math.hypot((Math.hypot((Math.abs(x) - .08) / .022, (y - .019) / .025) - 1) * .023, z) - .0044;
    return Math.min(copper, ear);
  }
  if (n === 56) return Math.max(Math.hypot(Math.abs(x) - .076, z) - .017, Math.abs(y) - .083);
  if (n === 59) return Math.max(Math.abs(x) - .065, Math.abs(y) - .069, Math.abs(z) - .019);
  if (n === 63) return Math.max(Math.hypot(x, z) - .017, Math.abs(y + .099) - .047);
  if (n === 66 && index === 0) return Math.max(Math.abs(x) - .097, Math.abs(y) - .103, Math.abs(z) - .027);
  if (n === 71 || n === 109) return Math.max(Math.hypot(x, z) - .017, Math.abs(y) - .067);
  if (n === 78 || n === 95) return .047 * (Math.hypot(x / .073, y / .033, z / .052) - 1);
  if (n === 82) return Math.hypot(Math.hypot(x, y) - .117, z) - .009;
  if (n === 85 && index === 0) return Math.max(Math.abs(x) - .109, Math.abs(y) - .079, Math.abs(z) - .016);
  if (n === 90) return Math.max(Math.hypot(x, z) - .017, Math.abs(y) - .056);
  if (n === 98) return index ? Math.max(Math.abs(x) - .073, Math.abs(y) - .0495, Math.abs(z) - .0055)
    : Math.max(Math.abs(x) - .086, Math.abs(y) - .047, Math.abs(z) - .020);
  if (n === 68) {
    if (index === 0) return Math.max(Math.hypot(x, y) - .051, Math.abs(z) - .01);
    const edge = (Math.abs(x / .116) ** 3.704 + Math.abs(z / .064) ** 3.704) ** .27;
    return Math.max((edge - 1) * .116, Math.abs(y) - .096);
  }
  if (n === 75 && index === 0) {
    const r = y > -.002 ? 1.048 : .83 + .17 * Math.max(0, (y + .061) / .069) ** .72;
    return Math.max((Math.hypot(x / .104, z / .073) - r) * .102, y - .012, -.061 - y);
  }
  if (n === 101) return Math.max((Math.hypot(x / .106, z / .064) - 1) * .104, Math.abs(y) - .027);
  if (n === 105 && index === 1) return Math.max(Math.hypot(x, y) - .022, Math.abs(z) - .0033);
  if (n === 107) {
    const u = index ? x : -x;
    return Math.max(Math.abs(y) - .00042, -u, .186 * u / .111 - z, z - .171 - .015 * u / .111);
  }
  if (n === 117) return Math.max(Math.abs(x) - .081, Math.abs(y + .006) - .101, z - .018, -.02 - z);
  if (n === 119) return Math.max(Math.hypot(x, z) - .076, Math.abs(y) - .062);
  if (n === 120) {
    const box = Math.max(Math.abs(x) - .083, Math.abs(y) - .061, Math.abs(z) - .027);
    const lip = Math.max(Math.abs(x - extras.tray.position.x + .085) - .003, Math.abs(y) - .059, Math.abs(z) - .024);
    return Math.min(box, lip);
  }
}
try {
  const { cast: paired, traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  assert.deepEqual([...paired.keys()],[1,5,9,14,36,39,43,47,52,63,65,68,71,75,78,82,85,88,90,93,98,101,105,107,109,114,117,119,120]);
  // The studio retains a separate fitting record for unpressed costumes.
  // They are never imported by the roster, footage or guest registry.
  const cast = new Map(paired);
  for (const [id,file,key] of [
    [18,'market','cook'], [24,'orelia','engineer'], [27,'river','binder'],
    [32,'wolf','porter'], [56,'grain','waltzer'], [59,'fall','pilot'],
    [66,'linen','seamstress'], [95,'lily','poolKeeper'],
  ]) {
    const part=(await server.ssrLoadModule('/src/album/travelers/'+file+'.ts'))[key];
    assert.ok(!paired.has(id)&&part);
    cast.set(id,part);
  }
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  assert.ok(cast.has(1), 'Split Horizon has a surveyor with a moving clinometer');
  assert.ok(cast.has(5), 'Midnight Camp has a visitor with two mugs and a view of the fire');
  assert.ok(cast.has(9), 'Iris Observatory has an astronomer with a field viewer');
  assert.ok(cast.has(14), 'Cotton Ford has a keeper of a white dress and a burning book');
  assert.ok(cast.has(18), 'Spinward Market has a stall keeper with a cat in a carrier');
  assert.ok(cast.has(24), 'Orelia has an engineer with a headset and a folding relay craft');
  assert.ok(cast.has(27), 'Paper River has a bookbinder who unfolds a house');
  assert.ok(cast.has(32), 'Lupine Loop has a railway worker with a mechanical wolf');
  assert.ok(cast.has(36), 'The Warmest Corner has a rider with two woollen mittens');
  assert.ok(cast.has(39), 'The Last Dance has a dancer with a pocket turntable');
  assert.ok(cast.has(43), 'Frost Bridge has a railway engineer with two flowering iron posts');
  assert.ok(cast.has(47), 'The Last Brew has the old brewer and a copper pot');
  assert.ok(cast.has(52), 'December Mobile has a jeweller with a bracelet of butterflies');
  assert.ok(cast.has(56), 'The Last Grain has a waltzing passenger with a brass hourglass');
  assert.ok(cast.has(59), 'Blue Fall has a pilot with a compass and a photograph');
  assert.ok(cast.has(63), 'Crosswind Quay has a keeper for both elixirs');
  assert.ok(cast.has(65), 'The Answering Well has a tender holding a jumping silver minnow');
  assert.ok(cast.has(66), 'Pocket Paris has a linen keeper catching the cherry petals');
  assert.ok(cast.has(68), 'Amber Junction has a railway passenger with a station watch');
  assert.ok(cast.has(71), 'Black Braid has a paper swan on the reaper’s thread');
  assert.ok(cast.has(75), 'Little Sun Gorge has a basket of forty light reeds');
  assert.ok(cast.has(78), 'Crystal Thaw has two cold hands and one snowdrop');
  assert.ok(cast.has(82), 'Between Banks has two house keys on a single ring');
  assert.ok(cast.has(85), 'The Missed Exit has a passenger with a working figure-eight road atlas');
  assert.ok(cast.has(88), 'Coffee for Two has a baker holding two little breakfast boards');
  assert.ok(cast.has(90), 'A Strip of Sea has a projectionist with two working spools');
  assert.ok(cast.has(93), 'The Slate Year has a reader of shadows carrying four seasons');
  assert.ok(cast.has(95), 'The Lily Keeper carries a small version of the sprite over a folded flower');
  assert.ok(cast.has(98), 'The Letter Ferry has a passenger holding a wax-sealed letter inside a knitted sleeve');
  assert.ok(cast.has(101), 'Widow’s Sound has a passenger carrying the little brig');
  assert.ok(cast.has(105), 'The Cloak of Night has a crow sitting on a falconer’s glove');
  assert.ok(cast.has(107), 'The Forecast Sea has an airmail pilot and a paper glider');
  assert.ok(cast.has(109), 'Red Thread Depot has a conductor with a miniature tram');
  assert.ok(cast.has(114), 'Willow Cage has a basketmaker with a golden crescent');
  assert.ok(cast.has(117), 'Calendar Road has a passenger carrying a pocket daybook');
  assert.ok(cast.has(119), 'Lantern Marsh has a visitor with a glass lantern');
  assert.ok(cast.has(120), 'Matchbox Pines has a visitor and a folding model forest');
  const seen = new Set();
  for (const [n, part] of cast) {
    const actor = traveler(part);
    const { fig, acting } = actor;
    const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
    const bones = mesh.skeleton.bones, indices = mesh.geometry.attributes.skinIndex;
    const { affected, tip } = skinProbe(mesh, probe);
    const boots = fig.legs.map(leg => affected(leg.shoe));
    const hands = fig.sleeves.map(arm => affected(arm.wrist));
    const local = new Matrix4();
    const seat = { x: -.503, y: .42, z: .418, taken: true };
    const d = { model: { seats: [seat, { ...seat, x: -.944, taken: false, visitor: true }] } };
    const r = { seat, fig, state: 'seated' };
    fig.root.position.set(seat.x, seat.y, seat.z);
    fig.onboard = fig.focus = true;
    fig.seatPose = new SeatPose();
    fig.sit = fig.sitTarget = 1;
    fig.seatSide = -1;
    if (n === 119) assert.ok(fig.extras.item.getObjectByName('Hurricane glass'));
    let sole = Infinity, raised = -Infinity;
    const grips = hands.map(() => [Infinity, -Infinity]);
    for (const [start] of part.score) {
      const time = start + .94;
      for (let k = 0; k < 14; k++) {
        acting.prepare(d, r, time, .57, 1 / 15, false);
        const dial = fig.extras.pointer?.rotation.z;
        fig.seatPose.follow(fig, seat, 1 / 15, 0);
        fig.update(1 / 15, time);
        if (n === 1 && k === 13 && dial !== fig.extras.pointer.rotation.z)
          issues.push('the body clock moved the surveyor dial at ' + time);
        if (n === 68 && k === 13 && fig.extras.rucksack.scale.z !== 1)
          issues.push('the seated rucksack changed depth at ' + time);
      }
      fig.root.updateMatrixWorld(true);
      for (const { wrist } of fig.sleeves) {
        const forward = probe.set(0, -1, 0).applyQuaternion(wrist.quaternion);
        assert.ok(-forward.y > .275, n + ' wrist bends too far at ' + time);
      }
      for (const boot of boots) {
        const gap = Math.min(...boot.map(i => tip(i).y)) - seat.y;
        sole = Math.min(sole, gap);
        raised = Math.max(raised, gap);
      }
      hands.forEach((hand, index) => {
        const prop = n === 5 ? fig.extras[index ? 'red' : 'blue']
          : n === 18 ? fig.extras.carrier
          : n === 43 ? fig.extras[index ? 'postR' : 'postL']
          : n === 63 ? fig.extras[index ? 'rose' : 'sea']
          : n === 71 || n === 109 ? fig.extras[index ? 'bobbinR' : 'bobbinL']
          : n === 88 ? fig.extras[index ? 'boardR' : 'boardL']
          : n === 90 ? fig.extras[index ? 'fixed' : 'turning']
          : n === 95 ? fig.extras.basin
          : n === 98 && index === 1 ? fig.extras.correspondence
          : n === 105 ? fig.extras.coin
          : n === 107 ? fig.extras[index ? 'paperR' : 'paperL']
          : n === 68 && index === 1 ? fig.extras.rucksack : fig.extras.item;
        local.copy(prop.matrixWorld).invert();
        let closest = Infinity;
        const arm = fig.sleeves[index];
        // A slim post or a fragile snowball gives very little leeway.
        // Test each fingertip group, thumb and palm separately.
        const points = n === 107 || (n === 105 && index === 1) ? new Map([[arm.index, Infinity], [arm.thumb, Infinity]])
          : [39, 43, 56, 63, 65, 71, 78, 82, 88, 90, 93, 95, 98, 109, 114].includes(n)
          ? new Map([arm.wrist, arm.index, arm.thumb, arm.fingers].map(bone => [bone, Infinity])) : null;
        for (const i of hand) {
          const gap = contact(n, tip(i).applyMatrix4(local), fig.extras, index) ?? Infinity;
          closest = Math.min(closest, gap);
          if (points) {
            const bone = mesh.geometry.attributes.skinWeight.getY(i) > .12 ? bones[indices.getY(i)] : arm.wrist;
            if (points.has(bone)) points.set(bone, Math.min(points.get(bone), gap));
          }
        }
        if (points) for (const gap of points.values()) assert.ok(Math.abs(gap) < .003, n + ' finger contact at ' + time);
        if (!Number.isFinite(closest)) return;
        const range = grips[index];
        range[0] = Math.min(range[0], closest);
        range[1] = Math.max(range[1], closest);
      });
    }
    const teardown = cues(n, actor, d, r, { mesh, local, affected, tip });
    assert.ok(!seen.has(part.name), 'Two records have the same rider');
    seen.add(part.name);
    const mm = v => (1000 * v).toFixed(1);
    if (!(sole >= -.004 && raised < .006)) issues.push(n + ' soles ' + mm(sole) + ' to ' + mm(raised) + ' mm from floor');
    for (const [min, max] of grips) {
      if (Number.isFinite(min) && !(min > -.005 && max < .006)) issues.push(n + ' grip ' + mm(min) + ' to ' + mm(max) + ' mm');
    }
    console.log(n, part.name, part.score.length, 'poses', mm(sole), mm(raised), 'mm shoe clearance, grips',
      grips.map(a => Number.isFinite(a[0]) ? a.map(mm) : 'free'));
    actor.light.dispose();
    teardown?.();
    fig.dispose();
  }
  assert.ok(seen.size);
  assert.deepEqual(issues, []);
} finally {
  await server.close();
}
