import * as T from 'three';
import { Rng, smooth } from '../core/math';

/** One batch of round, soft condensate particles. The four columns are
 * world position, diameter in metres (negative for a bead), and density. */
export class Spray {
  private amount = 0;
  private readonly coord: T.BufferAttribute;
  private readonly strength: T.BufferAttribute;
  private readonly size = { value: 570 };
  private readonly screen = new T.Vector4();
  readonly system;
  constructor(parent: T.Object3D, name: string, n: number) {
    const g = new T.BufferGeometry();
    this.coord = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    this.strength = new T.BufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.coord);
    g.setAttribute('strength', this.strength);
    const paint = new T.ShaderMaterial({
      uniforms: { pixels: this.size },
      transparent: true,
      depthWrite: false,
      vertexShader: /*glsl*/ `
        uniform float pixels;
        attribute vec2 strength;
        varying vec2 lit;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(abs(strength.x)*pixels*projectionMatrix[1][1]/max(.05,-p.z),1.,111.);
          lit=vec2(sign(strength.x),strength.y*smoothstep(.08,.35,-p.z));
        }`,
      fragmentShader: /*glsl*/ `
        varying vec2 lit;
        void main(){
           vec2 p=2.*gl_PointCoord-1.;
           float d=dot(p,p);
           if(d>1.)discard;
           float drop=step(lit.x,0.);
           vec3 cold=mix(vec3(.663,.899,1.),vec3(.27,.87,.965),drop);
           float soft=(1.-d)*(1.-d);
           float rim=smoothstep(.35,.63,d)*(1.-smoothstep(.61,1.,d));
           float spark=max(0.,1.-7.2*dot(p+vec2(.31,.38),p+vec2(.31,.38)));
           gl_FragColor=vec4(cold+drop*vec3(.58,.41,.25)*(rim+spark*2.),lit.y*mix(soft,rim*.86+spark*.99+.063,drop));
           #include <tonemapping_fragment>
           #include <colorspace_fragment>
        }`,
    });
    this.system = new T.Points(g, paint);
    this.system.frustumCulled = false;
    this.system.name = name;
    this.system.onBeforeRender = (renderer) => {
      this.size.value = renderer.getCurrentViewport(this.screen).w * 0.5;
    };
    parent.add(this.system);
  }
  add(x: number, y: number, z: number, diam: number, k: number) {
    if (k <= 0.001 || this.amount >= this.coord.count) return;
    this.coord.setXYZ(this.amount, x, y, z);
    this.strength.setXY(this.amount++, diam, k);
  }
  finish() {
    this.system.geometry.setDrawRange(0, this.amount);
    this.system.visible = this.amount > 0;
    this.coord.needsUpdate = this.strength.needsUpdate = this.amount > 0;
    this.amount = 0;
  }
  dispose() {
    this.system.removeFromParent();
    this.system.geometry.dispose();
    this.system.material.dispose();
  }
}

const exhale = [6.88, 15.77, 24.61, 36.2, 46.86, 54.75];
const rand = new Rng(8172);
const near = Array.from({ length: 26 }, () => ({
  phase: rand.next(),
  rate: rand.range(0.735, 1.2),
  x: rand.range(-0.114, 0.114),
  y: rand.range(-0.039, 0.013),
  size: rand.range(0.012, 0.039),
}));
const far = Array.from({ length: 176 }, (_, i) => ({
  fine: i > 78,
  s: i % 2 ? 1 : -1,
  angle: rand.range(0, 6.283),
  rate: rand.range(0.65, 1),
  speed: rand.range(3.5, 5.5),
  width: rand.range(0.05, 1.2),
  offset: rand.range(-0.041, 0.23),
  size: rand.range(0.25, 0.85),
}));

export class Breath {
  readonly plume;
  readonly beads;
  private at = new T.Vector3();
  constructor(scene: T.Scene, cabin: T.Object3D) {
    this.plume = new Spray(scene, 'Blow', far.length);
    this.beads = new Spray(cabin, 'Pearls', near.length);
    this.beads.system.layers.enable(1);
  }
  step(t: number, adult: T.SkinnedMesh, calf: T.SkinnedMesh, speed: number, reduced: boolean) {
    const fog = this.plume,
      bubbles = this.beads;
    if (!reduced) {
      if (t < 25.42 && calf.visible) {
        for (const p of near) {
          const a = (t * p.rate + p.phase) % 1;
          const off = this.at.set(p.x, a * 0.325 + p.y, 0.32 + a * 0.94);
          off.multiplyScalar(calf.scale.x).applyQuaternion(calf.quaternion).add(calf.position);
          if (off.y > 2.57 || off.z > 5.29 || off.z < -5.3 || Math.abs(off.x) > 1.12) continue;
          bubbles.add(off.x, off.y, off.z, -p.size * (1 + 0.18 * a), Math.sin(Math.PI * a) * 0.68 * calf.scale.x);
        }
      }
      for (const key of exhale) {
        const u = t - key;
        if (u < -0.05 || u > 2.19) continue;
        const off = this.at
          .set(0, 0.073, -0.181)
          .multiplyScalar(adult.scale.x)
          .applyQuaternion(adult.quaternion)
          .add(adult.position);
        const angle = adult.rotation.y;
        const c = Math.cos(angle),
          s = Math.sin(angle);
        for (const p of far) {
          const a = (u - p.offset) * p.rate;
          if (a < 0 || a > 1.18) continue;
          const px = p.s * (0.09 + 0.73 * a) + Math.cos(p.angle) * a * p.width;
          const pz = Math.sin(p.angle) * a * p.width + a * (0.87 + Math.abs(speed) * 0.11);
          const y = off.y + a * p.speed - a * a * (p.fine ? 4.41 : 2.21);
          const opacity = smooth(0, 0.06, a) * (1 - smooth(0.43, 1.18, a));
          const diameter = p.fine ? -0.174 * p.size : p.size * (0.25 + a * 1.67);
          fog.add(off.x + c * px + s * pz, y, off.z + c * pz - s * px, diameter, opacity * (p.fine ? 0.83 : 0.18));
        }
      }
    }
    bubbles.finish();
    fog.finish();
  }
  dispose() {
    this.plume.dispose();
    this.beads.dispose();
  }
}
