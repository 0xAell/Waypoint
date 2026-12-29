import type {Quaternion} from 'three'
import {damp,lerp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'
import type {Point,Sculpt,Side} from '../passengers/sculpt'
import type {Identity} from './casting'
import {caneSide,edges} from './objects'

export type AtFarebox='ready'|'enter'|'offer'

function tender(p:Identity){
  const a=p.activity,edge=edges[a]
  if(a==='phone'&&p.card||a==='transfer'&&!p.card)return 'item'
  if(a==='sketch'||p.cane&&edge)return 'clip'
  return 'pocket'
}

function free(p:Identity):Side{
  const edge=edges[p.activity]
  const held=caneSide(p)??(edge?edge.hand??(p.look%2?1:-1):1)
  return held>0?-1:1
}
const pocket=(d:Side):Point=>[d*.06,.332,-.056]

function print(b:Sculpt,card:boolean){
  const stock=card?'#153c52':'#f1dcaf',ink=card?'#f6e8c4':'#9b342f'
  const width=card?.092:.104
  b.box(stock,[0,0,0],[width,.06,.0024])
  for(const d of [-1,1]){
    const panel=(x:number,y:number,w:number,h:number,c=ink,z=.0016)=>
      b.grid(c,1,1,(u,v)=>[d*(x+w*(u-.5)),y+h*(v-.5),d*z],false,true)
    if(card){
      panel(0,.02,width,.006,'#31a29a')
      panel(.019,.001,.015,.012,'#dfb968')
      panel(.019,.001,.015,.001,'#966936',.002)
      for(let i=0;i<3;i++)panel(.013+.006*i,.001,.001,.012,'#966936',.002)
      for(let i=0;i<7;i++)panel(.006+i*.004,-.017,.003,.002)
    }else{
      panel(.041,0,.011,.058)
      panel(.012,.016,.029,.005,'#386080')
      for(let i=0;i<4;i++)panel(.012,.007-.007*i,.028,.002,'#896746')
      for(let i=0;i<9;i++)panel(.031,.024-.006*i,.001,.003,'#684a39')
    }
    panel(-.031,0,.004,.023)
    panel(-.034,.008,.005,.004)
    panel(-.012,0,.004,.023)
    for(const h of [-.01,0,.01])panel(-.018,h,.012,.003)
  }
}

// Keep the transfer or contactless pass in the same skinned draw. A
// phone can itself pay a fare. June clips hers to the sketchbook so
// the pencil stays where it is, as do the hands of someone using a cane.
export function fare(b:Sculpt,f:Figure,p:Identity){
  const mode=tender(p)
  if(mode==='item')return
  const clip=mode==='clip'
  const d=free(p)
  const z=p.activity==='cup'?-.06:p.activity==='rolls'?-.073:
    p.activity==='reader'?-.034:p.activity==='sketch'?-.024:p.activity==='phone'?-.014:-.006
  const at:Point=clip?[0,p.activity==='sketch'?-.028:0,z]:pocket(d)
  f.extra(b,'pass',clip?f.extras.item:f.torso,at,()=>{
    print(b,p.card)
    if(clip)b.metal(()=>b.box('#d4b273',[0,.028,-.003],[.016,.012,.003]))
  })
}

export class Presentation {
  readonly item:boolean
  readonly hand?:Side
  start?:{upper:Quaternion,elbow:Quaternion,wrist:Quaternion}
  private ready=0
  private checking=0
  hold=0
  out=0
  offer=0
  constructor(p:Identity){
    const mode=tender(p)
    this.item=mode!=='pocket'
    if(!this.item)this.hand=free(p)
  }

  step(f:Figure,dt:number,state?:AtFarebox){
    const {x,z}=f.root.position
    this.checking=state==='offer'?this.checking+dt:0
    const crossing=(state==='enter'||!!this.checking)&&z< -3.97&&x>.424
    const bring=state==='ready'||crossing
    if(!bring&&!this.ready&&!this.offer)return
    if(bring&&!this.ready&&this.hand){
      const arm=f.sleeves[this.hand>0?1:0]
      this.start={upper:arm.upper.quaternion.clone(),elbow:arm.elbow.quaternion.clone(),wrist:arm.wrist.quaternion.clone()}
    }
    this.ready=Math.max(0,Math.min(.54,this.ready+(bring?dt:-dt)))
    // Ease the empty hand back into its walking swing after the fare.
    this.hold=smooth(.005,bring?.231:.267,this.ready)
    if(this.hold===1||!bring)this.start=undefined
    this.out=smooth(.203,.499,this.ready)
    // Draw the fare back to check it, then offer it a second time.
    const age=this.checking
    const retry=f.reduced?1:1-.79*smooth(.21,.71,age)*(1-smooth(.95,1.4,age))
    const phase=crossing?smooth(1.984,1.226,x)*smooth(.407,.71,x)*retry:0
    this.offer=damp(this.offer,phase*this.out,18,dt)
    if(this.offer<.001&&!bring)this.offer=0
    if(!this.hand)return
    const d=this.hand,pass=f.extras.pass
    const u=this.out,v=this.offer
    pass.position.set(d*lerp(.06,.108,u),.332+.023*u+.081*v,-.056-.164*u-.179*v)
    pass.rotation.set(-.108*u+.273*v,-d*.184*(u-v),d*.117*u)
  }
}
