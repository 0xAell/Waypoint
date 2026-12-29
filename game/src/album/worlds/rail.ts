import * as T from 'three'
import type {Builder} from '../../core/builder'
import {elevation,latitude} from '../../manhattan/line'
import {rod,wire,stem,Strokes,twig} from './forms'
import {pigment} from './pigment'
import {pin,plots,tilt,up,type Motion,type Pin,type World} from './world'

const iron=0x283345,steel=0x92939a,sleeper=0x584237,brass=0xc59059

export interface Rail {
  x:number
  reverse:boolean
  deck:number
  phase:number
}

/** Set the railheads on surveyed cross-street heights and align the
 * connecting steelwork on the interval between those two grade points. */
export function viaduct(w:World,lines:Rail[],colour:number,trim:number,wireline=true){
  const joints=[-3820,-3496,...Array.from({length:41},(_,i)=>latitude(97-i)),516,904]
  const supports:Pin[]=[],spans:Pin[]=[],trusses:Pin[]=[]
  for(const line of lines){
    for(let j=0;j<joints.length-1;j++){
      const start=joints[j],end=joints[j+1]
      const n=Math.ceil((end-start)/11)
      const dy=elevation(end)-elevation(start)
      const angle=Math.atan2(dy,end-start)
      const length=Math.hypot(end-start,dy)
      const point=(f:number,scale=1)=>{
        const e=pin(line.x,elevation(start)+f*dy+line.deck,start+(end-start)*f,-Math.PI/2)
        e.matrix.multiply(new T.Matrix4().makeRotationZ(angle)).scale(new T.Vector3(scale,1,1))
        return e
      }
      for(let k=0;k<n;k++)spans.push(point((k+.5)/n,length/n/10))
      const bays=Math.ceil((end-start)/46)
      for(let k=0;k<bays;k++)trusses.push(point((k+.5)/bays,length/bays/40))
    }
    for(const p of plots)if(!p.lane){
      for(const d of [-1,1]){
        const z=p.z+p.span*.216*d
        supports.push(pin(line.x,elevation(z),z,-Math.PI/2,[1,line.deck/8,1]))
      }
    }
  }
  w.piece('Pedestals with cross-bracing',supports,b=>{
    b.box(1.97,1.43,4.26,0x625659,[0,.327,0])
    b.box(2.11,.23,4.37,trim,[0,1.04,0])
    b.box(2.19,.39,4.47,colour,[0,6.66,0])
    for(const s of [-1,1]){
      b.box(.79,5.7,.76,colour,[0,3.831,s*1.11])
      b.box(1.06,.41,.99,trim,[0,1.31,s*1.11])
      b.box(.44,5.11,.811,iron,[0,3.964,s*1.11])
      b.box(.72,.39,.94,colour,[0,6.971,s*1.787])
      rod(b,[0,3.89,s*.99],[0,6.62,s*2.188],.149,colour,5)
      rod(b,[0,1.11,s*1.11],[0,4.41,-s*1.11],.146,colour,5)
    }
  },{pigment:pigment(w,'stone'),far:334})
  w.piece('Girder spans and porcelain insulators',trusses,(b,l)=>{
    for(const side of [-1,1]){
      const z=2.16*side
      b.box(40.03,.137,.37,colour,[0,-.34,z])
      b.box(40.03,.139,.34,colour,[0,-1.1,z])
      b.box(40.03,.093,.112,trim,[0,.72,z])
      for(let k=0;k<14;k++){
        const x=-20+40*k/14
        b.box(.099,1.13,.13,colour,[x,.19,z])
        rod(b,[x,-.37,z],[x+40/14,-1.08,z],.107,colour,4)
        rod(b,[x,-1.08,z],[x+40/14,-.37,z],.076,colour,4)
        if(k%7===0)l.box(.186,.142,.171,0xffaa47,[x,.81,z],undefined,1.36)
      }
    }
    if(wireline){
      b.box(.218,6.47,.248,iron,[0,2.92,-2.12])
      b.box(.18,.158,3.21,iron,[0,5.98,-.64])
      rod(b,[0,4.181,-2.1],[0,5.97,.057],.071,iron)
      for(let i=0;i<4;i++)b.cyl(.153,.161,.073,0xa1d1c4,[0,5.38+.133*i,0],undefined,6)
      b.box(40.07,.062,.071,iron,[0,5.287,0])
      for(const side of [-1,1])wire(b,[0,6.03,.73],[20*side,5.712,.73],.031,iron,.131,6)
    }
  },{far:337})
  w.piece('Sleepers and bright running edges',spans,b=>{
    b.box(10.017,.62,4.16,iron,[0,-.678,0])
    for(let i=0;i<10;i++)b.box(.29,.13,2.73,sleeper,[i-4.5,-.29,0])
    for(const z of [-.803,.803]){
      b.box(10.013,.23,.169,steel,[0,-.111,z])
      b.box(10.013,.069,.259,iron,[0,-.211,z])
    }
  },{far:369,pigment:pigment(w,'foil')})
}

