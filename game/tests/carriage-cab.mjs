// Runs inside the muted road simulation via tests/carriage.mjs.
export function pedals() {
  const { game: g, THREE: T } = window.waypoint;
  const { controls, attendant: pilot } = g.model;
  const pair = controls.root.getObjectByName('Pedal extensions');
  if (!pair?.isInstancedMesh || pair.count !== 2) throw Error('Missing pedal pair');
  const origin = new T.Vector3(), point = new T.Vector3();
  const footToRibs = new T.Matrix4(), ribsToFoot = new T.Matrix4(), step = new T.Matrix4();
  let toes = 0, min = Infinity, max = -Infinity, throwMm = 0;
  const previous = [0, 0];
  const initial = [0, 0];
  for (let n = 0; n <= 28; n++) {
    const brake = n / 28, throttle = 1 - brake;
    controls.update(1 / 60, 12, brake, throttle, 0, 0, 0);
    pilot.update(.2 + n / 60, 1 / 60, 0, 0, brake, throttle);
    controls.root.updateWorldMatrix(true, true);
    pilot.root.updateWorldMatrix(true, true);
    for (const [i, foot] of pilot.feet.entries()) {
      const shoe = foot.getObjectByName('Pedal foot').children[0];
      pair.getMatrixAt(i, step);
      const sign = 2 * i - 1;
      origin.setFromMatrixPosition(step);
      const axis = origin.distanceTo(point.set(.116 * sign, .053, -.719));
      if (axis > .0001) throw Error('Pedal loose on spindle ' + axis);
      ribsToFoot.copy(shoe.matrixWorld).invert().multiply(pair.matrixWorld).multiply(step);
      footToRibs.copy(ribsToFoot).invert();
      // Sample the actual ribs under all three toes. Work in the
      // moving foot frame so each test follows both hinge and shoe.
      const p = shoe.geometry.attributes.position;
      const q = pair.geometry.attributes.position;
      let rib = -1;
      for (let j = 0; j < q.count; j++) {
        point.fromBufferAttribute(q, j).applyMatrix4(ribsToFoot);
        if (Math.abs(point.z + .061) < .008 && Math.abs(point.x) > .066) rib = Math.max(rib, point.y);
      }
      if (rib < -.001) throw Error('Foot slipped off tread ' + i);
      const contact = [Infinity, Infinity, Infinity];
      for (let j = 0; j < p.count; j++) {
        point.fromBufferAttribute(p, j);
        const side = Math.round(point.x / .048) + 1;
        if (side < 0 || side > 2 || Math.abs(point.z + .061) > .012) continue;
        contact[side] = Math.min(contact[side], point.y - rib);
      }
      min = Math.min(min, ...contact);
      max = Math.max(max, ...contact);
      toes += contact.length;
      const h = point.set(0, 0, -.061).applyMatrix4(footToRibs).applyMatrix4(step).y;
      if (n === 0) initial[i] = h;
      if (n && sign * (h - previous[i]) < .00045) throw Error('Stuck extension ' + i);
      if (n === 28) throwMm = Math.max(throwMm, Math.abs(h - initial[i]) * 1000);
      previous[i] = h;
    }
  }
  if (min < -.001 || max > .001 || throwMm < 27 || throwMm > 55)
    throw Error('Pedal travel ' + JSON.stringify({ min, max, throwMm }));
  g.model.sync(g.bus, 1 / 60, g.sky.night);
  return { toes, contactMm: [+(1000 * min).toFixed(2), +(1000 * max).toFixed(2)], throwMm: Math.round(throwMm) };
}


