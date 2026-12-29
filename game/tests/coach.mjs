// In-browser geometry and passenger lifecycle checks using the actual model.
// Every place is approached from the front and left by its assigned door.
export async function coachPassages() {
  const { Rider } = await import('/src/passengers/rider.ts');
  const { Rng } = await import('/src/core/math.ts');
  const { tripToSeat } = await import('/src/passengers/boarding.ts');
  const { SPECIALS } = await import('/src/passengers/rules.ts');
  const { bench } = await import('/src/bus/saloon.ts');
  const { BUS } = await import('/src/bus/physics.ts');
  const g = window.waypoint.game;
  const m = g.model,
    b = g.bus;
  const check = (cond, msg) => {
    if (!cond) throw Error(msg);
  };
  check(bench.length === 11 && new Set(m.seats.map((s) => s.z)).size === 11, 'Outside seat count');
  check(m.seats.length === 33, 'Coach capacity');
  const seats = m.seats,
    prior = seats.map((s) => s.taken);
  let closest = Infinity,
    slowest = 0,
    throughFront = 0,
    throughMid = 0;
  const rng = new Rng(6234);
  const minLane = (a, b) => Math.abs(a.x - b.x) - 0.214;
  m.root.updateMatrixWorld(true);
  try {
    for (const [i, s] of seats.entries()) {
      const fwd = tripToSeat(s);
      check(
        fwd.every((v) => v.y === s.y),
        'Boarding height',
      );
      for (const other of seats) {
        if (s === other) continue;
        check(Math.abs(s.x - other.x) > 0.429 || Math.abs(s.z - other.z) > 0.73, 'Chair overlap');
      }
      for (const axle of [BUS.front, BUS.rear]) {
        if (Math.abs(s.z - axle) < 0.82)
          check(Math.abs(s.x) + 0.211 < (axle > 0 ? 0.602 : 0.728), 'Chair on a tyre at ' + i);
      }
      const aisle = fwd.slice(0, -1 - (s.x !== 0 ? 1 : 0));
      for (let j = 1; j < aisle.length; j++) {
        const v = aisle[j],
          u = aisle[j - 1];
        for (let t = 0; t <= 12; t++) {
          const q = u.clone().lerp(v, t / 12);
          for (const other of seats) {
            if (q.z < other.z - 0.204 || q.z > other.z + 0.284) continue;
            closest = Math.min(closest, minLane(q, other));
          }
        }
      }
      for (const a of seats) a.taken = a !== s;
      const rider = new Rider(i < 10 ? SPECIALS[i] : null, 6, rng);
      const at = b.toWorld(2.09, 0, -4.45);
      rider.standAt(g.scene, at.x, b.y + 0.13, at.z, b.yaw + Math.PI / 2);
      let seated = 0,
        inside = 0,
        out = 0,
        t = 0;
      const ticks = (until, limit) => {
        while (!until() && t < limit) {
          t++;
          rider.update(1 / 60, t / 60, 0, 0);
        }
        check(until(), 'No route for seat ' + i);
      };
      try {
        rider.board(
          m,
          () => seated++,
          () => inside++,
        );
        check(rider.seat === s && s.taken, 'Seat reservation');
        ticks(() => rider.fig.sit > 0.995 && rider.state === 'seated', 690);
        check(
          Math.abs(rider.fig.root.position.z - s.z) < 0.01 && Math.abs(rider.fig.root.position.x - s.x) < 0.01,
          'Misplaced rider',
        );
        const door = s.z < -1.6 ? -4.45 : 0;
        rider.leave(m, g.scene, b, b.y + 0.13, () => out++);
        ticks(() => rider.fig.root.position.x > 1.16 || !!out, 1320);
        check(!out && Math.abs(rider.fig.root.position.z - door) < 0.08, 'Wrong exit');
        if (door) throughFront++;
        else throughMid++;
        ticks(() => out === 1, 1380);
        check(inside === 1 && seated === 1 && out === 1 && !s.taken && rider.seat === null, 'Passenger events');
        slowest = Math.max(t, slowest);
      } finally {
        rider.dispose();
      }
    }
  } finally {
    seats.forEach((s, i) => (s.taken = prior[i]));
  }
  check(closest >= 0.25, 'Narrow shoulder gap ' + closest);
  check(throughMid > 0 && throughFront > 0, 'Door coverage');
  return {
    seats: seats.length,
    throughMid,
    throughFront,
    aisleRadius: +closest.toFixed(3),
    longestVisit: +(slowest / 60).toFixed(2),
  };
}
