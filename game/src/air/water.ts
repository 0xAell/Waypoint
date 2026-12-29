import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import type { daylight } from './horizon';
import type { Sunbreak } from './sunbreak';

import { riverEdge, seaLevel, fruitLine, upperLanding, mooring, type Shoal } from './survey';

type Weather = (typeof daylight)[number];

const levels = [
  ['#253553', '#577f8d', '#c19077'],
  ['#083956', '#0b8298', '#67e6c3'],
  ['#0a1034', '#18274f', '#267687'],
];

// Store two derivatives and height of a band-limited wave field. Integer
// frequencies give a seamless tile. Cross two sizes of it at sea and let
// the smaller ripples slip across the long swell.
function surface() {
  const n = 192;
  const data = new Uint8Array(n * n * 4);
  const seed = new Rng(7345);
  const waves = Array.from({ length: 23 }, (_, i) => {
    const a = seed.range(-1.18, 1.18);
    const k = 3 + i * 0.86;
    const x = Math.round(Math.sin(a) * k);
    const z = Math.round(Math.cos(a) * k);
    // The 23 waves are all periodic in n. Precompute one cycle for
    // each instead of evaluating sin and cos 848,000 times at takeoff.
    const phase = seed.next() * 2 * Math.PI, gain = 0.39 / Math.hypot(x, z);
    const level = new Float64Array(n), slope = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      const a = phase + j * (2 * Math.PI / n);
      level[j] = gain * Math.sin(a);
      slope[j] = gain * Math.cos(a);
    }
    return { x: x < 0 ? x + n : x, dx: x, z, level, slope };
  });
  const byte = (v: number) => Math.min(255, Math.max(0, 128 + Math.round(v * 43)));
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let h = 0, dx = 0, dz = 0;
      for (const wave of waves) {
        const a = (i * wave.x + j * wave.z) % n;
        dx += wave.dx * wave.slope[a];
        dz += wave.z * wave.slope[a];
        h += wave.level[a];
      }
      const at = 4 * (j * n + i);
      data[at] = byte(dx);
      data[at + 1] = byte(dz);
      data[at + 2] = byte(h * 6.4);
      data[at + 3] = 255;
    }
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// The red channel measures proximity to the rocks. The green holds soft
// projected shadows of the same headlands. Blue marks the breaking surf.
// Save alpha for close contact, where a pier or a hull shelters a patch
// of water. The chart is only repainted when the route changes.
function soundings() {
  const w = 768, h = 1536;
  const map = canvasTexture(w, h, () => {}, false);
  map.flipY = false;
  map.anisotropy = 2;
  const c = (map.image as HTMLCanvasElement).getContext('2d')!;
  const paint = (x: number, z: number, u: number, v: number, yaw: number, shade: boolean) => {
    c.save();
    c.translate(x + w / 2, 144 - z);
    c.rotate(yaw);
    c.scale(u, v);
    const halo = c.createRadialGradient(0, 0, 0.16, 0, 0, 1);
    const ink = shade ? '#00ff00' : '#ff0000';
    halo.addColorStop(0, ink);
    halo.addColorStop(shade ? 0.45 : 0.25, ink + 'b7');
    halo.addColorStop(0.78, ink + '25');
    halo.addColorStop(1, ink + '00');
    c.fillStyle = halo;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  // A soft distance contour follows the *same polygon* as the contact
  // ring of each sea stack. This carries thin bands of foam past the
  // beaches, including the narrow inlets between adjacent towers.
  const beach = () => {
    c.lineJoin = 'round';
    for (const [thickness, ink] of [
      [40, '#230000'], [24, '#2e0000'], [14, '#39002c'], [8, '#39003e'], [4, '#260053'], [2, '#19003b'],
    ] as const) {
      c.lineWidth = thickness;
      c.strokeStyle = ink;
      c.stroke();
    }
  };
  return {
    map,
    choose(zone: number, shoals: Shoal[], light: T.Vector3) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#000000';
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) {
        c.beginPath();
        for (let s = -160; s <= 1424; s += 8) c.lineTo(w / 2 + side * riverEdge(zone, s, side), 144 + s);
        beach();
        // The heavy piers under the two upper platforms continue into
        // the river and carry a narrow tide mark around each footing.
        const x = side * upperLanding.column;
        paint(x, 6.193, 11.27, 21.49, 0, true);
        for (const z of upperLanding.footings) {
          paint(x, z, 7.28, 4.457, 0, false);
          c.beginPath();
          c.rect(w / 2 + x - 3.018, 144 - z - 1.935, 6.036, 3.87);
          c.lineWidth = 2.006;
          c.strokeStyle = '#0000ba';
          c.stroke();
        }
      }
      if (zone === 0) {
        paint(0, -fruitLine.crossing + 9, 123, 16.4, 0, true);
        for (const dx of [-39, -13, 13, 39]) {
          paint(dx, -fruitLine.crossing, 5.53, 9.14, 0, false);
          paint(dx, -fruitLine.crossing, 4.31, 6.19, 0, true);
          c.beginPath();
          c.rect(w / 2 + dx - 2.22, 144 + fruitLine.crossing - 3.24, 4.44, 6.48);
          c.strokeStyle = '#0000aa';
          c.lineWidth = 2.71;
          c.stroke();
        }
      }
      for (const { x, z, w: width, d, yaw, height, rim, outfall, landing } of shoals) {
        if (rim) {
          c.beginPath();
          for (const [px, pz] of rim) c.lineTo(w / 2 + px, 144 - pz);
          c.closePath();
          beach();
        }
        if (outfall) {
          c.beginPath();
          c.arc(w / 2 + outfall[0], 144 - outfall[1], zone === 1 ? 2.78 : 1.628, 0, Math.PI * 2);
          c.strokeStyle = '#0000cf';
          c.lineWidth = 2.433;
          c.stroke();
        }
        if (landing) {
          paint(landing.x, landing.z, 6.883, 4.614, landing.yaw, true);
          const u = landing.x + Math.sin(landing.yaw) * mooring.berth;
          const v = landing.z + Math.cos(landing.yaw) * mooring.berth;
          paint(u, v, 3.16, 1.347, landing.yaw, true);
          c.beginPath();
          c.ellipse(w / 2 + u, 144 - v, 2.722, 1.081, landing.yaw, 0, Math.PI * 2);
          c.strokeStyle = '#00009b';
          c.lineWidth = 0.686;
          c.stroke();
          for (const [u, v] of landing.posts) {
            c.beginPath();
            c.arc(w / 2 + u, 144 - v, 0.473, 0, Math.PI * 2);
            c.strokeStyle = '#0000cd';
            c.lineWidth = 0.838;
            c.stroke();
          }
        }
        paint(x, z, 9 + width * 2.77, 8 + d * 2.87, yaw, false);
        const fall = Math.min(58, height * 0.79);
        const a = Math.atan2(light.z, -light.x);
        paint(x - fall * light.x * 0.52, z - fall * light.z * 0.52, width * 1.7 + fall, d * 1.97, a, true);
      }
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = 0.931;
      for (const side of [-1, 1]) {
        for (const z of upperLanding.footings)
          paint(side * upperLanding.column, z, 6.13, 4.29, 0, true);
      }
      if (zone === 0)
        for (const x of [-39, -13, 13, 39]) paint(x, -fruitLine.crossing, 4.453, 5.109, 0, true);
      for (const { landing } of shoals) {
        if (!landing) continue;
        const { x, z, yaw, posts } = landing;
        paint(x, z, 5.18, 3.22, yaw, true);
        paint(x + Math.sin(yaw) * mooring.berth, z + Math.cos(yaw) * mooring.berth, 4.273, 1.898, yaw, true);
        for (const [u, v] of posts) paint(u, v, 1.781, 1.781, 0, true);
      }
      c.restore();
      map.needsUpdate = true;
    },
  };
}

