import type * as T from 'three'
import type {Builder} from '../core/builder'
import type {Entry} from './addresses'
import {threshold} from './sill'
import {panes} from './rooms'
import {bent,canopy,masonry} from './journal'
import {twisted} from './wreckage'

import {awning,elevationOf} from './awning'
import {portico} from './portico'
import {entranceFrame} from './entrySigns'
export {silks,colorOf,elevationOf} from './awning'
const trim=['#8d6c47','#63513c','#957552','#7d705c']

// Street trim is shared by the distant frontage and the detailed room.
// Each member is built in the same local +Z-out frame as the collision test.
export function frame(e:Entry,b:Builder,bits=0,detail=false,light?:Builder){
  const {width:w,height:h}=e
  const {y}=elevationOf(e)
  const metal=trim[e.sign%4]
  const stone=e.landmark?'#c2ac8b':'#a18c71'
  const dark='#302d28'
  const base=panes(e)[0].w*.5
  b.box(w+.02,.84,.31,stone,[0,-.43,-.033])
  threshold(e,b,base+.095,detail,stone)
  if(h-y>1)transom(b,w,y,h,metal)
  else if(!(bits&canopy))b.box(w,h-y,.21,dark,[0,(h+y)*.5,-.026])
  else b.box(w,h-y,.19,dark,[0,(h+y)*.5,-.197])
  for(const s of [-1,1]){
    const broken=!!(bits&masonry)
    const height=broken?h*.38:h
    b.box(.138,height,.29,stone,[s*(w*.5-.017),height*.5,-.034])
    if(!(bits&bent))b.box(.112,y,.146,metal,[s*base,y*.5,.008])
    if(detail&&!broken){
      b.box(.047,h-.16,.053,'#e5cba0',[s*(w*.5-.013),h*.5,.13])
      b.box(.23,.37,.34,'#6b5643',[s*(w*.5-.017),.18,-.021])
      if(!(bits&bent))b.box(.023,y-.07,.04,'#dcbc82',[s*base,y*.5,.09])
    }
  }
  if(!(bits&masonry))b.box(w+.14,.093,.3,metal,[0,y,-.009])
  if(bits&(bent|canopy|masonry))twisted(e,b,bits,y)
  portico(e,b,bits,detail,light)
  entranceFrame(e,b,bits,detail)
  if(!(bits&canopy))awning(e,b,detail,light)
}
function transom(b:Builder,w:number,y:number,top:number,metal:string){
  const pane='#385162',brass='#c69d65',h=top-y
  b.box(w,h,.12,pane,[0,y+h*.5,-.021])
  const bays=Math.max(3,Math.round(w/1.37))
  for(let j=0;j<bays;j++){
    const x=-w*.5+(j+.5)*w/bays
    b.box(w/bays-.1,h,.057,j%2?'#394747':'#49595a',[x,y+h*.5,.015])
    b.box(.081,h,.136,metal,[x+w/(2*bays),y+h*.5,.064])
  }
  const rows=Math.max(2,Math.floor(h/1.17))
  for(let j=0;j<rows;j++){
    b.box(w,.075,.125,brass,[0,y+.13+j*(h-.26)/(rows-1),.083])
  }
  if(h>3.5){
    const r=Math.min(w*.38,h*.63)
    b.torus(r,.055,brass,[0,y+h*.31,.17],undefined,Math.PI)
    for(let j=1;j<16;j++){
      const angle=j*Math.PI/16
      b.box(r,.027,.033,brass,[Math.cos(angle)*r*.5,y+h*.31+Math.sin(angle)*r*.5,.16],[0,0,angle])
    }
  }
}

export function doorFrame(b:Builder,w:number,h:number,s:number){
  const metal='#543c2b',gold='#dcb477'
  const half=w*.5
  for(const side of [-1,1]){
    b.box(.046,h,.071,metal,[side*(half-.024),h*.5,0])
    b.box(w,.056,.079,metal,[0,(h-.06)*.5*(1+side)+.03,0])
    b.box(.032,.61,.03,gold,[-s*(half-.107),1.16,side*.088])
    for(const y of [.91,1.41])b.box(.019,.019,.093,metal,[-s*(half-.107),y,side*.046])
  }
  b.box(w,.144,.065,metal,[0,.084,0])
  b.box(w,.034,.076,gold,[0,.159,0])
}

type Switch=(near:boolean)=>void
const windows=new WeakMap<T.Object3D,Map<number,Switch>>()
export function switches(scene:T.Scene){
  const map=new Map<number,Switch>()
  // A district may be switched off as a whole on other journeys.
  // Its address batches remain registered below that scene group.
  scene.traverse(group=>{
    const batch=windows.get(group)
    if(batch)for(const [id,swap] of batch)map.set(id,swap)
  })
  return map
}

// Swap an address out of an indexed batch without rebuilding the other
// frontages. Updating only that span keeps the shared texture and draw call.
export function register(group:T.Group,mesh:T.Mesh,ends:[number,number][]){
  const data=mesh.geometry.index!
  let batch=windows.get(group)
  if(!batch){batch=new Map();windows.set(group,batch)}
  let cursor=0
  for(const [id,vertexCount] of ends){
    const first=cursor
    while(cursor<data.count&&data.array[cursor]<vertexCount)cursor++
    const backup=data.array.slice(first,cursor),other=batch.get(id)
    batch.set(id,near=>{
      if(near)data.array.fill(0,first,first+backup.length)
      else data.array.set(backup,first)
      data.addUpdateRange(first,backup.length)
      data.needsUpdate=true
      other?.(near)
    })
  }
}
