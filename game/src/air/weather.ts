import * as T from 'three';
import { Rng, smooth } from '../core/math';
import { crosswind, distance, type Flight } from './courier';
import { seaLevel } from './survey';

// The shower blows down the bay between flights. Its shadow, the
// curtains in the distance and the drops at the saddle move together.
export const shower = (visit: number) => 424 + 81 * Math.sin(3.934 * visit);

const weatherVertex = `
uniform float clock, wind, speed, coat, front, offset;
uniform vec3 centre;
attribute vec4 grain;
varying vec2 uv0;
varying vec3 paint;
varying float alpha;
void main() {
  float k = grain.w;
  float pulse = clock*(.841+k) + k*32.;
  float course = coat;
  float rain = 1.-step(.4,abs(course-1.));
  float snow = step(1.5,course);
  float leaf = 1.-rain-snow;
  vec3 p = grain.xyz;
  float fall = 1.1 + 1.3*k + rain*(11.4+k*5.4);
  p.y = mod(p.y - clock*fall, 56.) - 25.;
  p.z = mod(p.z - centre.z + offset, 112.) - 87. + centre.z;
  p.x = mod(p.x + rain*clock*3.6, 86.) - 43.;
  p.x += sin(pulse)*(.92-.85*rain)+wind*.18;
  p.z += (1.-rain)*cos(pulse*.82)*.784;

  // Draw the slip around the flanks, then release it in two rolls
  // downstream from the fins. Keep the bridle and the pilot readable.
  float tail = p.z-centre.z;
  vec2 off = p.xy-centre.xy;
  float r = length(off);
  float curl = smoothstep(-4.6,4.2,tail)*(1.-smoothstep(7.,16.,tail));
  curl *= 1.-smoothstep(4.,10.,r);
  p.x += sign(off.x)*curl*(1.05+.33*sin(pulse*3.));
  p.y += curl*.93*cos(pulse*.7+tail*.66);
  vec4 eye = modelViewMatrix*vec4(p,1.);
  float depth = -eye.z;
  alpha = smoothstep(1.71,5.66,depth)*(1.-smoothstep(53.,77.,depth));
  alpha *= 1.-smoothstep(37.,42.,abs(p.x));
  alpha *= smoothstep(.92,2.63,r)*smoothstep(-25.,-19.,p.y)*(1.-smoothstep(25.,31.,p.y));
  uv0 = uv*2.-1.;

  if (rain>.5) {
    vec3 d = mat3(viewMatrix)*vec3(3.61+.34*wind, -fall, .63*speed);
    vec2 s = d.xy*eye.z-d.z*eye.xy;
    vec2 crossSection = normalize(vec2(s.y,-s.x)+vec2(.00001,.0));
    eye.xyz += d * position.y * (.017 + .018*k);
    eye.xy += crossSection*position.x*(.013+depth*.0021);
    alpha *= (.126+.31*k)*front;
    paint = vec3(.64,.863,1.18);
  } else {
    float swing = sin(pulse*3.)*.5+.5;
    float angle = pulse*2.14 + tail*.031;
    mat2 turn = mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    vec2 wing = vec2(.424+.576*swing,1.);
    float span = (.063+.189*k)*(1.-.471*snow);
    eye.xy += turn*(wing*position.xy)*span;
    alpha *= (.55+.37*k)*front;
    if (snow>.5) paint = vec3(.764,1.09,1.46)*(1.+.49*swing);
    else {
      paint = mix(vec3(1.67,.314,.159),vec3(1.87,1.23,.715),k);
      paint = mix(paint,vec3(1.94,.637,.564),.32+.298*sin(17.*k));
      paint *= .56+.64*swing;
    }
  }
  gl_Position = projectionMatrix*eye;
}`;

