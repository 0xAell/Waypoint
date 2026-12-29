import * as THREE from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { rail, wash } from './craft';
import { BAY, type Route } from './route';

const frame = '#30524f';
const brass = '#bb9251';
const iron = '#253a3a';

/** One reusable stop kit. The rear glass is separate so it can still
 * shatter on impact without removing a seat, notice or structural member. */
export function shelter(scene: THREE.Group, count: number) {
  const b = new Builder(), fine = new Builder(), lamps = new Builder();
  const roof = new THREE.Shape();
  roof.moveTo(-.85, 2.57);
  roof.lineTo(-.85, 2.67);
  roof.quadraticCurveTo(.1, 3.03, 1.05, 2.67);
  roof.lineTo(1.05, 2.57);
  b.extrude(roof, 5.16, '#344a4b', [-2.58, 0, 0], [0, Math.PI / 2, 0]);
  b.box(5.22, .07, 1.96, frame, [0, 2.54, -.1]);
  b.box(5.26, .043, 1.98, brass, [0, 2.588, -.1]);
  for (const x of [-2.4, 2.4]) {
    for (const z of [-.85, .6]) {
      b.box(.1, 2.76, .1, frame, [x, 1.17, z]);
      fine.box(.152, .37, .16, iron, [x, .073, z]);
      fine.box(.149, .032, .157, brass, [x, .263, z]);
      fine.box(.135, .045, .147, brass, [x, 2.385, z]);
      rail(fine, [x, 2.09, z], [x * .825, 2.54, z], .064, frame);
      rail(fine, [x, 2.12, z], [x, 2.53, z * .4], .05, frame);
    }
    fine.box(.13, .075, 1.54, iron, [x, .325, -.125]);
    fine.box(.13, .11, 1.54, iron, [x, 2.34, -.125]);
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * .637;
    // The roof pitch is a quadratic. Follow the same profile on the ribs.
    for (let k = 0; k < 6; k++) {
      const point = (u: number): [number, number, number] =>
        [x, 2.675 + .72 * u * (1 - u), .85 - u * 1.9];
      rail(fine, point(k / 6), point((k + 1) / 6), .043, '#71857b');
    }
  }

  b.box(4.8, .09, .09, frame, [0, .35, -.85]);
  b.box(4.8, .06, .09, frame, [0, 2.475, -.85]);

  // Seat, two sprung back slats, and pressed steel brackets.
  const teak = ['#ae7146', '#a96739', '#b57844', '#a46b3e'];
  for (let i = 0; i < 4; i++) b.box(3, .062, .095, teak[i], [-.6, .49, -.708 + i * .107]);
  for (const y of [.73, .87]) fine.box(3, .124, .046, '#9f613b', [-.6, y, -.729], [-.12, 0, 0]);
  for (const x of [-1.8, -.6, .6]) {
    b.box(.083, .63, .114, iron, [x, .135, -.63]);
    b.box(.09, .086, .41, frame, [x, .425, -.556]);
    fine.box(.13, .089, .41, iron, [x, .021, -.557]);
    rail(fine, [x, .117, -.61], [x, .421, -.394], .054, frame);
    rail(fine, [x, .44, -.704], [x, .89, -.78], .053, frame);
    for (const y of [.73, .87]) fine.cyl(.018, .018, .018, brass, [x, y, -.7], [Math.PI / 2, 0, 0], 6);
  }
  for (const x of [-2.047, .846]) {
    rail(fine, [x, .71, -.712], [x, .672, -.406], .047, frame);
    rail(fine, [x, .674, -.407], [x, .481, -.408], .047, frame);
  }

  // Advertising case on the end, and a route strip fastened to its jamb.
  for (const y of [.372, 2.328]) b.box(.136, .089, 1.39, brass, [2.4, y, -.12]);
  for (const z of [-.799, .559]) b.box(.124, 2, .06, frame, [2.4, 1.35, z]);
  b.box(.795, 1.144, .08, iron, [1.642, 1.555, -.752]);
  for (const y of [1.104, 2.009]) b.box(.45, .068, .074, '#5f756c', [2.19, y, -.769]);
  for (const y of [1.008, 2.099]) fine.box(.76, .035, .025, brass, [1.642, y, -.7]);

  for (const x of [-1.13, 1.13]) {
    b.box(2.2, .08, .27, '#806c4d', [x, 2.482, .02]);
    lamps.box(2.06, .052, .135, '#ffd998', [x, 2.423, .019], undefined, 1.94);
    for (const dx of [-.895, 0, .895]) fine.box(.03, .098, .192, '#b1a383', [x + dx, 2.441, .02]);
  }

  const main = new THREE.InstancedMesh(b.geometry(), matte, count);
  const bulbs = new THREE.InstancedMesh(lamps.geometry(), glow, count);
  const fittings = fine.geometry();
  main.castShadow = main.receiveShadow = true;
  scene.add(main, bulbs);
  return (i: number, x: number, y: number, z: number, yaw: number) => {
    const transform = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    main.setMatrixAt(i, transform);
    bulbs.setMatrixAt(i, transform);
    const detail = new THREE.LOD();
    const relief = new THREE.Mesh(fittings, matte);
    relief.receiveShadow = true;
    detail.addLevel(relief, 0);
    detail.addLevel(new THREE.Object3D(), 86, .06);
    detail.applyMatrix4(transform);
    scene.add(detail);
  };
}

