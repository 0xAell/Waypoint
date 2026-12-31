// Photography for the Calendar Road film. All rigs are confined to the
// manual development camera. They add nothing to the browser build.
export const cut = [
  [0, 'sleeve', 'glass'],
  [6.33, 'line', 'window'],
  [13.133, 'park', 'first'],
  [16.633, 'park', 'pair'],
  [19.867, 'park', 'print'],
  [23.1, 'park', 'advent'],
  [26.47, 'line', 'subtitles'],
  [29.7, 'line', 'faces'],
  [32.97, 'line', 'dashboard'],
  [36.22, 'line', 'run'],
  [40.05, 'line', 'crossing'],
  [43.62, 'line', 'wheel'],
  [45.82, 'line', 'hand'],
  [49.03, 'line', 'arrival'],
  [52.37, 'park', 'chalk'],
  [55.43, 'park', 'rail'],
  [58.88, 'park', 'embers'],
  [62.08, 'park', 'post'],
  [65.32, 'hall', 'books'],
  [68.65, 'hall', 'flight'],
  [71.98, 'hall', 'library'],
  [75.08, 'hall', 'mail'],
  [78.72, 'park', 'turn'],
  [81.93, 'park', 'follow'],
  [85.2, 'park', 'frame'],
  [88.4, 'park', 'last'],
  [91.77, 'line', 'glasshouse'],
  [95.02, 'line', 'behind'],
  [98.27, 'paper', 'ticket'],
  [101.5, 'hall', 'wake'],
  [105.45, 'hall', 'star'],
  [109.42, 'hall', 'lookout'],
  [113.25, 'hall', 'home'],
  [117.27, 'line', 'evening'],
  [120.87, 'line', 'night'],
  [124.18, 'line', 'lastrow'],
  [127.37, 'line', 'driver'],
  [130.1, 'line', 'lights'],
  [133.78, 'line', 'goodbye'],
  [138.43737, 'end', 'end'],
];

