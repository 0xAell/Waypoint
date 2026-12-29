import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Group, Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';

// Inspect the real rig and ticket meshes in memory, with no renderer or audio.
const app = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true }, optimizeDeps: { noDiscovery: true },
});
const source = file => app.ssrLoadModule('/src/' + file + '.ts');
const oldDocument = globalThis.document;
after(() => {
  if (oldDocument === undefined) delete globalThis.document;
  else globalThis.document = oldDocument;
  return app.close();
});
globalThis.document = { createElement() {
  const gradient = () => ({ addColorStop() {} });
  const pen = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
    measureText: text => ({ width: text.length * 12 }),
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  }, { get: (target, name) => target[name] ?? (() => {}) });
  return { getContext: () => pen };
} };
const { Pip, hold } = await source('inside/pip');
const { Paint } = await source('inside/art');
const { press } = await source('inside/fare');

test('Pip blinks behind fixed glass, and the winding key stops for reduced motion', () => {
  const pip = new Pip(new Group());
  const { eyes, key } = pip.face;
  const glass = pip.head.children[0];
  const size = glass.scale.clone();
  const lampsAt = (t, reduced = false) => {
    pip.onPlatform(t, 1 / 60, 80, reduced, 1);
    assert.ok(glass.scale.equals(size));
    assert.ok(eyes.visible && eyes.scale.y > 0);
    return eyes.scale.y;
  };
  assert.equal(lampsAt(2), 1);
  const first = key.rotation.z;
  assert.ok(lampsAt(2.43) < .1);
  assert.equal(lampsAt(3), 1);
  assert.ok(key.rotation.z > first);
  assert.equal(lampsAt(6.82, true), 1);
  const stopped = key.rotation.z;
  assert.equal(lampsAt(7.115, true), 1);
  assert.equal(key.rotation.z, stopped);
});

test('Both grips stay on the saddle as the glider deploys and stows', () => {
  const pip = new Pip(new Group());
  const show = active => {
    assert.equal(pip.glider.planes.length, 2);
    for (const plane of pip.glider.planes) assert.equal(plane.visible, active);
  };
  show(false);
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    pip.ride(t * 8, t, .31 * Math.sin(t * 8), t - .5, 0, false);
    show(true);
    for (const [n, { wrist }] of pip.arms.entries()) {
      const d = n ? 1 : -1;
      const grip = wrist.localToWorld(new Vector3(d * .047, -.25, .066));
      const rail = new Vector3(d * hold.side, hold.height, -hold.ahead);
      assert.ok(grip.distanceTo(rail) < .0001);
      assert.equal(pip.feet[n].position.x, d * hold.stance);
    }
  }
  pip.ride(8, 0, 0, 0, 1, false);
  show(false);
  pip.ride(9, .8, 0, .3, 0, false);
  pip.sitForCamera(0, 0, 0, 10, 1 / 60, false);
  show(false);
});

test('The fingers and thumb meet opposite sides of the curled ticket during the handoff', () => {
  const paint = new Paint();
  const issue = press(paint);
  const ticket = paint.group.getObjectByName('night-ticket');
  const hand = ticket.getObjectByName('receiving-hand');
  const thumb = hand.getObjectByName('ticket-thumb');
  const fingers = hand.getObjectByName('ticket-fingers');
  // A connection pin shares the broad metal finish. Keep every vertex
  // below bloom, even when paint grain raises the brass highlight.
  hand.traverse(part => {
    if (!part.isMesh) return;
    const colors = part.geometry.getAttribute('color');
    for (const channel of colors.array) assert.ok(channel >= 0 && channel <= 1.15);
  });
  function depth(target, side) {
    const origin = ticket.localToWorld(new Vector3(.077, -.041, .15 * side));
    const axis = new Vector3(0, 0, -side).transformDirection(ticket.matrixWorld);
    const [hit] = new Raycaster(origin, axis).intersectObject(target, target !== ticket);
    assert.ok(hit, 'Missing contact at the pressure mark');
    return ticket.worldToLocal(hit.point).z;
  }
  issue(.48);
  assert.ok(ticket.visible && !hand.visible);
  for (const t of [.63, .67, .71, .75, .84, .68]) {
    issue(t);
    ticket.updateWorldMatrix(true, true);
    assert.ok(ticket.visible && hand.visible);
    const paper = depth(ticket, 1);
    for (const space of [paper - depth(fingers, 1), depth(thumb, -1) - paper]) {
      assert.ok(space >= 0 && space < .00035, 'Contact outside 0.35 mm tolerance');
    }
  }
  issue(.94);
  assert.equal(ticket.visible, false);
});

