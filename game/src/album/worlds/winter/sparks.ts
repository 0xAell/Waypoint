import * as T from 'three';
import { Rng, smooth } from '../../../core/math';
import { reflect } from '../../../elsewhere/film';
import type { World } from '../world';

// A small municipal display at the park, beyond the roofs. These are
// positions in metres in the district. Nothing follows the window. In
// particular, the reflections must see the same geometry from below.
const gold = 0xffbc55,
  rose = 0xff7166,
  ice = 0x71e6ec,
  pearl = 0xffda9d;
type Break = [at: number, x: number, y: number, z: number, tint: number, size: number];
const volleys: Break[][] = [
  [
    [10.48, 106, 83, -2870, gold, 1.08],
    [37.82, 134, 86, -2638, pearl, 1.04],
    [76.65, 121, 80, -2642, gold, 0.92],
    [114.38, 99, 81, -2410, rose, 0.87],
    [130.13, -119, 88, -2402, gold, 1.28],
  ],
  [
    [11.64, 91, 92, -2807, rose, 0.94],
    [39.44, 79, 72, -2696, rose, 0.78],
    [78.45, 92, 70, -2570, ice, 0.73],
    [116.235, 145, 90, -2433, gold, 1.13],
    [131.73, 114, 76, -2309, pearl, 1.06],
  ],
  [
    [12.84, 124, 83, -2897, ice, 0.84],
    [38.6, -101, 82, -2878, gold, 1.16],
    [77.48, -97, 89, -2841, rose, 0.92],
    [115.14, 111, 90, -2356, ice, 0.91],
    [130.92, 62, 72, -2232, rose, 1.19],
  ],
];

function stars(seed: number, count: number) {
  // One narrow ribbon per star, an ascending comet and a little pool of
  // illuminated powder. The first two sections round off the moving tip.
  const g = new T.InstancedBufferGeometry();
  const points: number[] = [],
    index: number[] = [];
  const velocity: number[] = [],
    burn: number[] = [];
  for (let i = -2; i <= 14; i++) {
    const t = i < 0 ? i / 2 : (i / 14) ** 1.41;
    const a = points.length / 3;
    points.push(-1, t, 0, 1, t, 0);
    if (i < 14) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const dice = new Rng(9392 + seed * 371);
  for (let i = 0; i < count; i++) {
    // Nearly even surface coverage, broken by some smaller falling embers
    // and a second, irregular inner sphere. Velocities are metres/second.
    const y = 1 - (2 * (i + 0.5)) / count,
      radial = Math.sqrt(1 - y * y);
    const angle = i * 2.39996323 + dice.range(-0.087, 0.087);
    const speed = dice.range(29, 37) * (i % 5 === 2 ? 0.56 : i % 7 === 0 ? 0.84 : 1);
    velocity.push(Math.sin(angle) * radial * speed, y * speed + 1.42, Math.cos(angle) * speed * radial);
    burn.push(dice.range(1.47, 2.85), dice.range(0.49, 1.06), dice.next(), dice.next());
  }
  velocity.push(0, 0, 0, 0, 0, 0);
  burn.push(-1, 1, 0.3, 0.25, -2, 1, 0, 0);
  g.setAttribute('velocity', new T.InstancedBufferAttribute(new Float32Array(velocity), 3));
  g.setAttribute('burn', new T.InstancedBufferAttribute(new Float32Array(burn), 4));
  g.instanceCount = count + 2;
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -17, 0), 60);
  return g;
}

