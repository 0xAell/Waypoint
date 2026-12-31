import * as T from 'three';
import { Paint, beam, half, PI, type XYZ } from '../inside/art';
import { arcadeX, galleryZ } from './entrance';

const ink = '#13242b', black = '#201a1d', rim = '#b3783d', brass = '#f0c17a';
const spring = 3.405, axle = 3.86;
const radial = (angle: number, radius: number, z: number): XYZ =>
  [Math.cos(angle)*radius, spring+Math.sin(angle)*radius, z];

/** The last span terminates in the coach's transom. Its enamel dial
 * shows the same local service time as the driver's instruments. */
export function terminus() {
  const p = new Paint();
  const { b, l } = p;
  const lamps = ['#cd7d42','#ffcb7f','#50857b','#4c6971','#df9149'];
  b.box(5.355,.605,.178,ink,[0,3.124,.018]);
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const x = side*(.23+i*.159);
      b.box(.137,.4,.032,black,[x,3.127,-.084]);
      l.box(.092,.33,.022,i%4?'#4a6964':'#e9a253',[x,3.127,-.103]);
      b.box(.011,.33,.021,rim,[x,3.127,-.118]);
    }
    for(const y of [2.94,3.318,3.406]) b.box(2.71,.034,.063,rim,[side*1.355,y,-.123]);
    for(const size of [2.71,2.584]){
      b.box(.131,.863,.14,black,[size*side,3.217,-.073]);
      b.box(.035,.842,.014,brass,[size*side,3.217,-.147]);
    }
  }

  // Individual panes are cut to the arch, facing toward the promenade.
  const spokes = 24;
  for(let i=0;i<spokes;i++){
    const angle=i*PI/spokes;
    const n=Math.min(i,spokes-i-1);
    const strip=(inner:number,outer:number,colour:string,luminosity:number)=>{
      const a=radial(angle,inner,-.038), c=radial(angle,outer,-.038);
      const d=radial(angle+PI/spokes,outer,-.038), e=radial(angle+PI/spokes,inner,-.038);
      const glass=new T.BufferGeometry();
      glass.setAttribute('position',new T.Float32BufferAttribute([...a,...d,...c,...a,...e,...d],3));
      l.add(glass,colour,undefined,undefined,1,luminosity);
    };
    strip(.23,1.33,n%3?'#b47037':'#ffe697',.88);
    strip(1.33,2.17,n%2?'#345560':'#294249',.8);
    strip(2.17,2.46,lamps[n%5],1.05);
    strip(2.46,2.66,'#142328',1);
  }
  for(let i=1;i<spokes;i++){
    const a=i*PI/spokes;
    beam(b,radial(a,.22,-.067),radial(a,2.59,-.067),i%3?.014:.035,ink);
    if(!(i%3)) beam(b,radial(a,.26,-.1),radial(a,2.61,-.1),.012,brass);
    l.ball(.034,brass,radial(a,2.17,-.109),1,6,1.65);
  }
  for(const [r,t,c] of [[1.32,.046,black],[1.39,.015,brass],[2.17,.038,ink],[2.46,.029,rim],[2.53,.082,ink],[2.67,.043,brass]] as const){
    b.add(new T.TorusGeometry(r,t,6,spokes*2,PI),c,[0,spring,-.069]);
  }
  for(const [r,t,z,c] of [[.912,.106,-.142,black],[.847,.062,-.214,rim],[.796,.052,-.263,ink]] as const){
    b.cyl(r,r,t,c,[0,axle,z],[-half,0,0],64);
  }
  l.cyl(.727,.727,.014,'#ffdda3',[0,axle,-.294],[-half,0,0],64,1.18);
  b.add(new T.TorusGeometry(.761,.017,6,64),brass,[0,axle,-.292]);
  for(let i=0;i<60;i++){
    const a=i*PI/30, major=i%5===0, r=major?.589:.663;
    b.box(major?.041:.012,major?.164:.044,.022,black,[-r*Math.sin(a),axle+r*Math.cos(a),-.321],[0,0,a]);
    if(major) b.ball(.022,rim,[-.468*Math.sin(a),axle+.468*Math.cos(a),-.319],1,6);
  }
  const hand=(length:number,thickness:number,z:number)=>{
    const paint=new Paint();
    paint.b.box(thickness,length+.133,.023,ink,[0,(length-.133)/2,0]);
    paint.b.box(thickness*.93,thickness*.93,.024,ink,[0,length-.059,0],[0,0,PI/4]);
    const node=paint.finish();
    node.position.set(0,axle,z);
    p.group.add(node);
    return node;
  };
  const short=hand(.423,.079,-.357), long=hand(.612,.048,-.387);
  b.cyl(.083,.083,.145,brass,[0,axle,-.394],[-half,0,0]);
  const root=p.finish();
  root.position.set(arcadeX,0,galleryZ);
  root.name='Coach clock · Lantern Arcade';
  return {
    root,
    set(time:number) {
      short.rotation.z=time*PI/21600;
      long.rotation.z=time*PI/1800;
    },
  };
}
