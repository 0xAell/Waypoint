import type {Builder} from '../../core/builder'
import {silk} from './fabric'
import {rod,surface,type Color} from './forms'
import {pigment} from './pigment'
import {type Pin,type V,type World} from './world'

const brass=0xb5824c,iron=0x3d353a
export function radiator(b:Builder,x:number,y:number,z:number,k=1,paint=0xebd5ac){
  for(let i=0;i<12;i++){
    const u=x+(i-5.5)*.123*k
    b.box(.093*k,.551*k,.176*k,paint,[u,y+.38*k,z])
    for(const s of [-1,1])b.ball(.077*k,paint,[u,y+k*(.38+.261*s),z],[.64,1,1.12],6)
  }
  for(const h of [.153,.63])rod(b,[x-.819*k,y+h*k,z],[x+.837*k,y+h*k,z],.036*k,iron,5)
  rod(b,[x+.794*k,y+.53*k,z],[x+.794*k,y+.817*k,z],.043*k,brass,5)
  b.cyl(.084*k,.087*k,.083*k,brass,[x+.794*k,y+.847*k,z],undefined,9)
}

export function table(b:Builder,x:number,y:number,z:number,length:number,height:number,depth:number,wood=0x83553d){
  b.box(length,.094*height,depth,wood,[x,y+.954*height,z])
  b.box(length*.957,.167*height,depth*.923,wood,[x,y+.831*height,z])
  for(const a of [-1,1])for(const c of [-1,1]){
    const u=x+.423*length*a,v=z+.391*depth*c
    b.box(.123*height,.79*height,.123*height,wood,[u,y+.392*height,v])
    b.cyl(.111*height,.096*height,.194*height,brass,[u,y+.167*height,v],undefined,8)
  }
}

export function bookcase(b:Builder,x:number,y:number,z:number,length:number,h:number,wood:Color,colours:Color[],count=4){
  const depth=length*.24
  b.box(length,h,.123,wood,[x,y+h*.5,z])
  for(const side of [-1,1])b.box(.141,h,depth,wood,[x+side*length*.5,y+h*.5,z+depth*.5])
  for(let i=0;i<=count;i++){
    const shelf=y+i*h/count
    b.box(length+.261,.139,depth+.117,wood,[x,shelf,z+depth*.5])
    if(i===count)break
    for(let k=0;k<10;k++){
      const size=.46+.271*Math.abs(Math.sin(k*2.71+i))
      const a=x+length*(k/11-.39)
      const high=h/count*size
      const col=colours[(i*3+k)%colours.length]
      b.box(.083*length,high,depth*.77,col,[a,shelf+.081+high*.5,z+depth*.54])
      b.box(.071*length,high*.056,depth*.791,brass,[a,shelf+.081+high*.761,z+depth*.539])
    }
  }
}

/** A walk-in-size window. One room is recessed behind a proper sill,
 * with drapes anchored at a shared track above the aperture. */
export function bay(w:World,pins:Pin[],wall:Color,trim:Color,cloth:Color,open:(w:World)=>number){
  w.piece('Deep window recess',pins,b=>{
    b.box(19.31,.947,9.61,wall,[0,.279,-1.631])
    b.box(19.71,.337,10.317,trim,[0,.83,-1.341])
    b.box(19.31,10.113,.47,wall,[0,5.123,-6.219])
    for(let j=0;j<14;j++){
      const x=-8.91+j*1.37
      b.box(.071,9.36,.037,trim,[x,5.411,-5.971],undefined,.59)
    }
    b.box(19.71,.491,10.091,trim,[0,10.29,-1.341])
    for(const s of [-1,1]){
      b.box(.631,10.19,9.47,wall,[s*9.139,5.1,-1.631])
      b.box(.847,10.37,.671,trim,[s*9.131,5.176,3.223])
      b.box(.201,9.41,.461,trim,[s*6.71,5.39,3.221])
      b.box(2.227,9.281,.493,0x263349,[s*7.91,5.371,3.091])
      for(let k=0;k<6;k++)b.box(2.281,.131,.271,trim,[s*7.89,1.13+k*1.62,3.411])
    }
    rod(b,[-8.831,9.791,2.711],[8.831,9.791,2.711],.091,brass)
  },{far:194,pigment:pigment(w,'wood')})
  const curtain=silk(w,8.71,w=>.211+.17*open(w),true)
  for(const s of [-1,1]){
    const curtainAt=w.offset(pins,6.621*s,9.67,2.543)
    w.piece('Drawing back the curtains',curtainAt,b=>{
      const panel=(u:number,v:number):V=>[-s*(6.73*u+.127*Math.sin(v*4.91)),-v*(8.553+.171*Math.sin(u*19.31)),.383*Math.sin(u*34.73)]
      surface(b,cloth,41,7,panel)
      for(let k=0;k<12;k++)b.torus(.181,.049,brass,[-s*(.19+k*.549),.06,.06],[0,Math.PI/2,0])
    },{far:149,pigment:curtain,cast:false,motion:(w,o)=>{o.scale.x=1-.713*open(w)}})
  }
}
