import * as THREE from 'three';
import { Builder, glow, matte, softenHeadlights } from '../core/builder';
import { clamp, damp } from '../core/math';
import { BUS } from '../bus/physics';
import type { Route } from './route';

// The cottage is a clockwork toy. A moving belt on the dashboard gives
// it a strip of road of its own. Slowing the bus lets its spring catch up.
export class Cottage {
  readonly group = new THREE.Group();
  private legs: { thigh: THREE.Group; shin: THREE.Group }[] = [];
  private house = new THREE.Group();
  private road = new THREE.Group();
  private key = new THREE.Group();
  private pace = 0;
  private phase = 0;
  private crouch = 1;
  behind = 0;
  static readonly TOP = 12.4;

  constructor(dash: THREE.Group) {
    dash.add(this.group);
    this.group.scale.setScalar(0.0232);
    this.group.position.set(-.033, 1.438, -5.378);
    this.group.rotation.y = Math.PI-0.55;
    this.group.visible=false;
    const base=new Builder();
    base.box(5.97,8.53,7.5,'#49322a',[0,-4.93,0]);
    base.box(6.69,0.55,8.06,'#ab7840',[0,-0.55,0]);
    base.box(5.85,0.422,7.85,'#424445',[0,-0.21,0]);
    for(const side of [-1,1]){
      base.box(0.55,0.4,7.94,'#674b2d',[side*3.01,-0.14,0]);
      base.box(0.073,0.071,7.54,'#cec4ad',[side*2.13,0.032,0]);
    }
    this.group.add(base.mesh(matte,false));
    const stripe=new Builder();
    for(let i=0;i<4;i++) stripe.box(0.147,0.031,0.852,'#ffcc6d',[0,0.03,-3.617+i*1.83]);
    this.road.add(stripe.mesh(matte,false));
    this.group.add(this.road);
    const handle=new Builder();
    handle.cyl(0.089,0.089,1.34,'#cda94c',[0,0,0],[0,0,Math.PI/2],8);
    for (const s of [-1,1])handle.torus(0.394,0.099,'#efc372',[-0.74,s*0.412,0],[0,Math.PI/2,0]);
    this.key.add(handle.mesh(matte,false));
    this.key.position.set(-2.73,1.37,0.293);
    this.house.add(this.key);
    const b = new Builder();
    const l = new Builder();
    for (let i = 0; i < 7; i++) {
      const y = 0.22 + i * 0.42;
      for (const s of [-1, 1]) {
        b.cyl(0.21, 0.21, 4.4, i % 2 ? '#6d4b32' : '#7a563a', [0, y, s * 1.7], [0, 0, Math.PI / 2], 8);
        b.cyl(0.21, 0.21, 3.9, i % 2 ? '#7a563a' : '#6d4b32', [s * 1.95, y + 0.1, 0], [Math.PI / 2, 0, 0], 8);
      }
    }
    b.box(4, 0.3, 3.6, '#553a28', [0, 0, 0]);
    const roof = new THREE.Shape();
    roof.moveTo(-2.6, 0);
    roof.lineTo(0, 2.7);
    roof.lineTo(2.6, 0);
    roof.lineTo(2.25, -0.1);
    roof.lineTo(0, 2.2);
    roof.lineTo(-2.25, -0.1);
    b.extrude(roof, 4.7, '#5b5a3a', [0, 2.95, -2.35]);
    const gable = new THREE.Shape();
    gable.moveTo(-1.9, 0);
    gable.lineTo(1.9, 0);
    gable.lineTo(0, 2.05);
    for (const z of [-1.8, 1.68]) b.extrude(gable, 0.12, '#6d4b32', [0, 3, z]);
    b.box(0.6, 1.7, 0.6, '#7d7468', [1, 5.2, 0.6]);
    // Door and windows make a face at the front (-Z)
    b.box(0.9, 1.55, 0.12, '#7c2434', [0, 0.95, -1.92]);
    for (const s of [-1, 1]) {
      b.box(0.86, 0.86, 0.08, '#d9a441', [s * 1.12, 1.95, -1.93]);
      l.box(0.66, 0.66, 0.1, '#ffb347', [s * 1.12, 1.95, -1.95], undefined, 2.4);
      b.box(0.06, 0.7, 0.12, '#553a28', [s * 1.12, 1.95, -1.98]);
      b.box(0.7, 0.06, 0.12, '#553a28', [s * 1.12, 1.95, -1.98]);
      l.box(0.1, 0.7, 0.7, '#ffb347', [s * 2.17, 1.8, 0], undefined, 2);
      b.box(0.1, 0.16, 0.9, '#c8452f', [s * 2.2, 2.3, 0]);
    }
    b.ball(0.24, '#e6dcc4', [0, 4.55, -2.42], 1, 10);
    this.house.add(b.mesh(matte), l.mesh(glow, false));
    this.house.position.y = 3.1;
    this.group.add(this.house);
    for (const s of [-1, 1]) {
      const thigh = new THREE.Group();
      thigh.position.set(s * 0.95, 0.1, 0.1);
      const t = new Builder();
      t.ball(0.62, '#8a6a3c', [0, -0.15, 0], [0.9, 1.3, 1.1], 10);
      t.cyl(0.24, 0.17, 1.5, '#d9942c', [0, -0.9, 0], [0, 0, 0], 8);
      thigh.add(t.mesh(matte));
      const shin = new THREE.Group();
      shin.position.y = -1.6;
      const h = new Builder();
      h.ball(0.22, '#d9942c', [0, 0, 0], 1, 8);
      h.cyl(0.15, 0.13, 1.5, '#d9942c', [0, -0.75, 0], [0, 0, 0], 8);
      for (const a of [-0.5, 0, 0.5]) {
        h.cone(0.11, 0.95, '#d9942c', [Math.sin(a) * 0.45, -1.45, -Math.cos(a) * 0.45], [-Math.PI / 2, 0, -a], 6);
        h.cone(0.06, 0.22, '#3a2a1c', [Math.sin(a) * 0.95, -1.47, -Math.cos(a) * 0.95], [-Math.PI / 2, 0, -a], 5);
      }
      h.cone(0.09, 0.5, '#d9942c', [0, -1.45, 0.28], [Math.PI / 2, 0, 0], 6);
      shin.add(h.mesh(matte));
      thigh.add(shin);
      this.house.add(thigh);
      this.legs.push({ thigh, shin });
    }
    this.group.traverse(node=>{node.castShadow=false;node.receiveShadow=false});
  }
  start(){
    this.behind=this.pace=this.phase=0;
    this.crouch=1;
    this.group.visible=true;
  }
  pack(){
    this.group.visible=false;
  }
  update(dt:number, busV:number, reduced=false) {
    if(!this.group.visible)return;
    const speed = Math.max(0,busV);
    this.pace=damp(this.pace,clamp(speed+0.7*this.behind,0,Cottage.TOP),1.6,dt);
    this.behind=clamp(this.behind+(speed-this.pace)*dt,0,110);
    const run=clamp(this.pace/5,0,1);
    this.crouch=damp(this.crouch,this.pace<0.55?1:0,3,dt);
    this.phase+=dt*(reduced?0:this.pace*0.927);
    this.road.position.z=(this.phase*0.67 % 1.83)-0.26;
    this.key.rotation.x=this.phase*0.227;
    const bob = Math.abs(Math.sin(this.phase)) * 0.4 * run;
    this.house.position.y = 3.1 - this.crouch * 1.75 + bob - run * 0.3;
    this.house.rotation.set(run * -0.07, 0, Math.sin(this.phase) * 0.07 * run);
    this.legs.forEach((g, i) => {
      const p = this.phase + i * Math.PI;
      g.thigh.rotation.x = Math.sin(p) * 0.75 * run + this.crouch * 0.95 * (1 - run);
      g.shin.rotation.x = -Math.max(0, Math.cos(p)) * 0.95 * run - this.crouch * 1.75 * (1 - run);
    });
  }
}


