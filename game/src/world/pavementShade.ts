import * as T from 'three';
import { clamp, smooth } from '../core/math';
import { sole, type Local } from './footfall';
import { softSprite } from './props';
import { counter } from './teaTrolley';

const { atan2, cos, sin, tan, abs, max, min, sqrt } = Math;

/** Contact at each support, and a faint soft cast away from a nearby lamp.
 * A translucent batch keeps even mid-step boots in the same draw call as
 * trolley wheels. Colour alpha varies by height, light and viewing distance. */
export class PavementShade {
  readonly mesh: T.Mesh;
  private readonly lights: T.PointLight[] = [];
  private readonly points: T.BufferAttribute;
  private readonly tint: T.BufferAttribute;
  private count=0;
  private fade=1;
  private gx=0;
  private gz=0;

  constructor(people: number, lamps?: T.Group) {
    for (const light of lamps?.children ?? []) if (light instanceof T.PointLight) this.lights.push(light);
    // At most nine spots per person. Both the cart and the dog add five.
    const n=people*9;
    this.points=new T.BufferAttribute(new Float32Array(12*n),3).setUsage(T.DynamicDrawUsage);
    this.tint=new T.BufferAttribute(new Uint8Array(16*n).fill(255),4,true).setUsage(T.DynamicDrawUsage);
    const uv=new Float32Array(8*n), index=new Uint16Array(6*n);
    for(let i=0;i<n;i++) {
      const a=i*4;
      uv.set([0,1,0,0,1,0,1,1],8*i);
      index.set([a,a+1,a+2,a,a+2,a+3],6*i);
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(index,1));
    geo.setAttribute('position',this.points);
    geo.setAttribute('color',this.tint);
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setDrawRange(0,0);
    const mat=new T.MeshBasicMaterial({
      map:softSprite,color:'#0c0a14',vertexColors:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    });
    this.mesh=new T.Mesh(geo,mat);
    this.mesh.frustumCulled=false;
    // Draw on top of light pools, under the glow and rain.
    this.mesh.renderOrder=2.5;
  }

  private mark(x:number, y:number, z:number, angle:number, width:number, depth:number, strength:number) {
    const opacity = Math.round(255*this.fade*strength);
    if (opacity<2) return;
    const s=sin(angle)*.5, c=cos(angle)*.5;
    const ux=c*width, uz=-s*width, vx=s*depth, vz=c*depth;
    const uy=this.gx*ux+this.gz*uz, vy=this.gx*vx+this.gz*vz;
    const a=4*this.count++;
    y+=.006;
    this.points.setXYZ(a,  x-ux-vx,y-uy-vy,z-uz-vz);
    this.points.setXYZ(a+1,x-ux+vx,y-uy+vy,z-uz+vz);
    this.points.setXYZ(a+2,x+ux+vx,y+uy+vy,z+uz+vz);
    this.points.setXYZ(a+3,x+ux-vx,y+uy-vy,z+uz-vz);
    const rgba=this.tint.array, j=a*4;
    rgba[j+3]=rgba[j+7]=rgba[j+11]=rgba[j+15]=opacity;
  }

  private lamp(actor: Local) {
    const edge=abs(actor.beat.edge);
    if (!edge || edge>2.77) return;
    const { x,y,z }=actor.place;
    let strength=.008, dx=0, dz=0;
    for(const light of this.lights) {
      const lx=x-light.position.x, lz=z-light.position.z, d2=lx*lx+lz*lz;
      if (d2>92) continue;
      const h=max(3.1,light.position.y-y);
      const k=light.intensity/(h*h+d2)*smooth(92,27,d2);
      if(k>strength) {
        strength=k;
        dx=lx/h;
        dz=lz/h;
      }
    }
    const d2=dx*dx+dz*dz;
    if (d2<.001) return;
    const separation=sqrt(d2);
    const margin=min(edge,3.6-edge);
    const length=min(separation*1.412,1.49,margin-.236);
    const ax=dx*length*.51/separation, az=dz*length*.51/separation;
    this.mark(x+ax,y+this.gx*ax+this.gz*az,z+az,atan2(dx,dz),
      .931*actor.look.width, .82+1.639*length, .314*clamp(strength*1.31,0,1));
  }

  ground(actor: Local, d2: number, axles?: readonly T.Object3D[]) {
    const { x,y,z,yaw,slope } = actor.place;
    const { scale }=actor.look;
    const c=cos(yaw), s=sin(yaw);
    this.fade=smooth(42*42,28*28,d2);
    this.gx=-s*tan(slope);
    this.gz=-c*tan(slope);
    this.lamp(actor);
    this.mark(x,y,z,yaw,1.236*scale,1.104*scale,.541);
    if(axles) for (const wheel of axles) {
      const m=wheel.matrixWorld.elements;
      const wx=m[12],wz=m[14],wy=y+this.gx*(wx-x)+this.gz*(wz-z);
      this.mark(wx,wy,wz,yaw,.229,.605,.817);
      this.mark(wx,wy,wz,yaw,.117,.276,.902);
    }
    for(const {boot} of actor.legs) {
      const m=boot.matrixWorld.elements;
      const bx=m[12]-.041*m[8], bz=m[14]-.041*m[10];
      const by=y+this.gx*(bx-x)+this.gz*(bz-z);
      const lift=max(0,(m[13]-by)/scale-sole);
      this.mark(bx,by,bz,atan2(m[8],m[10]),(.364+lift)*scale,(.569+lift)*scale,
        .928*smooth(.166,.004,lift));
    }
    if(actor.task==='sweep') {
      const m=actor.aux.matrixWorld.elements;
      this.mark(m[12],m[13],m[14],atan2(m[8],m[10]),.827*scale,.243*scale,.861);
    } else if(actor.task==='brew') {
      const cx=x+counter*s, cz=z+counter*c;
      this.mark(cx,y,cz,yaw,2.724,1.469,.823);
      for (const dx of [-.639,.406]) for (const side of [-1,1]) {
        const dz=(dx<0?.251:.349)*side;
        this.mark(cx+dx*c+dz*s,y,cz-dx*s+dz*c,yaw,.475,.324,.903);
      }
    }
    const dog = actor.dog;
    if(dog) {
      const p=dog.body.position;
      this.mark(p.x,dog.floor,p.z,yaw,.652,1.117,.694);
      for(const limb of dog.legs) {
        const foot=limb.foot.position;
        if (limb.planted) this.mark(foot.x,dog.floor+this.gx*(foot.x-p.x)+this.gz*(foot.z-p.z),
          foot.z,limb.foot.rotation.y,.214,.296,.888);
      }
    }
  }

  finish() {
    this.mesh.visible=this.count>0;
    this.mesh.geometry.setDrawRange(0,this.count*6);
    if(this.count) {
      for(const a of [this.points,this.tint]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0,this.count*4*a.itemSize);
        a.needsUpdate=true;
      }
    }
    this.count=0;
  }
}
