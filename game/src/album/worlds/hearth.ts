import type {Builder} from '../../core/builder'
import {halos} from './air'
import {hoop,loft,ring,rod,surface} from './forms'
import {fireGlass} from './glaze'
import {tau,up,type Pin,type World} from './world'

export type Level=(w:World)=>number
const brass=0xb99556,coral=0xb63325,pottery=0xfce8c8,iron=0x36272b

export function flame(w:World,pins:Pin[],level:Level,cold=false,far=149){
  const edge=cold?0x2644ce:0xff3007,hot=cold?0x97f1ff:0xffc638
  const fire=fireGlass(w,edge,hot,w=>1.19+level(w)+.349*w.strength)
  w.piece('Glass tongues of fire',pins,(_,l)=>{
    for(let i=0;i<3;i++){
      const off=[.0,-.29,.239][i],height=[2.516,1.626,1.394][i]
      surface(l,i===0?0xffffff:0xffe29d,11,13,(u,v)=>{
        const r=Math.pow(Math.max(.0,Math.sin(v*3.1415926)),.55)*(.53-.36*v)*(i?.63:1)
        return [off+.173*Math.sin(v*7.71+i)+r*Math.cos(tau*u),v*height-.096,off*.31+.1*Math.sin(v*8.67+i)+r*Math.sin(tau*u)]
      },i?2.19:1.81)
    }
  },{far,cast:false,emission:fire,motion:(w,o,f)=>{
    const burn=level(w)
    const jitter=Math.sin(3.81*w.t+f)+.67*Math.sin(6.18*w.t-f)
    const width=burn**.73
    o.scale.set(width,burn*(.976+.16*jitter+.131*w.strength),width*.91)
    o.rotation.z=.136*jitter+.046*Math.sin(f+w.t*1.56)
    o.rotation.y=f+w.t*.419
  }})
  halos(w,w.offset(pins,0,.78,.31),cold?0x55e6ff:0xff9329,5.91,7.71,.52,level,far)
}

export function bowl(b:Builder,x:number,y:number,z:number,s=1,colour=pottery,stew=0xdb6528){
  loft(b,colour,[[0,.5*s],[.171*s,.647*s],[.47*s,.891*s],[.876*s,1.114*s],[.947*s,1.061*s],
    [.72*s,.891*s],[.26*s,.59*s]].map(([h,r])=>[h+y,r,r,x,z]),21)
  ring(b,coral,x,y+.811*s,z,1.094*s,1.094*s,.061*s)
  ring(b,coral,x,y+.674*s,z,1.021*s,1.021*s,.027*s)
  b.cyl(1.019*s,.83*s,.136*s,stew,[x,y+.804*s,z],undefined,17)
  for(let i=0;i<9;i++){
    const t=i*2.39996,r=s*(.21+.053*i)
    b.ball(.141*s,i%3?0x6c8f37:0xffdc89,[x+r*Math.cos(t),y+.876*s,z+r*Math.sin(t)],[1,.53,.671],5)
  }
  rod(b,[x+.26*s,y+.834*s,z-.11*s],[x+1.41*s,y+1.681*s,z-.33*s],.061*s,0xced1cc,7)
}

export function shade(b:Builder,l:Builder,x:number,y:number,z:number,s=1,cloth=0xffce6f){
  b.cyl(.326*s,.43*s,.17*s,brass,[x,y+.086*s,z],undefined,16)
  b.cyl(.064*s,.087*s,1.68*s,brass,[x,y+.96*s,z],undefined,9)
  b.ball(.31*s,iron,[x,y+.479*s,z],[1,1.21,1],11)
  l.cyl(.451*s,.834*s,.841*s,cloth,[x,y+1.84*s,z],undefined,17,1.79)
  ring(b,0x986135,x,y+1.42*s,z,.834*s,.834*s,.04*s)
  ring(b,0x986135,x,y+2.257*s,z,.461*s,.461*s,.029*s)
  b.ball(.097*s,brass,[x,y+2.36*s,z],1,7)
  rod(b,[x+.449*s,y+1.61*s,z],[x+.449*s,y+1.133*s,z],.017*s,brass)
  b.ball(.056*s,coral,[x+.449*s,y+1.122*s,z],1,6)
}

export function cup(b:Builder,x:number,y:number,z:number,s=1,colour=pottery){
  b.cyl(.416*s,.289*s,.711*s,colour,[x,y+.374*s,z],undefined,13)
  b.cyl(.381*s,.384*s,.044*s,0x4b2a24,[x,y+.711*s,z],undefined,13)
  ring(b,coral,x,y+.586*s,z,.394*s,.398*s,.023*s)
  hoop(b,colour,x+.317*s,y+.411*s,z,.29*s,.219*s,.067*s,-1.461,2.811,1,13)
}

export function candles(b:Builder,l:Builder,x:number,y:number,z:number,s=1,count=3){
  for(let i=0;i<count;i++){
    const a=x+s*i*.396,h=s*(.69+.151*Math.sin(i*2.13))
    b.cyl(.179*s,.19*s,.076*s,brass,[a,y+.038*s,z],undefined,11)
    b.cyl(.096*s,.123*s,h,pottery,[a,y+h*.5+s*.056,z],undefined,9)
    b.cyl(.013*s,.011*s,.126*s,iron,[a,y+h+.1*s,z],undefined,5)
    l.ball(.086*s,0xff961c,[a,y+h+.241*s,z],[.81,1.994,.813],7,2.47)
    l.cyl(.043*s,.051*s,.17*s,0xffec94,[a,y+h+.19*s,z],up,6,1.91)
  }
}