export async function wingGrip() {
  const { game: g, THREE: T } = window.waypoint;
  const { helm } = await import('/src/bus/instruments.ts');
  const { model: m, bus } = g;
  const { controls, attendant: pilot } = m;
  const { wheel, horn } = controls;
  const button = wheel.getObjectByName('Horn pad');
  const base = new T.Matrix4(), matrix = new T.Matrix4(), at = new T.Vector3();
  const initial = bus.steer, reduced = m.windshield.reduced;
  let gap = 1, spoke = 1, error = 0, change = 0, strokes = 0, contacts = 0;
  let fingertip = 0, forearm = 1, pressed = false, panels = 1, poses = 0, screen = 1;
  const pose = (steer, dt) => {
    bus.steer = steer;
    m.sync(bus, dt, g.sky.night);
    m.root.updateMatrixWorld(true);
    // The fixed screen sits behind the seat. Include the driver's
    // broad cap and shoulders in the clearance to its roof post.
    if (poses % 7 === 0) {
      base.copy(m.body.matrixWorld).invert();
      pilot.root.traverse(child => {
        if (!child.isMesh) return;
        const pos = child.geometry.attributes.position;
        matrix.multiplyMatrices(base, child.matrixWorld);
        for (let j = 0; j < pos.count; j++) {
          at.fromBufferAttribute(pos, j).applyMatrix4(matrix);
          const post = Math.hypot(at.x + .949, at.z + 3.716) - .033;
          const panel = Math.max(Math.abs(at.z + 3.716) - .043, at.y - 1.273);
          screen = Math.min(screen, post, panel);
        }
      });
    }
    base.copy(wheel.matrixWorld).invert();
    const down = button.position.z <= -.0049;
    if (down && !pressed) strokes++;
    pressed = down;
    for (const [i, { tip, upper, lower }] of pilot.arms.entries()) {
      change = Math.max(change, Math.abs(upper.scale.y * .237 - .314), Math.abs(lower.scale.y * .237 - .314));
      let contact = 1, nearest = 1;
      for (const part of [tip, lower]) {
        const mesh = part.children[0], pos = mesh.geometry.attributes.position;
        matrix.multiplyMatrices(base, mesh.matrixWorld);
        for (let j = 0; j < pos.count; j++) {
          at.fromBufferAttribute(pos, j).applyMatrix4(matrix);
          const r = Math.hypot(at.x, at.y);
          const distance = Math.hypot(r - helm.radius, at.z) - .018;
          if (part === lower) {
            forearm = Math.min(forearm, distance);
            continue;
          }
          contact = Math.min(contact, distance);
          // The ferrules and slotted spokes all fit this volume, even
          // when the hands are sliding over them during a tight turn.
          if (r < .226 && r > .16) spoke = Math.min(spoke, Math.abs(at.z) - .0075);
          if (r < .05) nearest = Math.min(nearest, at.z - button.position.z - .053);
        }
      }
      gap = Math.min(gap, contact);
      if (i === 0 || !horn.lift || m.windshield.reduced) fingertip = Math.max(fingertip, contact);
      if (i === 1 && down && !m.windshield.reduced) {
        error = Math.max(error, Math.abs(nearest));
        contacts++;
      }
      panels = Math.min(panels, nearest);
    }
    poses++;
  };
  m.windshield.reduced = false;
  for (let k = -33; k <= 33; k++) pose(k * .02, 1 / 60);
  // Direct animation hook. No simulated sound or playback.
  for (const angle of [-.66, -.18, 0, .18, .66]) {
    m.pressHorn();
    for (let n = 0; n < 60; n++) pose(angle, 1 / 120);
    if (horn.lift || horn.reach || button.position.z) throw Error('Return to the wheel');
  }
  m.windshield.reduced = true;
  m.pressHorn();
  for (let n = 0; n < 30; n++) pose(0, 1 / 60);
  m.windshield.reduced = reduced;
  pose(initial, 1 / 60);
  if (screen < .009) throw Error('Driver against rear screen ' + screen);
  if (strokes !== 6 || contacts < 30 || gap < -.0005 || fingertip > .001 || spoke < .001 || forearm < 0 ||
      panels < -.0005 || change > .0001 || error > .0001)
    throw Error('Wing contact ' + JSON.stringify({ strokes, contacts, gap, spoke, fingertip, forearm, panels, change, error }));
  return { poses, strokes, contacts, gripMm: +(1000 * fingertip).toFixed(1), spokeMm: +(1000 * spoke).toFixed(1),
    forearmMm: +(1000 * forearm).toFixed(1), buttonErrorMm: +(1000 * error).toFixed(3),
    screenMm: Math.floor(screen * 1000) };
}


/** Take the register key as the cue, then measure the courier's actual
 * direction. The fare pulse must have no head bob in reduced motion. */