// Gus pays for inspecting loose lids. Their fittings follow the slope,
// and a lid only counts when one of the tyres actually touches it.
export class DrainCovers {
  readonly group=new THREE.Group();
  private items:{lid:THREE.Mesh;live:boolean;jolt:number}[]=[];
  private prototype:THREE.Mesh;
  constructor(private route:Route) {
    const b=new Builder();
    b.cyl(.654,.673,.022,'#2b2a28',[0,0,0],undefined,32);
    b.cyl(.606,.621,.021,'#bf7e38',[0,.009,0],undefined,32);
    b.cyl(.526,.527,.008,'#784524',[0,.021,0],undefined,32);
    for(let j=-4;j<=4;j++){
      const len=2*Math.sqrt(.512**2-(j*.107)**2);
      b.box(len,.016,.061,'#daa055',[0,.03,j*.107]);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      b.cyl(.02,.021,.026,'#392e29',[.573*Math.cos(a),.013,.573*Math.sin(a)],undefined,6);
    }
    // Short strokes of ordinary survey paint, split at the corners.
    for (const s of [-1,1])for(const d of [-1,1]){
      b.box(.27,.008,.052,'#f5c369',[s*.571,0,d*.703]);
      b.box(.052,.008,.27,'#f5c369',[s*.703,0,d*.571]);
    }
    // Dull bronze. Keep the detail under the headlamps without bloom.
    const brass=new THREE.MeshStandardMaterial({vertexColors:true,color:'#eadfc8',metalness:.36,roughness:.63});
    softenHeadlights(brass);
    this.prototype=b.mesh(brass,false);
  }
  spawn(from:number,to:number,count:number){
    this.clear();
    const span=this.route.delta(from,to);
    for(let i=0;i<count;i++){
      const s=this.route.wrap(from+span*(i+.5)/count);
      const hw=this.route.at(s).hw;
      const lat=clamp((i%3===1? .94:3.07)+.51*Math.sin(i*2.354),.51,hw-.9);
      const q=this.route.offset(s,lat);
      const slope=Math.atan2(this.route.at(s+.64).y-this.route.at(s-.64).y,1.28);
      const lid=this.prototype.clone();
      lid.position.set(q.x,q.y+.046,q.z);
      lid.rotation.set(slope,q.yaw,0,'YXZ');
      lid.receiveShadow=true;
      this.group.add(lid);
      this.items.push({lid,live:true,jolt:0});
    }
  }
  clear(){
    this.group.clear();
    this.items=[];
  }
  update(dt:number,x:number,z:number,yaw:number){
    let got=0;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const k of this.items){
      if(k.live){
        const dx=k.lid.position.x-x,dz=k.lid.position.z-z;
        const across=Math.abs(dx*c-dz*s)-BUS.track/2;
        const along=dx*s+dz*c;
        const near=Math.min(Math.abs(along-BUS.front),Math.abs(along-BUS.rear));
        if(across*across+near*near<.79*.79){
          k.live=false;
          k.jolt=1;
          got++;
        }
      }else if(k.jolt>0){
        k.jolt=Math.max(0,k.jolt-4*dt);
        k.lid.rotation.z=Math.sin(k.jolt*12.56)*k.jolt*.031;
      }
    }
    return got;
  }
}