test('Each cap can be pushed straight down without touching the carry handle', async () => {
  const { counter } = await source('inside/approach');
  const paint = new Paint(), issue = press(paint);
  const casing = paint.group.getObjectByName('cab-press');
  const street = new Paint();
  press(street, true);
  const fixed = street.group.getObjectByName('cab-press');
  assert.ok(fixed.material === casing.material);
  const lever = paint.group.children.find(item => item.isGroup);
  const key = lever.children[0];
  key.geometry.computeBoundingBox();
  const { min, max } = key.geometry.boundingBox;
  const down = new Vector3(0, -1, 0), back = new Vector3(1, 0, 0);
  // Start each approach above the grip. Only the red key moves, and
  // neither an ivory cap nor the hoop may get between it and the finger.
  for (const t of [0, .517, .528, .55, .7]) {
    issue(t);
    paint.group.updateMatrixWorld(true);
    if (t === .528) assert.equal(lever.position.y, -.019);
    if (t === .7) assert.equal(Math.abs(lever.position.y), 0);
    for (let i=0; i<4; i++) {
      const z = counter.z - .1125 + .075 * i;
      const at = new Vector3((min.x + max.x) / 2, max.y + .08, z);
      const [cap] = new Raycaster(at, down).intersectObjects([casing, key], false);
      assert.ok(cap?.object === (i === 2 ? key : casing), 'Missing cap ' + i);
      const height = max.y + (i === 2 ? lever.position.y : 0);
      assert.ok(Math.abs(cap.point.y - height) < .0015, 'Blocked mechanical key ' + i);
      if (t !== 0) continue;
      const edge = new Vector3(max.x + .0005, max.y - .008, z);
      const [contact] = new Raycaster(edge, back).intersectObject(fixed);
      assert.ok(contact && contact.distance > .01 && contact.distance < .025, 'Street key ' + i);
      const above = new Vector3(max.x + .037, max.y, z);
      const [lift] = new Raycaster(above, new Vector3(0,1,0)).intersectObject(casing);
      assert.ok(lift && lift.distance > .01 && lift.distance < .017, 'Removable press key ' + i);
    }
  }
});

test('The cab keeps one mipmapped grain tile per finish and fixed UVs on the moving fingers', async () => {
  const { veneer, gloveLeather, rubbedMetal, dressPanel } = await source('bus/cabFinish');
  const { DrivingHand } = await source('bus/drivingHand');
  const { Builder } = await source('core/builder');
  const { pack } = await source('bus/packing');
  const left = new DrivingHand(-1), right = new DrivingHand(1);
  const uv = left.root.children[0].geometry.attributes.uv;
  const rest = uv.array.slice();
  for (const hand of [left, right]) assert.equal(hand.root.children[0].material, gloveLeather());
  for (const [open, press] of [[.8, 0], [1, 1], [0, 0]]) {
    left.pose(open, press);
    assert.deepEqual(uv.array, rest);
  }
  const tiles = new Set([veneer().map, gloveLeather().map, rubbedMetal().map]);
  assert.equal(tiles.size, 3);
  let total = 0;
  for (const tile of tiles) {
    assert.ok(tile.isDataTexture && tile.generateMipmaps);
    total += tile.image.data.byteLength;
  }
  assert.ok(total <= 768 * 1024);
  // Neutral brass and the wood beside it share one draw. The single
  // texel assigned to the brass must survive packing and repeated loads.
  const b = new Builder();
  b.box(.1,.11,.12,'#aa8540',[-.1,0,0]);
  b.box(.1,.11,.12,'#5f3b31',[.1,0,0]);
  const panel = dressPanel(b.geometry(), 'walnut', ['#5f3b31']);
  const { uv: coords, position } = panel.attributes;
  for (let i=0; i<position.count; i++) {
    const timber = position.getX(i) > 0;
    assert.equal(coords.getX(i) !== .5/512, timber);
    assert.equal(coords.getY(i) !== .5/128, timber);
  }
  const indexed = pack(panel.clone());
  assert.ok(indexed.index);
  assert.deepEqual(indexed.toNonIndexed().attributes.uv.array, coords.array);
});
