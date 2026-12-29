import * as THREE from 'three';
import { canvasTexture } from '../core/builder';
import { nearby, packStatic } from './craft';
import { bridgeTowers } from './viaduct';
import { asphaltTexture, footpathMaterial, hardware } from './surfacing';
import { fbm, Rng, smooth } from '../core/math';
import type { WetRoad } from './wetRoad';
import { BRIDGE_Z, type Route } from './route';

type LatFn = (i: number) => number;

/** A strip that follows the road between two lateral offsets. */
export const ribbon = (
  route: Route,
  from: number,
  to: number,
  left: LatFn,
  right: LatFn,
  lift: number,
  uvScale = 0.1,
) => {
  const n = route.pts.length;
  const steps = Math.max(1,Math.round((to - from) / 2));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const i = (((Math.round(from / 2) + k) % n) + n) % n;
    // Stop bars are shorter than a route sample. Keep their actual endpoints.
    const p = to - from < 2 ? route.at(k ? to : from) : route.pts[i];
    for (const lat of [left(i), right(i)]) {
      const x = p.x - p.tz * lat;
      const z = p.z + p.tx * lat;
      pos.push(x, p.y + lift, z);
      uv.push(x * uvScale, z * uvScale);
    }
    if (k < steps) {
      const a = k * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if ((g.attributes.normal as THREE.BufferAttribute).getY(0) < 0) {
    g.setIndex(idx.map((_, q) => idx[q - (q % 3) + (2 - (q % 3))]));
    g.computeVertexNormals();
  }
  return g;
};

/** Vertical strip along the road, used for kerbs and bridge sides. */
const wall = (route: Route, from: number, to: number, lat: LatFn, y0: number, y1: number, flip: boolean) => {
  const n = route.pts.length;
  const steps = Math.round((to - from) / 2);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const i = (((Math.round(from / 2) + k) % n) + n) % n;
    const p = route.pts[i];
    const l = lat(i);
    pos.push(p.x - p.tz * l, p.y + y0, p.z + p.tx * l, p.x - p.tz * l, p.y + y1, p.z + p.tx * l);
    if (k < steps) {
      const a = k * 2;
      if (flip) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const paint = (color: string, map: THREE.Texture) => {
  const surface = new THREE.MeshStandardMaterial({
    color, map,
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  surface.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float peak = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      outgoingLight /= 1. + max(0.,peak - .55)*.82;
      #include <opaque_fragment>
    `);
  };
  return surface;
};

/** Ranges of the loop that have pavements: town, harbour front and suburb. */
export const pavedRanges = (route: Route): [number, number][] => {
  const west = route.project(-428, 118).s;
  const east = route.project(375, 76).s;
  const sub0 = route.project(-396, -20).s;
  return [
    [west - route.length, east],
    [sub0, west],
  ];
};

export function* buildRoad(route: Route, wet: WetRoad) {
  const group = new THREE.Group();
  const asphalt = asphaltTexture();
  yield 'asphalt';
  const damp = canvasTexture(
    256,
    256,
    (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          // Blend across the seam so the texture tiles.
          const f = (a: number, b: number) => fbm(a * 0.03, b * 0.03, 4);
          const u = x / w;
          const v = y / h;
          const n =
            (f(x, y) * (1 - u) + f(x - w, y) * u) * (1 - v) + (f(x, y - h) * (1 - u) + f(x - w, y - h) * u) * v;
          const r = 70 + Math.min(1, Math.max(0, (n - 0.38) * 5)) * 130;
          const k = (y * w + x) * 4;
          img.data[k] = img.data[k + 1] = img.data[k + 2] = r;
          img.data[k + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  yield 'road surface';
  for (const t of [asphalt, damp]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  damp.repeat.set(0.35, 0.35);
  damp.anisotropy = 2;
  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt, bumpMap: asphalt, bumpScale: .072, roughnessMap: damp, roughness: 1, metalness: 0.05 });

  const hwL: LatFn = (i) => -route.pts[i].hw;
  const hwR: LatFn = (i) => route.pts[i].hw + route.pts[i].bay;
  const road = new THREE.Mesh(ribbon(route, 0, route.length, hwL, hwR, 0.02, 0.16), roadMat);
  // True lateral distances let tyre wear and gutter water follow the
  // widening road through corners and bays, independently of the grit UVs.
  const lane:number[]=[];
  for(let i=0;i<=route.pts.length;i++){
    const id=i%route.pts.length, left=hwL(id),right=hwR(id);
    lane.push(left,0,right-left,right,right-left,0);
  }
  road.geometry.setAttribute('lane',new THREE.Float32BufferAttribute(lane,3));
  road.receiveShadow = true;
  wet.attach(road);
  group.add(road);

  // Paint. Each strip is a ribbon, so it follows bends and slopes.
  const lines: THREE.BufferGeometry[] = [];
  const yellow: THREE.BufferGeometry[] = [];
  const line = (from: number, to: number, lat: LatFn, w = 0.14, list = lines) =>
    list.push(ribbon(route, from, to, (i) => lat(i) - w / 2, (i) => lat(i) + w / 2, 0.045));
  const clearOfSignals = (s: number) => route.signals.every((g) => Math.abs(route.delta(g, s)) > 9);
  for (let s = 0; s < route.length; s += 8) {
    if (!clearOfSignals(s + 2)) continue;
    const p = route.at(s);
    if (Math.abs(p.curve) > 0.012 || route.onBridge(s, 20)) {
      line(s, s + 8, () => -0.16, 0.13, yellow);
      line(s, s + 8, () => 0.16, 0.13, yellow);
    } else line(s, s + 4, () => 0, 0.15);
    if (p.hw > 7.5) {
      line(s, s + 4, () => 4.2, 0.14);
      line(s, s + 4, () => -4.2, 0.14);
    }
    line(s, s + 8, (i) => -route.pts[i].hw + 0.3, 0.12);
    if (p.bay < 0.1) line(s, s + 8, (i) => route.pts[i].hw - 0.3, 0.12);
    else line(s, s + 2, (i) => route.pts[i].hw - 0.1, 0.16);
  }
  for (const s of route.signals) {
    // Zebra crossing before each junction, plus a stop line.
    const p = route.at(s - 9);
    for (let l = -p.hw + 0.5; l < p.hw - 0.3; l += 1.1) line(s - 11, s - 7, () => l + 0.25, 0.55);
    line(s - 14, s - 13.2, () => 2.2, 4);
    line(s + 13.2, s + 14, () => -2.2, 4);
  }
  for (const s of route.stops) {
    line(s - 13, s + 13, (i) => route.pts[i].hw + route.pts[i].bay - 0.35, 0.18, yellow);
    line(s - 13, s + 13, (i) => route.pts[i].hw + 0.25, 0.18, yellow);
  }
  const mergeAll = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (const g of list) {
      const base = pos.length / 3;
      pos.push(...(g.attributes.position.array as unknown as number[]));
      for (const q of g.index!.array) idx.push(q + base);
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    const uv:number[]=[];
    for(let i=0;i<pos.length;i+=3)uv.push(pos[i]*.51,pos[i+2]*.51);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    group.add(m);
  };
  yield 'paint';
  const worn = canvasTexture(256,256,(g,w,h)=>{
    const rng=new Rng(514);
    g.fillStyle='#ece8e3';g.fillRect(0,0,w,h);
    for(let i=0;i<4700;i++){
      g.fillStyle=rng.pick(['#251e1f66','#ffffff99','#75593888','#2c313485']);
      g.fillRect(rng.range(0,w),rng.range(0,h),rng.range(.3,2.6),rng.range(.4,3.5));
    }
    for(let i=0;i<18;i++){
      const x=rng.range(0,w),y=rng.range(0,h);
      g.fillStyle='#1418208b';
      for(let k=0;k<45;k++)g.fillRect(x+rng.range(-4,4),y+rng.range(-5,5),rng.range(.5,2),rng.range(.6,3));
    }
  });
  worn.wrapS=worn.wrapT=THREE.RepeatWrapping;
  mergeAll(lines, paint('#e8e9e0',worn));
  mergeAll(yellow, paint('#f5b74b',worn));

  // Let the gravel taper into the earth. Without shoulders the edge of the
  // elevated asphalt shows daylight from the wheel camera on rolling ground.
  const gravel = new THREE.MeshLambertMaterial({map:asphalt, vertexColors:true});
  const approaches = [
    [route.bridge[1] + 4, pavedRanges(route)[1][0]],
    [pavedRanges(route)[0][1], route.bridge[0] - 8],
  ];
  for (const [start, end] of approaches) for (const side of [-1, 1]) {
    const outer = (i:number) => (side>0 ? hwR(i) : hwL(i)) + side*3.6;
    const edge = (i:number) => (side>0 ? hwR(i) : hwL(i)) - side*.016;
    const geo = ribbon(route,start,end,side>0?edge:outer,side>0?outer:edge,.009,.24);
    const a=geo.attributes.position,colors:number[]=[];
    for(let i=0;i<a.count;i++) {
      if((i%2===0)===(side<0)) {
        // A soft, uneven lip of soil. Lowering this edge varies where the
        // sloping shoulder meets the underlying terrain, without touching
        // the width of the painted surface or the driving height.
        const soil = fbm(a.getX(i) * .3, a.getZ(i) * .31, 3);
        a.setY(i, a.getY(i) - .43 - soil * .52);
        colors.push(3.7 + soil * 1.3, 4.68 + soil, 1.85 + soil * .64);
      } else colors.push(1.6, 1.29, .91);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const bank=new THREE.Mesh(geo,gravel);
    bank.receiveShadow=true;
    group.add(bank);
  }

  // Pavements with kerbs, broken where side streets join.
  yield 'shoulders';
  const slab = footpathMaterial();
  const kerb = new THREE.MeshLambertMaterial({color:'#8e908c',side:THREE.DoubleSide});
  // Put every kerb in a single batch. Its stone nosing catches light at the
  // edge of the paving slabs without another transparency or reflection pass.
  const kerbs: number[] = [];
  const collect=(g:THREE.BufferGeometry)=>{
    const pos=g.attributes.position;
    for(const i of g.index!.array)kerbs.push(pos.getX(i),pos.getY(i),pos.getZ(i));
    g.dispose();
  };
  const lay = (a: number, b: number, side: 1 | -1, w: number) => {
    const inner: LatFn = side > 0 ? hwR : hwL;
    // Fill the wedge between Central's straight frontage and the lay-by.
    const outer: LatFn = (i) => {
      const apron = side > 0 ? 1 - smooth(24, 28, Math.abs(route.delta(route.stops[0], i*2))) : 0;
      return inner(i) + side * (w + (8.05 - w - route.pts[i].bay) * apron);
    };
    const top = new THREE.Mesh(
      side > 0 ? ribbon(route, a, b, inner, outer, 0.17) : ribbon(route, a, b, outer, inner, 0.17),
      slab,
    );
    top.receiveShadow = true;
    group.add(top);
    collect(wall(route,a,b,inner,-.1,.17,side>0));
    collect(wall(route,a,b,outer,-.5,.17,side<0));
    collect(ribbon(route,a,b,inner,(i)=>inner(i)+side*.175,.176));
  };
  for (const [a, b] of pavedRanges(route)) {
    const cuts = route.signals
      .map((s) => (s > b ? s - route.length : s))
      .filter((s) => s > a && s < b)
      .sort((p, q) => p - q);
    let start = a;
    for (const c of [...cuts, b + 5]) {
      const end = Math.min(b, c - 5);
      if (end - start > 4) {
        lay(start, end, 1, 3.6);
        lay(start, end, -1, 3.6);
      }
      start = c + 5;
    }
  }
  const paved = (s: number) => pavedRanges(route).some(([a, b]) => (s > a && s < b) || (s - route.length > a && s - route.length < b));
  for (const s of route.stops) if (!paved(s)) lay(s - 18, s + 18, 1, 3.4);

  const rim=new THREE.BufferGeometry();
  rim.setAttribute('position',new THREE.Float32BufferAttribute(kerbs,3));
  rim.computeVertexNormals();
  const borders=new THREE.Mesh(rim,kerb);borders.receiveShadow=true;
  group.add(borders);
  hardware(route, group);
  yield 'paving';
  const span = new THREE.Group();
  buildBridge(route, span);
  const center = (BRIDGE_Z[0] + BRIDGE_Z[1]) * .5;
  span.position.set(-375, 0, -center);
  const crossing = nearby(630, span);
  crossing.position.set(375, 0, center);
  group.add(crossing);
  packStatic(group);
  return group;
};

const buildBridge = (route: Route, group: THREE.Group) => {
  const [a, b] = route.bridge;
  const from = Math.round(a / 2) * 2 - 10;
  const to = Math.round(b / 2) * 2 + 10;
  const steel = new THREE.MeshStandardMaterial({ color: '#46515c', roughness: 0.7, side: THREE.DoubleSide });
  const edge: LatFn = (i) => route.pts[i].hw + 0.35;
  for (const side of [1, -1] as const) {
    group.add(new THREE.Mesh(wall(route, from, to, (i) => side * edge(i), -1.5, 0.35, side < 0), steel));
    const deck = ribbon(route, from, to, (i) => (side > 0 ? route.pts[i].hw - 0.05 : -edge(i)), (i) => (side > 0 ? edge(i) : -route.pts[i].hw + 0.05), 0.35);
    group.add(new THREE.Mesh(deck, steel));
    for (const h of [0.75, 1.15]) {
      const rail = wall(route, from, to, (i) => side * edge(i), h, h + 0.09, side < 0);
      group.add(new THREE.Mesh(rail, steel));
    }
  }
  const under = ribbon(route, from, to, (i) => -edge(i), edge, -1.5);
  const u = new THREE.Mesh(under, steel);
  group.add(u);

  bridgeTowers(route, group, from, to);
};
