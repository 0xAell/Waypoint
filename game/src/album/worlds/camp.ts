import type {Builder} from '../../core/builder'
import {Rng} from '../../core/math'
import {grass} from './flora'
import {boulder,rod,stem,surface,twig} from './forms'
import {flame,type Level} from './hearth'
import {vapour} from './mist'
import {pigment} from './pigment'
import {tau,type Pin,type V,type World} from './world'

export function firepit(w:World,pins:Pin[],level:Level,cold=false){
  w.piece('Pebble hearth',pins,(b,l)=>{
    const r=new Rng(1813)
    b.cyl(1.43,1.74,.36,0x332729,[0,-.086,0],undefined,14)
    const coal=cold?0x85cfff:0xff4817
    l.cyl(1.176,1.21,.117,coal,[0,.114,0],undefined,13,1.41)
    for(let j=0;j<17;j++){
      const a=j*tau/17
      const x=Math.cos(a),z=Math.sin(a)
      const c=r.range(.79,1.13)
      boulder(b,j%2?0x716253:0x746e68,[1.589*x,.17,1.589*z],[.47*c,.53*c,.51*c],912+j*371,6)
      if(j%2===0){
        twig(b,j%4?0x5c392b:0x3b2924,[1.09*x,.191,1.09*z],[-.44*x,r.range(.86,1.31),-.44*z],.219,.129,6)
        twig(l,coal,[.34*x,.671,.34*z],[-.391*x,.74,-.391*z],.147,.033,6)
      }
    }
  },{far:171,pigment:pigment(w,'stone'),emission:w.lens(level)})
  flame(w,w.offset(pins,0,.31,0,1.36),level,cold)
  const scatter:Pin[]=[]
  for(let j=0;j<7;j++)scatter.push(...w.offset(pins,.77*Math.sin(tau*j/7),.23,.77*Math.cos(tau*j/7),.69))
  flame(w,scatter,level,cold,92)
  vapour(w,'Thread of smoke',w.offset(pins,0,.89,0),0x8e8a91,3.67,9.46,.31,level)
  w.glow(w.offset(pins,0,1.31,0),cold?0x67bdff:0xff8a42,8.941,w=>level(w)*(2.91+.121*Math.sin(w.t*3.51)))
}

export function chair(b:Builder,canvas:number,frame:number){
  for(const s of [-1,1]){
    rod(b,[s*.741,-.09,-.81],[s*.741,.981,.633],.063,frame)
    rod(b,[s*.741,-.09,.781],[s*.741,1.94,-.951],.063,frame)
    b.box(.14,.071,1.141,frame,[s*.741,.98,.051])
    rod(b,[s*.741,.413,-.18],[s*.741,.976,-.42],.051,frame)
  }
  const cloth=(u:number,v:number):V=>[(u-.5)*1.43,.741+1.171*v*v-.213*Math.sin(u*Math.PI),.673-1.614*v]
  surface(b,canvas,8,8,cloth)
  for(const h of [.004,.997])rod(b,cloth(0,h),cloth(1,h),.061,frame)
  for(let i=0;i<5;i++)stem(b,0xe8d9b1,t=>cloth(.114+i*.191,t),.036,8,4)
}

export function grassShoulder(w:World,pins:Pin[],tones:readonly number[],h=.49){
  w.piece('Grass verge',pins,b=>grass(b,4321,[0,-.081,0],[3.84,h,1.91],tones,241),{
    far:88,cast:false,reflect:false,
  })
}