const vertex = `
varying vec3 place;
void main(){
  vec4 world = modelMatrix * vec4(position,1.);
  place = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;
const fragment = `
uniform vec3 sun, deep, shelf, coast, air, sky;
uniform float time, ocean, midnight, cover, squall;
uniform vec4 pools[4];
uniform float shine;
uniform sampler2D swells, fields, chart;
varying vec3 place;
void main(){
  vec3 eye = cameraPosition - place;
  float d = length(eye);
  vec3 v = eye / d;
  vec2 p = place.xz;
  vec2 placeUV = (vec2(p.x,-p.y)+vec2(384.,144.))/vec2(768.,1536.);
  vec4 sound = texture2D(chart,placeUV);
  float b = texture2D(fields, p*.0004+vec2(time*.00016,0.)).r;
  float cloud = texture2D(fields,(p+vec2(-time*1.48,time*.79))*.000083).r;
  // Clouds, sea state and visible rain all follow the same bank.
  // Keep the water beyond the squall bright as the rider breaks out.
  float wet = ocean*(1.-smoothstep(58.,194.,abs(p.y+squall+41.*(cloud-.5))));
  float rain = mix(wet,cover,.264);
  float shallows = smoothstep(.14,.99,sound.r*.91+.19*b);
  float shadow = (1.-sound.g*.57)*(.73+.27*smoothstep(.28,.63,cloud));

  mat2 turn = mat2(.893,-.45,.45,.893);
  vec3 longWave = texture2D(swells,p*.0148 + vec2(.0037,.036)*time).rgb-.5;
  vec3 shortWave = texture2D(swells,turn*p*.0582+vec2(.036,-.057)*time).rgb-.5;
  vec2 slope = (longWave.xy + shortWave.xy*.633)*(.276+.36*ocean+.191*wet);
  vec3 n = normalize(vec3(slope.x,1.,slope.y));
  float choppy = longWave.z + .41*shortWave.z;
  vec3 water = mix(deep,shelf,.16+.41*b+.157*choppy);
  water = mix(water,coast,shallows*(.52+.27*ocean));
  vec3 reflectSky = reflect(-v,n);
  float glancing = 1.-clamp(dot(v,n),0.,1.);
  float fresnel = .092 + glancing*glancing*.52;
  vec3 skyLight = mix(air,sky,smoothstep(.031,.82,reflectSky.y));
  vec2 reach = reflectSky.xz*(37.+42.*glancing)*vec2(.0013021,-.000651);
  float cliffs = texture2D(chart,placeUV+reach).r;
  vec3 rock = mix(vec3(.084,.053,.065),vec3(.063,.172,.183),ocean);
  rock = mix(rock,vec3(.017,.015,.071),midnight);
  skyLight = mix(skyLight,rock,cliffs*.73);
  water = mix(water,skyLight,fresnel);
  water *= .86 + .19*shadow + .37*choppy;
  water *= .61 + .39*shadow;

  vec3 h = normalize(v+sun);
  float facing = max(0.,dot(n,h));
  float sparkle = .377*pow(facing,147.) + 2.37*pow(facing,856.);
  vec3 lamp = mix(vec3(1.14,.61,.334),vec3(.843,.872,.706),ocean);
  lamp = mix(lamp,vec3(.38,.68,1.21),midnight);
  water += lamp * sparkle * shadow * (1.-.42*midnight-.894*rain);
  float caps = smoothstep(.29-.061*wet,.535-.021*wet,choppy)*(.1+ocean*.444);
  water += (.041+.267*ocean)*vec3(.86,.94,1.)*caps;
  float line = sound.b + .095*sin(19.*sound.b + time*2.4 + b*4.) + choppy*.44;
  float rollers = smoothstep(.13,.92,line)*(.58+.42*b);
  water = mix(water,vec3(.793,.966,.948)*shadow,rollers*(.16+.76*ocean-.097*midnight));

  // Ripple the reflected curtains of light along the midnight river.
  if(midnight>.5) {
    float band = .24+.079*sin(reflectSky.x*4.1+reflectSky.z+time*.101);
    float ripple = exp(-8.*abs(reflectSky.y-band));
    water += vec3(.009,.116,.156)*ripple*(.33+.72*b)*max(0.,-reflectSky.z);
  }
  float distanceFog = 1.-exp(-d*d*(.0000091+.0000063*cover));
  water*=mix(vec3(1.),vec3(.47,.503,.682),rain);
  if(shine>.001) {
    float glow = 0.;
    for(int i=0; i<4; i++) {
      vec2 r = (p-pools[i].xy)/pools[i].z;
      glow += pools[i].w*(1.-smoothstep(.16,1.,dot(r,r)));
    }
    water += vec3(.823,.796,.481)*(.237+.71*b+.673*caps+sparkle)*shine*glow;
  }
  water = mix(rock*.271,water,sound.a);
  vec3 colour = mix(water,air,distanceFog);
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function waters(fields: T.Texture, light: Sunbreak) {
  const chart = soundings();
  const u = {
    sun: { value: new T.Vector3() },
    deep: { value: new T.Color() },
    shelf: { value: new T.Color() },
    coast: { value: new T.Color() },
    air: { value: new T.Color() },
    sky: { value: new T.Color() },
    time: { value: 0 },
    ocean: { value: 0 },
    cover: { value: 0 },
    squall: { value: 0 },
    pools: light.pools,
    shine: light.shine,
    midnight: { value: 0 },
    fields: { value: fields },
    swells: { value: surface() },
    chart: { value: chart.map },
  };
  const sheet = new T.Mesh(new T.PlaneGeometry(1540, 1540), new T.ShaderMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: fragment,
  }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.renderOrder = 16;
  sheet.name = 'Flood plain';
  return {
    sheet,
    choose(zone: number, light: Weather, shoals: Shoal[], squall = 0) {
      const [deep, shelf, coast] = levels[zone];
      u.sun.value.copy(light.light);
      u.deep.value.set(deep);
      u.shelf.value.set(shelf);
      u.coast.value.set(coast);
      u.air.value.set(light.mist);
      u.sky.value.set(light.shoulder);
      u.ocean.value = Number(zone === 1);
      u.squall.value = squall;
      u.midnight.value = Number(zone === 2);
      chart.choose(zone, shoals, light.light);
    },
    update(t: number, camera: T.PerspectiveCamera, cover: number, air = u.air.value) {
      u.air.value.copy(air);
      u.cover.value = cover;
      sheet.position.set(camera.position.x, seaLevel, camera.position.z);
      u.time.value = t;
    },
  };
}
