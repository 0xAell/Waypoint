import * as T from 'three';
import { Builder } from '../../core/builder';
import { scatter } from '../../elsewhere/props';
import type { World, Pin } from './world';

// The former strips of light are now a floor plan. Each group of
// offices has a centre, a reach and a lamp temperature. Preserve the
// original draw order so redressing a skyline cannot move a set piece.
function tenancy(w: World, height: number) {
  const rows = Array.from({ length: 20 }, () => new T.Vector4(0, 0, 0, 0));
  const r = w.rng;
  let i = 0;
  for (let y = 6; y < height - 1; y += 4.73) {
    const span = 1 + r.int(0, 2);
    for (let wall = 0; wall < 4; wall += 2) {
      if (r.chance(0.71)) {
        const warm = r.chance(0.68);
        rows[i].setComponent(wall, (warm ? 1 : -1) * (span + r.range(-6, 6) / 29 + 0.5));
      }
      if (r.chance(0.77)) rows[i].setComponent(wall + 1, span + r.range(-4.5, 4.5) / 23 + 0.5);
    }
    i++;
  }
  return rows;
}

const vary = /*glsl*/ `
 varying vec4 bay;
 varying vec3 tower;
`;
const vertex = /*glsl*/ `
  #include <begin_vertex>
  vec2 size=vec2(1.);
  vec2 origin=vec2(1.);
  #ifdef USE_INSTANCING
    size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    origin=instanceMatrix[3].xz;
  #endif
  vec2 axis=abs(normal.zx);
  float width=dot(frontage.xy,axis);
  float face=(1.-step(normal.x+normal.z,0.))*2.+axis.y;
  float along=dot(axis,position.xz);
  float span=max(1.,width);
  float rooms=max(1.,floor(span*size.x*.338+.5));
  bay=vec4((.5+along/span)*rooms,position.y*size.y*.294,rooms,face);
  tower=vec3(fract(origin.x*.123751+origin.y*.017354+face*.0377),
    (position.y-3.63)/4.73,width>.01?1.:-frontage.z);
`;

const lamps = /*glsl*/ `
 uniform vec4 floors[20];
 uniform vec3 highSky,skyline,accent;
 uniform float dark;
 float placeHash(vec2 p) {
   vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 // Integrated coverage for a line thinner than one pixel.
 float cover(float x,float halfSpan,float px){
   return max(.0,min(x+px,halfSpan)-max(x-px,-halfSpan))/(2.*px);
 }
`;

const glazing = /*glsl*/ `
  vec2 aa=clamp(fwidth(bay.xy)*.565,vec2(.014),vec2(.54));
  if(tower.z>.5){
    vec2 cell=floor(bay.xy),p=fract(bay.xy)-.5;
    vec2 key=cell+floor(tower.x*417.1);
    float blind=placeHash(key.yy+floor(tower.x*829.));
    float window=placeHash(key);
    float suite=placeHash(floor(key*vec2(.445,1.)));
    float r=clamp(tower.y,.0,19.);
    vec4 plan=floors[int(floor(r))];
    float strip=plan[int(bay.w+.5)];
    float span=floor(abs(strip));
    float center=fract(abs(strip))+.11*(blind-.5);
    float nearby=1.-smoothstep(.071,.201,abs((cell.x+.5)/bay.z-center)-.054*span);
    float activeSuite=step(.001,span)*nearby;
    float service=smoothstep(.022,.39,blind)*(.115+.39*activeSuite)+.054;
    float heat=smoothstep(.97-service,1.05-service,.64*window+.36*suite);
    float lit=.084+.874*dark;
    float dust=1.-smoothstep(.127,.501,max(aa.x,aa.y));
    float casement=cover(p.x,.312,aa.x)*cover(p.y,.286,aa.y);
    float bar=cover(p.x,.021,aa.x)*.79+cover(p.y+.124,.016,aa.y)*.31;
    float pane=casement*max(.17,1.-bar*dust);
    float soffit=cover(p.y-.347,.044,aa.y)*(.48+.52*blind);
    float column=cover(abs(p.x)-.439,.035,aa.x);
    float shade=smoothstep(.151,.195,abs(p.x));
    float elev=clamp(tower.y*.052+.09,.0,1.);
    vec3 tint=mix(vec3(.77,.882,1.),vec3(1.,.891,.75),tower.x);
    vec3 shell=outgoingLight*(.84+.33*elev)*(.97+.18*column-.48*soffit-.091*shade)*tint;
    vec3 sky=mix(skyline,highSky,elev);
    vec3 glass=sky*(.066+.15*blind+.047*window)+.26*shell;
    vec3 amber=mix(vec3(1.,.417,.206),vec3(1.,.786,.517),suite);
    vec3 silver=mix(vec3(.493,.736,1.),accent,.22);
    vec3 light=mix(amber,silver,step(.83,window+.14*step(.0,-strip)));
    float curtain=smoothstep(-.38,.38,p.y)*(.3+.34*suite);
    float intensity=.246*activeSuite+(.34+.72*window)*heat;
    float suiteLight=mix(.037+.068*activeSuite,intensity,dust);
    outgoingLight=mix(shell,glass,pane)+light*lit*suiteLight*pane*(.54+.49*blind)*(1.-curtain);
    // Light scattered locally in the air in front of a run of windows.
    outgoingLight+=lit*amber*(.019*activeSuite+.013*heat)*dust;
  }else if(tower.z<-.001){
    outgoingLight+=vColor.rgb*(-tower.z)*(.11+.86*dark);
  }
  #include <opaque_fragment>
`;

