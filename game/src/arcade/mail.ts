import * as T from 'three';
import { smooth } from '../core/math';
import { Landscape } from '../core/scenery';
import { mailStock } from '../air/express';
import { exhaust } from '../air/exhaust';
import { wrap } from './itinerary';

const iron='#22434b', blue='#377076', edge='#c49053', bed='#201b27', beam='#75352e';
const scale=.661, line=8.174, grade=-2.74, velocity=5.39, period=222;
const sides=[-1,1];

/** Two iron arches per length of quayside. The running surface and
 * wheel flanges use the same survey. Nothing travels with the eye. */
function span(gauge:number){
  const board=new Landscape(),{b,l}=board;
  b.block([0,-.34,0],[2.563,.264,24],bed);
  for(let i=0;i<42;i++){
    const z=24*((i+.5)/42-.5);
    b.block([0,-.16,z],[1.816,.143,.205],i%3?'#654438':'#54323a');
  }
  for(const d of sides){
    b.block([gauge*d,-.048,0],[.065,.096,24],'#978483');
    b.block([gauge*d,-.012,0],[.096,.024,24],'#c9b3a1');
    b.block([d*1.14,-.615,0],[.211,.53,24],iron);
    b.block([d*1.223,-.4,0],[.173,.062,24],edge);
    b.block([d*1.158,-.766,0],[.27,.136,24],blue);
    for(let j=0;j<24;j++){
      b.block([d*1.226,-.545,j-11.5],[.096,.53,.087],beam);
      b.rail([d*1.249,-.717,j-12],[d*1.249,-.388,j-11],.057,iron);
    }
    for(const z of [-6,6]){
      const x=1.065*d;
      for(let i=0;i<=20;i++){
        const angle=Math.PI*i/20;
        const at=z+Math.cos(angle)*6;
        const y=-6.281+5.072*Math.sin(angle);
        if(i%2===1)b.rail([x,y,at],[x,-.529,at],.14,iron);
        if(i%4===2)l.round([x*1.17,y,at],[.068,.06,.068],'#ffc774',undefined,1,2.76);
        if(!i)continue;
        const a=angle-Math.PI/20;
        const from=z+Math.cos(a)*6;
        const h=-6.281+5.072*Math.sin(a);
        b.rail([x,h,from],[x,y,at],.348,iron);
        b.rail([x*1.167,h,from],[x*1.167,y,at],.082,blue);
        if(i%2)b.rail([-x,h,from],[x,h,from],.096,iron);
      }
    }
    // A continuous string of amber block lights. Iron stays below
    // the window ledge so you can see seated travellers pass.
    for(let i=0;i<4;i++){
      const z=-9+i*6, x=1.319*d;
      b.block([x,-.14,z],[.114,.84,.101],iron);
      b.block([x,.176,z],[.155,.096,.159],edge);
      l.column([x,.292,z],.076,.173,'#ffd37a',undefined,7,2.76);
      b.column([x,.394,z],.098,.055,bed);
    }
  }
  for(const z of [-12,0]){
    b.block([0,-13.1,z],[2.394,15,1.43],'#423341',undefined,.44);
    for(const x of [-1.123,1.123]){
      b.block([x,-3.483,z],[.35,5.48,.465],iron);
      for(const j of [-1,1])b.block([x,-9.73,z+.598*j],[.34,7.4,.217],'#6f4646');
    }
    for(const y of [-6.07,-7.078,-14.31])b.block([0,y,z],[2.871,.248,1.73],beam);
    b.block([0,-5.626,z],[2.769,.36,1.759],iron);
  }
  const part=board.finish();
  part.position.set(line,grade,0);
  part.name='Up line';
  return part;
}

export class NightMail {
  readonly root=new T.Group();
  private readonly cars=mailStock();
  readonly bridge=span(this.cars.gauge*scale);
  private readonly smoke=exhaust(139);
  private readonly matrix=new T.Matrix4();
  constructor(){
    const train=this.cars.train;
    train.rotation.y=-Math.PI*.5;
    train.scale.setScalar(scale);
    train.position.y=-this.cars.rail*scale;
    this.root.name='Night mail';
    this.root.add(train,this.smoke);
  }
  move(t:number,block:number,here:number,run:number){
    // A train clears the neighbouring tenements before being wrapped.
    // Keep an extra carriage length at the exit end for the mail van.
    const travel=t*velocity;
    const delta=wrap(run+travel-59+88,period)-88;
    this.root.position.set(block+line,grade,here+delta);
    this.root.visible=delta>-84 && delta<123;
    if(!this.root.visible)return;
    this.cars.stroke.move(travel/scale);
    const strength=smooth(-83,-34,delta)*smooth(82,32,delta);
    this.smoke.visible=strength>0;
    if(!this.smoke.visible)return;
    const mouth=this.cars.stack;
    for(let j=0;j<this.smoke.count;j++){
      const f=(j/this.smoke.count+t*.294)%1;
      const plume=1-Math.exp(-2.35*f);
      const wind=1.65*f;
      const radius=(.55+f*3.868)*(.97+.228*Math.cos(1.73*j));
      const a=strength*.136*smooth(.89,.027,f);
      const x=wind*(Math.sin(j*4.3+t*.845)*.471+.249);
      const y=(mouth[1]-this.cars.rail)*scale+plume*(2.872+.53*Math.cos(j+t*1.54));
      const z=mouth[0]*scale-f*(velocity/.294+.83);
      this.smoke.setMatrixAt(j,this.matrix.makeScale(radius,radius*.845,a).setPosition(x,y,z));
    }
    this.smoke.instanceMatrix.needsUpdate=true;
  }
}
