import assert from 'node:assert/strict';
import { PenPath } from './selector-paths.mjs';
import { after, test } from 'node:test';
import { Box3, Color, Group, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';
import letters from '../src/album/letters.json' with { type: 'json' };

// Record only the print and line work. The physical cases and cabinet
// materials are the real meshes, built without a renderer or audio device.
const app = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const source = (file) => app.ssrLoadModule('/src/' + file + '.ts');
const gradient = () => ({ addColorStop(x) { assert.ok(Number.isFinite(x) && x>=0 && x<=1); } });
function canvas() {
  const text = [], strokes = [], dots = [], ellipses = [], stack = [];
  let path = [];
  const g = {
    font: '10px sans-serif',
    measureText(value) {
      const width = Array.from(value, (c) => (c === ' ' ? .19 : c === 'W' ? .69 : .47))
        .reduce((a, b) => a + b, 0);
      return { width: width * Number(this.font.match(/([\d.]+)px/)[1]) };
    },
    fillText(value, x, y, limit) { text.push({ value, x, y, limit, font: this.font, ink: this.fillStyle }); },
    save() {
      const { font, textAlign, textBaseline, lineWidth, strokeStyle, fillStyle } = this;
      stack.push({ font, textAlign, textBaseline, lineWidth, strokeStyle, fillStyle });
    },
    restore() { Object.assign(this, stack.pop()); },
    beginPath() { path = []; },
    moveTo(x, y) { path.push([x, y]); },
    lineTo(x, y) { path.push([x, y]); },
    arc(x, y, r) { dots.push([x, y, r]); },
    ellipse(x, y, rx, ry) { ellipses.push([x, y, rx, ry, this.fillStyle]); },
    stroke() { strokes.push({ path, colour: this.strokeStyle }); },
    createConicGradient: gradient,
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    clip() {}, scale() {}, rotate() {}, translate() {}, fill() {}, rect() {}, closePath() {}, roundRect() {},
    clearRect() {}, fillRect() {}, strokeRect() {}, drawImage() {},
  };
  return { getContext: () => g, text, strokes, dots, ellipses, stack };
}
const priorDocument = globalThis.document;
globalThis.document = { createElement: () => canvas() };
after(() => {
  if (priorDocument === undefined) delete globalThis.document;
  else globalThis.document = priorDocument;
});
const { Programme } = await source('album/saloon/programme');
const { runningOrder } = await source('album/sequence');
const { Cabinets } = await source('album/saloon/cabinet');
const { dressCoach } = await source('bus/livery');
const { Builder } = await source('core/builder');
const read = (p) => p.texture.image.text.splice(0).map((item) => item.value);
const reading = {
  timing: 'letters', id: 'station', number: 42, title: 'Old title', artist: 'Old artist', titleEn: 'Old translation',
  destination: 'Cedar Street', time: 25, duration: 100, progress: .25, blend: .92, energy: 0,
  paused: false, preview: true, cue: { start: 21, end: 36, text: 'There is a seat for you.' }, next: null,
  accent: '#ff8042',
};

test('Printed letters carry the destination without private recording metadata or preview warnings', () => {
  const tv = new Programme(), cab = new Programme(true);
  try {
    tv.show(reading);
    const first = read(tv);
    assert(first.includes(reading.destination));
    assert(first.includes(reading.cue.text));
    assert.match(first.join(' '), /reading/i);
    assert.equal(first.filter((v) => /^waypoint$/i.test(v)).length, 1);
    assert.doesNotMatch(first.join(' '), /old|silent|preview|night album|english|recording|song/i);
    cab.show(reading);
    assert.equal(read(cab).join(' '), reading.cue.text, 'Keep the compact display free for the driver');
    for (const p of [tv, cab]) {
      p.show({ ...reading, paused: true });
      const held = read(p).join(' ');
      assert.match(held, /paused/i);
      assert.doesNotMatch(held, /silent/i);
      const version = p.texture.version;
      p.show({ ...reading, energy: .92, paused: true });
      assert.equal(p.texture.version, version, 'No per-frame upload while paused');
      p.show({ ...reading, time: 100, progress: 1 });
      const end = read(p).join(' ');
      assert.match(end, /end of reading/i);
      assert.doesNotMatch(end, /old|silent|interlude|recording/i);
      p.show(reading);
      assert(read(p).join(' ').includes(reading.cue.text));
      assert.equal(p.texture.image.stack.length, 0);
    }
  } finally {
    tv.dispose();
    cab.dispose();
  }
});

test('Every sentence fits a single driver and passenger page, including when paused', () => {
  const tv = new Programme(), cab = new Programme(true);
  let count = 0;
  try {
    for (const id of runningOrder) assert(letters[id]?.length, 'Missing letter at stop ' + id);
    for (const [id, lines] of Object.entries(letters)) {
      const number = Number(id);
      for (const text of lines) {
        for (const paused of [false, true]) for (const p of [tv, cab]) {
          p.show({ ...reading, id: 'letter-' + number, number, paused, cue: { start: 22, end: 31, text } });
          const rows = p.texture.image.text.splice(0).filter((t) => t.y > 130 && t.y < (p === tv ? 500 : 600));
          assert.equal(rows.map((row) => row.value).join(' '), text.trim(), 'Omitted text at stop ' + number);
          assert(rows.length <= 4);
          assert(rows.every((row) => row.limit === undefined), 'Keep the reading at its natural aspect');
        }
        count++;
      }
    }
    console.log(count, 'sentences across', Object.keys(letters).length, 'letters');
  } finally {
    tv.dispose();
    cab.dispose();
  }
});

test('A lyric, a quiet gap and the regular route use the correct edition of the board', () => {
  const tv = new Programme();
  try {
    tv.show(reading);
    read(tv);
    const song = { ...reading, timing: 'timed', preview: false };
    tv.show(song);
    const printed = read(tv).join(' ');
    assert.match(printed, /Old translation.*Old artist/);
    assert.match(printed, /ENGLISH/);
    assert.match(printed, /Cedar Street/);
    tv.show({ ...song, cue: null, time: 45, progress: .45 });
    const gap = read(tv).join(' ');
    assert.match(gap, /Waypoint/i);
    assert.doesNotMatch(gap, /Night Album/i);
    const route = { line: { name: 'Fifth', code: '13M', north: 1 }, clock: 725, status: 'approach',
      runningTo: { stop: { name: 'East Library', sign: 'LIBRARY' } } };
    tv.city(route);
    const service = read(tv).join(' ');
    assert.match(service, /Waypoint/i);
    assert.match(service, /13M.*East Library/);
    tv.city(route, { number: 17, wait: 28, title: 'The Landing', scenery: false, paused: false });
    const next = read(tv).join(' ');
    assert.match(next, /The Landing/);
    assert.doesNotMatch(next, /song|album/i);
  } finally {
    tv.dispose();
  }
});

const line = [[8,10], [31,54], [50,21], [69,54], [92,10]];
const routeStrokes = (screen) => screen.strokes.filter(({ path }) => JSON.stringify(path) === JSON.stringify(line));
test('The signwritten flank reads LINE 13 with one centred Waypoint seal and three fittings', () => {
  const body = new Group();
  const fittings = dressCoach(body, {
    paint: new Builder('indexed'), metal: new Builder('indexed'), dark: new Builder('indexed'),
  }, { sign() {} });
  try {
    assert.equal(fittings.length, 3);
    const print = body.getObjectByName('Signwritten flank').material.map.image;
    for (const ink of ['#4f2025', '#f5d796']) {
      const layer = print.text.filter(t => t.ink === ink);
      assert.equal(layer.map(t => t.value).join(''), 'LINE 13');
      assert(layer.every((t, i) => !i || t.x > layer[i-1].x), 'Letter spacing is positive');
    }
    const [roundel] = print.dots;
    const advance = print.getContext('2d').measureText('L').width + 8;
    const interval = 59 * 660 / (6 * advance + 59);
    assert.equal(roundel[1], print.height / 2);
    assert(Math.abs(roundel[0] - print.width / 2 - interval * advance / 59) < .001);
    assert(roundel[2] * 2 < interval, 'The roundel is clear of both letters');
    assert.equal(routeStrokes(print).length, 1);
    assert.equal(print.stack.length, 0);
    const registration = body.getObjectByName('Registration').material.map.image;
    assert.deepEqual(registration.text.map(t => t.value), ['WPT 013', 'WPT 013']);
    assert.equal(routeStrokes(registration).length, 0);
  } finally {
    for (const mesh of fittings) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  }
});

test('The TVs retain their cast marks. Only one cabinet serves the entire coach', (t) => {
  const oldPath=globalThis.Path2D;
  globalThis.Path2D=PenPath;
  t.after(()=>{if(oldPath)globalThis.Path2D=oldPath;else delete globalThis.Path2D;});
  const folded=[];
  const body = new Group(), receivers = new Cabinets({ body, rearLounge(value){folded.push(value)} });
  const disposed = new Set(), deckMaps=new Set();
  try {
    receivers.update(reading, 1, true);
    const root = body.getObjectByName('Songs Between Stops');
    const tv = body.getObjectByName('Passenger televisions'), cab = body.getObjectByName('Cab reader');
    const shell = body.getObjectByName('Saloon receivers');
    const {machine,opening}=receivers.stereo;
    const { pads, stand, blind, cords } = receivers.buttons;
    assert.deepEqual(pads.map(p=>p.kind),['stop','stop','stop','stop','stop','door','scenery','relief','alight']);
    const buttons = new Set([stand, blind.root, cords.rack, ...pads.map(p=>p.root)]);
    for (const button of buttons) assert.equal(button.parent,root);
    const warm=root.getObjectByName('Last reading light');
    assert(warm?.isPointLight && warm.parent===root,'One practical light at the last row');
    assert.deepEqual(root.children.filter(node=>!buttons.has(node)&&node!==warm).map(o=>o.name).sort(),[
      'Cab reader', 'Last row · open aisle to Lantern Arcade', 'Passenger televisions',
      'Reading lamps', 'Saloon receivers', 'Television brackets',
    ], 'One open aisle and five display batches beside the in-world controls');
    machine.deck.root.traverse(o=>{
      const map=o.material?.map;
      if(map)deckMaps.add(map);
    });
    assert.equal(deckMaps.size,4,'One set of label, grooves, magazine and code maps');
    const cards=machine.panel.mesh.material.map;
    assert(cards!==machine.front.material.map,'Folded paper and curved artwork have distinct resolutions');
    deckMaps.add(cards);
    for(const map of deckMaps)map.addEventListener('dispose',e=>deckMaps.delete(e.target));
    assert.equal(opening.parent,root);
    assert.equal(machine.root.getObjectsByProperty('name','Illuminated title strips').length,1);
    assert.equal(machine.root.parent,null,'No idle arcade scene needed in the driver view');
    assert.equal(root.getObjectsByProperty('name','Illuminated title strips').length,0);
    const face=machine.front;
    assert(!face.isInstancedMesh,'No repeated deck under the televisions');
    assert.equal(face.material.map.image.width,672);
    assert.equal(face.material.map.image.height,1060);
    assert.equal(face.material.map.image.stack.length,0);
    const dial=receivers.stereo.dial;
    assert.equal(face.material.map.image,dial.canvas);
    const keypress=(letter)=>{
      const mark=dial.canvas.text.length;
      dial.browse(letter);
      return dial.canvas.text.slice(mark).map(t=>t.value).filter(v=>/^[A-K][1-9]$/.test(v));
    };
    assert.deepEqual(keypress('K'),['K1','K2','K3','K4','K5','K6','K7','K8']);
    assert.deepEqual(keypress('K'),[],'A held key must not repaint the strips');
    assert.deepEqual(keypress('A'),['A1','A2','A3','A4','A5','A6','A7','A8','A9']);
    keypress('');
    assert.equal(dial.paint(reading,true),true,'Even a paused cabinet uploads a new bank');
    assert.equal(dial.paint(reading,true),false,'The face stays cached until the next change');
    assert.deepEqual(folded,[true]);
    face.material.map.addEventListener('dispose', (e) => disposed.add(e.target));
    assert.equal(shell.count, tv.count + 1);
    assert.equal(routeStrokes(tv.material.map.image).length, 1);
    assert.equal(routeStrokes(cab.material.map.image).length, 0);
    for (const board of [tv, cab]) board.material.map.addEventListener('dispose', (e) => disposed.add(e.target));
    const { color, position } = shell.geometry.attributes;
    const diamond = new Color('#ef7048');
    // Front inlay and rear casting use the same enamel. Test the two
    // diamonds independently. Every orange vertex belongs to one of them.
    const emblem = new Box3(), rear = new Box3();
    for (let i = 0; i < color.count; i++) {
      if (Math.abs(diamond.r - color.getX(i)) < .0001 && Math.abs(diamond.g - color.getY(i)) < .0001
        && Math.abs(diamond.b - color.getZ(i)) < .0001) {
        const p = new Vector3().fromBufferAttribute(position, i);
        (p.z < -.02 ? rear : emblem).expandByPoint(p);
      }
    }
    assert(!emblem.isEmpty(), 'The W has an orange transfer diamond');
    assert(emblem.min.y > tv.geometry.parameters.height / 2 && emblem.max.y < .144);
    assert(Math.abs(emblem.min.x + emblem.max.x) < .0001);
    assert(emblem.min.z >= -.002 && emblem.max.z < .002);
    assert(!rear.isEmpty(), 'The back cover carries the matching cast diamond');
    assert(rear.min.y > 0 && rear.max.y < .022 && Math.abs(rear.min.x + rear.max.x) < .0001);
    assert(rear.min.z >= -.0555 && rear.max.z < -.05, 'The cast mark sits outside the rear plate');
    const bounds = new Box3().setFromBufferAttribute(position);
    for (let i = 0; i < tv.count; i++) {
      const m = new Matrix4();
      shell.getMatrixAt(i, m);
      const at = bounds.clone().applyMatrix4(m);
      assert(Math.min(Math.abs(at.min.x), Math.abs(at.max.x)) >= .43 && at.max.y <= 2.4 && at.min.y > 2.08);
    }
  } finally {
    receivers.dispose();
  }
  assert.deepEqual(folded,[true,false]);
  assert.equal(disposed.size, 3);
  assert.equal(deckMaps.size,0,'The magazine releases its maps between duties');
  assert.equal(body.children.length, 0);
});


test('At every casting scale, both endpoints, all four legs and the interchange are visible from the street', async () => {
  const { crest } = await source('bus/hardware');
  const material = new MeshBasicMaterial();
  try {
    for (const [width, d, joined] of [[.589, -1, false], [.434, 1, false], [.086, 1, true], [.12, 1, true], [.136, -1, true]]) {
      const raised = new Builder('indexed'), ground = joined ? raised : new Builder('indexed');
      crest(raised, ground, [0, 0, 0], width, d);
      const meshes = [...new Set([raised, ground])].map(b => new Mesh(b.geometry(), material));
      const unit = width / 112, towards = new Vector3(0, 0, -d);
      const sample = (x, y, colour) => {
        const origin = new Vector3((x - 50) * .48 * unit, (32 - y) * .48 * unit, d * width);
        const hit = new Raycaster(origin, towards).intersectObjects(meshes, false)[0];
        assert(hit, 'Missing relief at ' + [width, x, y]);
        const actual = new Color().fromBufferAttribute(hit.object.geometry.attributes.color, hit.face.a);
        assert.equal(actual.getHexString(), colour, 'Occluded relief at ' + [width, x, y]);
      };
      try {
        for (const [x, y] of [line[0], line[4]]) sample(x, y, 'fff2d6');
        for (const [i, [x, y]] of line.slice(1).entries()) sample((x + line[i][0])/2, (y + line[i][1])/2, 'e9bb71');
        sample(50, 21, 'ef7048');
        sample(50, 32, '103936');
        for (const { geometry } of meshes) {
          geometry.computeBoundingBox();
          const { min, max } = geometry.boundingBox;
          assert(min.x >= -width / 2 && max.x <= width / 2);
          assert(min.y >= -18.01 * unit && max.y <= 18.01 * unit);
          assert(min.z >= -4.7 * unit && max.z <= 4.7 * unit);
        }
      } finally {
        for (const mesh of meshes) mesh.geometry.dispose();
      }
    }
  } finally {
    material.dispose();
  }
});

test('The extra and the six-address frank carry the two courier portraits', async () => {
  const { engraving } = await source('news/linocut');
  const { penny } = await source('news/penny');
  const old = globalThis.Path2D, paths = [];
  globalThis.Path2D = class { constructor(d) { paths.push(d); } };
  try {
    const print = engraving(4, 1);
    assert.equal(print.stack.length, 0);
    assert(paths.some(s => s.startsWith('M-25 -17H25Q34')));
    assert(paths.some(s => s.startsWith('M9 49L57 -12')));
    for (const x of [-14, 14]) assert(print.ellipses.some(([a, y, r, h, colour]) =>
      a === x && y === 3 && r === 5.5 && h === 8 && colour === '#f4dfb5'));
    assert(print.ellipses.some(([x,y,r,h]) => x === 0 && y === -29 && r === 5 && h === 5));
    const stamp = canvas();
    penny(stamp.getContext('2d'), 0, 0, 200);
    assert.equal(stamp.stack.length, 0);
    for (const d of [-1, 1]) {
      assert(stamp.ellipses.some(([x,y,r,h,c]) =>
        x === d * 26 && y === 8 && r === 11 && h === 17 && c === '#ffc45a'), 'Amber indicator window');
      assert(stamp.ellipses.some(([x,y,r,h,c]) =>
        x === d * 44 && y === 34 && r === 7 && h === 7 && c === '#ffd070'), 'Brass dial');
    }
    assert.equal(stamp.ellipses.filter(([,y,r,,c]) => y === -48 && r === 1.55 && c === '#ffd070').length,
      3, 'Three stripes on the west-bank cap');
  } finally {
    if (old === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = old;
  }
});
