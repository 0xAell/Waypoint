import { clamp, smooth } from '../core/math.ts';
import { span } from './course.ts';
import { laneWidth } from './entrance.ts';

// All dimensions are in metres along the runner (m) and across it (x).
// The solid furniture and its floor plan must agree after any rebase.
export const seating=(bay:number,number:number)=>(bay+number*7)%6;
export const hasSeat=(variant:number,side:number)=>
  side<0?variant%3===1:variant%2===0||variant===3;
// People keep one end of a bench. Their knees, the cushions and the
// target for a greeting all use the same absolute addresses.
const tables = new Map([[1,0],[4,1],[9,2],[14,3]]);
export function regularAt(bay:number,variant:number) {
  const index=tables.get(bay%20);
  if(bay<0||index===undefined)return;
  const side=hasSeat(variant,1)?1:hasSeat(variant,-1)?-1:0;
  if(side)return {index,side,pad:index%2?1:-1};
}

export function hasTerrace(bay:number){
  return bay>=0 && [0,6,12].includes(bay%20);
}
export const outerRail=6.274, bevel=.853;
export const finderX=outerRail-.495, finderM=3;
const jamb=2.086, shoulder=.56;

export function stopAtJamb(offset:number,side:number,distance:number){
  // Both the near and far wall meet a full-width column. You must be
  // back inside its foot before you can walk on to either adjacent bay.
  if(side<=jamb||offset<shoulder-.0001||offset>span/2-shoulder+.0001)return distance;
  return clamp(distance,shoulder-offset,span/2-shoulder-offset);
}

// The rail, books and cases are all at the perimeter. The small radii
// let a shoulder slide around each end instead of catching on the corner.
export function clearance(m:number,sign:number,line:{at(bay:number):number}) {
  if(m<=-5.72)return laneWidth(-m);
  const bay=Math.floor((m+6)/span),at=m-bay*span;
  const variation=seating(bay,line.at(bay));
  const near=Math.min(Math.abs(at),6-Math.abs(at));
  const terrace=hasTerrace(bay);
  if(terrace&&sign>0&&at>=shoulder-1e-6&&at<=6-shoulder+1e-6){
    const edge=outerRail-.366;
    const angle=Math.abs(at-finderM);
    const corners=edge-Math.max(0,angle-(3-bevel-.37));
    const base=finderX-.692+Math.max(0,angle-.14);
    return Math.min(corners,base);
  }
  let d=m<-3?laneWidth(-m)+.864*smooth(-5.72,-3,m):2.394;
  d=Math.min(d,jamb+Math.max(0,near-shoulder)*.76);
  const solid=(pos:number,half:number,cut:number,slope=.79)=>{
    d=Math.min(d,cut+slope*Math.max(0,Math.abs(at-pos)-half));
  };
  if(hasSeat(variation,sign)){
    solid(-3,1.212,1.673);
    const guest=regularAt(bay,variation);
    if(guest?.side===sign)solid(-3-.63*guest.pad,.356,1.38);
  }
  else if(sign<0)solid(-3,1.546,2.032);
  if(sign<0){
    // The case is turned towards the approaching rider. Keep its inner
    // edge solid, including the little feet behind the centre of the print.
    solid(2.398,.391,1.482,.612);
    solid(-5.308,.294,1.708);
    solid(4.55,.285,1.701);
  }else if(variation%3!==2&&!terrace)solid(.94,.312,1.697);
  return d;
}