export function install({ cut, track, first }) {
  const g = waypoint,
    c = g.city,
    d = c.duty,
    T = g.THREE;
  const { bus, foot } = d,
    walk = foot.walk;
  const scene = () => d.voyage.performance?.worlds.world;
  const rig = { frames: 0, hook: null };
  const smooth = x => x * x * (3 - 2 * x);
  const called = new Set();
  const view = d.sightlines.view.bind(d.sightlines);
  d.sightlines.view = (cam, r) => {
    if (rig.hook) {
      // An exterior lens sees Evelyn's face and the complete windscreen.
      if (rig.outside) d.model.setDriverView(false);
      const [eye, target, angle] = rig.hook();
      cam.position.copy(eye);
      cam.up.set(0, 1, 0);
      cam.lookAt(target);
      cam.fov = angle;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
    }
    return view(cam, r);
  };
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const local = (x, y, z) => d.model.body.localToWorld(vec(x, y, z));
  const localRig = (x, y, z, tx, ty, tz, fov) => () => [local(x, y, z), local(tx, ty, tz), fov];
  const city = (x, y, z) =>
    vec(
      bus.x + x * Math.cos(bus.yaw) + z * Math.sin(bus.yaw),
      bus.y + y,
      bus.z + z * Math.cos(bus.yaw) - x * Math.sin(bus.yaw),
    );
  const side = (x, y, z, tx, ty, tz, fov) => () => [city(x, y, z), city(tx, ty, tz), fov];
  const entrance = (u, v) => {
    // The first wide over the ice precedes the driver's landing.
    if (!walk.active || foot.crossingStep) return;
    walk.here.x = -6.1 - v;
    walk.here.z = -2874.7 - u;
    walk.rise = walk.level();
    walk.heading = 1.57;
    walk.tilt = 0;
  };
  // Offset is in metres across the photographed print. Depth increases
  // towards the street. Set the lens independently of the seated view.
  const office = (x, y, z) => vec(-6.1 - 19.5 + z, first.sill + y, -2874.7 - 7.3 - x);
  const desk = (x, y, z, tx, ty, tz, angle) => () => [office(x, y, z), office(tx, ty, tz), angle];
  const pond = (x, y, z) => vec(first.garden.x + z, first.ice + y, first.garden.z - x);
  function dancers(angle, back, height, aim, lens, wide = 0, lock = false) {
    return () => {
      const floor = scene().site.root.getObjectByName('December pair');
      if (!floor?.visible || floor.children.length < 2) throw Error('Garden not in frame');
      const pair = floor.children[0].position.clone().lerp(floor.children[1].position, 0.5);
      const x = pair.x,
        z = pair.z;
      if (lock) {
        const line = floor.children[0].position.clone().sub(floor.children[1].position);
        angle += Math.atan2(-line.z, line.x);
      }
      return [
        pond(x * (1 - wide) + back * Math.sin(angle), height, z * (1 - wide) + back * Math.cos(angle)),
        pond(x, aim, z),
        lens,
      ];
    };
  }
  const event = (time, job) => {
    const tick = Math.round(time * 60);
    if (rig.frames === tick && !called.has(tick)) {
      called.add(tick);
      job();
    }
  };
  const act = key => g.input.onAction(key);
  const officeUse = name =>
    scene()
      .outing.items.pieces.find(x => x.visit === name)
      ?.use?.();
  const lenses = (t, part, p) => {
    const u = smooth(p),
      a = 0.58 * p + 0.42 * u;
    rig.hook = null;
    rig.outside = ['run', 'crossing', 'arrival', 'behind', 'night', 'lights', 'goodbye'].includes(part);
    if (track === 'line') {
      switch (part) {
        case 'window':
        case 'subtitles':
        case 'dashboard':
        case 'wheel':
        case 'evening':
        case 'driver':
          break;
        case 'faces':
          rig.hook = localRig(0.02, 1.84 + 0.13 * a, -3.16 + 0.74 * a, -0.79, 1.72, -1.21, 46 - 4 * a);
          break;
        case 'run':
          rig.hook = side(3.47 + 1.2 * a, 1.22 + 0.43 * a, -7.8 + 0.66 * a, 0.62, 1.48, -4.66, 49);
          break;
        case 'crossing':
          rig.hook = side(-6.4, 1.78 + 0.13 * a, -4.83 + 6.16 * a, 0, 1.66, -1.48 + 3.31 * a, 41);
          break;
        case 'hand':
          rig.hook = localRig(-0.21 - 0.23 * a, 1.7, -4.28, -0.62, 0.96, -5.31, 52);
          break;
        case 'arrival':
          rig.hook = side(-5.46 - 1.73 * a, 1.24, -10.3 - 1.85 * a, 0, 1.81, -3.72, 44);
          break;
        case 'glasshouse':
          rig.hook = localRig(-0.018, 1.91, -3.16 + a * 1.85, 0, 1.96, 3.9, 65);
          break;
        case 'behind':
          rig.hook = side(4 + 4 * a, 2.44 + 1.68 * a, 11 + 1.04 * a, 0, 1.24, 1, 44);
          break;
        case 'night':
          rig.hook = side(-4.12 - 0.71 * a, 1.38, -9.92 + 2.14 * a, 0, 1.54, -3.44, 47);
          break;
        case 'lastrow':
          rig.hook = localRig(0.048, 1.95, 4.53 - 0.896 * a, 0, 1.89, -4.91, 68);
          break;
        case 'lights':
          rig.hook = side(-5.6 - a, 2.42 + 0.66 * a, -12.34 + 4.4 * a, 0, 2.58, -2.33, 48);
          break;
        case 'goodbye':
          rig.hook = side(-2.44 - 1.52 * a, 2.23 + 3.21 * a, 12.2 + 14 * a, 0, 3.29, 2, 45);
          break;
      }
    } else if (track === 'park' && part !== 'hold') {
      const interior = ['print', 'advent', 'embers', 'post', 'frame', 'last'].includes(part);
      if (interior) entrance(8.99, 22.8);
      else entrance(-16, 9.2);
      switch (part) {
        case 'first':
          rig.hook = dancers(0.63 - 0.72 * a, 4.4 - 1.26 * a, 5.82 - a * 2.12, 0.9, 44, 0, true);
          break;
        case 'pair':
          rig.hook = dancers(Math.PI - 0.54 + 0.66 * a, 3.67, 1.14 + 0.18 * a, 0.91, 42, 0, true);
          break;
        case 'print':
          rig.hook = desk(1.21 + 0.53 * a, 2.24, -3.21 - 0.78 * a, 1.87, 2.31, -6.12, 33);
          break;
        case 'advent':
          rig.hook = desk(1.79 + 0.162 * a, 1.48, -4.19 - 0.135 * a, 1.87, 1.404, -5.73, 36);
          break;
        case 'chalk':
          rig.hook = dancers(2.08 - 0.41 * a, 3.7, 0.21 + 0.37 * a, 0.89, 41);
          break;
        case 'rail':
          rig.hook = dancers(0.32 - 0.63 * a, 3.19, 4.94 + 0.65 * a, 0.2, 44, 0, true);
          break;
        case 'embers':
          rig.hook = desk(-2.86 - 0.3 * a, 0.759, -3.26, -4.16, 0.59, -4.96, 43);
          break;
        case 'post':
          rig.hook = desk(-2.9 + 1.41 * a, 1.6, -3.33, 0.79, 1.35, -2.33, 62);
          break;
        case 'turn':
          rig.hook = dancers(Math.PI + 0.26 - 0.57 * a, 4.02, 1.26, 0.92, 37, 0, true);
          break;
        case 'follow':
          rig.hook = dancers(-0.39 + 0.72 * a, 4.92, 2.14 + 0.8 * a, 0.87, 37, 0, true);
          break;
        case 'frame':
          rig.hook = desk(1.92, 1.816, -3.81 + 2.15 * a, 1.87, 2.18 - 0.376 * a, -6.11, 43);
          break;
        case 'last':
          rig.hook = desk(
            2.13 + 0.349 * a,
            1.327,
            -4.01 - 0.513 * a,
            2.22 + 0.315 * a,
            1.298 - 0.069 * a,
            -5.72,
            31,
          );
          break;
      }
    } else if (track === 'hall' && part !== 'hold') {
      const arcade = g.journey.arcade;
      if (!arcade) throw Error('No gallery at ' + t);
      const spot = (d, yaw, side = 0, pitch = -0.08) => {
        const tr = arcade.trail;
        arcade.start = undefined;
        tr.stop();
        tr.lateral = tr.speed = 0;
        tr.bay = Math.max(0, Math.floor((d - 13.1 + 6) / 12));
        tr.offset = d - 13.1 - tr.bay * 12;
        tr.side = side;
        g.input.lookX = arcade.pan = yaw;
        g.input.lookY = -pitch;
        arcade.pitch = pitch;
      };
      if (part === 'mail') arcade.sky.time = 9.8 + (t - 75.08);
      if (part === 'flight') arcade.sky.time = 5.72 + (t - 68.65);
      if (part === 'star') arcade.sky.time = 8.7 + (t - 105.45);
      switch (part) {
        case 'books':
          spot(2.81 + 3.87 * a, 0.052 - 0.303 * a, 0.212, -0.064);
          break;
        case 'flight':
          spot(7.81 + 4 * a, 0.13 - 0.72 * u, -0.38, 0.033 + 0.21 * a);
          break;
        case 'library':
          spot(18.11 + 2.85 * a, 1.03 - 0.62 * a, -0.67, -0.112);
          break;
        case 'mail':
          spot(15.83 + 0.34 * a, -0.96 - 0.81 * a, 2.68, 0.156);
          break;
        case 'wake':
          spot(3.66 + 5.25 * a, 0.091 - 0.31 * a, 0, 0.03 + 0.103 * u);
          break;
        case 'star':
          spot(13.21 + 2.77 * a, -0.43 - 0.69 * a, 0.16, 0.28 - 0.27 * u);
          break;
        case 'lookout':
          spot(15.86, -1.16 - 0.43 * u, 1.84 + 2.97 * a, -0.02 - 0.09 * a);
          break;
        case 'home':
          spot(11.9 - 3.24 * a, 3.14 - 0.27 * a, 0.22, 0.13 - 0.23 * u);
          break;
      }
    }
  };
  rig.expose = (target, expose) => {
    let part,
      progress = 0;
    while (rig.frames < target) {
      const i = rig.frames,
        t = i / 60;
      if (track === 'line') {
        event(28.31, () => act('bags'));
        event(34.17, () => act('doors'));
        event(42.25, () => {
          if (d.model.doors > 0.92) act('doors');
        });
        event(43.83, () => g.input.held.add('KeyW'));
        event(46.72, () => g.input.held.delete('KeyW'));
        event(46.93, () => act('bags'));
      }
      if (track === 'paper') {
        event(96, () => {
          g.input.lookX = -foot.yaw;
          g.input.lookY = foot.pitch + 0.71;
        });
        event(97.11, () => {
          g.draw();
          const p = local(foot.passengerSeat.x, 1.32, -0.081).project(c.street.camera);
          const cabin = c.night.saloon;
          const hit = cabin.focus(c.street.camera, ((1 + p.x) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2);
          if (hit !== 'take-guide') throw Error('Unreachable guide ' + hit);
          cabin.transfer(hit);
        });
        event(98.51, () => act('doors'));
        event(100.74, () => act('rear'));
        event(101, () => {
          if (!c.night.saloon.cabinets.pocket.chosen) throw Error('No ticket');
        });
      }
      if (track === 'park') {
        event(2.8, () => act('exit'));
        for (let n = 0; n < 7; n++) event((n < 4 ? 16.62 : 23.39) + (n % 4) * 0.666, () => officeUse('daybook'));
        event(59.2, () => officeUse('hearth'));
      }
      if (track === 'hall') {
        event(0.67, () => g.input.held.add('KeyW'));
        event(2.37, () => g.input.held.delete('KeyW'));
      }
      const idx = cut.findLastIndex(s => s[0] <= t + 0.0001);
      const e = cut[idx];
      part = e[1] === track ? e[2] : 'hold';
      progress = (t - e[0]) / (cut[idx + 1][0] - e[0]);
      lenses(t, part, progress);
      g.run(1 / 60);
      rig.frames++;
    }
    if (!expose) return;
    g.draw();
    const eye = c.street.camera,
      a = g.journey.arcade;
    const v = scene();
    const raw = document.querySelector('canvas#view');
    const picture = target >= 8082 ? window.titleCard(raw, target / 60) : raw;
    return {
      shot: part,
      at: c.night.frame?.time,
      number: c.night.frame?.number,
      role: a ? 'aisle' : d.relief.position,
      status: d.status,
      speed: bus.v,
      z: bus.z,
      day: v?.outing?.items?.day,
      position: (a?.camera ?? eye).position.toArray(),
      angle: (a?.camera ?? eye).fov,
      jpeg: picture.toDataURL('image/jpeg', 0.962).split(',')[1],
    };
  };
  window.expose = rig.expose;
}
