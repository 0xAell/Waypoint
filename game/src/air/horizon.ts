import * as T from 'three';
import { Rng } from '../core/math';
import { waters } from './water';
import { sunbreak } from './sunbreak';
import type { Shoal } from './survey';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z).normalize();
export const daylight = [
  {
    name: 'Apple dawn',
    light: vec(0.431, 0.129, -1),
    horizon: '#ffb471',
    shoulder: '#ca6f79',
    sky: '#342765',
    land: '#503258',
    mist: '#cc8872',
    fog: 0.00437,
    cloud: ['#673656', '#c86368', '#ffb372', '#ffcea0'],
    sun: '#ffac56',
    skyFill: '#ffdcbb',
    bounce: '#da7b80',
    edge: '#83cefc',
    powers: [3.16, 1.36, 2.21],
  },
  {
    name: 'Saltwind',
    light: vec(-0.497, 0.257, -1),
    horizon: '#81e5ea',
    shoulder: '#2894c9',
    sky: '#163587',
    land: '#07455d',
    mist: '#8fc9d7',
    fog: 0.00407,
    cloud: ['#6176a1', '#98bed5', '#ffedd5', '#fff8d0'],
    sun: '#ffe49c',
    skyFill: '#a2e0ed',
    bounce: '#76a5c9',
    edge: '#ffcf87',
    powers: [3.18, 1.79, 1.53],
  },
  {
    name: 'Last post',
    light: vec(0.391, 0.21, -1),
    horizon: '#723e74',
    shoulder: '#20326a',
    sky: '#070e28',
    land: '#110e34',
    mist: '#333165',
    fog: 0.00421,
    cloud: ['#19153c', '#423877', '#8d90d2', '#75cbdc'],
    sun: '#98bbff',
    skyFill: '#9ac6ff',
    bounce: '#af6991',
    edge: '#ffc177',
    powers: [2.34, 1.17, 1.32],
  },
];