const weatherFragment = `
uniform float coat;
varying vec2 uv0;
varying vec3 paint;
varying float alpha;
void main(){
  vec2 p=uv0;
  float r=length(p);
  float mask;
  vec3 tint=paint;
  if (coat<.5) {
    float top=.113*exp(-abs(p.x)*9.)*smoothstep(.2,.8,p.y);
    mask=1.-smoothstep(.718,.965,r+.18*p.x*p.x-.096*p.y+top);
    tint*=.74+.23*smoothstep(-.08,.61,abs(p.x))+.16*p.y;
  } else if(coat<1.5) {
    mask=1.-smoothstep(.07,.98,r);
  } else {
    mask=.78*exp(-r*r*4.)+.22*exp(-r*r*2.);
  }
  gl_FragColor=vec4(tint,mask*alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function weatherGrains() {
  const g = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setIndex(quad.index);
  const seed = new Rng(44156), n = 2647;
  const grains = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  for (let i = 0; i < n; i++)
    grains.setXYZW(i, seed.range(0, 86), seed.range(0, 56), seed.range(0, 112), seed.next());
  g.setAttribute('grain', grains);
  const u = {
    clock: { value: 0 }, speed: { value: 0 }, wind: { value: 0 }, coat: { value: 0 },
    front: { value: 0 }, offset: { value: 0 }, centre: { value: new T.Vector3() },
  };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    vertexShader: weatherVertex, fragmentShader: weatherFragment, uniforms: u,
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  }));
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.name = 'Petals, rain and snow';
  return { u, mesh, g };
}

function curtains() {
  const noise = new Uint8Array(256 * 256);
  const r = new Rng(71644);
  for (let i = 0; i < noise.length; i++) noise[i] = r.int(0, 255);
  const texture = new T.DataTexture(noise, 256, 256, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const u = { courseTime: { value: 0 }, field: { value: texture }, tide: { value: seaLevel } };
  const rain = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: u,
    vertexShader: `
      varying vec2 trail;
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        p.x-=position.y*19.2;
        world=p.xyz;
        trail=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D field;
      uniform float courseTime, tide;
      varying vec2 trail;
      varying vec3 world;
      void main(){
        float u=trail.x, v=trail.y;
        float d=length(world-cameraPosition);
        float mask=smoothstep(.02,.229,u)*(1.-smoothstep(.691,.978,u));
        mask*=smoothstep(.02,.193,v)*(1.-smoothstep(.741,.997,v));
        float drift=courseTime*.009+world.z*.006;
        vec2 p=vec2(u-drift,v+courseTime*.113);
        // Gusts break up the advancing wall and shred its lower edge
        // as it meets the surface, leaving spray over the rough water.
        float bank=texture2D(field,p*vec2(.019,.007)).r;
        p.x+=.017*bank;
        float streak=texture2D(field,p*vec2(.118,.008)).r;
        streak+=texture2D(field,p*vec2(1.11,.024)).r*.36;
        float h=world.y-tide;
        mask*=smoothstep(0.,19.+9.*bank,h)*(.313+.786*bank);
        mask*=smoothstep(19.,91.,d)*(1.-smoothstep(286.,462.,d));
        vec3 colour=mix(vec3(.428,.614,.736),vec3(.138,.209,.311),v);
        gl_FragColor=vec4(colour,mask*(.071+streak*.413));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), 8);
  const matrix = new T.Matrix4();
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const w = r.range(88, 177);
    rain.setMatrixAt(i, matrix.makeScale(w, r.range(123, 158), 1)
      .setPosition(side * (w * 0.47 + r.range(26, 59)), 3, -119 + i * 34));
  }
  rain.renderOrder = -9;
  rain.name = 'Passing rain over the harbour';
  return { rain, u };
}

export class Weather {
  readonly root = new T.Group();
  private stream = weatherGrains();
  private wall = curtains();
  private middle = 0;
  constructor() {
    this.root.add(this.stream.mesh, this.wall.rain);
  }
  choose(zone: number, visit: number) {
    const { stream, wall } = this;
    this.middle = shower(visit);
    wall.rain.visible = zone === 1;
    wall.rain.position.z = -this.middle;
    stream.u.coat.value = zone;
    stream.g.instanceCount = [738, 2647, 1651][zone];
    stream.u.offset.value = visit * 37.43 + zone * 7.6;
    return this.middle;
  }
  update(t: number, f: Flight, reduced: boolean) {
    const { stream, wall } = this;
    const { s, course } = f;
    const middle = this.middle;
    const front = smooth(middle - 182, middle - 62, s) * smooth(middle + 184, middle + 58, s);
    let strength = front;
    if (course === 0) strength = 0.281 + 0.69 * smooth(-0.72, 0.73, Math.sin(s * 0.0247 + middle * 0.056));
    if (course === 2) strength = 0.318 + 0.557 * smooth(-0.52, 0.91, Math.sin(s * 0.0182 + middle * 0.031));
    strength *= smooth(14, 54, s) * smooth(19, 62, distance - s);
    stream.mesh.visible = strength > 0.01 && !reduced;
    wall.u.courseTime.value = t;
    if (stream.mesh.visible) {
      const { u } = stream;
      u.clock.value = t;
      u.front.value = strength;
      u.wind.value = crosswind(course, f.t);
      u.speed.value = f.speed;
      u.centre.value.set(f.x, f.y, -s);
    }
    return course === 1 ? front : 0;
  }
}
