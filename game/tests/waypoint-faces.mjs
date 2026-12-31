import assert from 'node:assert/strict';
import { PenPath } from './selector-paths.mjs';
import { after, test } from 'node:test';
import { Box3, Color, Group, RedFormat, ShaderLib } from 'three';
import { createServer } from 'vite';

const app = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const source = path => app.ssrLoadModule('/src/' + path + '.ts');
const { Sculpt, joint } = await source('passengers/sculpt');
const { Portrait, face, lock, palettes } = await source('passengers/portrait');
const luma = ({ r, g, b }) => .2126 * r + .7152 * g + .0722 * b;
const mean = a => a.reduce((sum, n) => sum + n, 0) / a.length;

// Build each face in isolation. Its teeth, cheeks, moving lids, brows
// and reflections have to travel on a single draw with the same rig.
function meshOf(paint) {
  const root = new Group(), b = new Sculpt(), head = joint(root);
  b.on(head, () => paint(b, head));
  const mesh = b.bind(root);
  assert.equal(root.children.filter(o => o.isMesh).length, 1);
  return mesh;
}

test('Every human portrait has two readable eyes with the light carried by the gaze', () => {
  const c = new Color();
  for (const who of Object.keys(palettes)) {
    const f = new Portrait();
    const mesh = meshOf((b, head) => face(b, head, f, who));
    const { geometry: g, skeleton } = mesh;
    const { position, color, skinIndex, finish } = g.attributes;
    assert.equal(f.eyes.length, 2, who);
    assert(g.index.count < 20_000 * 3, who + ' portrait geometry budget');
    assert(color.array.every(n => Number.isFinite(n) && n >= 0), who);
    for (const { gaze, top, bottom, brow } of f.eyes) {
      const id = skeleton.bones.indexOf(gaze);
      assert(id >= 0 && new Set([gaze, top, bottom, brow]).size === 4);
      const shadow = [], reflected = [], pupil = [], glints = [];
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) !== id) continue;
        const x = position.getX(i), y = position.getY(i);
        const light = luma(c.fromBufferAttribute(color, i));
        if (finish.getY(i) > .2) glints.push(light);
        else if (Math.hypot(x, y) < .001) pupil.push(light);
        else if (y > .002) shadow.push(light);
        else if (y < -.002) reflected.push(light);
      }
      assert(mean(pupil) < .025 && Math.max(...glints) > .8, who + ' pupil and window reflection');
      const ratio = mean(reflected) / mean(shadow);
      assert(ratio > 1.4 && ratio < 2.6, who + ' upper lid casts a soft shadow');
    }
    g.dispose();
    skeleton.dispose();
  }
});

test('Combed hair closes at both texture scales and the twill changes direction', () => {
  const mesh = meshOf(b => lock(b, '#2d2623', '#936c4f', [
    [0, .2, -.02, .011], [.02, .18, -.11, .028], [.03, .13, -.17, .001],
  ]));
  const { geometry, material } = mesh;
  const { position, normal, color, finish } = geometry.attributes;
  const shader = { ...ShaderLib.phong, uniforms: {} };
  material.onBeforeCompile(shader);
  const scales = [...shader.fragmentShader.matchAll(/texture2D\(thread,\s*vWeave\s*\*\s*([.\d]+)/g)]
    .map(match => Number(match[1]));
  assert.equal(scales.length, 2, 'Keep the two existing texture reads');
  // The two sides share positions, normals and pigment but span whole repeats.
  let seams = 0;
  for (let first = 0; first < position.count;) {
    let last = first + 1;
    while (last < position.count && finish.getY(last) === finish.getY(first)) last++;
    for (const attr of [position, normal, color]) {
      for (let k = 0; k < 3; k++) {
        const delta = attr.array[first * 3 + k] - attr.array[(last - 1) * 3 + k];
        assert(Math.abs(delta) < 1e-6, 'Combed locks need a continuous surface across the texture seam');
      }
    }
    for (const scale of scales) {
      const turns = (finish.getX(last - 1) - finish.getX(first)) * scale;
      assert(turns > .99 && Math.abs(turns - Math.round(turns)) < 1e-5);
    }
    first = last;
    seams++;
  }
  assert(seams > 4);
  const tex = shader.uniforms.thread.value;
  const { data, width, height } = tex.image;
  assert.equal(tex.format, RedFormat);
  assert(tex.generateMipmaps && width === 128 && height === 128);
  assert(Math.abs(mean(data) - 127.5) <= 2, 'Distant cloth retains its dye colour');
  // More correlation along the thread than across it in both halves.
  for (const side of [-1, 1]) {
    let along = 0, across = 0;
    for (let y = 1; y < height - 1; y++) for (let x = 0; x < width - 1; x++) {
      if (x % 8 === 7 || (x % 16 < 8) !== (side === 1)) continue;
      const i = y * width + x;
      along += Math.abs(data[i] - data[i + 1 - side * width]);
      across += Math.abs(data[i] - data[i + 1 + side * width]);
    }
    assert(along * 1.25 < across);
  }
  geometry.dispose();
  mesh.skeleton.dispose();
});

test('Eyes and cheeks share a draw call while cabin light wraps around skin', () => {
  const f = new Portrait();
  const mesh = meshOf((b, head) => face(b, head, f, 'local'));
  const { finish, skinIndex } = mesh.geometry.attributes;
  const glints = new Set(f.eyes.map(e => mesh.skeleton.bones.indexOf(e.gaze)));
  let cheek = 0, lamp = 0;
  for (let i = 0; i < finish.count; i++) {
    const x = finish.getY(i);
    if (glints.has(skinIndex.getX(i))) {
      assert(x >= 0);
      if (x > 0.2) lamp++;
    } else if (x < 0 && x >= -1 && finish.getZ(i) > 0) cheek++;
  }
  assert(cheek > 1800 && lamp > 40);
  const shader = { ...ShaderLib.phong, uniforms:{} };
  mesh.material.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('wrapDiffuse'));
  assert(shader.fragmentShader.includes('amberSweep'));
  mesh.geometry.dispose();
  mesh.skeleton.dispose();
});

