import * as THREE from 'three';
import { canvasTexture } from '../core/builder';
import { clamp01, lerp, noise2, Rng, smooth } from '../core/math';
import { WATER_Y } from './terrain';

interface Mood {
  zenith: string;
  horizon: string;
  fog: string;
  density: number;
  sun: string;
  sunI: number;
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
}

/** The shift runs from just after midnight to sunrise. */
const MOODS: [number, Mood][] = [
  [0, { zenith: '#0c182d', horizon: '#39566b', fog: '#2b475a', density: .00465, sun: '#aad3f4', sunI: 1.15, hemiSky: '#7597b1', hemiGround: '#3b3539', hemiI: .96 }],
  [.45, { zenith: '#0b1d30', horizon: '#3b676d', fog: '#2c505b', density: .0048, sun: '#a1cde1', sunI: 1.21, hemiSky: '#6b98ad', hemiGround: '#303a39', hemiI: 1.01 }],
  [.74, { zenith: '#182b49', horizon: '#856478', fog: '#495572', density: .00535, sun: '#c1c8ef', sunI: 1.08, hemiSky: '#879bbc', hemiGround: '#47393e', hemiI: 1.07 }],
  [.9, { zenith: '#416286', horizon: '#ef9a68', fog: '#a47c7d', density: .00435, sun: '#ffb582', sunI: 1.65, hemiSky: '#a6b6d6', hemiGround: '#574545', hemiI: 1.29 }],
  [1, { zenith: '#557faf', horizon: '#ffd398', fog: '#c99e8c', density: .0035, sun: '#ffd09b', sunI: 2.49, hemiSky: '#bcd2ec', hemiGround: '#68513f', hemiI: 1.46 }],
];

// Three tileable noise bands, sampled both by the vault and by the sea.
// Mipmaps also filter distant cloud edges in the two small mirror views.
function cloudField() {
  const field = canvasTexture(256, 256, (g, w, h) => {
    const data = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, k = (y * w + x) * 4;
      for (let j = 0; j < 3; j++) {
        const n = [9, 27, 83][j];
        const noise = (i: number, l: number) => noise2((u - i) * n + 100, (v - l) * n + j * 61);
        const value = lerp(lerp(noise(0, 0), noise(1, 0), u), lerp(noise(0, 1), noise(1, 1), u), v);
        data.data[k + j] = 128 + (value - .5) * 327;
      }
      data.data[k + 3] = 255;
    }
    g.putImageData(data, 0, 0);
  }, false);
  field.wrapS = field.wrapT = THREE.RepeatWrapping;
  field.anisotropy = 1;
  return field;
}

// Every district samples the same immutable noise. Each sky still owns
// its own light, weather and clock uniforms.
let clouds: ReturnType<typeof cloudField> | undefined;

export class Sky {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight('#9cc0ff', 1.2);
  readonly hemi = new THREE.HemisphereLight('#4d6fa8', '#1c1a22', 0.8);
  readonly fog = new THREE.FogExp2('#16283f', 0.0034);
  /** 0 at the start of the shift, 1 at full sunrise. */
  progress = 0;
  /** How dark it still is; lamps and windows fade with this. */
  night = 1;
  readonly uniforms = {
    city: {value: 0},
    bank: {value: 0},
    zenith: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    stars: { value: 1 },
    moonDir: { value: new THREE.Vector3(-0.54, 0.17, -0.9).normalize() },
    sunDir: { value: new THREE.Vector3(0.82, 0.1, 0.3).normalize() },
    dawn: { value: 0 },
    time: { value: 0 },
    field: { value: clouds ??= cloudField() },
    mist: { value: this.fog.color },
  };
  private direction = new THREE.Vector3();
  private a = new THREE.Color();
  private b = new THREE.Color();

