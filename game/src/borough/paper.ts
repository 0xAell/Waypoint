import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {colorOf,elevationOf} from './front'
import {bent,canopy,left,masonry} from './journal'
import {pictures,signboard} from './finishes'
import {artwork,box,type} from './prints'
import {notice,badge} from './notice'
import {blade} from './awning'
import {bladeArt,hangingCard,sidewalkType} from './crests'
import {card} from './stands'
import {hanging} from './portico'
import {doorway,legend} from './entrySigns'
import {orderSlip} from './tray'
import type {Room} from './rooms'

// Every printed surface in one shop shares a single draw call. The last six
// indices are the request card which the staff member clips to the shelf.
export function lettering(r:Room,bits:number,small:boolean){
  const e=r.entry,plates=pictures(e)
  const size=small?768:1024
  const projection=blade(e),placard=hanging(e,0)
  const door=doorway(e),strip=door?827:1024
  const stall=r.outdoor.find(p=>card(p.model))
  const printed=canvasTexture(size,size,g=>{
    g.scale(size/1024,size/1024)
    const c=colorOf(e)
    box(g,0,0,1024,1024,c)
    box(g,12,10,strip-24,2,'#f3d398');box(g,12,115,strip-24,2,'#f3d398')
    type(g,e.name.toUpperCase(),strip*.5,89,'bold 74px Georgia','#feebbe',strip-64)
    if(door)legend(g,door.text,837,43,177,35)
    g.save();g.translate(0,128)
    g.beginPath();g.rect(0,0,768,384);g.clip()
    notice(g,e);g.restore()
    g.save();g.translate(768,128)
    badge(g,e,r.host.name,r.host.label);g.restore()
    if(projection){
      g.save();g.translate(768,384);bladeArt(g,e);g.restore()
    }
    if(placard){
      g.save();g.translate(768,768);hangingCard(g,e);g.restore()
    }
    if(stall){
      g.save();g.translate(512,768);sidewalkType(g,e,stall.model==='press');g.restore()
    }
    for(const slot of new Set(plates.map(p=>p.slot))){
      g.save();g.translate(slot%4*256,512+Math.floor(slot/4)*256)
      g.beginPath();g.rect(0,0,256,256);g.clip()
      artwork(g,e,slot)
      g.restore()
    }
  })
  const material=new T.MeshBasicMaterial({map:printed,vertexColors:true})
  const pos:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[]
  const attached:{first:number;mask:number}[]=[]
  const put=(w:number,h:number,x:number,y:number,z:number,yaw:number,
    X:number,Y:number,W:number,H:number,brightness:number,mask=0)=>{
    const base=pos.length/3,c=Math.cos(yaw),s=Math.sin(yaw)
    if(mask)attached.push({first:indices.length,mask})
    for(const a of [-1,1])for(const t of [-1,1]){
      pos.push(x+c*w*.5*a,y+h*.5*t,z-s*w*.5*a)
      uv.push((X+(a<0?1.6:W-1.6))/1024,1-(Y+(t>0?1.6:H-1.6))/1024)
      const shade=brightness*(1+.09*t)
      colors.push(shade,shade*.977,shade*.916)
    }
    indices.push(base,base+2,base+1,base+1,base+2,base+3)
  }
  const {caption,overhang,h,nameWidth}=elevationOf(e)
  put(nameWidth,h,0,caption,overhang,0,0,0,strip,128,1,canopy)
  if(door)put(door.w,door.h,0,door.y,door.z,0,837,43,177,35,1.091,bent|masonry)
  if(projection){
    const {w,h,x,y,z}=projection
    for(const d of [-1,1])put(w,h,x+d*.035,y,z,d*Math.PI*.5,768,384,256,128,.982,canopy)
  }
  if(placard){
    const {w,h,u,y,z}=placard
    put(w,h,u,y,z+.013,0,768,768,256,128,.971,left|masonry)
    put(w,h,u,y,z-.013,Math.PI,768,896,256,128,.748,left|masonry)
  }
  if(stall){
    const {w,h,y,z}=card(stall.model)!
    put(w,h,stall.u,y+stall.rise,z-stall.d,0,512,768,256,256,.844,stall.bit)
  }
  const sign=signboard(e)
  put(sign.w,sign.h,0,sign.y,sign.z,0,0,128,768,384,.91)
  for(const p of plates){
    const u=p.side*(e.width*.5-.183)
    put(p.w,p.h,u,p.y,p.z,-p.side*Math.PI*.5,p.slot%4*256,512+Math.floor(p.slot/4)*256,256,256,.69)
  }
  const {desk,shelf}=r
  put(.348,.158,desk.u,.787,-desk.d+desk.hz+.054,0,768,128,256,128,.882,desk.bit)
  const base=indices.length,slip=orderSlip(shelf)
  put(slip.w,slip.h,slip.x,slip.y,slip.z,slip.yaw,768,256,256,128,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,material)
  mesh.name='Printed matter'
  let mounted=0
  const update=(damage=bits)=>{
    // A lost sign only hides its own six indices. The badge on the
    // counter and the request on the shelf remain independent.
    if(mounted!==damage){
      const order=geo.index!
      let changed=false
      for(const {first,mask} of attached){
        if(!!(damage&mask)===!!(mounted&mask))continue
        for(let i=first;i<first+6;i++)order.setX(i,damage&mask?0:indices[i])
        changed=true
      }
      if(changed)order.needsUpdate=true
      mounted=damage
    }
    geo.setDrawRange(0,r.favor==='asked'&&!(damage&shelf.bit)?indices.length:base)
  }
  update()
  return {mesh,update,dispose:()=>{printed.dispose();material.dispose()}}
}
