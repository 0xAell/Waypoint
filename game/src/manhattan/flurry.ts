import * as T from 'three';
import { Rng } from '../core/math';
import type { BusPhysics } from '../bus/physics';

const count = 18600;
/** Snow in a moving volume of still world space. Each flake has a
 * terminal speed, wind drift and broadside flutter. Keep the flakes
 * outside the actual coach even while walking behind the driver. */
export class Flurry {
  private u = {
    seat: { value: new T.Vector3() },
    chassis: { value: new T.Vector3() },
    axle: { value: new T.Vector2() },
    seconds: { value: 0 },
    density: { value: 1 },
  };
  readonly flakes;
  constructor() {
    const r = new Rng(6627),
      geometry = new T.BufferGeometry();
    const origins = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) origins[i] = r.next();
    geometry.setAttribute('position', new T.BufferAttribute(origins, 3));
    const mat = new T.ShaderMaterial({
      uniforms: this.u,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      vertexShader: `
    uniform vec3 seat,chassis;
    uniform vec2 axle;
    uniform float seconds,density;
    varying float coverage,blue;
    void main(){
     vec3 source=position;
     float mass=fract(source.x*39.33+source.z*67.73);
     float angular=fract(source.y*56.7+source.x*33.72);
     float large=step(.63,fract(source.z*51.1));
     float t=seconds+19.*angular;
     vec3 volume=mix(vec3(27.,15.,27.),vec3(68.,17.,68.),large);
     vec3 field=source*volume;
     float spin=(t+angular)*(1.7+mass);
     field+=vec3(t*(.51+.33*angular)+.49*sin(t*.58+.6*mass),-t*(.95+.96*mass),t*.26+.21*cos(.29*t));
     field.xz+=vec2(cos(spin*.87),sin(spin))*.16;
     vec3 p=mod(field+.5*volume-seat,volume)-.5*volume+seat;
     vec2 d=p.xz-chassis.xz;
     vec2 local=abs(vec2(dot(d,vec2(axle.y,-axle.x)),dot(d,axle)));
     float inside=step(local.x,1.36)*step(local.y,5.8)*step(p.y,chassis.y+3.5);
     vec4 mv=viewMatrix*vec4(p,1.);
     float dist=length(mv.xyz);
     float light=1.-smoothstep(2.,17.,dist);
     float frame=max(abs(p.x-seat.x),abs(p.z-seat.z))/volume.x;
     float fade=smoothstep(.55,2.,dist)*(1.-smoothstep(.316,.5,frame));
     fade*=smoothstep(-.8,.18,p.y-seat.y+4.)*(1.-smoothstep(.31,.495,abs(p.y-seat.y)/volume.y));
     float thin=smoothstep(.01,.32,density-fract(angular*7.05)*.66+.15);
     coverage=(1.-inside)*fade*(.42+.36*mass)*thin*(.82+.18*cos(spin));
     blue=.91+.09*light;
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((9.+mass*14.)*projectionMatrix[1][1]/max(dist,2.),1.2,10.);
    }
   `,
      fragmentShader: `
    varying float coverage,blue;
    void main(){
     float dist=length(gl_PointCoord-.5);
     float alpha=coverage*(1.-smoothstep(.125,.5,dist));
     if(alpha<.007)discard;
     gl_FragColor=vec4(.941*blue,.973*blue,1.,alpha);
    }
   `,
    });
    const flakes = (this.flakes = new T.Points(geometry, mat));
    flakes.name = 'Hudson flurries';
    flakes.frustumCulled = false;
    flakes.visible = false;
    flakes.renderOrder = 9;
  }
  update(eye: Pick<BusPhysics, 'x' | 'y' | 'z'>, b: BusPhysics, time: number, density: number, small: boolean) {
    this.flakes.visible = density > 0;
    if (!this.flakes.visible) return;
    const u = this.u;
    u.chassis.value.set(b.x, b.y, b.z);
    u.axle.value.set(Math.sin(b.yaw), Math.cos(b.yaw));
    u.seat.value.set(eye.x, eye.y + 4, eye.z);
    u.seconds.value = time;
    u.density.value = density;
    this.flakes.geometry.setDrawRange(0, small ? 6200 : count);
  }
}
