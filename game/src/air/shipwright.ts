import * as T from 'three';
import { Rng } from '../core/math';
import { type Landscape, type Point } from '../core/scenery';

const { cos, sin, PI, pow } = Math;
export const navy = '#16354b', port = '#b6302a', gilt = '#d89248', cream = '#ffe7ad', tar = '#242432';
export const sides = [-1, 1], half = PI / 2;

// Native heading is -Z. This deck is art-directed to read from above,
// with a raked stem, a raised stern and an exposed band of copper below
// the paint. There is enough hull below the datum to heel in a swell.
export function hull(p: Landscape, l: number, w: number, deck: number, paint: string, packet = false) {
  const { b } = p;
  const timber = packet ? '#a9724e' : '#c7824b';
  const n = packet ? 48 : 32;
  const outline = (k: number) => {
    const u = k / n, axis = 2 * u - 1;
    const beam = pow(Math.max(0, sin(u * PI)), packet ? 0.291 : 0.636);
    const flare = 0.056 + 0.146 * u * u;
    const x = w * (flare + (1 - flare) * beam);
    const h = deck + (packet ? 0.237 : 0.744) * axis ** 4;
    const z = l * axis;
    return { x, h, z };
  };
  for (const d of sides) {
    const ring: Point[][] = [];
    for (let j = 0; j <= n; j++) {
      const { x, h, z } = outline(j);
      const rib = (k: number, y: number, rake: number): Point => [x * k * d, y, z * rake];
      ring.push([
        rib(0.289, -3.4, 0.846), rib(0.787, -1.671, 0.917), rib(0.928, -0.394, 0.953),
        rib(0.952, 0.191, 0.97), rib(0.961, 0.374, 0.976), rib(0.984, h * 0.741, 0.99),
        rib(1.013, h * 0.777, 0.993), rib(1, h * 0.911, 0.998), rib(1, h, 1),
      ]);
    }
    const stripes = [tar, '#773832', port, cream, paint, gilt, paint, cream];
    for (let j = 0; j < n; j++) {
      const curr = ring[j], next = ring[j + 1];
      for (let k = 0; k < stripes.length; k++) {
        const tint = stripes[k], shade = 0.63 + k * 0.046;
        if (d === 1) b.facet(curr[k], curr[k + 1], next[k + 1], tint, shade, next[k]);
        else b.facet(curr[k], next[k], next[k + 1], tint, shade, curr[k + 1]);
      }
      const a = curr[8], q = next[8];
      b.rail(a, q, 0.149, navy);
      if (j % 2 === 0) {
        const up = (k: number): Point => [ring[k][8][0], ring[k][8][1] + 0.819, ring[k][8][2]];
        b.rail(a, up(j), 0.074, cream);
        b.rail(up(j), up(j + 2), 0.079, gilt);
      }
      if (d > 0) {
        const left: Point = [-a[0], a[1], a[2]], right: Point = [-q[0], q[1], q[2]];
        b.facet(left, right, q, timber, j % 3 === 0 ? 0.718 : 1, a);
      }
    }
    const end = d < 0 ? ring[0] : ring[n];
    for (let k = 0; k < stripes.length; k++) {
      const a = end[k], q = end[k + 1];
      b.facet([-a[0], a[1], a[2]], a, q, stripes[k], 0.697, [-q[0], q[1], q[2]]);
    }
  }
}

export function deckhand(p: Landscape, x: number, y: number, z: number, coat: string, cap: string) {
  const { b } = p;
  for (const d of sides) {
    b.block([x + d * 0.127, y + 0.321, z], [0.149, 0.706, 0.194], navy);
    b.rail([x + d * 0.189, y + 1.082, z], [x + d * 0.305, y + 0.839, z - 0.252], 0.165, coat);
  }
  b.block([x, y + 0.891, z], [0.516, 0.674, 0.357], coat, undefined, 0.67);
  b.clump([x, y + 1.384, z], [0.271, 0.242, 0.271], '#b46e48');
  b.column([x, y + 1.486, z], 0.325, 0.068, cap, undefined, 8);
  b.column([x, y + 1.593, z], 0.227, 0.137, cap, undefined, 8);
}

const vertex = `
varying vec2 at;
varying float range;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  at=position.xz;
  range=-p.z;
  gl_Position=projectionMatrix*p;
}`;

