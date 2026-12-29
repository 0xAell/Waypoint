import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {skyline} from './roofline'
import {pin,scatter,type Pin,type V} from './props'
import {sash} from './sash'
import type {Site} from './site'
import type {Plot} from './boulevard'

export function podium(p:Plot){
  return p.kind==='gallery'?9.17:p.kind==='theatre'?7.53:p.kind==='tower'?6.16:p.kind==='terrace'?3.91:4.82
}

export function rise(p:Plot){
  return p.kind==='loft'?3.84:p.kind==='terrace'?3.04:p.kind==='tower'?3.74:3.39
}

export function frontAt(p:Plot,u:number,height:number,out:number,scale:number|V=1,tint?:T.Color){
  const side=p.side===2?1:-1
  return pin(p.front+side*out,p.y+height,p.z-side*u,p.yaw,scale,tint)
}

/** Make room for every existing street tree under a cantilever.
 * The physical post stays where it is, including on the night run. */
export function canopyDepth(p:Plot,timber:Pin[],radius:number){
  let span=4.19
  for(const tree of timber){
    const m=tree.matrix.elements
    if(Math.abs(m[14]-p.z)>radius+1.03)continue
    const reach=(m[12]-p.front)*(p.side===2?1:-1)
    if(reach>0)span=Math.min(span,Math.max(1.71,reach-.96))
  }
  return span/4.19
}

function sections(p:Plot){
  const n=p.floors
  if(p.kind==='tower')return [[6,1,1],[8,.87,.84],[n-18,.66,.68],[4,.48,.49]]
  if(p.kind==='hotel')return [[8,1,1],[n-8,.83,.81]]
  if(p.floors>=11)return [[n-2,1,1],[2,.87,.84]]
  return [[n,1,1]]
}

const limestone=0xd6c6a7,stone=0xa59884,clay=0x8c5941,black=0x302f32,brass=0xba8b48

export function masonry(site:Site,plots:Plot[],rooms:T.Texture){
  const walls:Pin[]=[],bands:Pin[]=[],piers:Pin[]=[],crown:Pin[]=[],lights:Pin[]=[]
  const windows=sash(site,rooms)
  skyline(site,windows)
  for(const p of plots){
    const rng=new Rng(p.seed)
    const tone=rng.range(1,199)
    const sx=p.width,sz=p.depth
    const art=p.kind==='tower'||p.kind==='gallery'
    const trim=art?limestone:p.finish%2===0?stone:clay
    const level=rise(p)
    let top=podium(p)
    const mass=(y:number,w:number,h:number,d:number,floors:number)=>{
      walls.push(pin(p.x,p.y+y,p.z,p.yaw,[w,h,d],new T.Color(p.finish,tone,floors)))
    }
    function ledge(target:Pin[],y:number,width:number,height:number,depth:number,color:number){
      target.push(pin(p.x,p.y+y,p.z,p.yaw,[width,height,depth],new T.Color(color)))
    }
    mass(top*.5-1.2,sx,top+2.4,sz,0)
    const bare=p.side>3
    if(!bare){
      ledge(bands,top-.38,sx+.071,.38,sz+.61,trim)
      ledge(bands,top-.086,sx+.18,.187,sz+.96,limestone)
      ledge(bands,top-.741,sx+.043,.29,sz+.23,black)
    }
    for(const [count,a,b] of sections(p)){
      const width=sx*a,depth=sz*b
      const h=count*level
      mass(top+h*.5,width,h,depth,count)
      if(!bare){
        const bays=Math.max(2,Math.round(width/(p.finish===3?2.03:p.finish===1?2.56:2.82)))
        for(let i=0;i<=bays;i++){
          const margin=i===0||i===bays
          if(!margin&&!art)continue
          const u=i*width/bays-width*.5
          const out=(depth-p.depth)*.5
          const w=margin?.326:.204
          piers.push(frontAt(p,u,top+h*.5,out+.129,[w,h,.354],new T.Color(margin?trim:limestone)))
          if(art&&!margin){
            piers.push(frontAt(p,u,top+h-.361,out+.25,[w+.16,.63,.24],new T.Color(brass)))
            lights.push(frontAt(p,u,top+h-.063,out+.39,[w,.124,.099],new T.Color(0xffbd55)))
          }
        }
        ledge(bands,top+h-.315,width+.04,.25,depth+.23,trim)
        ledge(bands,top+h-.129,width+.17,.24,depth+.53,black)
        ledge(bands,top+h+.062,width+.51,.22,depth+.72,limestone)
      }
      top+=h
    }
    if(p.kind==='tower'){
      for(const [step,w] of [.41,.33,.19,.09].entries()){
        const h=3.56+step*.53
        ledge(crown,top+h*.5,sx*w,h,sz*w,step%2?stone:limestone)
        ledge(crown,top+h,sx*w+.19,.16,sz*w+.17,brass)
        ledge(lights,top+.34,sx*w+.21,.27,sz*w+.21,0xffba58)
        top+=h
      }
      ledge(crown,top+7.61,.247,15.25,.247,black)
      ledge(lights,top+15.29,.434,.47,.434,0xff5b39)
    }else if(!bare){
      const width=sx*(p.kind==='hotel'?.58:.39)
      const h=rng.range(2.38,3.37)
      ledge(crown,top+h*.5,width,h,sz*.44,trim)
      ledge(crown,top+h+.1,width+.41,.22,sz*.44+.37,black)
    }
  }
  const cube=()=>new Builder('indexed').box(1,1,1,0xffffff)
  // The tinted facade instances need their own depth program. Give the
  // approach pass the material early, before the first visible shadow.
  const facades=scatter(site,'Setback facades',new T.BoxGeometry(),windows,walls,{far:736,cast:true,mirror:true})
  facades.customDepthMaterial=site.material(new T.MeshDepthMaterial())
  scatter(site,'Masonry bands',cube(),site.paint,bands,{far:327,cast:true,mirror:true})
  scatter(site,'Limestone fins',cube(),site.paint,piers,{far:236,cast:true,mirror:true})
  scatter(site,'Crowns',cube(),site.paint,crown,{far:552,cast:true,mirror:true})
  if(site.mode)scatter(site,'Uplights',cube(),site.lit,lights,{far:422,mirror:true})
}