export function ticketTurn() {
  const { game: g, run, THREE: T } = window.waypoint;
  const m = g.model, key = m.partition.group.getObjectByName('Register key');
  const reduced = g.options.reduced;
  const frame = new T.Matrix4(), part = new T.Matrix4(), p = new T.Vector3();
  let rail = 0, windowGap = 1, counter = 1, samples = 0;
  function scan(group, measure) {
    group.updateWorldMatrix(true, true);
    frame.copy(m.body.matrixWorld).invert();
    group.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      part.multiplyMatrices(frame, mesh.matrixWorld);
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(part);
        measure(p.x);
        samples++;
      }
    });
  }
  scan(m.partition.group, x => { rail = Math.min(rail, x); });
  const yaw = () => {
    p.set(0, 0, -1).applyQuaternion(m.head.quaternion);
    return Math.atan2(-p.x, -p.z);
  };
  const clearance = x => {
    windowGap = Math.min(windowGap, x + 1.18);
    counter = Math.min(counter, rail - x);
  };
  let most = 0, tickets = 0, nods = 0, parting = 0;
  try {
    for (const still of [false, true]) {
      g.options.reduced = still;
      g.start(1, false);
      m.setDriverView(false);
      let frames = 0, press = -100, down = false, dipping = false;
      run(9.3, () => {
        const turn = yaw(), pitch = Math.asin(p.y);
        if (++frames > 60 && (turn > -1.19 || turn < -1.57)) throw Error('Pip facing away from step at frame ' + frames + ', yaw ' + turn);
        if (key.position.y < -.002) {
          if (!down) { tickets++; press = frames; }
          down = true;
        } else down = false;
        if (pitch < -.098) {
          if (still || frames - press > 24) throw Error('Unprompted nod');
          if (!dipping) nods++;
          most = Math.min(most, pitch);
          dipping = true;
        } else dipping = false;
        if (!still && (frames < 28 || (frames - press < 30 && frames % 3 === 0))) scan(m.head, clearance);
        return false;
      });
      g.toggleDoors();
      run(1.3);
      parting = yaw();
      if (g.bus.locked || m.doors || parting > -.25 || parting < -1.12) throw Error('Final step check ' + parting);
      run(1.2);
      if (Math.abs(yaw()) > .19) throw Error('Not looking back at the road');
    }
  } finally {
    g.options.reduced = reduced;
    g.start(1, true);
    run(.5);
  }
  if (tickets !== 6 || nods !== 3 || most < -.20 || windowGap < .009 || counter < .009 || samples < 50000)
    throw Error('Driver greeting ' + JSON.stringify({ tickets, nods, most, parting, samples, counter, windowGap }));
  return { tickets, nods, samples, caseMm: Math.floor(1000 * counter), windowMm: Math.floor(1000 * windowGap) };
}

export function controls() {
  const { game: { model: m }, THREE: T } = window.waypoint;
  const desk = m.controls;
  const find = name => desk.root.getObjectByName(name);
  const lamps = find('Pilot lamps'), ignition = find('Ignition key');
  const keys = find('Transmission keys').geometry.attributes.position;
  const faces = find('Instruments and telltales').geometry;
  const gear = () => {
    const depth = [];
    for (let i = 0; i < 3; i++) {
      let z = -1;
      for (let j = i * keys.count / 3; j < (i + 1) * keys.count / 3; j++) z = Math.max(z, keys.getZ(j));
      depth.push(z);
    }
    return depth.findIndex(value => value < Math.max(...depth) - .011);
  };
  const tint = new T.Color();
  const state = () => {
    let lit = 0;
    for (let i = 0; i < 4; i++) {
      lamps.getColorAt(i, tint);
      if (Math.max(tint.r, tint.g, tint.b) > 1) lit |= 1 << i;
    }
    return lit;
  };
  const pointers = ['BRAKE', 'km/h', 'POWER'].map(find);
  const read = needle => (Math.PI * .72 - needle.rotation.z) / (1.44 * Math.PI);
  const cases = [
    [0, 1, 0, 1, true, 1, 5], [0, 1, 0, 0, true, 1, 1],
    [50, 0, .6, 0, false, 2, 2], [88, 0, 1, 0, false, 2, 2],
    [100, .95, 0, 0, false, 2, 1], [-8, 0, .5, 0, false, 0, 10],
  ];
  let drift = 0;
  for (const [kmh, brake, throttle, doors, locked, selection, lights] of cases) {
    const bus = { v: kmh / 3.6, locked };
    for (let i = 0; i < 75; i++) desk.update(1 / 60, Math.abs(kmh), brake, throttle, 0, doors, 0, bus);
    if (gear() !== selection || state() !== lights) throw Error('Transmission and lamps '
      + JSON.stringify({ kmh, doors, gear: gear(), lights: state() }));
    const { uv } = faces.attributes;
    const right = uv.getX(uv.count - 4), left = uv.getX(uv.count - 8);
    if (Math.round(left * 5) !== +!!doors || Math.round(right * 5) !== selection + 2)
      throw Error('Mismatched legends ' + kmh);
    const expected = [brake, Math.abs(kmh) / 100, throttle];
    pointers.forEach((p, i) => { drift = Math.max(drift, Math.abs(read(p) - expected[i])); });
  }
  if (drift > .0001) throw Error('Gauge drift ' + drift);
  const fob = ignition.geometry.attributes.position, point = new T.Vector3();
  let gap = 1, drop = 0, lift = 0, turn = 0;
  for (let n = 0; n < 180; n++) {
    const gLong = n < 54 ? 4 : -12, gLat = n < 80 ? 6 : -7;
    desk.update(1 / (n % 3 ? 60 : 120), 40, 0, 0, 0, 0, .01 * gLat, { gLong, gLat });
    ignition.updateMatrix();
    turn = Math.max(turn, ignition.rotation.z);
    drop = Math.min(drop, ignition.rotation.x);
    lift = Math.max(lift, ignition.rotation.x);
    for (let i = 0; i < fob.count; i++) {
      point.fromBufferAttribute(fob, i).applyMatrix4(ignition.matrix);
      gap = Math.min(gap, point.z + .769);
    }
  }
  desk.update(1 / 60, 30, 0, 0, .1, 0, .1, { gLong: 7, gLat: -6 }, true);
  if (ignition.rotation.z || ignition.rotation.x || turn < .2 || drop > -.1 || lift < .2 || gap < .03)
    throw Error('Ignition key ' + JSON.stringify({ turn, drop, lift, gap }));
  return { cases: cases.length, drift: +drift.toFixed(5), keyGapMm: Math.floor(gap * 1000) };
}

