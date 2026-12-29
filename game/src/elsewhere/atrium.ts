import * as T from 'three'
import {Builder} from '../core/builder'
import {pin,scatter,type Pin} from './props'
import type {Tower} from './canopy'
import type {Site} from './site'

/** Rounded rectangular deck with flat fronts for doors and stoops.
 * Y runs from the underside to the roof. UVs follow the full perimeter. */
export function plate(radius=.27){
  const p:number[]=[],n:number[]=[],uv:number[]=[],idx:number[]=[]
  const quarter=Math.PI*.5
  const length=8*(1-radius)+Math.PI*2*radius
  const ring:{x:number,z:number,nx:number,nz:number,u:number}[]=[]
  for(const [i,[sx,sz]] of [[1,1],[1,-1],[-1,-1],[-1,1]].entries()){
    for(let j=0;j<=5;j++){
      const a=(i+j/5)*quarter,nx=Math.sin(a),nz=Math.cos(a)
      const u=(i*length*.25+j/5*quarter*radius)/length
      ring.push({x:sx*(1-radius)+nx*radius,z:sz*(1-radius)+nz*radius,nx,nz,u})
    }
  }
  ring.push({...ring[0],u:1})
  for(const [i,{x,z,nx,nz,u}] of ring.entries()){
    const a=p.length/3
    for(const h of [0,1]){
      p.push(x,h,z)
      n.push(nx,0,nz)
      uv.push(u,h)
    }
    if(i<ring.length-1)idx.push(a,a+2,a+1,a+1,a+2,a+3)
  }
  for(const h of [0,1]){
    const center=p.length/3
    p.push(0,h,0)
    n.push(0,h*2-1,0)
    uv.push(.5,-1)
    for(const [i,{x,z,u}] of ring.entries()){
      p.push(x,h,z)
      n.push(0,h*2-1,0)
      uv.push(u,-1)
      if(i<ring.length-1)idx.push(center,center+1+i+(1-h),center+1+i+h)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
}

export const porcelain=0xe7ece9,silver=0x9aadaf,brass=0xd99d63,
  floor=0x313a45,charcoal=0x263646
export function atriums(site:Site,places:Tower[],glass:T.Material){
  const halls:Pin[]=[],lids:Pin[]=[],light:Pin[]=[],lips:Pin[]=[],plinths:Pin[]=[]
  for(const t of places){
    if(t.side>3)continue
    const {x,y,z,rx,rz,deck,seed,finish}=t
    const tag=new T.Color().setRGB(finish,seed%617+1,-Math.ceil(deck/5.12))
    halls.push(pin(x,y-1.16,z,0,[rx-1.07,deck+.61,rz-1.07],tag))
    lids.push(pin(x,y+deck-.87,z,0,[rx,.79,rz],new T.Color(porcelain)))
    lips.push(pin(x,y+deck-.28,z,0,[rx+.12,.53,rz+.12],new T.Color(silver)))
    lips.push(pin(x,y+deck-.967,z,0,[rx-.32,.14,rz-.32],new T.Color(floor)))
    const bulb=new T.Color(finish===2||finish===5?0xffb370:0x98ebff).multiplyScalar(.94+site.light.dark*2.28)
    light.push(pin(x,y+deck-.451,z,0,[rx+.021,.116,rz+.021],bulb))
    plinths.push(pin(x,y-.78,z,0,[rx-.85,.97,rz-.85],new T.Color(charcoal)))
  }
  const piece=plate()
  const skin=new Builder('indexed').add(plate(),0xffffff).geometry()
  scatter(site,'Atriums',piece,glass,halls,{far:642,cast:true,mirror:true})
  scatter(site,'Planted decks',skin,site.paint,lids,{far:493,cast:true,mirror:true})
  scatter(site,'Aluminium rails',skin,site.paint,lips,{far:279,mirror:true})
  scatter(site,'Raised thresholds',skin,site.paint,plinths,{far:136})
  scatter(site,'Garden lighting',skin,site.lit,light,{far:388,mirror:true})
}
