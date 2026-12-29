import {Rng} from '../../core/math'
import {Strokes,surface} from './forms'
import type {Pin,World,V} from './world'

/** A curling offshore breaker with a return lip. Foam rolls down the
 * far face while the open end dies into the harbour at both ends. */
export function breaker(w:World,pins:Pin[],height:(w:World)=>number,tones:readonly number[],foam=0xc5f6f1){
  function point(u:number,v:number):V{
    const scale=Math.pow(Math.max(0,Math.sin(u*Math.PI)),.71)
    const crest=(.9+.11*Math.cos(u*11.67)+.067*Math.cos(u*21.7))*scale
    const x=(u-.5)*24
    const y=(1-Math.cos(v*Math.PI*1.19))*4.21*crest-.69
    const z=scale*(v*6.41-3.73*Math.sin(3.86*v)+.61*Math.sin(6.81*u))-.5
    return [x,y,z]
  }
  const water=w.lens(w=>.366+.29*height(w)+.13*w.strength)
  w.piece('Breakers · curling lip',pins,(b,l)=>{
    const n=tones.length
    for(let i=0;i<n;i++)surface(b,tones[i],28,4,(u,v)=>point(u,(i+v)/n))
    surface(l,foam,61,2,(u,v)=>{
      const f=.787+.071*Math.sin(u*44)*Math.sin(17.91*u)+.092*v
      const p=point(u,f)
      p[1]+=.09
      return p
    })
    const flecks=new Strokes(),r=new Rng(18248)
    for(let i=0;i<139;i++){
      const u=r.next(),v=r.range(.681,1)
      const [x,y,z]=point(u,v)
      const a=x+r.range(-.31,.31),h=y+r.range(.061,.697),c=z+r.range(-.38,.41)
      flecks.line([a,h,c],[a+r.range(.041,.271),h+r.range(-.1,.11),c+.161],r.range(.017,.067),.31)
    }
    flecks.merge(l,foam,1.28)
  },{far:196,cast:false,emission:water,motion:(w,o,f)=>{
    const amount=height(w)
    o.scale.y=.114+amount*.891+.056*Math.sin(w.t*.813+f)
    o.position.z=1.27*Math.sin(w.t*.63+f)+amount*.49
    o.rotation.y=.069*Math.sin(w.t*.271+f)
    o.position.y=-.569+.14*amount
  }})
}