export async function backing() {
  const { game: g, THREE: T } = window.waypoint;
  const { Colliders } = await import('/src/world/colliders.ts');
  const { BusPhysics } = await import('/src/bus/physics.ts');
  const bus = new BusPhysics(g.route, g.terrain, new Colliders());
  const m = g.model;
  m.doorTarget = 0;
  const find = name => m.body.getObjectByName(name);
  const pilot = find('Pilot lamps'), keys = find('Transmission keys').geometry.attributes.position;
  const probe = new T.Color();
  const sideLit = i => {
    pilot.getColorAt(i, probe);
    return Math.max(probe.r, probe.g, probe.b) > 1;
  };
  const read = name => (Math.PI * .72 - find(name).rotation.z) / (1.44 * Math.PI);
  const step = (frames, throttle = 0, brake = 0, reverse = 0) => {
    for (let i = 0; i < frames; i++) {
      bus.update(1 / 60, { steer: 0, throttle, brake, reverse });
      m.sync(bus, 1 / 60, 1);
    }
  };
  const tail = () => find('Tail and brake lenses').material.color.r;
  const lamps = () => find('Reverse lenses').material.color.b;
  bus.place(g.route.bridge[0] + 59, 2);
  step(90, 1);
  const running = tail(), off = lamps();
  if (bus.backing || bus.v < 1 || !sideLit(1) || sideLit(0)) throw Error('Drive');
  // S must stop the bus first. Holding the key cannot select reverse.
  step(130, 0, 1, 1);
  if (bus.v !== 0 || bus.backing || lamps() !== off || tail() <= running || sideLit(1) ||
    !sideLit(0) || sideLit(3)) throw Error('Braking before reverse');
  step(18);
  step(1, 0, 1, 1);
  if (!bus.backing || lamps() <= off || tail() !== running || !sideLit(3)) throw Error('Selecting reverse');
  step(100, 0, 1, 1);
  const speed = bus.v;
  const [left, right] = m.attendant.feet.map(f => f.rotation.x);
  if (!bus.backing || speed > -1.5 || sideLit(0) || !sideLit(1) || !sideLit(3) || read('POWER') < .99 ||
      read('BRAKE') > .01 || Math.abs(left) > .001 || right < .13 ||
      keys.getZ(0) >= keys.getZ(keys.count / 3) - .011)
    throw Error('Power in reverse ' + JSON.stringify({ speed, left, right }));
  // Space brakes while rolling backwards, with reversing lights until
  // the coach comes to rest. This does not use the power treadle.
  step(2, 0, 1);
  if (bus.backing || bus.v > -.15 || lamps() <= off || tail() <= running || !sideLit(0) ||
    sideLit(1) || read('POWER') > .9) throw Error('Braking in reverse');
  step(55, 0, 1);
  if (bus.backing || bus.v !== 0 || lamps() !== off || sideLit(3)) throw Error('Reverse stop');
  step(20);
  step(22, 0, 1, 1);
  if (!bus.backing) throw Error('Reverse retry');
  bus.locked = true;
  step(2, 0, 1, 1);
  if (bus.backing || lamps() !== off || bus.v !== 0) throw Error('Reverse with interlock');
  bus.locked = false;
  step(20);
  step(22, 0, 1, 1);
  bus.place(g.route.bridge[0] + 59, 2);
  if (bus.backing) throw Error('Reverse after reset');
  return { kmh: +(speed * 3.6).toFixed(2), footAngle: [left, right] };
}