const fragment = `
uniform sampler2D bubbles;
uniform float time, stem, beam, paddle;
varying vec2 at;
varying float range;
void main(){
  float z=at.y+stem;
  float u=clamp(z/(stem*2.),0.,1.);
  float tail=max(0.,z-stem*2.);
  vec2 surf=at*vec2(.113,.067);
  float froth=texture2D(bubbles,surf-vec2(.0,time*.285)).r;
  float curl=texture2D(bubbles,surf*.128-vec2(.0,time*.033)).r;
  float drift=texture2D(bubbles,surf*.062-vec2(.0,time*.022)).r;
  float swing=.372*sin(z*.542-time*2.718)+1.289*curl+1.732*drift;
  float a=abs(at.x+.074*sin(time*4.1));
  float h=pow(max(.0,sin(u*3.141593)),.581);
  float wake=abs(a-h*beam-.239*swing);
  float cut=exp(-wake*2.454)*(1.-smoothstep(.82,1.13,z/(stem*2.)));
  float boundary=smoothstep(-1.13,.939,z)*(1.-smoothstep(.0,3.2,tail/stem));
  float edge=exp(-abs(a-.321*z-.394*swing)*1.231);
  float fans=exp(-abs(a-.263*z-swing*.672-1.152)*.81);
  float rollers=pow(clamp(froth*.715+.463*curl+.256*drift,.0,1.),2.21);
  float swell=.57+.43*sin(a*3.69-z*2.04+time*6.31+5.*curl);
  float wash=cut*(.361+rollers)+(.619*edge+.484*fans)*(.131+1.44*rollers)*swell;
  float after=exp(-abs(at.x-1.49*(drift-.5))*.583/(1.+.018*tail));
  wash+=after*(.159+.697*rollers)*smoothstep(1.57*stem,2.04*stem,z);
  if (paddle>0.) {
    float churn=exp(-abs(a-paddle-1.12*drift)*.776)*smoothstep(-2.,2.5,at.y);
    float thrown=pow(.5+.5*cos(2.1*at.y-time*11.81+curl*4.17),2.117);
    wash+=churn*(.183+rollers*1.41+thrown*.66)*exp(-max(.0,at.y-6.)*.069);
  }
  float occlusion=exp(-max(0.,abs(at.x-1.013)-h*beam)*.46)*smoothstep(-.371,.117,z/stem)*
    (1.-smoothstep(1.923,2.237,z/stem));
  float spray=clamp(wash,.0,1.);
  float alpha=max(spray,occlusion*.74)*boundary*(1.-smoothstep(104.,369.,range));
  vec3 colour=mix(vec3(.008,.054,.062),vec3(.681,.987,1.01),smoothstep(.023,.478,spray));
  gl_FragColor=vec4(colour,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

let texture: T.Texture | undefined;
function bubbles() {
  if (texture) return texture;
  const r = new Rng(79182), n = 128, a = new Uint8Array(n * n);
  for (let j = 0; j < a.length; j++) a[j] = r.int(0, 255);
  texture = new T.DataTexture(a, n, n, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Keep the bow wave in the horizontal water plane when the hull rolls.
// The two pressure ridges widen at different rates in the stern wash.
export function whitewater(stem: number, beam: number, paddle = 0) {
  const g = new T.PlaneGeometry(stem * 3.994, stem * 5.612);
  g.rotateX(-half);
  g.translate(0, 0.064, stem * 1.567);
  const u = {
    time: { value: 0 }, bubbles: { value: bubbles() },
    stem: { value: stem }, beam: { value: beam }, paddle: { value: paddle },
  };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: u, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
  }));
  mesh.renderOrder = -6;
  mesh.name = 'Bow wave and stern wash';
  return { mesh, u };
}

export function windFlag(p: Landscape, origin: Point, d: number, paint: string) {
  const g = new T.PlaneGeometry(1, 1, 12, 1);
  const uv = g.getAttribute('uv'), pos = g.getAttribute('position');
  const flag = new T.Mesh(g, new T.MeshLambertMaterial({ color: paint, side: T.DoubleSide }));
  flag.position.set(...origin);
  p.root.add(flag);
  return (t: number) => {
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), angle = u * 8.74 - t * 6.731;
      const y = 0.268 * u * sin(angle) + (uv.getY(i) - 0.5) * (1.316 - 1.261 * u);
      pos.setXYZ(i, d * u * 2.842, y, 2.638 * u + u * cos(angle) * 0.508);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  };
}
