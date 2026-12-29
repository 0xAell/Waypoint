import * as T from 'three';
import { Rng } from '../core/math';
import { daylight } from './horizon';
import { shower } from './weather';

const vertex = `
uniform float seconds, squall;
uniform vec3 sun;
varying float depth;
varying vec3 direction;
varying vec2 atlas;
varying vec4 falloff;

void main(){
    vec4 p=instanceMatrix*vec4(0.,0.,0.,1.);
    float k=instanceColor.z;
    p.x+=sin(seconds*.055+k*78.)*4.1;
    float s=instanceColor.y;
    p.y+=sin(seconds*.103+k*44.)*1.37;
    // Lock the base of each cloud to its actual altitude during a bank.
    // The depth offset within a stack gives a little parallax between
    // its high crest and the scraps of vapour trailing behind it.
    vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
    float w=instanceMatrix[0].x,h=instanceMatrix[1].y;
    float x=position.x*w;
    p.xyz+=right*x;
    p.y+=position.y*h+x*(s-.5)*.059;
    vec4 eye=modelViewMatrix*p;
    depth=-eye.z;
    direction=eye.xyz*mat3(viewMatrix);
    float i=instanceColor.x;
    vec2 base=vec2(mod(i,3.),floor(i/3.));
    float u=sun.x<0.?1.-uv.x:uv.x;
    atlas=(base+vec2(u,uv.y)*.992+.004)/3.;
    float wet=squall>0.?1.-smoothstep(77.,228.,abs(p.z+squall)):0.;
    falloff=vec4(.86+.21*k,s,instanceMatrix[2].z*smoothstep(-57.,-44.,p.y),wet);
    gl_Position=projectionMatrix*eye;
}
`;
const fragment = `
uniform vec3 low,high,rays,rim,air,sun;
uniform sampler2D bank;
uniform float night,cover;
varying float depth;
varying vec3 direction;
varying vec2 atlas;
varying vec4 falloff;
void main(){
    vec4 mass=texture2D(bank,atlas);
    float a=mass.a*falloff.z*(1.-smoothstep(319.,551.,depth))*smoothstep(9.,53.,depth);
    if(a<.004)discard;
    float front=max(0.,dot(normalize(direction),sun));
    float shine=pow(front,7.);
    float hot=pow(front,72.);
    float fog=smoothstep(73.,543.-cover*96.,length(direction));
    vec3 fill=mix(low,high,smoothstep(.278,.888,mass.r));
    vec3 c=fill*falloff.x+rays*(.826+.081*falloff.y)*mass.g;
    c+=rim*mass.b*(.057+.441*shine+.74*hot);
    c+=rim*hot*(.279+.342*(1.-a));
    float rain=max(falloff.w*.937,.382*cover);
    c=mix(c,c*vec3(.279,.356,.493),rain);
    c=mix(c,air,fog*(.836+.164*cover));
    gl_FragColor=vec4(c,a*(.934+.066*night));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

/** Loose fields of lit vapour with the centre lane kept clear. All the
 * material channels are computed from density in scripts/weather.mjs.
 * Rendering costs one transparent draw even during the landing turn. */
export function condensate() {
  const image = document.querySelector<HTMLImageElement>('[data-clouds]')!;
  const map = new T.Texture(image);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  const u = {
    seconds: { value: 0 },
    low: { value: new T.Color() },
    high: { value: new T.Color() },
    rays: { value: new T.Color() },
    rim: { value: new T.Color() },
    air: { value: new T.Color() },
    sun: { value: new T.Vector3() },
    night: { value: 0 },
    cover: { value: 0 },
    squall: { value: 0 },
    bank: { value: map },
  };
  const material = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: fragment,
    depthWrite: false,
    transparent: true,
  });
  const sheet = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, 183);
  const weather = (course: number, visit: number, centre: number) => {
    const field = new Rng(48213 + 43201 * course + 14333 * visit);
    const sea = course === 1, alpine = course === 2;
    const positions: number[][] = [];
    // Early mist follows the river. Leave stretches where the orchards
    // or the racing boats are clear all the way down to the water.
    const phase = field.range(0, Math.PI * 2);
    for (let j = 0; j < 27; j++) {
      const z = 76 - j * 62;
      const rolling = Math.sin(phase + j * 0.836);
      if (rolling > (sea ? 0.25 : -0.72) && j < 21) {
        const x = sea ? field.range(-88, 88) : Math.cos(phase + j * 0.53) * 11;
        for (let k = 0; k < (sea ? 2 : 3); k++) {
          const w = sea ? field.range(60, 119) : field.range(38, 83);
          const h = field.range(9, 21) * (k === 0 ? 1.29 : 0.68);
          const y = field.range(-44, -36) + rolling * 4.31;
          positions.push([x + (k - 1) * 12, y, z + field.range(-28, 24), w, h,
            field.range(0.25, 0.61) * (alpine ? 0.77 : 1)]);
        }
      }
      for (const side of [-1, 1]) {
        if (field.chance(0.12)) continue;
        const w = field.range(79, 184);
        const h = w * (sea ? field.range(0.41, 0.77) :
          alpine ? field.range(0.218, 0.44) : field.range(0.31, 0.54));
        const x = side * (field.range(38, 126) + w * 0.5);
        // Let the near edge of the bank brush the sails and rooftops.
        // The lower scraps over the sea pass below the villages.
        const y = h * 0.5 + (sea ? field.range(-4, 13) : field.range(-8, 41));
        positions.push([x, y, z + field.range(-21, 32), w, h, 1]);
        positions.push([x + 0.21 * side * w, y - 0.06 * h, z - 33, w * 1.249, h * 0.641, 0.84]);
      }
    }
    if (sea) {
      for (let j = 0; j < 11; j++) {
        const w = field.range(173, 278), h = field.range(72, 107);
        const x = j % 3 === 1 ? 0.112 * w : j % 2 ? -0.381 * w : 0.413 * w;
        positions.push([x, 0.5 * h + field.range(23, 39), -centre + (j - 5) * 26, w, h, 1]);
      }
    }
    positions.sort((a, b) => a[2] - b[2]);
    sheet.count = positions.length;
    const place = new T.Matrix4();
    for (const [k, [x, y, z, w, h, a]] of positions.entries()) {
      sheet.setMatrixAt(k, place.makeScale(w, h, a).setPosition(x, y, z));
      sheet.setColorAt(k, new T.Color(field.int(0, 8), field.next(), field.next()));
    }
    sheet.instanceMatrix.needsUpdate = true;
    sheet.instanceColor!.needsUpdate = true;
  };
  sheet.renderOrder = -8;
  sheet.frustumCulled = false;
  sheet.visible = false;
  const set = () => {
    if (image.naturalWidth > 0) {
      map.needsUpdate = true;
      sheet.visible = true;
    }
  };
  if (image.complete) set();
  else image.addEventListener('load', set, { once: true });
  return {
    sheet,
    choose(i: number, visit = 0, squall = shower(visit)) {
      u.squall.value = i === 1 ? squall : 0;
      weather(i, visit, squall);
      const p = daylight[i],
        v = p.cloud;
      u.low.value.set(v[0]);
      u.high.value.set(v[1]);
      u.rays.value.set(v[2]);
      u.rim.value.set(v[3]);
      u.air.value.set(p.mist);
      u.sun.value.copy(p.light);
      u.night.value = Number(i === 2);
    },
    update(t: number, cover = 0, air = u.air.value) {
      u.air.value.copy(air);
      u.cover.value = cover;
      u.seconds.value = t;
    },
  };
}