function finish(w: World, height: number) {
  const plan = tenancy(w, height);
  const material = w.site.material(new T.MeshLambertMaterial({ vertexColors: true }));
  material.customProgramCacheKey = () => 'waypoint-skyline-1';
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, w.brush, { floors: { value: plan } });
    shader.vertexShader =
      vary + 'attribute vec3 frontage;\n' + shader.vertexShader.replace('#include <begin_vertex>', vertex);
    shader.fragmentShader =
      vary + lamps + shader.fragmentShader.replace('#include <opaque_fragment>', glazing);
  };
  return material;
}

/** Four families of roofs fold into a single street grid. Put the
 * glazing on each wall instead of a separate mesh per lit floor. */
export function highrise(
  w: World,
  towers: Pin[],
  k: number,
  industrial: boolean,
  base: T.Color,
  edge: T.Color,
) {
  const height = (industrial ? 27 : 54) + k * (industrial ? 7 : 11);
  const b = new Builder('indexed'),
    tags: number[] = [];
  const wall = base.clone().lerp(edge, 0.24 + k * 0.13);
  const metal = edge.clone().lerp(base, 0.32);
  const pale = edge.clone().lerp(new T.Color(0xd0c7af), 0.2);
  const mark = (x = 0, z = 0, lit = 0) => {
    while (tags.length < 3 * b.vertexCount) tags.push(x, z, lit);
  };
  const band = (s: number, y: number, d: number, r: number, color: T.ColorRepresentation, light = 0) => {
    b.box(s, d, r, color, [0, y, 0]);
    mark(0, 0, light);
  };
  const tier = (width: number, depth: number, bottom: number, top: number, lights = false) => {
    b.box(width, top - bottom, depth, wall, [0, (bottom + top) * 0.5, 0]);
    mark(width, depth);
    band(width + 0.39, top - 0.55, 0.46, depth + 0.39, metal);
    if (lights) band(width + 0.1, top - 0.914, 0.278, depth + 0.1, 0xffcd8d, 0.5);
    band(width + 0.77, top - 0.152, 0.336, depth + 0.77, pale);
  };
  const antenna = (x: number, y: number, z: number, h: number) => {
    b.cyl(0.117, 0.37, h, metal, [x, y + h * 0.5, z], undefined, 5);
    b.cyl(0.47, 0.61, h * 0.34, pale, [x, y + 0.17 * h, z], undefined, 6);
    mark();
    b.box(0.53, 0.64, 0.53, 0xff6946, [x, y + h, z]);
    mark(0, 0, 1.68);
  };
  if (industrial) {
    tier(29, 23, -8, height * 0.83);
    tier(19, 16, height * 0.83, height, k === 1);
    for (const x of k % 2 ? [-7.5, 6.8] : [5]) {
      const h = height * (0.32 + k * 0.044);
      b.cyl(0.93, 1.3, h, edge, [x, height + 0.5 * h, 0], undefined, 8);
      b.cyl(1, 0.99, 0.77, metal, [x, height + h, 0], undefined, 8);
      mark();
      b.cyl(1.057, 1.059, 0.58, 0xff8659, [x, height + h - 1, 0], undefined, 8);
      mark(0, 0, 0.94);
    }
  } else if (k === 0) {
    // Elevator headhouse, a roof tank on four legs and two vents.
    tier(29, 23, -8, height - 7);
    tier(24, 18, height - 7, height);
    b.box(9, 4, 7, base, [-3, height + 2, 1]);
    for (const x of [3.81, 7.14])
      for (const z of [-4.1, -0.78]) b.box(0.4, 3.14, 0.4, metal, [x, height + 1.57, z]);
    b.cyl(3.12, 3.12, 4.27, metal, [5.47, height + 5.25, -2.44], undefined, 9);
    b.cone(3.38, 1.49, edge, [5.47, height + 8.127, -2.44], undefined, 9);
    for (const x of [-8, -5]) b.box(1.7, 3.51, 1.81, pale, [x, height + 1.75, -5.1]);
    mark();
  } else if (k === 1) {
    tier(29, 21, -8, height - 21);
    tier(22, 17, height - 21, height);
    band(16, height + 1.72, 3.45, 12, base);
    for (const x of [-9.5, 9.5])
      for (const z of [-8.35, 8.35]) b.box(0.8, 24, 0.73, pale, [x, height - 9, z]);
    mark();
    antenna(-4, height + 3.4, 0, 8.4);
  } else if (k === 2) {
    // Stepped limestone crown with an amber lantern and a single mast.
    tier(29, 23, -8, height * 0.39);
    tier(22, 18, height * 0.39, height - 10.27);
    tier(16, 13, height - 10.27, height, true);
    band(11, height + 2.5, 5, 9, edge);
    band(7.4, height + 7.1, 4.2, 5.6, 0xffc578, 0.41);
    band(8.7, height + 9.41, 0.76, 7.24, pale);
    antenna(0, height + 9.7, 0, 13);
  } else {
    tier(28, 22, -8, height * 0.28);
    tier(20, 15, height * 0.28, height - 5.6);
    tier(16, 11, height - 5.6, height);
    band(9, height + 1.77, 3.56, 7, base);
    for (const x of [-7.4, 7.4])
      for (const z of [-5.31, 5.31]) b.box(0.54, 9.48, 0.56, pale, [x, height - 0.9, z]);
    mark();
  }
  const frame = b.geometry();
  frame.setAttribute('frontage', new T.Float32BufferAttribute(tags, 3));
  scatter(w.site, 'Outer blocks ' + k, frame, finish(w, height), towers, {
    far: 660,
    cast: false,
    receive: false,
    mirror: true,
  });
}