  constructor() {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: this.uniforms,
        vertexShader: `varying vec3 vDir; void main(){
          vDir = normalize(position);
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
          gl_Position = clip.xyww;
        }`,
        fragmentShader: `
          varying vec3 vDir;
          uniform vec3 zenith, horizon, moonDir, sunDir, mist;
          uniform sampler2D field;
          uniform float stars, dawn, time, city, bank;
          float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
          void main(){
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(horizon, zenith, 1. - exp(-5.8*h));
            // Stars, sized by cell so they stay crisp.
            vec3 g = d * 130.0; vec3 id = floor(g); vec3 f = fract(g) - 0.5;
            float r = hash(id);
            float st = smoothstep(.976, 1., r) * (1. - smoothstep(.0, .28, length(f)));
            col += vec3(0.78,0.91,1.0) * st * stars * smoothstep(0.08, 0.38, h) * .9;
            // Moon with a cool corona and some dark maria just inside the limb.
            float m = dot(d, moonDir);
            float disc = smoothstep(mix(.99946,.99981,city),mix(.99954,.99987,city),m);
            float crater = dot(texture2D(field,d.xy*6.4).rgb, vec3(.62,.31,.07));
            float vis = 1. - dawn;
            vec3 halo = vec3(.49,.74,.89) * vis;
            col += halo * (.24*exp((m-1.)*265.) + .083*exp((m-1.)*21.));
            col = mix(col, vec3(2.4,2.14,1.46) * (.46 + .76*crater), disc * vis);
            // Dawn glow low in the east.
            float s = max(dot(d, sunDir), 0.0);
            vec3 peach = mix(vec3(1.,.49,.21),vec3(1.,.77,.46),city*smoothstep(.06,.55,sunDir.y))*dawn;
            col += peach * (.42*pow(s, 6.) + .9*pow(s,124.) + 4.*smoothstep(mix(.9995,.99990,city),mix(.99961,.999945,city),s));
            col += city * peach * (1.65*pow(s,1275.)+.24*pow(s,27.));
            // Two strata of drifting, scumbled cloud. Stretch the upper deck
            // east to west and catch the light on its lower edge at dawn.
            vec2 p = d.xz / (h + .087) * vec2(.036,.061) + vec2(time*.00044, 0.);
            vec3 banks = texture2D(field,p).rgb;
            vec3 wisp = texture2D(field,p*2.7 + vec2(time*.00022,.28)).rgb;
            float cl = dot(banks,vec3(.58,.18,.04)) + dot(wisp,vec3(.15,.04,.01));
            float deck = smoothstep(.28,.71,cl) * smoothstep(.0,.14,h);
            vec3 edge = halo * (.045 + .18 * pow(max(m,0.),31.)) + peach * .73;
            vec3 shade = mix(zenith, mist, .33) + edge * (1. - smoothstep(.46,.68,cl));
            col = mix(col, shade, deck * (.72 - .33*disc));
            if (city>.5) {
              // A lower, larger shelf passes in the same wind as the curb-level shafts.
              vec2 lower=d.xz/(h+.16)*.131+vec2(time*.00164,time*.00094);
              vec3 folds=texture2D(field,lower).rgb;
              float floorLayer=dot(folds,vec3(.66,.23,.11));
              float cover=smoothstep(.56,.88,floorLayer+.34*bank);
              float backlit=pow(s,8.)*(1.-smoothstep(.5,.78,floorLayer));
              vec3 cloud=mix(mist,zenith,.42)*(1.22-.38*floorLayer) + peach*(backlit+.14)*(1.-.5*bank);
              col=mix(col,cloud,cover*smoothstep(-.005,.16,h)*(.64+.32*bank));
            }
            col = mix(mist, col, smoothstep(-.015,.062,d.y));
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    // Draw only through the gaps left between houses, trees and bridge stays.
    dome.renderOrder = 4;
    dome.frustumCulled = false;
    this.group.add(dome);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -55;
    cam.right = cam.top = 55;
    cam.near = 10;
    cam.far = 260;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.group.add(this.sun, this.sun.target, this.hemi);

    const rng = new Rng(8);
    const waves = canvasTexture(
      256,
      256,
      (g, w, h) => {
        // Height field first, then a tangent-space normal map from it.
        const H = new Float32Array(w * h);
        const waveSet = Array.from({ length: 22 }, () => ({
          kx: rng.int(-9, 9),
          ky: rng.int(-9, 9),
          p: rng.range(0, 6.28),
          a: rng.range(0.3, 1),
        }));
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            let v = 0;
            for (const s of waveSet) v += (s.a * Math.sin(((s.kx * x) / w + (s.ky * y) / h) * 6.2832 + s.p)) / (2 + Math.hypot(s.kx, s.ky));
            H[y * w + x] = v;
          }
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const dx = H[y * w + ((x + 1) % w)] - H[y * w + ((x + w - 1) % w)];
            const dy = H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x];
            const k = (y * w + x) * 4;
            img.data[k] = 128 - dx * 420;
            img.data[k + 1] = 128 + dy * 420;
            img.data[k + 2] = 255;
            img.data[k + 3] = 255;
          }
        g.putImageData(img, 0, 0);
      },
      false,
    );
    waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
    waves.anisotropy = 2;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, ripple: { value: waves } },
      vertexShader: `varying vec3 world;
        void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `varying vec3 world;
        uniform vec3 horizon, zenith, mist, sunDir, moonDir;
        uniform sampler2D ripple;
        uniform float time,dawn;

        // Broken reflections beneath the moored freighter. Intersect the
        // reflected direction with two nested hull sections, adding only
        // the wheelhouse and the nearest quay light to the wave highlights.
        vec3 harbour(vec3 sea, vec3 ray, vec3 reflected, vec2 slope) {
          mat2 local = mat2(.99281,.11971,-.11971,.99281);
          vec2 p = local * (world.xz - vec2(306.,44.));
          vec2 d = local * (ray.xz + .36 * slope);
          float width = 4.42 * (1. - smoothstep(17.,26.,p.x));
          vec2 edge = max(vec2(abs(p.x-1.3)-24.4, abs(p.y)-width), vec2(0.));
          float shade = 1. - smoothstep(.0,4.8,length(edge));
          sea *= 1. - .49 * shade;
          // Distance and apparent height of the ray as it reaches the hull.
          // A small slope change is strongly magnified at grazing incidence.
          vec2 lo = (vec2(-22.2,-4.18)-p) / (d+.0001);
          vec2 hi = (vec2(26.4,4.18)-p) / (d+.0001);
          float entry = max(min(lo.x,hi.x), min(lo.y,hi.y));
          float exitAt = min(max(lo.x,hi.x), max(lo.y,hi.y));
          // Clip the rectangular section at the two raked sides of the bow.
          vec2 den = .548*d.x + vec2(d.y,-d.y);
          vec2 crossAt = (.548*(26.4-p.x) - vec2(p.y,-p.y)) / (den+.0001);
          if (den.x > 0.) exitAt = min(exitAt,crossAt.x);
          else entry = max(entry,crossAt.x);
          if (den.y > 0.) exitAt = min(exitAt,crossAt.y);
          else entry = max(entry,crossAt.y);
          if (entry > 0. && entry < exitAt) {
            float h = entry * max(.015, -ray.y + .61 * slope.y + .24 * slope.x);
            float stern = 1. - smoothstep(3.2,5.6,abs(p.x+d.x*entry+14.3));
            float hull = 1. - smoothstep(3.94,7.3 + 5.5 * stern,h);
            vec3 hullTone = mix(vec3(.054,.009,.006),vec3(.003,.01,.019),smoothstep(.2,1.77,h));
            sea = mix(sea, hullTone, hull * .52 * smoothstep(0.,.8,exitAt-entry));
          }
          vec3 cabin = normalize(vec3(292.2,12.75,45.66) - world);
          vec3 bow = normalize(vec3(327.1,15.16,41.47) - world);
          float glints = .57 * pow(max(dot(reflected,cabin),0.),673.);
          glints += .37 * pow(max(dot(reflected,bow),0.),3864.);
          vec3 lamp = vec3(237.52,6.3,78.53);
          lamp.x += clamp(floor((world.x - lamp.x) / 24.45 + .5),0.,3.) * 24.45;
          glints += .26 * pow(max(dot(reflected,normalize(lamp-world)),0.),1152.);
          return sea + vec3(.86,.51,.215) * glints;
        }
        void main(){
          vec3 ray = world - cameraPosition;
          float dist = length(ray);
          ray /= max(.01, dist);
          vec2 low = texture2D(ripple,world.xz*vec2(.022,.045) + vec2(.008,-.006)*time).xy - .5;
          vec2 high = texture2D(ripple,world.zx*vec2(.13,.071) + vec2(.014,-.002)*time).xy - .5;
          vec2 slope = (low + .57*high) * vec2(.16,.32);
          vec3 reflected = reflect(ray, normalize(vec3(slope.x,1.,slope.y)));
          float sky = exp(-5.*max(0.,reflected.y));
          vec3 sea = mix(vec3(.007,.031,.045),vec3(.025,.062,.075),dawn);
          vec3 tint = mix(sea, mix(zenith,horizon,sky), .69*exp(-2.*abs(ray.y)));
          float m = max(0., dot(reflected, moonDir)), s = max(0.,dot(reflected,sunDir));
          tint += vec3(.41,.56,.65) * (pow(m, 89.)*.13 + pow(m,1934.))*(1.-dawn);
          tint += vec3(1.,.56,.29) * (pow(s,98.)*.19 + pow(s,1290.)*1.6)*dawn;
          if (world.x > 172. && world.x < 397. && world.z < 93. && world.z > -94.) {
            vec2 fall = smoothstep(vec2(0.),vec2(15.),min(world.xz-vec2(172.,-94.),vec2(397.,93.)-world.xz));
            tint = mix(tint, harbour(tint, ray, reflected, slope), fall.x * fall.y);
          }
          gl_FragColor = vec4(mix(tint, mist, 1. - exp(-.000016*dist*dist)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    water.renderOrder = 3;
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_Y;
    this.group.add(water);
  }

  update(dt: number, progress: number, focus: THREE.Vector3) {
    this.progress = progress;
    let i = 0;
    while (i < MOODS.length - 2 && progress > MOODS[i + 1][0]) i++;
    const [t0, m0] = MOODS[i];
    const [t1, m1] = MOODS[i + 1];
    const t = clamp01((progress - t0) / (t1 - t0));
    const mix = (out: THREE.Color, p: string, q: string) => out.copy(this.a.set(p)).lerp(this.b.set(q), t);
    mix(this.uniforms.zenith.value, m0.zenith, m1.zenith);
    mix(this.uniforms.horizon.value, m0.horizon, m1.horizon);
    mix(this.fog.color, m0.fog, m1.fog);
    this.fog.density = lerp(m0.density, m1.density, t);
    mix(this.sun.color, m0.sun, m1.sun);
    this.sun.intensity = lerp(m0.sunI, m1.sunI, t);
    mix(this.hemi.color, m0.hemiSky, m1.hemiSky);
    mix(this.hemi.groundColor, m0.hemiGround, m1.hemiGround);
    this.hemi.intensity = lerp(m0.hemiI, m1.hemiI, t);
    const dawn = smooth(0.72, 0.98, progress);
    this.uniforms.dawn.value = dawn;
    this.uniforms.stars.value = 1 - smooth(0.62, 0.88, progress);
    this.uniforms.time.value += dt;
    this.night = 1 - smooth(0.82, 1, progress);

    // Moonlight crosses over to low sunlight.
    const dir = this.direction.set(lerp(-.45,.75,dawn), lerp(.82,.38,dawn), lerp(-.5,.35,dawn)).normalize();
    this.sun.intensity *= .65 + .7 * Math.abs(dawn - .5);
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(dir, 130);
    this.group.children[0].position.copy(focus);
  }
}