export interface Run {
  position:(w:World)=>number
  spacing:number
  cars:number
  length:number
}

/** Only the carriage banking is shared. Each bogie samples its own
 * height on the same profile the railheads follow. Preserve the whole
 * train through each wrap by shifting a complete consist together. */
export function consist(lines:Rail[],run:Run,lead=false){
  const slots:Pin[]=[],wheel:number[]=[],phase:number[]=[],height:number[]=[],dir:number[]=[]
  const pitch=run.spacing
  for(const line of lines){
    const direction=line.reverse?-1:1
    for(let j=0;j<Math.ceil(4870/pitch);j++){
      const z=210-pitch*(j-.5)
      for(let i=lead?0:1;i<(lead?1:run.cars);i++){
        slots.push(pin(line.x,0,z,-Math.PI*.5*direction))
        wheel.push(-i*run.length)
        phase.push(line.phase+j*pitch)
        height.push(line.deck)
        dir.push(direction)
      }
    }
  }
  const motion:Motion=(w,o,_f,i,p)=>{
    const z0=p.matrix.elements[14]
    const d=dir[i]
    const travel=run.position(w)+phase[i]
    const t=travel-Math.floor((travel+pitch*.5)/pitch)*pitch+wheel[i]
    const z=z0+d*t
    const base=run.length*.32
    const a=elevation(z-base),b=elevation(z+base)
    o.position.set(t,(a+b)*.5+height[i],0)
    o.rotation.z=d*Math.atan2(b-a,base*2)
  }
  return {slots,motion,margin:pitch*.5+run.length*run.cars}
}

export function bogies(b:Builder,span=5.48){
  for(const s of [-1,1]){
    const x=s*span
    b.box(3.49,.36,2.17,iron,[x,.609,0])
    b.box(1.63,.469,2.36,iron,[x,.731,0])
    for(const j of [-1,1])for(const q of [-.94,.94]){
      const z=j*.816
      b.cyl(.442,.442,.28,iron,[x+q,.447,z],up,10)
      b.cyl(.39,.39,.087,steel,[x+q,.447,j*1.003],up,9)
      b.cyl(.241,.241,.173,iron,[x+q,.447,j*1.067],up,8)
      b.cyl(.133,.133,.081,brass,[x+q,.447,j*1.212],up,7)
    }
  }
}

export interface Sleeper {
  sides:number
  lower:number
  belt:number
  glass:number
  light:number
  power?:(w:World)=>number
}

export function sleepers(w:World,lines:Rail[],run:Run,o:Sleeper){
  const {slots,motion,margin}=consist(lines,run)
  const glow=o.power?w.lens(o.power):undefined
  w.piece('Overnight sleeper',slots,(b,l)=>{
    b.box(15.942,1.13,2.94,o.lower,[0,1.51,0])
    b.box(14.31,1.61,2.52,o.glass,[0,2.813,0])
    b.box(15.93,.34,2.94,o.sides,[0,3.74,0])
    b.box(16.11,.171,2.74,steel,[0,3.969,0])
    b.box(15.81,.12,2.24,iron,[0,4.076,0])
    b.box(16.76,2.87,2.42,iron,[0,2.338,0])
    // Glazing stands clear of the vestibules. Each sleeping compartment
    // has its own drawn curtain and a fall of yellow reading light.
    for(const side of [-1,1]){
      const z=side*1.391
      b.box(15.87,.138,.12,o.belt,[0,1.81,z*1.039])
      b.box(15.96,.119,.181,o.belt,[0,3.58,z])
      for(let k=0;k<9;k++){
        const x=(k-4)*1.418
        b.box(.197,1.68,.237,o.sides,[x-.706,2.794,z])
        const lit=k!==1&&k!==6
        if(lit)l.box(1.24,1.478,.128,o.light,[x,2.794,z],undefined,k%2?.89:1.191)
        b.box(.116,1.47,.137,o.sides,[x+.46,2.794,z+side*.096])
        b.box(.319,1.47,.157,o.sides,[x-.51,2.794,z+side*.091])
        if(k===1||k===6||k===4)b.box(.71,.74,.161,o.sides,[x,3.18,z+side*.087])
        b.box(1.41,.067,.139,o.lower,[x,3.23,z+side*.101])
      }
      for(const j of [-1,1]){
        b.box(1.611,2.47,.243,o.sides,[j*7.126,2.378,z])
        l.box(.872,.791,.089,o.light,[j*7.13,2.783,z+side*.096])
        rod(b,[j*7.74,1.25,z+side*.137],[j*7.74,3.437,z+side*.137],.042,steel,4)
        b.box(1.761,.13,.361,iron,[j*7.126,.942,z])
        b.box(.271,.191,2.79,iron,[j*7.9,.702,0])
      }
    }
    for(let i=0;i<3;i++)b.box(1.6,.36,1.41,steel,[-5+i*4.61,4.17,.12])
    bogies(b,5.326)
  },{emission:glow,motion,margin,far:258,pigment:pigment(w,'foil')})
}