// A single periodic light field feeds cirrus, the far ridges and the
// scatter on the water. Trilinear filtering keeps tiny lights still.
function atmosphere() {
  const r = new Rng(841);
  const n = 256,
    data = new Uint8Array(n * n);
  for (let i = 0; i < data.length; i++) data[i] = r.int(0, 255);
  const map = new T.DataTexture(data, n, n, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

const sky = `
uniform vec3 horizonTint,shoulder,zenith,low,sun,air;
uniform float time,night,blue,cover,shower;
uniform sampler2D fields;
varying vec3 dir;
float n(vec2 p){return texture2D(fields,p*.00390625).r;}
float mist(vec2 v){
   vec2 a=v;
   float f=.535*n(a);
   mat2 warp=mat2(1.887,.766,-.766,1.887);
   a=warp*a;f+=.266*n(a);
   a=warp*a;f+=.133*n(a);
   a=warp*a;f+=.066*n(a);
   return f;
}
vec3 curtains(vec3 v){
    // Two curtains with separate folds. The lower hem catches the
    // strongest light and the fine ribs trail upwards into violet.
    float w = v.x + .274*v.z;
    float hem = .211+.087*sin(3.55*w+time*.104)+.031*sin(8.34*w-2.67*v.z);
    float turn = w+.083*sin(7.15*w+time*.184)+v.y*.12;
    float strands = n(vec2(turn*163.+time*.46,v.y*3.82));
    strands = .38*strands+.44*n(vec2(turn*44.+time*.34,v.y*1.17))+.18;
    float h = v.y-hem;
    float glow = smoothstep(-.032,.021,h)*exp(-max(0.,h)*13.);
    vec3 tint = mix(vec3(.017,.468,.366),vec3(.151,.035,.474),smoothstep(.014,.152,h));
    float second = v.y-(hem+.142+.094*sin(w*4.76+time*.091));
    float veil = smoothstep(-.079,.018,second)*exp(-max(0.,second)*9.5);
    return strands*(tint*glow+vec3(.045,.114,.286)*veil);
}
float meteor(vec2 p,vec2 start,vec2 travel,float age){
    if(age<0.||age>1.5)return 0.;
    vec2 d=travel*min(age,1.);
    vec2 to=p-start-d;
    vec2 heading=normalize(travel);
    float along=dot(heading,-to);
    float radius=abs(dot(vec2(-heading.y,heading.x),to));
    float trail=(1.-smoothstep(.001,.208,along))*smoothstep(-.003,.001,along);
    float line=exp(-radius*642.)+.093*exp(-radius*85.);
    float head=exp(-length(to)*207.)*(1.-smoothstep(.7,1.,age));
    return (head*1.81+line*trail)*smoothstep(.0,.171,age)*(1.-smoothstep(.78,1.37,age));
}
void main(){
    vec3 v=normalize(dir);
    float sunDist=length(v-sun),front=max(0.,dot(v,sun));
    vec3 lamp=mix(vec3(1.75,.768,.266),vec3(1.23,.97,.65),blue);
    lamp=mix(lamp,vec3(.233,.551,1.),night);
    vec3 c=mix(horizonTint,shoulder,smoothstep(-.051,.255,v.y));
    c=mix(c,zenith,smoothstep(.084,.628,v.y));
    if(v.y>.003){
       vec2 ray=v.xz/max(.031,v.y);
       vec2 p=ray*vec2(.61,1.562)+vec2(time*.0057,-time*.005);
       float frost=mist(p*1.622+mist(p*.77)*1.23);
       float veil=smoothstep(.56,.775,frost)*smoothstep(.009,.234,v.y);
       c+=veil*(.043+.325*(1.-night))*mix(horizonTint,lamp,.53);
       if(night>.5){
          c+=curtains(v);
          if(shower>.5&&v.z<-.15){
            vec2 screen = v.xy / -v.z;
            float q = meteor(screen,vec2(-.371,.237),vec2(.57,-.226),time-8.52);
            q += meteor(screen,vec2(.48,.254),vec2(-.37,-.174),time-26.367);
            q += meteor(screen,vec2(-.27,.247),vec2(.36,-.143),time-36.799);
            q += meteor(screen,vec2(-.371,.219),vec2(.416,-.171),time-37.113);
            q += meteor(screen,vec2(-.68,.267),vec2(.317,-.125),time-37.48);
            c+=vec3(.667,.879,1.07)*q;
          }
       }
    }
    float halo=pow(front,10.)*.142+pow(front,76.)*.223+pow(front,231.)*.23;
    halo*=1.-.618*cover;
    c+=lamp*halo*mix(1.,.48,night);
    float r=.041+night*.024+blue*.004;
    float disk=(1.-smoothstep(r-.00072,r+.00088,sunDist))*(1.-smoothstep(.19,.91,cover));
    if(disk>0.){
       vec2 uv=(v.xy-sun.xy)/r;
       float maria=smoothstep(.316,.726,mist(uv*3.69+.544*mist(uv*6.93)));
       float relief=.52*maria+.092*mist(uv*21.);
       vec3 silver=vec3(1.27,1.698,2.047)*(1.-relief);
       silver+=vec3(.273,.222,.126)*smoothstep(.603,1.11,length(uv));
       c=mix(c,mix(vec3(3.44,2.48,1.54),silver,night),disk);
    }
    c+=lamp*.179*(1.-smoothstep(0.,.037,abs(sunDist-r)))*(1.-cover);
    // Space the distant ridge layers in azimuth, then fade their bases
    // into the same atmosphere as the water. This avoids vertical bands
    // of colour hanging below the peaks.
    if(v.y<.18){
       vec2 nx=normalize(v.xz)+cameraPosition.xz*.000126;
       for(int i=0;i<3;i++){
         float j=float(i);
         vec2 p=nx*(6.18+j*2.668)+vec2(11.3,1.17*j);
         float h=mist(p)+mist(p*6.18)*.168;
         float y=((h-.512)*.251+.006-j*.038)*(1.-blue*.619);
         float m=1.-smoothstep(y-.0018,y+.0018,v.y);
         vec3 rock=mix(horizonTint,low,.47+.122*j);
         c=mix(c,rock+lamp*.218*halo,m*(.71+.108*j));
       }
    }
    c*=mix(vec3(1.),vec3(.391,.441,.596),cover);
    c=mix(c,vec3(.197,.276,.363),cover*.44);
    // Fade the mountains into the same air as the mesh silhouettes
    // and open water. During the squall this band climbs the cliffs.
    float band=smoothstep(-.048,.083+cover*.039,v.y);
    float horizon=mix(1.,.697,blue)*(1.-.518*cover);
    c=mix(air,c,band*mix(horizon,1.,smoothstep(.019,.226,v.y)));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

// Put stars beyond the high cloud deck and before any vapour in the
// transparent draw order. Their projection stays still as Pip steers.
function constellations() {
  const rng = new Rng(2774), g = new T.BufferGeometry();
  const positions: number[] = [], seeds: number[] = [];
  for (let i = 0; i < 4620; i++) {
    const p = vec(rng.range(-1.98, 1.98), rng.range(0.009, 1.68), -1).multiplyScalar(684);
    positions.push(p.x, p.y, p.z);
    seeds.push(rng.next(), rng.next());
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2));
  const clock = { value: 0 };
  const stars = new T.Points(g, new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      attribute vec2 seed;
      varying vec3 shine;
      void main(){
        vec3 dir = normalize(position);
        vec4 p = modelViewMatrix * vec4(position,1.);
        float hot = pow(seed.x,7.);
        float wink = .91+.09*sin(seed.y*61.+clock*(1.44+seed.y));
        float clear = smoothstep(.027,.135,dir.y);
        float lunar = length(dir-normalize(vec3(.391,.21,-1.)));
        clear *= smoothstep(.068,.154,lunar);
        shine = mix(vec3(.63,.817,1.),vec3(1.,.826,.601),seed.y)*wink*clear*(.44+1.37*hot);
        gl_PointSize = 1.4+3.56*hot;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 shine;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float a=1.-smoothstep(.08,.97,length(p));
        gl_FragColor=vec4(shine,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    blending: T.AdditiveBlending,
  }));
  stars.renderOrder = -14;
  stars.frustumCulled = false;
  return { stars, clock };
}

export function horizon() {
  const u = {
    horizonTint: { value: new T.Color() },
    shoulder: { value: new T.Color() },
    zenith: { value: new T.Color() },
    low: { value: new T.Color() },
    air: { value: new T.Color() },
    sun: { value: vec(0.5, 0.216, -1) },
    fields: { value: atmosphere() },
    night: { value: 0 },
    blue: { value: 0 },
    cover: { value: 0 },
    shower: { value: 1 },
    time: { value: 0 },
  };
  const sphere = new T.Mesh(
    new T.SphereGeometry(710, 32, 24),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: sky,
    }),
  );
  sphere.renderOrder = 18;
  const { stars, clock } = constellations();
  const light = sunbreak(u.fields.value, daylight[1].light);
  const water = waters(u.fields.value, light);
  let storm = 0;
  return {
    sphere,
    stars,
    shafts: light.mesh,
    water: water.sheet,
    choose(i: number, shoals: Shoal[] = [], squall = 0) {
      const p = daylight[i];
      u.horizonTint.value.set(p.horizon);
      u.shoulder.value.set(p.shoulder);
      u.zenith.value.set(p.sky);
      u.low.value.set(p.land);
      u.air.value.set(p.mist);
      storm = i === 1 ? squall : 0;
      water.choose(i, p, shoals, squall);
      stars.visible = i === 2;
      u.sun.value.copy(p.light);
      u.night.value = Number(i === 2);
      u.blue.value = Number(i === 1);
    },
    update(t: number, camera: T.PerspectiveCamera, cover = 0, reduced = false, air = u.air.value) {
      u.cover.value = cover;
      u.air.value.copy(air);
      u.shower.value = Number(!reduced);
      sphere.position.copy(camera.position);
      stars.position.copy(camera.position);
      light.update(t, -camera.position.z, storm);
      water.update(t, camera, cover, air);
      clock.value = u.time.value = t;
    },
  };
}
