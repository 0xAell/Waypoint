import {rod,Strokes,triangle} from './forms'
import {pigment} from './pigment'
import type {Pin,V,World} from './world'

/** Bent spars, four cloth panels and a bow-strung tail. */
export function kites(w:World,posts:Pin[],body:number,wing:number,streamer:number,lift:(w:World)=>number,span=1){
  const rail=0x77452d,white=0xffe2b1
  const k=w.offset(posts,0,0,0,span)
  const points:V[]=[[0,1.819,-.16],[1.739,.39,-.22],[0,-2.28,-.08],[-1.739,.39,-.22]]
  w.piece('Wax paper and bent bamboo',k,b=>{
    for(let i=0;i<4;i++){
      triangle(b,[body,wing,body,streamer][i],points[i],points[(i+1)%4],[0,.39,.23])
      rod(b,[0,.39,.261],points[i],.029,rail,5)
      rod(b,points[i],points[(i+1)%4],.017,white,4)
    }
    const tape=new Strokes()
    let p=points[2]
    for(let i=1;i<=32;i++){
      const f=i/32
      const q:V=[-(f*4.91)+.57*Math.sin(f*11.3),-2.28-4.817*f-.43*Math.sin(7.17*f),-.08-.71*Math.sin(f*7.741)]
      tape.line(p,q,.081)
      if(i%4===2){
        const [x,y,z]=q
        for(const s of [-1,1])triangle(b,s<0?wing:body,q,[x+s*.477,y-.371,z],[x+s*.39,y+.113,z-.11])
      }
      p=q
    }
    tape.merge(b,streamer)
  },{far:216,pigment:pigment(w,'cloth'),margin:13,motion:(w,o,f)=>{
    o.rotation.set(-.31+.21*Math.sin(.831*w.t+f),.331*Math.sin(f+w.t*.497),-.43+.17*Math.cos(.691*w.t+f))
    o.position.set(2.71*Math.cos(w.t*.31+f)+3.79*lift(w),2.71*lift(w)+.981*Math.sin(w.t*.476+f),.53*Math.sin(.41*w.t+f))
  }})
}
