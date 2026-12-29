import * as T from 'three'
import {Builder} from '../core/builder'
import {PI,brass,gold,rod,sides,type V3} from './joinery'

/** Annular moulding in the XY plane. The mounting face is at z. */
export function arch(b:Builder,x:number,y:number,z:number,r:number,w:number,depth:number,tint:string,
  a=0,c=PI,n=Math.ceil(6+8*Math.sqrt(r))){
  const s=new T.Shape()
  s.absarc(0,0,r+w,a,c,false)
  s.lineTo(r*Math.cos(c),r*Math.sin(c))
  s.absarc(0,0,r,c,a,true)
  s.closePath()
  b.extrude(s,depth,tint,[x,y,z],undefined,0,n)
}

export function roundel(b:Builder,x:number,y:number,z:number,r:number,tint:string,trim=brass){
  b.cyl(r,r,.033,trim,[x,y,z],[PI*.5,0,0],16)
  b.cyl(.892*r,.892*r,.036,tint,[x,y,z+.011],[PI*.5,0,0],16)
  for(let j=0;j<8;j++){
    const a=j*PI*.25
    b.box(.157*r,.434*r,.021,trim,[x-.52*r*Math.sin(a),y+.52*r*Math.cos(a),z+.039],[0,0,a])
  }
  b.cyl(.216*r,.243*r,.023,gold,[x,y,z+.049],[PI*.5,0,0],10)
}

// Leaded rectangular lights topped with a fan. The hand-placed bars sit
// in front of the glass and follow the radius exactly.
export function fan(b:Builder,g:Builder,x:number,y:number,z:number,r:number,bottom:number,
  paint:string,lead:string,pane:string,n:number){
  const q=new T.Shape()
  q.moveTo(-r,bottom-y);q.lineTo(r,bottom-y)
  q.lineTo(r,0);q.absarc(0,0,r,0,PI,false);q.closePath()
  g.extrude(q,.022,pane,[x,y,z],undefined,0,31)
  const f=z+.045,heavy=r*.012
  const point=(a:number,d:number):V3=>[x+d*Math.cos(a),y+d*Math.sin(a),f]
  for(let j=1;j<n;j++){
    const a=PI*j/n
    rod(b,point(a,r*.16),point(a,r),j%2?heavy*.481:heavy*.776,lead,true)
    const u=x+r*(2*j/n-1)
    b.box(heavy,y-bottom,heavy,lead,[u,(y+bottom)*.5,f])
  }
  for(const span of [.166,.437,.82,.984])arch(b,x,y,f-.009,r*span,heavy,.026,lead)
  b.box(r*2.076,heavy*2.37,.063,paint,[x,y,f+.023])
  b.box(r*2.076,heavy*1.93,.061,paint,[x,bottom,f+.028])
  for(const s of sides)b.box(heavy*1.291,y-bottom,.051,paint,[x+s*r,(y+bottom)*.5,f])
  arch(b,x,y,f-.012,r,.03*r,.057,paint)
  roundel(b,x,y,f+.035,r*.129,paint,lead)
}
