import * as T from 'three';
import { matte } from '../core/builder';
import { Rng } from '../core/math';
import { Paint, PI } from '../inside/art';

const snow = '#bec7cf', eaves = '#261f2b', brick = ['#523031','#613a35','#332b38','#483447'];
const lamp = ['#ffca7e','#ffe0a2','#f59c5b','#96b1bd'];

/** A second row of houses above the bridge. Let the windows carry the
 * warmth past the balustrade, with long breaks for the aurora. Part of
 * the two existing island batches, even on the small-screen build. */
export function rooftops({b,l,group}: Paint, seed: number, stations: Spindle[]) {
  const r = new Rng(seed*527+1944);
  for (const s of [-1,1]) {
    const facing = s<0?PI/2:-PI/2;
    const block = s*r.range(22.68,24.44);
    for (let j=0;j<4;j++) {
      const z = -9+j*6;
      const roofType = (seed*3+j+(s>0?2:0))%5;
      if (roofType === 0) continue;
      const w = r.range(4.27,5.57);
      const x = block+s*r.range(-1.04,1.45);
      const top = r.range(.66,3.04)+(roofType===2?2.31:0);
      const storeys = Math.floor((top+4.3)/1.52);
      const color=r.pick(brick);
      const face = x-2.1*s;
      b.box(4.2,top+15,w,color,[x,(top-15)/2,z]);
      // Stone bands, inset sash windows and cornice snow.
      b.box(4.55,.28,w+.27,eaves,[x,top-.06,z]);
      b.box(4.6,.068,w+.32,snow,[x,top+.112,z]);
      b.box(.083,.16,w+.08,'#78514a',[face,top-.31,z]);
      for (let floor=0;floor<storeys;++floor) {
        const y=top-1.13-1.52*floor;
        for (const at of [-1,0,1]) {
          const u=z+w*.295*at;
          const lit=r.chance(.61);
          const glass=lit?l:b;
          b.box(.124,1.02,.836,eaves,[face,y,u]);
          glass.box(.057,.808,.607,lit?r.pick(lamp):'#162332',[face-.069*s,y,u],undefined,lit?1.5:1);
          b.box(.067,.065,.709,'#382432',[face-.09*s,y+.112,u]);
          b.box(.29,.081,.97,'#825e50',[face-.105*s,y-.501,u]);
          if (lit && r.chance(.43)) b.box(.071,.8,.046,eaves,[face-.097*s,y,u]);
        }
        const end=z+(j%2?1:-1)*(w*.5+.013);
        for (const col of [-1,1]) if (r.chance(.5))
          l.box(.71,.89,.042,r.pick(lamp),[x+col*.94,y,end]);
      }

      if (roofType===2) {
        // Octagonal station clocks, each sharing the same minute hand.
        b.cyl(1.42,1.79,2.68,'#503134',[x,top+1.234,z],undefined,8);
        b.cyl(1.59,1.65,.17,'#996b47',[x,top+2.594,z],undefined,8);
        b.cone(1.741,2.62,'#193644',[x,top+3.947,z],undefined,8);
        b.cyl(.028,.086,1.61,'#e0b060',[x,top+5.43,z],undefined,6);
        l.ball(.091,'#ffd594',[x,top+6.28,z],1,6,1.73);
        const a=x-1.543*s, h=top+1.336;
        b.cyl(.758,.754,.29,eaves,[a,h,z],[0,0,facing],24);
        l.cyl(.642,.642,.036,'#ffdd96',[a-.156*s,h,z],[0,0,facing],24,1.45);
        for(let j=0;j<12;j++){
          const angle=j*PI/6, tall=j%3===0;
          b.box(.036,tall?.159:.094,tall?.062:.04,eaves,
            [a-.191*s,h+.532*Math.cos(angle),z+.532*Math.sin(angle)],[angle,0,0]);
        }
        b.cyl(.085,.086,.117,'#74463a',[a-.222*s,h,z],[0,0,facing],10);
        stations.push({root:group,x:a-.223*s,y:h,z,facing});
      } else if (roofType===4) {
        // A little copper water tank on the flat roofs.
        for (const d of [-1,1]) b.box(.185,.942,1,'#271f2b',[x+d*.58,top+.549,z]);
        b.cyl(.97,.917,1.764,'#674139',[x,top+1.752,z],undefined,10);
        for(const y of [1.12,2.334])b.cyl(1,1,.114,eaves,[x,top+y,z],undefined,10);
        b.cone(1.171,.71,'#526570',[x,top+2.97,z],undefined,10);
      } else {
        // Shallow pitched roofs, ridges and paired terra cotta flues.
        for (const d of [-1,1]){
          const roll=-.445*s*d;
          b.box(2.49,.218,w+.24,'#24283c',[x+d*s*1.102,top+.676,z],[0,0,roll]);
          b.box(2.52,.083,w+.23,'#8a989e',[x+d*s*1.102,top+.812,z],[0,0,roll]);
        }
        b.box(.334,.182,w+.3,eaves,[x,top+1.292,z]);
        const chimney=z+r.range(-1.5,1.5);
        b.box(.526,1.254,.871,color,[x+.6*s,top+1.332,chimney]);
        b.box(.673,.141,1.019,eaves,[x+.6*s,top+1.95,chimney]);
        for(const end of [-.238,.238]) b.cyl(.11,.135,.4,'#773932',[x+.6*s,top+2.177,chimney+end],undefined,7);
      }
    }
  }
}

export interface Spindle {
  root:T.Group; x:number; y:number; z:number; facing:number;
}

function pointer(name:string,n:number,w:number,h:number){
  const shape=new T.BoxGeometry(w,h+.088,.018);
  const tint=new T.Color('#221723');
  const ink=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3);
  for(let i=0;i<ink.count;i++)ink.setXYZ(i,tint.r,tint.g,tint.b);
  shape.setAttribute('color',ink);
  shape.translate(0,(h-.088)*.5,0);
  const hands=new T.InstancedMesh(shape,matte,n);
  hands.name='City · '+name;
  hands.instanceMatrix.setUsage(T.DynamicDrawUsage);
  hands.frustumCulled=false;
  return hands;
}

// One pair of draws across all the town clocks. Their roots recenter in
// the same frame as the bridges. The local face always looks down the hill.
export class DistrictTime {
  time=0;
  readonly hours:T.InstancedMesh;
  readonly minutes:T.InstancedMesh;
  private readonly frame=new T.Matrix4();
  private readonly hand=new T.Matrix4();
  private readonly hour=new T.Matrix4();
  private readonly minute=new T.Matrix4();
  constructor(private pins:Spindle[]){
    this.hours=pointer('hours',pins.length,.076,.361);
    this.minutes=pointer('minutes',pins.length,.046,.526);
  }
  place(){
    this.hour.makeRotationZ(-this.time*PI/21600);
    this.minute.makeRotationZ(-this.time*PI/1800).setPosition(0,0,.027);
    for(let i=0;i<this.pins.length;i++){
      const {root,x,y,z,facing}=this.pins[i];
      this.frame.makeRotationY(facing).setPosition(x+root.position.x,y,z+root.position.z);
      this.hours.setMatrixAt(i,this.hand.multiplyMatrices(this.frame,this.hour));
      this.minutes.setMatrixAt(i,this.hand.multiplyMatrices(this.frame,this.minute));
    }
    this.hours.instanceMatrix.needsUpdate=true;
    this.minutes.instanceMatrix.needsUpdate=true;
  }
}
