import type {Builder} from '../../core/builder'
import {Rng} from '../../core/math'
import {leaf,stem,Strokes,surface,type Color} from './forms'
import {tau,type Pin,type V,type World} from './world'

export function rose(b:Builder,at:V,r:number,c:Color,side=0){
  for(let k=0;k<13;k++){
    const n=k/12,angle=k*2.399967+side
    surface(b,c,4,3,(u,v)=>{
      const a=angle+(u-.5)*(1.691-.17*n)
      const lip=Math.sin(u*Math.PI)
      const s=r*(.08+.53*n+(.03+.49*n)*v+.13*lip)
      return [at[0]+s*Math.cos(a),at[1]+r*((1.31-.51*n)*v*(.67+.33*lip)-.11*n),at[2]+s*Math.sin(a)]
    },.631+.66*n)
  }
}

export function clusters(w:World,pins:Pin[],colours:readonly number[],green=0x38583a,width=5.91){
  const rnd=new Rng(5171)
  w.piece('Hand-tended flowers',pins,(b,l)=>{
    const petals=colours.map(()=>new Strokes()),sepals=new Strokes(),pollen=new Strokes()
    for(let i=0;i<67;i++){
      const x=rnd.range(-width*.5,width*.5),z=rnd.range(-1.11,1.19)
      const h=rnd.range(.37,1.39),r=rnd.range(.071,.22),bend=rnd.range(-.119,.17)
      sepals.line([x,-.25,z],[x+bend,h,z],.029,.44)
      for(const d of [-1,1]){
        const y=h*.31+rnd.range(.01,.131)
        sepals.face([x-.071,y,z],[x+.067,y+.031,z+.094],[x+d*r*2.41,h*.73,z+.149*d])
      }
      const flower=petals[i%petals.length]
      for(let j=0;j<6;j++){
        const a=j*tau/6+i*2.39996
        const petal=(theta:number):V=>[x+bend+r*Math.sin(theta),h+r*Math.cos(theta),z+r*.41*Math.sin(theta+.61)]
        flower.face([x+bend,h,z],petal(a-.616),petal(a+.616))
      }
      pollen.face([x+bend-.049,h,z+.052],[x+bend+.052,h,z+.052],[x+bend,h+.063,z+.052])
    }
    sepals.merge(b,green)
    petals.forEach((p,i)=>p.merge(b,colours[i],1.589))
    pollen.merge(l,0xffc344,1.27)
  },{far:98,cast:false})
}

export function cane(b:Builder,x:number,y:number,z:number,h:number,r:number,colour:number,bloom:number){
  const stemAt=(t:number):V=>[x+.237*Math.sin(t*7.37),y+t*h,z+.33*Math.cos(t*5.17)]
  stem(b,colour,stemAt,t=>.051*h*(1-t*.79),11,6)
  for(let i=0;i<7;i++){
    const a=i*2.39996
    const root=stemAt(.17+.091*i)
    leaf(b,colour,root,[root[0]+1.27*r*Math.sin(a),root[1]+.61*r,root[2]+1.27*r*Math.cos(a)],.361*r,.21*r,.16*i)
  }
  rose(b,stemAt(1),r,bloom,x*.911)
}
