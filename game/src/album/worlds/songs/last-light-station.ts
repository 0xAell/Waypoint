import * as T from 'three'
import {halos} from '../air'
import {banks,belt,scree} from '../flora'
import {bars,hoop,ring,rod,stem,Strokes,surface} from '../forms'
import {fireGlass} from '../glaze'
import {brilliant,enamel} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const charcoal=0x182339,snow=0xe6edff,steel=0x5c7397,red=0xff323e,blue=0x37acff,gold=0xffb436
const nova=(w:World)=>w.cue(72.391,79.39)*(1-w.cue(82.731,95.63))+w.cue(129.71,137.31)*(1-w.cue(140.661,153.41))
const cold=(w:World)=>w.cue(51.717,65.17)
const dark=(w:World)=>w.cue(152.891,164.77)*(1-.61*w.cue(188.43,198.291))
const hearts=(w:World)=>w.cue(165.63,168.71)
const energy=(w:World)=>.219+.71*(1-cold(w))+.941*nova(w)-.193*dark(w)

function core(w:World,site:Pin[]){
  const shells=site.flatMap(p=>Array.from({length:32},()=>p))
  // Each fragment follows the radius through the centre of its own
  // curved patch. Together the 32 faces close into one luminous shell.
  const tone=fireGlass(w,0xb21108,0xffe192,w=>.071+1.11*energy(w))
  for(let row=0;row<4;row++){
    const q=(row+.5)*Math.PI/4
    const dirY=Math.cos(q),dx=Math.sin(q)
    const pins=shells.filter((_,i)=>Math.floor((i%32)/8)===row)
    w.piece('Solar arc '+row,pins,(b,l)=>{
      const patch=(u:number,v:number,r:number):V=>{
        const a=(u-.5)*tau/8*.993+(v-.5)*.237
        const t=(row+.003+v*.992)*Math.PI/4
        return [r*Math.sin(t)*Math.sin(a),r*Math.cos(t),r*Math.sin(t)*Math.cos(a)]
      }
      surface(l,gold,7,7,(u,v)=>patch(u,v,5.19),2.17)
      surface(b,charcoal,6,6,(u,v)=>patch(u,v,5.13))
      for(const s of [0,1]){
        surface(b,red,7,1,(u,v)=>patch(s,u,5.21-.19*v))
        stem(l,gold,t=>patch(t,s,5.231),.073,9,4,2.11)
      }
    },{far:151,emission:tone,cast:false,motion:(w,o,f,i)=>{
      const a=(i%8)*tau/8+.079*w.t
      const force=nova(w),d=(.61*cold(w)+3.81*force+.49*dark(w))*(1+.211*Math.sin(i*1.79+q))
      o.position.set(d*dx*Math.sin(a),d*dirY,d*dx*Math.cos(a))
      o.rotation.set(.191*force*Math.sin(i+f),a,.39*force*Math.cos(1.71*i+f),'YXZ')
      o.scale.setScalar(1-.943*dark(w))
    }})
  }
  w.piece('Supernova core',site,(_,l)=>{
    l.ball(3.91,0xffffff,[0,0,0],1,21,3.83)
    const rays=new Strokes()
    for(let j=0;j<103;j++){
      const a=j*2.39996
      const x=Math.sin(a),y=Math.cos(a),r=7.91+4.311*Math.sin(j*7.477)
      rays.band([x*3.711,y*3.711,0],[x*r,y*r,-.617],[.076*y,-.076*x,0],.031)
    }
    rays.merge(l,0xffcb81,3.1)
  },{far:153,emission:w.lens(w=>1.61*nova(w)),motion:(w,o)=>{o.scale.setScalar(nova(w));o.rotation.z=w.t*.13}})
  halos(w,site,0xff8c36,56,43,.647,energy,161)
  halos(w,site,0xffddb3,81,4.17,.661,nova,159)
  w.glow(site,gold,24.13,w=>2.41*energy(w))
}