export function rearGlass() {
  const safety = canvasTexture(512, 256, g => {
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#e7ebdea3');
    sky.addColorStop(.65, '#89aebe66');
    sky.addColorStop(1, '#93b1c475');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#f8e5b6d9';
    for (let x = 4; x < 512; x += 19) g.fillRect(x, 147, 14, 3);
    g.fillRect(0, 154, 512, 1);
  });
  return new THREE.MeshStandardMaterial({
    map: safety, transparent: true, opacity: .38, roughness: .25, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function stopPole() {
  const p = new Builder();
  // A dark enamel shaft with two small bands of reflective tape. A fully
  // white pole turns into a column of glare as the coach enters the bay.
  p.cyl(.046, .061, 3.53, frame, [0, 1.58, 0], undefined, 10);
  for (const h of [1.41, 1.58]) p.cyl(.056, .057, .094, '#e2d4af', [0, h, 0], undefined, 10);
  p.lathe([[.13, -.21], [.13, .14], [.086, .22], [.086, .71], [.105, .753], [.056, .82]], frame, undefined, undefined, 8);
  p.cyl(.091, .09, .05, brass, [0, .719, 0], undefined, 8);
  for (const y of [2.15, 3.35]) {
    p.cyl(.078, .078, .093, brass, [0, y, 0], undefined, 8);
    p.box(1.023, .046, .044, '#996d3f', [.489, y, 0]);
  }
  p.lathe([[.046, 3.37], [.086, 3.41], [.064, 3.47], [0, 3.502]], brass, undefined, undefined, 8);
  return p;
}

/** Local light under the strip lamps, including contact darkening under
 * the seat. Conform to the pavement grade and share the pass at every stop. */
export function shelterPools(route: Route) {
  const map = canvasTexture(384, 160, (g, w, h) => {
    const spot = (x: number, z: number, rx: number, rz: number, c: string) =>
      wash(g, w * (.5 + x / 6), h * ((z + .94) / 2.7), w * rx / 6, h * rz / 2.7, c);
    spot(0, .38, 2.98, 1.32, '#f8bc6724');
    for (const x of [-1.13, 1.13]) spot(x, .16, 1.66, 1.08, '#f9ce830d');
    spot(-.59, -.56, 2.15, .43, '#100e15d9');
    for (const x of [-1.8, -.6, .6]) spot(x, -.55, .21, .39, '#060910e0');
    for (const x of [-2.4, 2.4]) spot(x, .62, .24, .25, '#0b1116ba');
  });
  const position: number[] = [], uv: number[] = [], cells: number[] = [];
  for (const stop of route.stops) {
    const o = route.offset(stop - 2.5, route.at(stop).hw + BAY + 2.45);
    const yaw = o.yaw - Math.PI / 2;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let j = 0; j <= 6; j++) {
      const x = j - 3;
      const k = position.length / 3;
      for (const z of [-.94, 1.76]) {
        const wx = o.x + x * c + z * s, wz = o.z - x * s + z * c;
        const y = route.at(route.project(wx, wz).s).y;
        position.push(wx, y + .18, wz);
        uv.push(j / 6, z < 0 ? 1 : 0);
      }
      if (j < 6) cells.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const patches = new THREE.BufferGeometry();
  patches.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  patches.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  patches.setIndex(cells);
  return new THREE.Mesh(patches, new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetUnits: -3, polygonOffsetFactor: -3,
  }));
}
