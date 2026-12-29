// Move the real escort and fleet in all six orders. Include two detours
// that intentionally lose line of sight to Pip, plus a turn back to the bus.
export function fleetCheck({ Fleet, Walker, dry, chicks, cast, distance, scene }) {
  const fleet = new Fleet(scene);
  const dt = 1 / 60;
  let worst = 0,
    minBird = 4,
    minPlayer = 4,
    damp = 0,
    skip = 0;
  const errors = [];
  for (const [caseId, order] of [
    [0, 1, 2],
    [0, 2, 1],
    [1, 2, 0],
    [1, 0, 2],
    [2, 0, 1],
    [2, 1, 0],
    [4, 0, 1, 5, 2],
    [2, 0, 6, 1, 7],
  ].entries()) {
    const player = new Walker(() => {});
    player.place(0);
    player.reset({ x: -6, z: -7.28 });
    fleet.reset(false);
    let step = 0;
    const position = () => fleet.ducks.map((x) => [x.m.position.x, x.m.position.z].map((y) => +y.toFixed(2)));
    const tick = (right = 0, forward = 0, solved = false) => {
      const before = fleet.ducks.map((q) => q.m.position.clone());
      if (!solved) player.update(dt, right, forward, 0, true);
      for (let i = 0; i < 3; i++)
        if (distance(player, chicks[i]) < 1.58 && !fleet.following.includes(i)) fleet.following.push(i);
      fleet.update(player, dt, ++step * dt, solved, !solved, solved, false);
      for (const [i, b] of fleet.ducks.entries()) {
        const q = b.m.position;
        if (!dry(q.x, q.z, 0, 0.105)) damp++;
        if (!solved && player.y < 0.4) {
          const gap = distance(player, q);
          minPlayer = Math.min(minPlayer, gap);
        }
        for (let j = i + 1; j < 3; j++) {
          const gap = distance(q, fleet.ducks[j].m.position);
          minBird = Math.min(minBird, gap);
        }
        worst = Math.max(worst, distance(q, before[i]) / dt);
      }
    };
    function walk(goal, radius) {
      player.go(goal, radius);
      for (let i = 0; i < 599 && player.route.length; i++) tick();
    }
    for (const id of order) {
      if (id < 3) walk(chicks[id], 0.83);
      if (id === 4) walk({ x: -8.92, z: -8.9 }, 0.32);
      if (id === 5) {
        walk({ x: 3.27, z: -5.2 }, 0.19);
        player.fly();
        for (let k = 0; k < 94; k++) {
          if (k === 27) player.fly();
          tick(-1, 0);
        }
        if (player.x > 0) errors.push([caseId, 'Missed overflight', player.x]);
      }
      if (id === 6) {
        walk({ x: 7.426, z: -1.975 }, 0.36);
        for (let n = 0; n < 3; n++) for (let k = 0; k < 76; k++) tick(k < 38 ? -1 : 1, 0);
      }
      if (id === 7) walk({ x: 0, z: 18 }, 0.34);
    }
    walk(cast[2], 1.39);
    let wait = 0;
    for (; wait < 314 && !fleet.home; wait++) tick();
    if (!fleet.home || fleet.following.length < 3) errors.push([caseId, fleet.following.slice(), position()]);
    skip = Math.max(skip, wait);
    for (let k = 0; k < 161; k++) tick(0, 0, true);
    if (!fleet.formed) errors.push([caseId, 'incomplete line-up', position()]);
  }
  return { worst, minBird, minPlayer, damp, skip, errors };
}