export function cabinet() {
  const { game: g, THREE: T } = window.waypoint;
  const desk = g.model.controls;
  const tea = desk.root.getObjectByName('Morning tea');
  const stock = desk.root.getObjectByName('Line card, ticket stock and mug');
  const map = stock.material.map.image;
  if (map.width > 1024 || map.height > 768 || tea.matrixAutoUpdate) throw Error('Cab load');
  // The title and route headers cannot run into one another. Confirm a
  // stripe of clear paper between them in the actual font raster.
  const pixels = map.getContext('2d').getImageData(320, 69, 23, 35).data;
  for (let i = 0; i < pixels.length; i += 4)
    if (pixels[i] < 155) throw Error('Overprinted route card');
  const p = new T.Vector3(), transform = new T.Matrix4();
  const sample = (model, inverse, visit) => model.traverse(node => {
    if (!node.isMesh) return;
    transform.multiplyMatrices(inverse, node.matrixWorld);
    const attr = node.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) visit(p.fromBufferAttribute(attr, i).applyMatrix4(transform));
  });
  desk.root.updateWorldMatrix(true, true);
  const inverse = desk.root.matrixWorld.clone().invert();
  let rear = 0, right = 0;
  sample(desk.root, inverse, v => {
    if (v.y < .846 || v.x < .547) return;
    rear = Math.min(rear, v.z);
    right = Math.max(right, v.x);
  });
  g.cottage.start();
  let clear = 1;
  for (let i = 0; i < 90; i++) {
    g.cottage.update(1 / 30, i < 26 ? 0 : 19, false);
    g.cottage.group.updateWorldMatrix(true, true);
    sample(g.cottage.group, inverse, v => { clear = Math.min(clear, rear - v.z); });
  }
  g.cottage.pack();
  if (rear > -.99 || clear < .012 || right > .914 || right < .85)
    throw Error('Cottage clearance ' + JSON.stringify({ clear, rear, right }));

  const rim = tea.geometry.attributes.position;
  let rise = 0, gap = 1, seal = 0, frames = 0, drift = 0;
  const levels = [];
  for (const hz of [30, 60, 120]) {
    const update = (gLat, gLong, reduced = false) => desk.update(1 / hz, 40, 0, 0, 0, 0, 0,
      { gLat, gLong }, reduced);
    update(-3, 4, true);
    const slope = () => [tea.matrix.elements[1], tea.matrix.elements[9]];
    if (slope().some(x => x !== 0)) throw Error('Motion reduction');
    for (let i = 0; i < hz / 6; i++) update(.8, 1.2);
    levels.push(slope());
    for (let i = 0; i < hz * 3; i++) {
      update(i < hz ? 6 : -9, i < hz * 1.4 ? -12 : 4);
      frames++;
      for (let j = 0; j < rim.count; j++) {
        p.fromBufferAttribute(rim, j).applyMatrix4(tea.matrix);
        rise = Math.max(rise, p.y - .978);
        gap = Math.min(gap, 1.001 - p.y);
        const r = Math.hypot(p.x - .806, p.z + .945);
        seal = Math.max(seal, Math.abs(r - Math.hypot(rim.getX(j), rim.getZ(j))));
      }
    }
  }
  for (const [x, z] of levels)
    drift = Math.max(drift, Math.abs(x - levels[0][0]), Math.abs(z - levels[0][1]));
  if (levels[0][0] < .08 || levels[0][1] < .12 || drift > .00001 || rise < .014 || gap < .006 || seal > .0001)
    throw Error('Tea motion ' + JSON.stringify({ levels, drift, rise, gap, seal }));
  desk.update(.016, 0, 0, 0, 0, 0, 0, undefined, true);
  return { frames, clearMm: Math.floor(clear * 1000), fillGapMm: +(gap * 1000).toFixed(2) };
}