const vertexShader = /*glsl*/ `
 attribute vec3 velocity;
 attribute vec4 burn;
 uniform vec3 shade;
 uniform float age,scale,visibility;
 varying vec2 local;
 varying vec4 glow;
 varying float powder;

 // Exact solution for linear air resistance plus gravity, evaluated at
 // different times along a strand. No stored particles or seek history.
 vec3 flight(float t){
   if(burn.x<0.)return vec3(2.1*t,t*(23.-4.9*t),-t);
   float drag=1.31+.29*burn.w;
   float ease=(1.-exp(-drag*t))/drag;
   vec3 p=velocity*scale*ease;
   p.y-=9.81*(t-ease)/drag;
   p.x+=.92*t*t;
   return p;
 }
 void main(){
   float side=position.x;
   float f=position.y;
   bool fuse=burn.x<-.5;
   float duration=max(.15,burn.x);
   float lengthOfTrail=fuse?.26:mix(.35,.94,burn.z);
   float t=age-max(f,0.)*lengthOfTrail;
   float b=fuse?min(.0,t):max(0.,t);
   vec3 centre=flight(b);
   vec4 p=modelViewMatrix*vec4(centre,1.);
   vec3 v=mat3(modelViewMatrix)*(flight(b+.01)-centre);
   vec2 slope=v.xy-v.z*p.xy/min(-1.,p.z);
   vec2 dir=normalize(slope+vec2(.000001));
   vec2 perp=vec2(-dir.y,dir.x);
   float d=max(-p.z,1.);
   float width=(fuse?.256:.18*burn.y)*scale+.00081*d;
   float tip=1.-smoothstep(0.,.053,f);
   p.xy+=width*(perp*side*(1.+.49*tip)-dir*min(0.,f)*1.5);
   local=vec2(side,f);
   float fall=1.-smoothstep(.19,1.,f);
   float ignite=smoothstep(.0,.098,age);
   float cool=1.-smoothstep(.47*duration,duration,max(0.,age-.21*f));
   float glint=.84+.16*sin(burn.w*12.+age*(5.+burn.z*4.));
   float fire=ignite*cool*fall*burn.y*glint;
   vec3 metal=mix(shade,vec3(1.,.77,.42),.11+.65*pow(burn.w,4.));
   float tail=.42+.48*burn.z;
   if(fuse){
     fire=smoothstep(-1.24,-.83,age)*(1.-smoothstep(-.025,.07,age))*fall;
     metal=vec3(1.,.57,.16);
   }
   glow=vec4(mix(metal,vec3(1.,.84,.53),tip*.43),visibility*fire*(tail+tip*2.13));
   powder=0.;
   if(burn.x< -1.5){
     local.y=f*2.-1.;
     float a=max(.0,age);
     float fog=smoothstep(.0,.19,a)*exp(-a*1.89);
     p=modelViewMatrix*vec4(a*1.45,a*.81,0.,1.);
     p.xy+=local*scale*(14.+a*15.);
     glow=vec4(mix(shade,vec3(1.,.67,.36),.44),fog*visibility*.65);
     powder=1.;
   }
   gl_Position=projectionMatrix*p;
 }
`;
const fragmentShader = /*glsl*/ `
 varying vec2 local;
 varying vec4 glow;
 varying float powder;
 void main(){
   float r2=dot(local,local);
   float edge=local.x*local.x+pow(max(.0,-local.y),2.);
   float energy=exp(-15.*edge)+.123*exp(-3.8*edge);
   if(powder>.5)energy=exp(-6.*r2)+.82*exp(-44.*r2);
   gl_FragColor=vec4(glow.rgb,energy*glow.a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

// Test the wavefront against both listener positions. Using today's
// distance twice can miss a hit on a frame when the coach is moving.
export function heard(now: number, then: number, x: number, z: number, yaw: number, wasX = x, wasZ = z) {
  if (now <= then || now - then > 0.18) return;
  for (const times of volleys)
    for (const [at, e, h, n, , size] of times) {
      const age = now - at;
      if (age < 0 || age > 1.5) continue;
      const dx = e - x,
        dz = n - z,
        alt = h - 31;
      const range = Math.hypot(dx, alt, dz);
      if (range >= 391 || age * 336 < range || (then - at) * 336 >= Math.hypot(e - wasX, alt, n - wasZ))
        continue;
      const pan = (0.79 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / range;
      const amount = Math.min(1, (size * 139) / (range + 24)) * (1 - smooth(173, 391, range));
      return { pan, amount };
    }
}

export function winterSky(w: World) {
  if (w.outing) {
    w.outing.display = volleys.flat().map(([at, x, y, z]) => ({ at, x, y, z })).sort((a, b) => a.at - b.at);
    let prior = -1,
      wasX = 0,
      wasZ = 0;
    w.outing.celebration = (x, z, yaw) => {
      const at = w.seconds;
      const roll = w.reduced ? undefined : heard(at, prior, x, z, yaw, wasX, wasZ);
      prior = at;
      wasX = x;
      wasZ = z;
      return roll;
    };
  }
  for (const [i, times] of volleys.entries()) {
    const u = {
      shade: { value: new T.Color() },
      age: { value: 0 },
      scale: { value: 1 },
      visibility: { value: 0 },
    };
    const material = w.site.material(
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    const spray = reflect(new T.Mesh(stars(i, [162, 109, 124][i]), material));
    spray.name = 'Midwinter · ' + (i + 1);
    spray.visible = false;
    w.site.root.add(spray);
    w.site.move.push(() => {
      spray.visible = false;
      if (w.reduced) return;
      for (const [at, x, y, z, tint, size] of times) {
        const age = w.seconds - at;
        if (age < -1.24 || age > 3.08) continue;
        const range = Math.hypot(w.site.focus.x - x, w.site.focus.z - z);
        const haze = 1 - smooth(175, 391, range);
        if (haze === 0) return;
        spray.position.set(x, y, z);
        u.age.value = age;
        u.scale.value = size;
        u.shade.value.setHex(tint);
        u.visibility.value = haze;
        spray.visible = true;
        return;
      }
    });
  }
}
