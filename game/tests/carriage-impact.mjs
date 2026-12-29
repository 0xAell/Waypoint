// Invoked by the muted production page in carriage.mjs.
export function impacts() {
  const { game: { model: m }, THREE: T } = window.waypoint;
  const d = m.damage, skin = d.skin;
  const mesh = name => m.body.getObjectByName(name);
  const lamps = m.body.children.filter(o => o.name === 'Sealed beam');
  const badges = ['Signwritten flank', 'Registration', 'Tail and brake lenses', 'Reverse lenses', 'Marker lenses'].map(mesh);
  const original = [skin, ...badges.map(o => o.geometry), ...lamps.map(o => o.geometry)].map(geometry => ({
    geometry, values: Object.entries(geometry.attributes).map(([name, a]) => [name, a.array.slice()]),
  }));
  const hit = (x, z, dx, dz, yaw = 1.8, impulse = 141000, closing = 17, surface = 'car', broken = false) => {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const value = d.hit({ lx: x, lz: z, nx: dx * c + dz * s, nz: dz * c - dx * s,
      impulse, closing, surface, broken }, yaw);
    const w = .5 * impulse * Math.max(0, closing - 1.25) / 1000;
    const expected = surface === 'rubber' || w < 2 ? 0 : Math.min(49, Math.sqrt(w) * (broken ? .64 : 1.84));
    if (Math.abs(value - expected) > 1e-9) throw Error('Impact scoring');
  };
  const verifyStock = () => {
    if (d.wear || d.broken.some(Boolean) || d.glass.visible) throw Error('Incomplete repair');
    for (const { geometry, values } of original)
      for (const [name, data] of values) {
        const now = geometry.attributes[name].array;
        for (let i = 0; i < data.length; i++)
          if (!Number.isFinite(now[i]) || now[i] !== data[i]) throw Error('Repair ' + name + ' ' + i);
      }
  };
  d.reset();
  hit(.7, -5.64, 0, 1, 1, 92000, 22, 'rubber');
  hit(0, 5.64, 0, -1, 0, 1800, 2);
  verifyStock();

  const p = skin.attributes.position;
  const fixed = [];
  // Signwriting must follow the panel grid. Find the exact skin vertex
  // under each corner of the sign, including the folds at the edges.
  const nodes = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(x + 1.255) < 1e-5 && Math.abs(z) < 2.39 && y < 1.121) nodes.push([i, y, z]);
    if (y > 1.109 || Math.abs(z + 3) < .654 || Math.abs(z - 2.95) < .654) fixed.push(i);
  }
  const point = new T.Vector3(), delta = new T.Vector3();
  const ad = badges[0], facing = ad.geometry.attributes.position;
  ad.updateMatrix();
  const pairs = [];
  for (let i = 0; i < facing.count; i++) {
    point.fromBufferAttribute(facing, i).applyMatrix4(ad.matrix);
    const j = nodes.find(([, y, z]) => Math.abs(y - point.y) < 1e-5 && Math.abs(z - point.z) < 1e-5)?.[0];
    if (j === undefined) throw Error('Loose signwriting ' + point.toArray());
    pairs.push([i, j]);
  }
  // Sample through each luminous face onto its real backing. Lamp centres
  // and the number plate must keep the same small assembly gap on impact.
  const proxy = new T.Mesh(skin, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster();
  const normal = new T.Vector3();
  const anchors = [
    [lamps[0], 0, -1], [lamps[1], 0, -1], [badges[1], 14, 1], [badges[1], 25, 1],
    ...[0, 26, 52, 78].map(i => [badges[2], i, 1]),
    ...[0, 3, 4, 7].map(i => [badges[3], i, 1]),
  ];
  const distance = ([o, vertex, sign]) => {
    o.updateMatrix();
    point.fromBufferAttribute(o.geometry.attributes.position, vertex).applyMatrix4(o.matrix);
    point.z = sign * 6;
    ray.set(point, normal.set(0, 0, -sign));
    const face = ray.intersectObject(proxy, false)[0];
    if (!face) throw Error('Missing backing ' + o.name);
    point.fromBufferAttribute(o.geometry.attributes.position, vertex).applyMatrix4(o.matrix);
    return (point.z - face.point.z) * sign;
  };
  const gap = anchors.map(distance);
  if (gap.some(v => v < .0001 || v > .02)) throw Error('Initial fixtures ' + gap);
  let bow = 0, side = 0, badgeError = 0, air = 0;
  const times = [];
  for (const [x, z, dx, dz] of [
    [-.73, -5.64, 0, 1], [.14, -5.64, 0, 1], [1.23, -5.61, -.8, .6],
    [-1.26, .09, 1, 0], [-1.26, -3, 1, 0], [1.26, 2.95, -1, 0], [1.26, .13, -1, 0],
    [1.26, 4.21, -1, 0], [-.13, 5.64, 0, -1], [.81, 5.64, 0, -1], [1.2, 5.64, -.6, -.8],
    [-.71, -5.64, 0, 1], [.47, -5.64, 0, 1],
  ]) {
    const start = performance.now();
    hit(x, z, dx, dz, times.length * 1.234);
    times.push(performance.now() - start);
    for (let i = 0; i < anchors.length; i++)
      badgeError = Math.max(badgeError, Math.abs(distance(anchors[i]) - gap[i]));
    for (const [i, j] of pairs) {
      point.fromBufferAttribute(facing, i).applyMatrix4(ad.matrix);
      delta.fromBufferAttribute(p, j).sub(point);
      delta.x -= .005;
      air = Math.max(air, delta.length());
    }
  }
  if (d.wear !== 100 || !d.broken.every(Boolean) || !d.glass.visible) throw Error('Impact accumulation');
  for (const i of fixed) {
    point.fromBufferAttribute(p, i);
    if (point.distanceTo(delta.fromArray(d.original, 3 * i))) throw Error('Wheel or glass moved');
  }
  for (let i = 0; i < p.count; i++) {
    const raw = delta.fromArray(d.original, 3 * i);
    point.fromBufferAttribute(p, i);
    if (!Number.isFinite(point.lengthSq())) throw Error('Non-finite shell');
    if (Math.abs(raw.z) >= 5.52 && Math.abs(raw.x) < 1.15 && Math.abs(point.z) < 5.51)
      throw Error('Crossed end lining ' + point.toArray());
    if (Math.abs(raw.x) > 1.249 && Math.abs(raw.z) < 5.184 && Math.abs(point.x) < 1.202)
      throw Error('Crossed side lining ' + point.toArray());
    bow = Math.max(bow, Math.abs(point.z - raw.z));
    side = Math.max(side, Math.abs(point.x - raw.x));
  }
  if (badgeError > .001 || air > .0001 || bow < .092 || side < .025)
    throw Error('Detached fitting ' + JSON.stringify({ badgeError, air, bow, side }));
  d.reset();
  verifyStock();
  hit(.21, -5.62, 0, 1, -.7, 12400, 6, 'timber', true);
  if (!d.wear || d.glass.visible || d.broken.some(Boolean)) throw Error('Low energy collision');
  d.reset();
  verifyStock();
  proxy.material.dispose();
  return { stationary: fixed.length, impacts: times.length, bumperMm: Math.round(bow * 1000),
    sideMm: Math.round(side * 1000), lettering: pairs.length, gapErrorMm: +(badgeError * 1000).toFixed(4),
    medianMs: +times.sort((a, b) => a - b)[times.length >> 1].toFixed(2) };
}

