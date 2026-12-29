import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { coatProbe } from './album-traveler-depth.mjs';

// Object-specific checks use the same seated figure and recording clock
// as the grip measurements. Samples deliberately visit cues out of order.
export function cues(n, actor, d, r, { mesh, local, affected, tip }) {
  const { fig, acting } = actor;
  if (n === 1) {
    const seam = (time) => {
      acting.prepare(d, r, time, .4, .03, false);
      const { west, east, tide, pointer } = fig.extras;
      return [east.position.x - west.position.x, tide.position.y, pointer.rotation.z];
    };
    const first = seam(12);
    const split = seam(34);
    const steam = seam(48.72);
    const quiet = seam(77);
    const flood = seam(116.3);
    assert.ok(split[0] > first[0] + .018 && split[0] > quiet[0] + .018);
    assert.ok(steam[1] > first[1] + .012 && flood[1] > steam[1]);
    assert.ok(Math.abs(first[2] - flood[2]) > 1);
    assert.deepEqual(seam(34), split, 'the dial and cliffs return to the same marks after a seek');
  }
  if (n === 5) {
    const tea = (time) => {
      for (let i = 0; i < 55; i++) acting.prepare(d, r, time, .4, 1 / 30, false);
      const { red, blue, steamRed, steamBlue } = fig.extras;
      return [red.position.x - blue.position.x, blue.position.y, steamBlue.scale.y, steamRed.scale.y];
    };
    const first = tea(24), two = tea(51), quiet = tea(79), last = tea(165);
    assert.ok(two[0] > .115 && two[0] < .124 && first[0] > two[0] + .04, 'the enamel rims nearly meet');
    assert.ok(two[1] > first[1] + .102 && two[2] > quiet[2] + .64);
    assert.ok(last[3] > .86 && last[2] < .12, 'only one cup is still warm when the second chair turns away');
  }
  if (n === 9) {
    const look = (time) => {
      for (let i = 0; i < 70; i++) {
        acting.prepare(d, r, time, .4, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      const { item, iris0, leftLens } = fig.extras;
      const starts = [-1, 1].map(s => {
        const eye = fig.head.localToWorld(new Vector3(.071 * s, .013, -.186));
        const at = item.worldToLocal(eye);
        return [Math.hypot(at.x - s * .054, at.y), at.z - .061];
      });
      const elbow = fig.sleeves[0].elbow.getWorldPosition(new Vector3());
      assert.ok(elbow.x > -.709, 'the near elbow rests on its own side of the adjoining cushion ' + elbow.x);
      return { iris: iris0.rotation.z, left: leftLens.position.z, starts };
    };
    const rest = look(41), raised = look(59), dim = look(81), dawn = look(162);
    assert.ok(raised.iris > rest.iris + .37 && dawn.iris > dim.iris + .42);
    assert.ok(raised.left < rest.left - .019);
    const leaf = fig.extras.iris0;
    const first = affected(leaf)[0];
    local.copy(leaf.matrixWorld).invert();
    const triangle = mesh.geometry.index.array;
    const i = triangle.indexOf(first);
    const [a, b, c] = Array.from(triangle.slice(i, i + 3), index => tip(index).clone().applyMatrix4(local));
    assert.ok(b.sub(a).cross(c.sub(a)).z < 0, 'iris leaves face the light at the front of the viewer');
    for (const view of [raised, dawn]) for (const [offset, gap] of view.starts) {
      assert.ok(offset < .003 && gap > .004 && gap < .023,
        'the moving eyepiece must align without touching the eye ' + JSON.stringify(view));
    }
  }
  if (n === 14) {
    const leaves = (time) => {
      for (let i = 0; i < 30; i++) acting.prepare(d, r, time, .4, 1 / 30, false);
      actor.light.step(acting.moment);
      const { spark, frost } = fig.extras;
      const floating = Array.from({ length: 13 }, (_, i) => fig.extras['sheet' + i].scale.x);
      const light = actor.light;
      assert.ok(light.source.x !== light.second.x && light.second.w > 0, 'the two flames light opposite sides of the book');
      return { floating, fire: spark.scale.y, blue: frost.scale.y };
    };
    const first = leaves(32), fire = leaves(128), ash = leaves(148);
    assert.ok(first.floating.every(x => x < .01) && fire.floating.every(x => x > .48) && ash.floating.every(x => x < .01));
    assert.ok(fire.fire > first.fire + .37 && fire.blue > first.blue + .37);
    assert.deepEqual(leaves(128).floating, fire.floating, 'thirteen pages follow the same paths after a backward seek');
  }
  if (n === 18) {
    const cat = (time) => {
      for (let i = 0; i < 44; i++) {
        acting.prepare(d, r, time, .4, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      const { item, carrier, earL, pawL, eyes, tailTip, foreL } = fig.extras;
      assert.ok(foreL, 'a foreleg carries the raised paw');
      const elbow = foreL.localToWorld(new Vector3(0, -.065, 0));
      assert.ok(elbow.distanceTo(pawL.getWorldPosition(new Vector3())) < .001, 'cat paw follows the foreleg');
      if (time === 104.61) assert.ok(eyes.scale.z < .32, 'the cat closes its eyes in the storm');
      if (time === 142) {
        fig.root.updateMatrixWorld(true);
        local.copy(item.matrixWorld).invert();
        let near = Infinity;
        for (const i of affected(fig.sleeves[1].wrist)) {
          const { x, y, z } = tip(i).applyMatrix4(local);
          near = Math.min(near, (Math.hypot(x / .059, (y - .006) / .051, z / .051) - 1) * .054);
        }
        assert.ok(near > -.005 && near < .007, 'Rui’s hand meets the fur behind the ear ' + near);
      }
      const hand = fig.sleeves[1].wrist.getWorldPosition(new Vector3());
      return [item.rotation.x, earL.rotation.z, eyes.scale.y, item.position.y - carrier.position.y,
        pawL.position.y, carrier.worldToLocal(hand).y, tailTip.rotation.z];
    };
    const dry = cat(42), rain = cat(104.61), pat = cat(142), up = cat(185);
    assert.ok(up[0] > dry[0] + .23 && up[3] > dry[3] + .02, 'the cat follows the train above the market');
    assert.ok(Math.abs(rain[1] - dry[1]) > .38 && rain[2] < .31 && rain[3] < dry[3] - .019);
    assert.ok(up[4] > dry[4] + .017 && pat[5] > dry[5] + .057);
    assert.ok(Math.abs(dry[6] - up[6]) > .08, 'the tail moves independently of the ears');
  }
  if (n === 24) {
    const signal = (time) => {
      for (let j = 0; j < 51; j++) {
        acting.prepare(d, r, time, .46, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      fig.root.updateMatrixWorld(true);
      const { panelL, panelR, dish, channel } = fig.extras;
      local.copy(fig.head.matrixWorld).invert();
      let gap = Infinity;
      for (const i of affected(fig.sleeves[1].wrist)) {
        const { x, y, z } = tip(i).applyMatrix4(local);
        gap = Math.min(gap, (Math.hypot((x - .232) / .043, (y - .013) / .076, (z - .016) / .072) - 1) * .04);
      }
      const probe = fig.extras.probe.getWorldPosition(new Vector3());
      const eye = new Vector3(-.944, 1.747, .31);
      const sight = probe.clone().sub(eye).normalize();
      for (const { elbow, wrist } of fig.sleeves) {
        for (const joint of [elbow, wrist]) {
          const q = joint.getWorldPosition(new Vector3()).sub(eye);
          if (q.dot(sight) < eye.distanceTo(probe))
            assert.ok(q.cross(sight).length() > .084, 'a sleeve blocks the probe at ' + time);
        }
      }
      return [gap, panelL.rotation.z - panelR.rotation.z, dish.rotation.x, channel.scale.x];
    };
    const idle = signal(19), first = signal(162), drift = signal(196), second = signal(241);
    assert.ok(idle[0] > .09 && drift[0] > .09);
    assert.ok(Math.abs(idle[1] - first[1]) > 1.7, 'both solar arrays unfold');
    for (const cue of [first, second]) {
      assert.ok(cue[0] > -.006 && cue[0] < .006, 'the listening hand finds the moving earpiece ' + cue[0]);
      assert.ok(cue[2] > idle[2] + .14 && cue[3] > .95 && drift[3] < .01);
    }
  }
  if (n === 27) {
    const open = (time) => {
      acting.prepare(d, r, time, .42, .03, false);
      fig.root.updateMatrixWorld(true);
      for (const side of [-1, 1]) {
        let last;
        for (let i = 1; i <= 3; i++) {
          const fold = fig.extras['fold' + i * side];
          const start = fold.localToWorld(new Vector3(-.0165 * side, 0, 0));
          if (last) assert.ok(start.distanceTo(last) < .0001, 'the paper should stay joined');
          last = fold.localToWorld(new Vector3(.0165 * side, 0, 0));
        }
      }
      const { boardL, boardR, roof, swallow } = fig.extras;
      return [boardR.position.x - boardL.position.x, roof.scale.x, swallow.scale.x];
    };
    const folded = open(6), garden = open(34), empty = open(70), again = open(91), bird = open(168);
    assert.ok(garden[0] - folded[0] > .09 && again[0] - empty[0] > .071);
    assert.ok(garden[1] - folded[1] > .5 && garden[2] < .01 && bird[2] > .97);
    assert.deepEqual(open(6), folded, 'folding the shutters on a seek');
  }
  if (n === 32) {
    const e = fig.extras;
    const howl = (time) => {
      acting.prepare(d, r, time, .47, .03, false);
      return [e.throat.rotation.x, e.mandible.rotation.x, e.mist.scale.x];
    };
    const quiet = howl(7), first = howl(44), run = howl(58), reply = howl(158);
    assert.ok(first[0] > quiet[0] + .62 && reply[0] > run[0] + .62);
    assert.ok(first[1] < quiet[1] - .29 && first[2] > .97 && run[2] < .01);
    for (let i = 0; i <= 121; i++) {
      const time = 48.31 + 20.1 * i / 121;
      acting.prepare(d, r, time, .4, .03, false);
      fig.root.updateMatrixWorld(true);
      local.copy(e.item.matrixWorld).invert();
      let count = 0;
      for (let leg = 0; leg < 4; leg++) {
        const paw = e['paw' + leg], shin = e['shin' + leg];
        const ankle = shin.localToWorld(new Vector3(0, -.036, 0));
        const sole = paw.localToWorld(new Vector3(0, -.009, 0)).applyMatrix4(local);
        assert.ok(ankle.distanceTo(paw.getWorldPosition(new Vector3())) < .0001, 'the ankle is pinned');
        assert.ok(sole.y >= .02799 && sole.y < .044, 'a paw crosses the rail');
        if (sole.y < .0281) count++;
      }
      assert.ok(count >= 2, 'the wolf should always have two paws on the rail');
    }
  }
  if (n === 36) {
    const hands = fig.sleeves.map(a => affected(a.wrist));
    const weather = (time) => {
      for (let j = 0; j < 53; j++) {
        acting.prepare(d, r, time, .43, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      fig.root.updateMatrixWorld(true);
      local.copy(fig.extras.item.matrixWorld).invert();
      const gap = hands.map((vertices, side) => {
        const sign = side ? 1 : -1;
        let near = Infinity;
        for (const i of vertices) near = Math.min(near, tip(i).applyMatrix4(local).x * sign);
        return near;
      });
      return [gap[0] + gap[1], fig.extras.item.position.y, acting.moment.emission];
    };
    const cold = weather(7), dawn = weather(61), apart = weather(88), returned = weather(139);
    assert.ok(cold[0] > .07 && apart[0] > .07, 'the mittens part twice');
    for (const [gap, height, light] of [dawn, returned]) {
      assert.ok(gap > -.004 && gap < .004, 'the mittens should meet ' + gap);
      assert.ok(height > cold[1] + .17 && light > cold[2] + .38);
    }
  }
  if (n === 39) {
    const spin = (time, reduced = false) => {
      acting.prepare(d, r, time, .47, .03, reduced);
      const { record, rose, honey, pickup } = fig.extras;
      return [record.rotation.y, rose.position.x - honey.position.x, pickup.rotation.x, pickup.rotation.y];
    };
    const before = spin(53), paused = spin(59), still = spin(64), resumed = spin(71);
    assert.ok(paused[0] > before[0] + .9 && resumed[0] > still[0] + 1.3);
    assert.ok(Math.abs(paused[0] - still[0]) < 1e-8 && paused[1] < spin(20)[1] - .037);
    const finish = spin(159), returning = spin(162.4), home = spin(171);
    assert.ok(returning[2] < -.16 && home[2] > -.01 && home[3] > finish[3] + .461);
    assert.deepEqual(spin(59), paused, 'seeking back to the groove');
    assert.equal(spin(71, true)[0], spin(159, true)[0], 'a steady record in reduced motion');
  }
  if (n === 43) {
    const frost = (time) => {
      acting.prepare(d, r, time, .42, .03, false);
      const { starL, starR, plank0, snow } = fig.extras;
      const span = Array.from({ length: 23 }, (_, i) => fig.extras['plank' + (i - 11)])
        .filter(p => p.scale.y > .01).length;
      actor.light.step(acting.moment);
      return [span, plank0.position.y, starL.position.y, starR.scale.x, snow.scale.y,
        actor.light.source.w, actor.light.second.w];
    };
    const before = frost(11), burn = frost(19.51), gone = frost(33);
    assert.ok(before[0] === 23 && burn[1] < before[1] - .047 && gone[0] === 0);
    for (const flower of [frost(45), frost(126)]) {
      assert.ok(flower[2] > before[2] + .054 && flower[3] > before[3] + .84);
      assert.ok(burn[5] > flower[5] + .281 && burn[6] < flower[6] - .281,
        'the two lights hand over from ember to ice');
    }
    assert.ok(frost(87)[4] > .94 && frost(109)[4] < .05 && frost(165)[4] > .94);
    // Light intensity also follows the actor's slower lift and breath.
    assert.deepEqual(frost(11).slice(0, 5), before.slice(0, 5), 'the footbridge is intact on a backward seek');
  }
  if (n === 47) {
    const pot = (time) => {
      acting.prepare(d, r, time, .41, .03, false);
      const { smallEmber, lastEmber, summer, knotwork } = fig.extras;
      return [smallEmber.scale.y, lastEmber.scale.y, summer.scale.y, knotwork.scale.x,
        acting.moment.emission, acting.moment.secondEmission];
    };
    const barley = pot(32), scarlet = pot(67), winter = pot(114), flower = pot(126);
    assert.ok(scarlet[2] > barley[2] + .67 && flower[2] > winter[2] + .67);
    const pair = pot(175.41), one = pot(179.71), late = pot(199.13), gone = pot(203.31);
    assert.ok(pair[0] > .71 && pair[1] > 1.21 && one[0] < .01 && one[1] === pair[1]);
    assert.ok(late[0] < .01 && late[1] === one[1] && gone[1] < .01 && gone[3] < one[3] - .04);
    assert.ok(pair[4] > one[4] + .39 && late[5] > gone[5] + .49, 'each light cools the hand beneath it');
    assert.deepEqual(pot(126), flower, 'both embers return after a seek');
  }
  if (n === 52) {
    const orbit = (time) => {
      for (let k = 0; k < 54; k++) {
        acting.prepare(d, r, time, .47, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      fig.root.updateMatrixWorld(true);
      const { item, traveler, rotor, wing0 } = fig.extras;
      local.copy(item.matrixWorld).invert();
      const wrist = fig.sleeves[0].wrist.getWorldPosition(new Vector3()).applyMatrix4(local);
      assert.ok(wrist.distanceTo(new Vector3(0, -.132, 0)) < .0001, 'the bracelet stays on the left wrist');
      let contact = Infinity;
      for (const i of affected(fig.sleeves[1].wrist)) {
        contact = Math.min(contact, tip(i).applyMatrix4(local).distanceTo(traveler.position));
      }
      assert.equal(Array.from({length: 24}, (_, i) => fig.extras['wing' + i]).filter(Boolean).length, 24);
      return [contact, rotor.rotation.y, wing0.rotation.y];
    };
    const still = orbit(13), first = orbit(41), caught = orbit(76), second = orbit(99), late = orbit(127);
    for (const [d] of [still, caught, late])
      assert.ok(d > .001 && d < .012, 'the butterfly finds the extended finger ' + d);
    assert.ok(first[0] > .11 && second[0] > .11 && second[1] < first[1] - 9);
    assert.ok(Math.abs(caught[2] - first[2]) > .09);
  }
  if (n === 56) {
    const glass = fig.extras.item.getObjectByName('Minute glass');
    assert.ok(glass?.material.transparent && !glass.material.depthWrite);
    const r0 = .00139, r1 = .0519, h = .0793;
    const volume = (y, a, b) => y * (a * a + a * b + b * b);
    const total = volume(h, r0, r1);
    const level = (time) => {
      acting.prepare(d, r, time, .43, .03, false);
      const { upper, lower, grain0 } = fig.extras;
      const a = volume(h + upper.position.y, r0, upper.scale.x * r1);
      const b = volume(h + lower.position.y, lower.scale.x * r0, r1);
      assert.ok(Math.abs(a + b - total) < 1e-10, 'sand conservation at ' + time);
      return [a / total, b / total, grain0.scale.x];
    };
    const start = level(1), middle = level(78.92), end = level(149);
    assert.ok(start[0] > .9999 && start[2] < .01 && end[1] > .9999 && end[2] < .01);
    assert.ok(Math.abs(middle[0] - .5) < .0001 && middle[2] > .99);
    for (let i = 0; i < 83; i++) level(16.01 + 125.82 * i / 82);
    assert.deepEqual(level(78.92), middle, 'half the sand after a seek');
    fig.root.updateMatrixWorld(true);
    local.copy(fig.extras.item.matrixWorld).invert();
    const radius = Math.cbrt((r0 ** 3 + r1 ** 3) * .5);
    const height = .00413 + h * (radius - r0) / (r1 - r0);
    for (const [cap, sign] of [[fig.extras.upper, 1], [fig.extras.lower, -1]]) {
      let widest = 0;
      for (const i of affected(cap)) {
        const { x, y, z } = tip(i).applyMatrix4(local);
        assert.ok(Math.abs(y - sign * height) < .00001, 'an uneven sand surface');
        widest = Math.max(widest, Math.hypot(x, z));
      }
      assert.ok(Math.abs(widest - radius) < .00001, 'surface at half volume');
    }
  }
  if (n === 59) {
    const bearing = (time) => {
      acting.prepare(d, r, time, .47, .03, false);
      const { compass, photograph, reflection } = fig.extras;
      return [compass.rotation.z, photograph.rotation.x, reflection.scale.y];
    };
    const lost = bearing(40), rotate = bearing(76), fall = bearing(163);
    for (const [t, values] of [[40, lost], [76, rotate], [163, fall]]) {
      const angle = .391 + .79 * Math.sin(1.157 * t) + .61 * Math.sin(2.413 * t) + .331;
      assert.ok(Math.abs(values[0] - angle) < 1e-7, 'the compass should match the one outside at ' + t);
    }
    const start = bearing(13), end = bearing(251);
    assert.ok(start[0] === .391 && end[0] === .391);
    assert.ok(rotate[1] < start[1] - 1.9 && end[1] > rotate[1] + 1.9);
    assert.ok(fall[2] > .93 && rotate[2] < .01);
  }
  if (n === 63) {
    const { sea, rose } = fig.extras;
    const blueGlass = sea.getObjectByName('Elixir glass');
    const redGlass = rose.getObjectByName('Elixir glass');
    assert.ok(blueGlass && redGlass && blueGlass !== redGlass);
    assert.equal(blueGlass.geometry, redGlass.geometry);
    const open = (t) => {
      for (let i = 0; i < 60; i++) acting.prepare(d, r, t, .4, 1 / 30, false);
      const centre = sea.position.clone().lerp(rose.position, .5);
      assert.ok(centre.distanceTo(fig.extras.item.position) < .00001);
      return [rose.position.distanceTo(sea.position), centre.y, rose.rotation.z];
    };
    const calm = open(15);
    for (const t of [31, 96, 116, 137]) {
      const [gap, height, angle] = open(t);
      assert.ok(gap > calm[0] + .091 && height > calm[1] + .077);
      assert.ok(Math.abs(angle - .091 * Math.sin(.931 * t)) < 1e-5);
    }
    assert.ok(open(164)[0] < calm[0] + .003);
    let freed = 0;
    for (const resource of [redGlass.geometry, blueGlass.material]) resource.addEventListener('dispose', () => freed++);
    return () => {
      assert.equal(freed, 2);
      assert.ok(!blueGlass.parent && !redGlass.parent);
    };
  }
  if (n === 66) {
    const { item, city } = fig.extras;
    const timeAt = time => {
      for (let i = 0; i < 53; i++) {
        acting.prepare(d, r, time, .47, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      fig.root.updateMatrixWorld(true);
      local.copy(item.matrixWorld).invert();
      return city.scale.y;
    };
    assert.ok(timeAt(63) < .01 && timeAt(81) > .99 && timeAt(149) < .01 && timeAt(173) > .99);
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    const index = affected(fig.sleeves[1].wrist).filter(i =>
      skinWeight.getY(i) > .71 && mesh.skeleton.bones[skinIndex.getY(i)] === fig.sleeves[1].index);
    assert.ok(index.length > 0);
    for (const [i, landing] of [75.91, 89.63, 167.93, 181.69].entries()) {
      const petal = fig.extras['petal' + i];
      timeAt(landing - 2.91);
      const contact = Math.min(...index.map(j => tip(j).applyMatrix4(local).distanceTo(petal.position)));
      assert.ok(contact > .001 && contact < .013, 'blossom settles on index finger ' + contact);
      assert.ok(petal.scale.y > .97);
      timeAt(landing);
      assert.ok(petal.position.distanceTo(city.position) < .025);
      timeAt(landing + .71);
      assert.ok(petal.scale.y < .01);
    }
  }
  if (n === 68) {
    const wait = (time) => {
      for (let i = 0; i < 32; i++) acting.prepare(d, r, time, .4, 1 / 30, false);
      const { item, minute, hour, rucksack } = fig.extras;
      const length = Array.from({ length: 16 }, (_, j) => .016 * fig.extras['link' + j].scale.y)
        .reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(length - .253) < .001, 'slack in the watch chain follows the distance between the two hands');
      return [item.position.y - rucksack.position.y, minute.rotation.z, hour.rotation.z];
    };
    const idle = wait(21), platform = wait(51), train = wait(171), ticket = wait(112);
    assert.ok(platform[0] > idle[0] + .104 && ticket[0] > idle[0] + .104);
    assert.equal(train[1], -.06171 * 171);
    assert.equal(ticket[2], 1.713 - .06171 * 112 / 12);
    assert.deepEqual(wait(51).slice(1), platform.slice(1), 'the hands keep time with the station clocks after a seek');
  }
  if (n === 71) {
    const braid = (t) => {
      acting.prepare(d, r, t, .4, .03, false);
      const { bobbinL, bobbinR, cordL, cordR, neckFold, featherR, rift } = fig.extras;
      fig.root.updateMatrixWorld(true);
      const result = [neckFold.rotation.z, featherR.rotation.x, rift.scale.x];
      for (const [hand, cord] of [[bobbinL, cordL], [bobbinR, cordR]]) {
        const point = new Vector3(.129, 0, 0).applyMatrix4(cord.matrixWorld);
        const hook = new Vector3(0, .081, 0).applyMatrix4(hand.matrixWorld);
        assert.ok(point.distanceTo(hook) < 1e-5, 'a continuous length of three-strand cord at ' + t);
      }
      return result;
    };
    const folded = braid(53), awake = braid(164), final = braid(251.53);
    assert.ok(awake[0] > folded[0] + 1.39 && final[0] < awake[0] - 1.39);
    assert.ok(Math.abs(awake[1] - folded[1]) > .47 && final[2] > awake[2] + .97);
    for (let t = 0; t < 266.9; t += .93) braid(t);
  }
  if (n === 75) {
    const dawn = (time) => {
      for (let i = 0; i < 36; i++) {
        acting.prepare(d, r, time, .49, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      const { item, spark } = fig.extras;
      const wrist = fig.sleeves[1].wrist.getWorldPosition(new Vector3());
      return [spark.position.y, spark.scale.x, item.worldToLocal(wrist).y, acting.moment.emission];
    };
    const night = dawn(21), first = dawn(66), dusk = dawn(110), high = dawn(183);
    assert.ok(first[0] > night[0] + .078 && high[0] > first[0] + .014 && first[0] > dusk[0] + .078);
    assert.ok(high[1] > night[1] && high[3] > night[3] + .6);
    assert.ok(high[2] > night[2] + .088, 'a free hand follows the rising sun');
  }
  if (n === 78) {
    const { color } = mesh.geometry.attributes;
    const gloves = fig.sleeves.flatMap(a => affected(a.wrist));
    const blue = () => gloves.reduce((n, i) => n + color.getZ(i) / gloves.length, 0);
    const winter = (t) => {
      acting.prepare(d, r, t, .4, .03, false);
      actor.light.step(acting.moment);
      const { bloom, tepal0, tepal1, rays } = fig.extras;
      return [blue(), bloom.scale.y, tepal0.rotation.x, tepal1.rotation.x, rays.scale.x];
    };
    const night = winter(12), leaves = winter(55), first = winter(76);
    const warm = winter(99.81), before = color.array.slice();
    const middle = winter(104.11), cold = winter(107.79), full = winter(134);
    assert.ok(night[1] < .09 && leaves[1] > .31 && first[1] > .99);
    assert.ok(first[2] < leaves[2] - .11 && full[3] < first[3] - .19 && full[4] > .99);
    assert.ok(middle[0] > warm[0] + .091 && cold[0] > middle[0] + .091);
    const touched = new Set(gloves);
    for (let i = 0; i < color.count; i++) if (color.getZ(i) !== before[3 * i + 2])
      assert.ok(touched.has(i), 'the frost stays on the gloves');
    const version = color.version;
    winter(134);
    assert.equal(color.version, version, 'frozen hands require no buffer uploads at a standstill');
    winter(19);
    assert.deepEqual(color.array, before);
  }
  if (n === 82) {
    const { eastKey, westKey, spark, amber } = fig.extras;
    const banks = t => {
      acting.prepare(d, r, t, .4, .03, false);
      for (const pivot of [eastKey, westKey])
        assert.ok(Math.abs(pivot.position.length() - .117) < 1e-7, 'both keys run on the ring');
      return [eastKey.position.x - westKey.position.x, spark.scale.y, amber.scale.y,
        acting.moment.emission, acting.moment.secondEmission];
    };
    const both = banks(17), east = banks(31), dark = banks(53);
    assert.ok(east[0] > both[0] + .023 && dark[0] > east[0] + .041);
    assert.ok(both[1] > .99 && east[1] < .01 && east[2] > .99 && dark[2] < .01);
    assert.ok(east[3] < .01 && east[4] > .4 && dark[4] < .01);
    assert.deepEqual(banks(17), both);
    const palms = fig.sleeves.map(a => affected(a.wrist));
    let closest = 1;
    for (let k = 0; k < 81; k++) {
      const t = k * .759;
      acting.prepare(d, r, t, .47, .083, false);
      fig.update(.083, t);
      fig.root.updateMatrixWorld(true);
      for (const [index, key] of [westKey, eastKey].entries()) {
        local.copy(key.matrixWorld).invert();
        for (const i of palms[index]) {
          const {x, y, z} = tip(i).applyMatrix4(local);
          const shaft = Math.max(Math.abs(x) - .0071, Math.abs(y + .102) - .034, Math.abs(z) - .0041);
          const house = Math.max(Math.abs(x) - .024, Math.abs(y + .05) - .021, Math.abs(z) - .012);
          closest = Math.min(closest, shaft, house);
        }
      }
    }
    assert.ok(closest > .003, 'the keys hang free of the fingers ' + closest);
  }
  if (n === 85) {
    const { item, button, coffee } = fig.extras;
    const hand = affected(fig.sleeves[1].wrist);
    const drive = () => {
      let clearance = 1, paper = 1;
      for (let i = 0; i < 240; i++) {
        const t = i * .837;
        acting.prepare(d, r, t, .4, .03, false);
        fig.update(.03, t);
        fig.root.updateMatrixWorld(true);
        local.copy(item.matrixWorld).invert();
        for (const j of hand) {
          const { x, y, z } = tip(j).applyMatrix4(local);
          paper = Math.min(paper,
            Math.max(Math.abs(x) - .109, Math.abs(y) - .079, Math.abs(z) - .016),
            Math.max(Math.abs(x) - .101, Math.abs(y) - .073, Math.abs(z - .018) - .002));
        }
        const v = Math.min(1, Math.max(0, (t - 63.49) / (66.81 - 63.49)));
        for (let k = 0; k < 4; k++) {
          const car = fig.extras['car' + k];
          const angle = ((t - 19.03) / 27.17 + k / 4) * 2 * Math.PI + .119 * v * v * (3 - 2 * v);
          const axle = new Vector3(.0035 * 22.171 * Math.sin(angle), .006 + .0035 * 7.493 * Math.sin(2 * angle),
            .018 + .0035 * (8.817 + 3.719 * Math.cos(angle) + .381));
          assert.ok(car.position.distanceTo(axle) < 1e-6, 'the atlas shares the traffic clock at ' + t);
          const front = new Vector3(.0035 * 3.226, 0, 0).applyQuaternion(car.quaternion).add(car.position);
          const u = Math.atan2(front.x / 22.171, ((front.z - .018) - .0035 * (8.817 + .381)) / 3.719);
          const next = new Vector3(.0035 * 22.171 * Math.sin(u), .006 + .0035 * 7.493 * Math.sin(u * 2),
            .018 + .0035 * (8.817 + 3.719 * Math.cos(u) + .381));
          assert.ok(front.distanceTo(next) < .00005, 'the front axle follows the same deck');
          local.copy(car.matrixWorld).invert();
          for (const j of hand) {
            const {x, y, z} = tip(j).applyMatrix4(local);
            clearance = Math.min(clearance, Math.max(Math.abs(x - .005) - .009,
              Math.abs(y) - .0041, Math.abs(z - .0027) - .0035));
          }
        }
      }
      assert.ok(clearance > .001, 'the driving glove avoids the cars ' + clearance);
      assert.ok(paper > -.001, 'the driving glove stays above the surface of the map ' + paper);
    };
    const tap = (t) => {
      for (let k = 0; k < 47; k++) {
        acting.prepare(d, r, t, .4, 1 / 30, false);
        fig.update(1 / 30, t);
      }
      fig.root.updateMatrixWorld(true);
      local.copy(item.matrixWorld).invert();
      const gap = Math.min(...hand.map(i => {
        const p = tip(i).applyMatrix4(local).sub(button.position);
        return Math.max(Math.abs(p.x) - .021, Math.abs(p.y) - .009, Math.abs(p.z) - .004);
      }));
      return [gap, button.position.z, coffee.scale.y];
    };
    for (const side of [-1, 1]) {
      fig.seatSide = side;
      fig.root.position.x = r.seat.x = side * .503;
      d.model.seats[1].x = side * .944;
      const released = tap(12);
      drive();
      for (const t of [19.03, 126.19, 161.19]) {
        const [gap, z] = tap(t);
        assert.ok(gap > -.003 && gap < .003 && released[0] > .019, 'exit button pressure ' + gap);
        assert.ok(z < released[1] - .0021);
      }
    }
    assert.ok(tap(59)[2] > .99 && tap(116)[2] < .01);
  }
  if (n === 90) {
    const { supply, takeup, leader, reelL, reelR, crank, turning, shutterL, shutterR } = fig.extras;
    const sea = t => {
      acting.prepare(d, r, t, .41, .03, false);
      fig.root.updateMatrixWorld(true);
      const peg = new Vector3(-.027, .019, 0).applyMatrix4(crank.matrixWorld);
      assert.ok(peg.distanceTo(turning.getWorldPosition(new Vector3())) < 1e-6);
      const start = new Vector3(-.5, 0, 0).multiply(leader.scale).applyQuaternion(leader.quaternion).add(leader.position);
      const end = new Vector3(.5, 0, 0).multiply(leader.scale).applyQuaternion(leader.quaternion).add(leader.position);
      const direction = end.clone().sub(start).normalize();
      for (const [point, spool] of [[start, supply], [end, takeup]]) {
        const link = point.sub(spool.position);
        assert.ok(Math.abs(link.length() - spool.scale.x) < 1e-6, 'leader reaches each coil');
        assert.ok(Math.abs(link.dot(direction)) < 1e-6, 'film tangent at the spools');
      }
      const area = (supply.scale.x ** 2 + takeup.scale.x ** 2) / .0067 ** 2;
      assert.ok(Math.abs(area - 4.731 ** 2 - 1.319 ** 2) < 1e-7, 'conserves film at ' + t);
      return [supply.scale.x, takeup.scale.x, reelL.rotation.z, reelR.rotation.z,
        Math.abs(shutterL.rotation.y - shutterR.rotation.y)];
    };
    const dawn = sea(14), first = sea(61), quiet = sea(106), final = sea(146);
    assert.ok(dawn[0] > first[0] && quiet[1] > first[1] && first[0] > final[0]);
    assert.ok(dawn[2] > first[2] && first[3] > final[3]);
    assert.ok(first[4] > 2.61 && quiet[4] < .01 && final[4] > 2.61);
    for (let i = 0; i <= 127; i++) sea(i * 215.874 / 127);
    assert.deepEqual(sea(61), first);
  }
  if (n === 93) {
    const sundial = time => {
      acting.prepare(d, r, time, .4, 1 / 30, false);
      const { item, seasons, spark, pin, shadow, thread } = fig.extras;
      const point = o => item.worldToLocal(o.getWorldPosition(new Vector3()));
      const sun = point(spark), gnomon = point(pin);
      const end = item.worldToLocal(shadow.localToWorld(new Vector3(1, 0, 0)));
      const origin = point(thread);
      const cord = item.worldToLocal(thread.localToWorld(new Vector3(0, -1, 0)));
      assert.ok(cord.distanceTo(sun) < 1e-6 && Math.abs(origin.y - .108) < 1e-6, 'the sun runs along the upper wire');
      const angle = end.sub(gnomon).angleTo(sun.sub(gnomon));
      assert.ok(Math.abs(angle - Math.PI) < .00001, 'the shadow meets the extension of the light ray ' + time);
      return [seasons.rotation.y, shadow.scale.x];
    };
    [0, 28, 52, 87, 139, 199].forEach((time, i) => {
      assert.ok(Math.abs(sundial(time)[0] - i * Math.PI / 2) < 1e-9);
    });
    const first = sundial(0), noon = sundial(104.8);
    assert.ok(first[1] > .044 && noon[1] < .021);
    for (let i = 0; i <= 127; i++) sundial(i * 209.577 / 127);
    assert.deepEqual(sundial(0), first);
  }
  if (n === 95) {
    const lily = (time, reduced = false) => {
      acting.prepare(d, r, time, .4, 1 / 30, reduced);
      const { spark, petal0, petal18, highL, highR, lowL, lowR } = fig.extras;
      for (const [a, b] of [[highL, highR], [lowL, lowR]]) {
        assert.equal(a.rotation.y, -b.rotation.y);
        assert.equal(a.rotation.z, -b.rotation.z);
      }
      return [spark.scale.y, spark.position.y, petal0.rotation.x, petal18.rotation.x,
        highL.rotation.y, lowL.rotation.y];
    };
    for (const t of [0, 83, 154, 177]) {
      const [size, , outer, inner] = lily(t);
      assert.ok(size < .003 && outer < -.89 && inner < -1.3);
    }
    for (const [t, down] of [[45.11, 46.73], [116.07, 117.91]]) {
      const high = lily(t), low = lily(down);
      assert.ok(high[0] > .99 && high[1] > low[1] + .033);
      assert.ok(high[2] > -.11 && high[3] > -.59);
      assert.deepEqual(lily(t), high, 'the petals and wing phases return together');
    }
    const measure = less => Array.from({length: 24}, (_, i) => lily(69 + i / 24, less)[4]);
    const range = values => Math.max(...values) - Math.min(...values);
    const natural = measure(false), slight = measure(true);
    assert.ok(range(natural) > .831 && range(slight) < .31);
    assert.ok(Math.abs(lily(72.14)[4] - lily(72.14)[5]) > .031, 'the lower wing follows the upper wing');
    assert.ok(lily(167)[0] > .99);
    fig.root.updateMatrixWorld(true);
    local.copy(fig.extras.spark.matrixWorld).invert();
    const waist = affected(fig.extras.spark).find(i => {
      const p = tip(i).applyMatrix4(local);
      return Math.abs(p.x) < .00001 && Math.abs(p.y + .009) < .00001 && Math.abs(p.z - .003871) < .00001;
    });
    const triangle = mesh.geometry.index.array;
    const i = triangle.indexOf(waist);
    assert.ok(i >= 0);
    const [a, b, c] = Array.from(triangle.slice(i, i + 3), index => tip(index).clone().applyMatrix4(local));
    assert.ok(b.sub(a).cross(c.sub(a)).z > 0, 'the folds of the sprite’s dress face outward');
  }
  if (n === 98) {
    const { item, correspondence, dropOfRain, ripple1, ripple2 } = fig.extras;
    const right = affected(fig.sleeves[1].wrist);
    const letter = time => {
      for (let i = 0; i < 5; i++) {
        acting.prepare(d, r, time, .4, 1 / 30, false);
        fig.update(1 / 30, time);
      }
      fig.root.updateMatrixWorld(true);
      local.copy(item.matrixWorld).invert();
      const gap = Math.min(...right.map(i => {
        const p = tip(i).applyMatrix4(local);
        return Math.max(Math.abs(p.x) - .086, Math.abs(p.y) - .047, Math.abs(p.z) - .022);
      }));
      assert.ok(gap > .003, 'the right hand must clear the woollen cover ' + time + ' ' + gap);
      const center = correspondence.getWorldPosition(new Vector3()).applyMatrix4(local);
      if (center.y < .099) {
        assert.ok(Math.abs(center.x) < .0001 && Math.abs(center.z) < .0001, 'the letter follows the opening ' + time);
        assert.ok(item.quaternion.angleTo(correspondence.quaternion) < .001);
      }
      return [center.y, correspondence.position.z, dropOfRain.position.y, ripple1.scale.x, ripple2.scale.x];
    };
    for (let i = 0; i < 72; i++) letter(115);
    const first = letter(10), raised = letter(46.21), kept = letter(104);
    assert.ok(first[0] < .066 && raised[0] > .113 && kept[1] > -.19 && kept[1] < -.159);
    for (let i = 0; i < 16; i++) letter(105.1);
    const clearance = coatProbe(fig, mesh, affected, tip);
    const paper = clearance(correspondence), fingers = clearance(fig.sleeves[1].wrist), cuff = clearance(fig.sleeves[1].elbow);
    assert.ok(Math.abs(paper) < .0037 && fingers > .01 && cuff > -.0037,
      'the seal reaches the coat without pushing a cuff through it ' + [paper, fingers, cuff]);
    assert.ok(acting.twist > .27 && acting.lids > .91, 'the letter is visible as the eyes close');
    for (let i = 0; i <= 74; i++) letter(91 + i * .41);
    const held = letter(227.768), falling = letter(228.97), ripple = letter(229.4), last = letter(231.8);
    assert.ok(held[2] > falling[2] && falling[2] > ripple[2]);
    assert.ok(held[3] < .01 && last[3] > .73 && last[4] > .37);
    assert.ok(letter(252)[0] < .067);
    assert.equal(letter(229.4)[2], ripple[2]);
  }
  if (n === 101) {
    const squall = (time) => {
      acting.prepare(d, r, time, .2, .03, false);
      const { brig, silk } = fig.extras;
      return [brig.position.y, brig.rotation.z, silk.scale.y];
    };
    const harbor = squall(36), veil = squall(83), quiet = squall(135), storm = squall(193);
    assert.ok(harbor[2] < .13 && veil[2] > .48 && quiet[2] < .13 && storm[2] > .96);
    assert.ok(harbor[0] > storm[0] + .018 && storm[1] < -.18);
    assert.deepEqual(squall(83), veil, 'the second rising wave can be sought in either direction');
    assert.ok(fig.extras.lap && fig.extras.backPanel, 'the knee fold has a separate trailing panel');
  }
  if (n === 105) {
    const { coin, beak, roost, remexL, remexR } = fig.extras;
    const wrist = fig.sleeves[0].wrist;
    const crow = (t, less = false) => {
      for (let i = 0; i < 5; i++) {
        acting.prepare(d, r, t, .4, 1 / 30, less);
        fig.update(1 / 30, t);
      }
      const foot = wrist.worldToLocal(roost.getWorldPosition(new Vector3()));
      assert.ok(foot.distanceTo(new Vector3(0, -.046, -.0535)) < .0001, 'the talons stay on the glove at ' + t);
      const left = remexL.localToWorld(new Vector3(-.103, 0, 0));
      const right = remexR.localToWorld(new Vector3(.103, 0, 0));
      const gap = coin.worldToLocal(beak.getWorldPosition(new Vector3())).distanceTo(new Vector3(0, .022, 0));
      const fleet = Array.from({length: 6}, (_, j) => fig.extras['moon' + j].scale.x);
      return [left.distanceTo(right), gap, fleet.filter(s => s > .5).length];
    };
    const still = crow(82), peck = crow(93.61), out = crow(99), first = crow(141.41), second = crow(168.61);
    assert.ok(still[1] > .041 && peck[1] < .001);
    assert.equal(still[2], 0);
    assert.equal(peck[2], 6);
    assert.equal(out[2], 0);
    assert.ok(first[0] > still[0] + .071 && second[0] > still[0] + .071);
    for (let i = 0; i < 93; i++) crow(i * 2.12);
    assert.ok(crow(93.61)[1] < .001);
    const clearance = coatProbe(fig, mesh, affected, tip);
    for (let j = 0; j < 53; j++) {
      crow(89 + j * .19);
      fig.root.updateMatrixWorld(true);
      const cuff = clearance(fig.sleeves[1].elbow);
      assert.ok(cuff > -.004, 'the offering hand passes clear of the buttons ' + j + ' ' + cuff);
    }
  }
  if (n === 109) {
    const { item, car, axleL, trolley, wireL, wireR, bobbinL, bobbinR, drumL, drumR } = fig.extras;
    const tram = t => {
      acting.prepare(d, r, t, .44, .03, false);
      fig.root.updateMatrixWorld(true);
      const shoe = item.worldToLocal(trolley.getWorldPosition(new Vector3()));
      assert.ok(Math.abs(shoe.x - car.position.x) < 1e-6);
      assert.ok(Math.abs(wireL.scale.x + wireR.scale.x - .221) < 1e-6, 'trolley wire length at ' + t);
      for (const [d, wire, bobbin, drum] of [[-1, wireL, bobbinL, drumL], [1, wireR, bobbinR, drumR]]) {
        const anchor = item.worldToLocal(bobbin.getWorldPosition(new Vector3()));
        const start = new Vector3(0, 0, 0).applyMatrix4(wire.matrixWorld);
        const end = new Vector3(1, 0, 0).applyMatrix4(wire.matrixWorld);
        assert.ok(item.worldToLocal(start).distanceTo(anchor.setY(.181)) < 1e-6);
        assert.ok(item.worldToLocal(end).distanceTo(shoe) < 1e-6, 'wire touches the collector at ' + t);
        const elbow = fig.extras[d < 0 ? 'scissorL' : 'scissorR'];
        const joint = item.worldToLocal(elbow.localToWorld(new Vector3(.019, 0, 0)));
        assert.ok(Math.abs(joint.distanceTo(shoe) - .019) < 1e-6, 'both bars keep their length');
        assert.ok(Math.abs(drum.rotation.y * .013 - car.position.x) < 1e-6);
      }
      assert.ok(Math.abs(axleL.rotation.z * .0061 + car.position.x) < 1e-6);
      return [car.position.x, fig.extras.rose3.scale.x];
    };
    const left = tram(18), right = tram(31), first = tram(37), returning = tram(88.71), second = tram(97);
    assert.ok(left[0] < -.045 && right[0] > .045 && left[0] === returning[0]);
    assert.ok(right[1] < .01 && first[1] > .99 && returning[1] < .01 && second[1] > .99);
    for (let j = 0; j < 97; j++) {
      tram(21.13 + j * .087);
      tram(80.11 + j * .087);
    }
    assert.deepEqual(tram(31), right);
  }
  if (n === 114) {
    const { arch, falling, branch, spark, thread, pendant, reflection } = fig.extras;
    const moon = (t, reduced = false) => {
      acting.prepare(d, r, t, .47, .03, reduced);
      fig.root.updateMatrixWorld(true);
      const from = arch.worldToLocal(thread.getWorldPosition(new Vector3()));
      const to = arch.worldToLocal(pendant.getWorldPosition(new Vector3()));
      const attachment = thread.localToWorld(new Vector3(0, -1, 0));
      assert.ok(arch.worldToLocal(attachment).distanceTo(to) < 1e-6);
      const drop = arch.worldToLocal(falling.getWorldPosition(new Vector3()));
      if (t < 89) assert.ok(drop.distanceTo(arch.worldToLocal(branch.getWorldPosition(new Vector3()))) < 1e-6);
      const centre = arch.worldToLocal(spark.getWorldPosition(new Vector3()));
      return [from.distanceTo(to), drop.y, centre.y, pendant.scale.x, reflection.scale.x];
    };
    const still = moon(88.9), fallingLeaf = moon(89.94), landed = moon(95), shine = moon(113.1);
    assert.ok(still[1] > .137 && still[1] > fallingLeaf[1] && fallingLeaf[1] > landed[1]);
    assert.ok(landed[1] < .03 && landed[1] > .019);
    assert.ok(landed[3] < .01 && shine[3] > .99 && shine[4] > .61);
    assert.ok(Math.abs(moon(118)[0] - shine[0]) < 1e-6 && shine[2] > .081);
    for (let j = 0; j < 127; j++) {
      const [length, leaf] = moon(82 + j * .71, j % 3 === 0);
      assert.ok(length <= .041001 && leaf >= .019);
    }
    for (const [t, want] of [[95, landed], [88.9, still]]) {
      const actual = moon(t);
      for (let j = 0; j < actual.length; j++) assert.ok(Math.abs(actual[j] - want[j]) < 1e-10);
    }
    const surface = affected(falling);
    for (let j = 0; j <= 100; j++) for (const reduced of [true, false]) {
      const t = 89 + j * .02;
      moon(t, reduced);
      local.copy(arch.matrixWorld).invert();
      let lowest = Infinity;
      for (const i of surface) lowest = Math.min(lowest, tip(i).applyMatrix4(local).y);
      assert.ok(lowest >= .0183 && (t < 90.91 || lowest < .0195), 'leaf over the lacquer at ' + t + ' ' + lowest);
    }
  }
  if (n === 117) {
    // Non-sequential samples include a backward seek and the blank
    // page after the last printed date. Only one settled face can show.
    const printed = [24, 25, 26, 27, 28, 29, 30, 31];
    for (const [time, want] of [[116.84, 31], [101, 0], [105.72, 24], [111.84, 28], [110.58, 27], [122, 0]]) {
      acting.prepare(d, r, time, .3, .02, false);
      const visible = printed.filter(day => fig.extras['page' + day]?.scale.x > .5);
      assert.deepEqual(visible, want ? [want] : [], 'Calendar page at ' + time);
    }
  }
  if (n === 120) {
    const peek = (time) => {
      acting.prepare(d, r, time, .3, .02, false);
      const { tray, firs, breakfast } = fig.extras;
      return [tray.position.x, firs.rotation.x, breakfast.scale.x];
    };
    const shut = peek(3), open = peek(41), forest = peek(135), morning = peek(165);
    assert.ok(shut[0] > -.002 && open[0] < -.03);
    assert.ok(forest[1] > .5 && morning[1] < .05);
    assert.ok(forest[2] < .01 && morning[2] > .95 && morning[0] < -.074);
    assert.deepEqual(peek(3), shut, 'the whole forest and breakfast close up after a backward seek');
    for (let i = 0; i < 45; i++) acting.prepare(d, r, 60.81, .2, 1 / 30, false);
    assert.ok(acting.lids > .42 && acting.lids < .92, 'Lev struggles briefly to stay awake before the first rest');
    assert.ok(acting.moment.emission < .5, 'the sun on the box cools after the first fire');
  }
  if (n === 119) {
    const neighbor = d.model.seats[1];
    const wait = t => {
      for (let i = 0; i < t * 30; i++) acting.prepare(d, r, 14, .25, 1 / 30, false);
    };
    neighbor.visitor = false;
    d.foot = { x: 0, z: -2 };
    wait(1.5);
    neighbor.visitor = true;
    wait(.7);
    assert.ok(Math.abs(acting.yaw) < .25, 'booking alone does not cause eye contact');
    d.foot = { x: -.944, z: .31 };
    wait(.9);
    assert.ok(acting.yaw > .7 && acting.smile > .59, 'Alba acknowledges a player arriving at her side');
    wait(3.7);
    assert.ok(Math.abs(acting.yaw) < .25, 'the greeting ends and the eyes return to the screen');
  }
}