test('The back of a work cap leaves a shaded, combed nape visible from the next seat', async () => {
  const { hair } = await source('company/hair');
  const { style } = await source('company/styles');
  const costume = style({ voice: 'frank' });
  const mesh = meshOf((b, head) => hair(b, { head }, costume));
  const { position, color } = mesh.geometry.attributes;
  const dye = new Color(), hairLight = [];
  for (let i = 0; i < position.count; i++) {
    // A horizontal slice low on the back of the head, below the hatband.
    if (position.getZ(i) > .13 && Math.abs(position.getY(i) + .02) < .012) {
      hairLight.push(luma(dye.fromBufferAttribute(color, i)));
    }
  }
  assert(hairLight.length >= 6);
  const range = Math.max(...hairLight) / Math.min(...hairLight);
  assert(range > 1.45 && range < 3.1, 'A soft visible sweep without bright stripes');
  mesh.geometry.dispose();
  mesh.skeleton.dispose();
});

// Record the actual paint colours and paper transfers without a browser.
// Font metrics and full-catalogue layout are exercised by waypoint-cabin.
function sheet() {
  const fields = [], transfers = [], lines = [];
  const gradient = () => ({
    stops: [],
    addColorStop(at, value) { this.stops.push({ at, value }); },
  });
  const pen = {
    createLinearGradient: gradient, createRadialGradient: gradient, createConicGradient: gradient,
    translate(){},scale(){},rotate(){},save(){},restore(){},clip(){},rect(){},clearRect(){},strokeRect(){},
    fillRect(x, y, w, h) { if (w === 1440) fields.push({ y, h, paint: this.fillStyle }); },
    drawImage(source) { transfers.push(source); },
    measureText(text) { return { width: text.length * 70 }; },
    fillText(text) { lines.push([text, this.fillStyle]); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, roundRect() {}, arc() {},
  };
  return { fields, transfers, lines, getContext: () => pen };
}

test('The compact glass stays dark, paper stays still and both banks of text have high contrast', async () => {
  const saved = globalThis.document;
  const original=globalThis.Path2D;
  globalThis.Path2D=PenPath;
  globalThis.document = { createElement: sheet };
  try {
    const { ground, print } = await source('album/saloon/livery');
    const { Cabinets } = await source('album/saloon/cabinet');
    const cab = sheet(), tv = sheet();
    ground(cab.getContext(), true);
    ground(tv.getContext(), false);
    ground(tv.getContext(), false);
    assert.equal(cab.transfers.length, 0);
    assert.equal(cab.fields.length, 1);
    assert.equal(tv.transfers.length, 2);
    assert.equal(tv.transfers[0], tv.transfers[1], 'The clock never regenerates the destination blind');
    const contrast = (a, b) => {
      const x = luma(new Color(a)) + .05, y = luma(new Color(b)) + .05;
      return Math.max(x, y) / Math.min(x, y);
    };
    for (const { value } of cab.fields[0].paint.stops) {
      for (const ink of [print.paper, print.brass, print.mint, print.voice, '#ffbf56']) {
        assert(contrast(value, ink) >= 7, ink + ' on ' + value);
      }
    }
    const paper = tv.transfers[0].fields[0].paint.stops.filter(stop => stop.at > 0 && stop.at < 1);
    assert(paper.length >= 2);
    for (const { value } of paper) {
      for (const ink of [print.ink, print.sepia]) assert(contrast(value, ink) >= 4.5);
    }
    assert(contrast(print.claret, print.paper) >= 7);
    // Speaker identity must survive a change in reading-light preference
    // or reduced motion. Keep the brighter gold only on the active phrase.
    const { Programme } = await source('album/saloon/programme');
    const frame = {
      timing: 'timed', time: 2, duration: 10, id: 'local', number: 1,
      cue: { start: 1, end: 4, text: 'Which stop?\nThe library.', focus: [[0, 500, 2, 4]] },
    };
    for (const follow of [true, false]) {
      const board = new Programme(true);
      board.show(frame, follow);
      assert.deepEqual(board.texture.image.lines.splice(0), [
        ['Which stop?', print.paper], ['The library.', print.voice],
      ]);
      const before = board.texture.version;
      board.show({ ...frame, time: 1.2 }, follow);
      if (follow) assert.deepEqual(board.texture.image.lines[1], ['The library.', '#ffbf56']);
      else assert.equal(board.texture.version, before, 'The static driver page does not repaint at each word');
      board.dispose();
    }
    const cases = new Cabinets({ body: new Group(), rearLounge(){} });
    try {
      const shell = cases.root.getObjectByName('Saloon receivers').geometry;
      assert(shell.index.count <= 2920 * 3, 'Reuse the existing receiver triangle budget');
      const { min, max } = new Box3().setFromBufferAttribute(shell.attributes.position);
      assert(min.x >= -.312 && min.y >= -.146 && min.z >= -.055);
      assert(max.x <= .312 && max.y <= .146 && max.z <= .002);
    } finally {
      cases.dispose();
    }
  } finally {
    if (original===undefined) delete globalThis.Path2D;else globalThis.Path2D=original;
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  }
});