export function electric(w:World,lines:Rail[],run:Run,o:Sleeper){
  const {slots,motion,margin}=consist(lines,run,true)
  w.piece('The night electric',slots,(b,l)=>{
    b.box(15.3,1.29,2.97,o.lower,[-.271,1.498,0])
    b.box(12.6,1.53,2.991,o.sides,[-1.23,2.754,0])
    b.box(15.73,.31,2.64,o.sides,[-.111,3.643,0])
    b.box(15.2,.24,1.85,steel,[-.19,3.86,0])
    b.box(11.16,.64,2.237,iron,[0,3.941,0])
    b.box(3.04,1.47,2.62,o.glass,[6.12,2.794,0])
    b.box(.32,1.59,2.873,iron,[7.587,2.802,0],tilt(.191))
    b.box(.331,1.053,2.39,0x32647b,[7.673,2.769,0],tilt(.191))
    b.box(.52,1.14,2.11,o.lower,[7.431,1.468,0])
    b.box(1.22,.18,3.052,iron,[7.21,.824,0])
    b.box(.27,.47,2.81,iron,[7.75,.591,0])
    b.box(.116,.86,2.831,o.sides,[-7.81,2.76,0])
    b.box(15.34,.19,3.112,o.belt,[-.204,2.031,0])
    const slats=new Strokes()
    for(const side of [-1,1]){
      const z=1.51*side
      for(let i=0;i<5;i++)b.box(1.33,.89,.054,iron,[-5.89+i*1.88,2.768,z])
      for(let j=0;j<6;j++)for(let k=0;k<5;k++)
        slats.band([-6.49+k*1.88,2.441+j*.124,z*1.03],[-5.31+k*1.88,2.441+j*.124,z*1.03],[0,.027,0])
      b.box(.37,1.49,.219,o.sides,[5.799,2.754,z*.94])
      b.box(.219,1.47,.118,o.lower,[7.297,2.754,z*.94],tilt(.171))
      b.box(1.47,1.34,.083,o.belt,[3.549,2.77,z])
      l.box(1.07,.793,.071,o.light,[3.543,2.793,z*1.033])
      l.ball(.207,0xffe7aa,[7.72,1.641,side*1.119],[1.3,1,1],8,2.91)
      b.cyl(.32,.32,.21,iron,[7.671,1.601,side*1.119],[0,Math.PI/2,0],9)
      {
        const z=side*.41
        rod(b,[-2.29,4.03,z],[-3.69,4.762,z],.054,iron)
        rod(b,[-3.69,4.762,z],[-2.56,5.217,z],.057,iron)
      }
    }
    b.box(.131,.107,1.74,brass,[-2.56,5.216,0])
    slats.merge(b,steel)
    for(const x of [-1.13,.431,1.76]){
      stem(b,iron,t=>[x,4.18+.34*Math.sin(t*Math.PI),-1.03+2.06*t],.061,9)
      twig(b,o.sides,[x,4.15,0],[x,4.34,0],.65,.56,9)
    }
    bogies(b,5.326)
  },{motion,margin,far:271,pigment:pigment(w,'foil')})
}