export function glazing() {
  const { game: g } = window.waypoint;
  const m = g.model, d = m.damage;
  const lamps = m.body.children.filter(o => o.name === 'Sealed beam');
  const { uScuffs, uScuffed } = m.finish.scuffs.uniforms;
  const work = (canvas, visit) => {
    const { width, height } = canvas;
    const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (!data[i]) continue;
      count++;
      visit((i >> 2) % width, Math.floor((i >> 2) / width), data[i]);
    }
    return count;
  };
  const panes = [], rub = [];
  let road = Infinity;
  const fixed = () => {
    const broken = m.body.children.filter(o => o.name === 'Broken lamp glass' && o.visible);
    if (d.glass.visible || broken.length || lamps.some(o => !o.visible) || uScuffed.value)
      throw Error('Visible damage after repair');
  };
  if (uScuffs.value) throw Error('Premature paint allocation');
  for (const [x, z, nx, nz, region] of [
    [-.72, -5.64, 0, 1, 2], [.84, -5.64, 0, 1, 2], [-1.26, -.1, 1, 0, 0],
    [1.26, .07, -1, 0, 1], [.21, 5.64, 0, -1, 3],
  ]) {
    fixed();
    d.hit({ lx: x, lz: z, nx, nz, closing: 17, impulse: 122000, surface: 'rail' }, 0);
    m.sync(g.bus, 1 / 60, g.sky.night);
    if (!uScuffed.value) throw Error('Missing paint transfer');
    const count = work(uScuffs.value.image, (px, py) => {
      const zone = py < 256 ? +(py >= 128) : 2 + +(px >= 512);
      if (zone !== region) throw Error('Transferred paint to opposite side');
    });
    if (count < 500) throw Error('Missing abrasion ' + count);
    rub.push(count);
    if (region === 2) {
      const index = +(x > 0), lamp = lamps[index];
      const chips = m.body.children.filter(o => o.name === 'Broken lamp glass' && o.visible);
      if (lamp.visible || !lamps[1 - index].visible || chips.length !== 1 || chips[0].geometry !== lamp.geometry)
        throw Error('Lost lamp alignment');
      const lens = chips[0].material.map.image;
      const glass = work(lens, (x, y, a) => {
        if (a > 160 && Math.hypot(x - 128, y - 128) < 10) throw Error('Occluded reflector');
      });
      if (glass < .37 * lens.width * lens.height || glass > .94 * lens.width * lens.height)
        throw Error('Broken glass coverage ' + glass);
      const lines = work(d.glass.material.map.image, (u, v) => {
        if (u < 12 || u > 1011 || v < 8 || v > 503 || (index ? u < 528 : u > 495))
          throw Error('Running fracture outside pane');
        road = Math.min(road, Math.hypot(u - 193, v - 241));
      });
      if (lines < 330 || lines > 13000 || road < 60) throw Error('Cabin sightline ' + lines + ' ' + road);
      panes.push(lines);
    } else if (d.glass.visible || d.broken.some(Boolean)) throw Error('Fracture out of reach');
    d.reset();
    m.sync(g.bus, 1 / 60, g.sky.night);
    fixed();
  }
  return { panes, clearPx: Math.floor(road), paintRegions: rub.length };
}