function laboratory(w:World,site:Pin[]){
  w.piece('Solar winter station',site,(b,l)=>{
    b.cyl(6.14,7.69,2.17,charcoal,[0,.63,0],undefined,8)
    ring(l,blue,0,1.71,0,6.14,6.14,.139,1.71,8)
    for(const s of [-1,1]){
      const x=s*10.14
      b.box(3.17,2.13,6.19,steel,[x,.713,0])
      b.box(3.29,.171,6.31,snow,[x,1.83,0])
      for(const z of [-1.31,1.31]){
        bars(b,charcoal,[x,1.37,z],[x-s*.71,16.61,z],.491)
        for(let j=0;j<6;j++)bars(b,steel,[x-s*(.071+j*.111),1.91+2.441*j,z],
          [x-s*(.169+j*.111),4.239+2.441*j,-z],.19)
      }
      hoop(b,steel,0,11.31,0,9.31,9.31,.541,s>0?-.57:Math.PI-.57,1.14)
      hoop(l,s>0?blue:red,0,11.31,.531,9.371,9.371,.107,s>0?-.57:Math.PI-.57,1.14,1.41)
      rod(b,[x,15.31,0],[x,22.71,0],.117,steel)
      l.ball(.171,red,[x,22.83,0],1,7,1.83)
    }
  },{far:226,pigment:pigment(w,'foil')})
  for(const s of [-1,1]){
    const pulse=(w:World)=>.071+hearts(w)*(.77+.187*Math.sin(w.t*3.17+.34*s))
    const at=w.offset(site,s*2.17,4.391,5.37)
    w.piece('Twin reserves',at,(_,l)=>{
      brilliant(l,s<0?blue:red,[0,0,0],[1.67,2.19,1.43],7)
    },{far:147,emission:enamel(w,w=>2.91*pulse(w)),motion:(w,o)=>o.scale.setScalar(.41+.71*pulse(w))})
    halos(w,at,s<0?blue:red,13,12,.71,pulse)
  }
}

export const lastLightStation:Place={
  number:17,id:'if-the-sun-burns-out-tonight',name:'Last Light Station',accent:'#64bdff',duration:234.266,
  description:'Thirty-two pieces of a failing star pull apart over the ice, leaving two small lights beating together.',
  setting:{
    light:[[0x22122b,0xf55f24,0x894036,0xffba4a,.791,.231],[0x031128,0x235677,0x1b354e,0x48a3f6,.99,.071],
      [0x080c24,0x424997,0x283968,0x9cb6fb,.977,.119]],
    sky:'eclipse',air:'snow',ground:['ice',0x0f2033,0x4285a1],horizon:['shelf',0x162f46,0x536e87],
    lamps:'mast',wet:.89,overcast:.26,haze:3.74,scale:1.31,bearing:-.517,changes:[.193,.271,.771,.877],
  },
  *build(w){
    const stations=w.row(p=>p.feature()&&p.at(27.49,p.sign*14.07,1,-.51,p.outer?.19:-.19))
    core(w,w.offset(stations,0,11.31,0))
    laboratory(w,stations)
    yield
    scree(w,banks(w,3),[0x354767,0x567486,0x243756],true)
    const splinters=belt(w,3,41.39,7.791,.719,1.69)
    w.piece('Permafrost',splinters,(_,l)=>{
      for(let i=0;i<4;i++)brilliant(l,0x94d2ff,[i*1.17-2,.83,0],[1.91,4.391+2.27*Math.sin(i*3.91),1.71],5,.131*i)
    },{emission:enamel(w,w=>.51+.79*cold(w)),far:151})
    mist(w,0x76bcff,.29,w=>.241+cold(w),6.73)
    const warmth=new T.Color(0xff893c)
    w.play(w=>{
      w.site.light.horizon.lerp(warmth,.61*nova(w))
      w.site.light.intensity+=.93*nova(w)
      w.brush.sparks.value=.137+1.21*cold(w)
    })
  },
}
