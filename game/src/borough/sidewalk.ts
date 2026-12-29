import {Colliders} from '../world/colliders'
import {lots,type Entry,type Kind} from './addresses'
import {rect,type Fixture} from './rooms'
import {streetLevel} from './streets'
import {standLeft,standRight} from './journal'

type Form=[label:string,width:number,depth:number,height:number]
const forms={
  menu:['sidewalk sign',.671,.514,1.147],
  press:['paper box',.606,.463,1.084],
  apple:['fruit crates',1.188,.568,.901],
  planter:['garden pots',.627,.542,1.201],
  cycle:['bicycle',1.841,.494,1.123],
  flowers:['flower stand',1.031,.551,1.01],
  books:['book cart',1.116,.541,1.136],
  vinyl:['record bin',1.089,.531,.941],
  post:['mail drop',.679,.539,1.227],
  coffee:['coffee table',.672,.596,.964],
  bread:['bread baskets',1.042,.518,1.123],
  coats:['coat rail',1.139,.546,1.548],
  bags:['trunk cart',1.179,.527,1.278],
} satisfies Record<string,Form>
export type Model=keyof typeof forms
const stalls:Record<Kind,[Model,Model]>={
  apartment:['planter','press'],books:['books','menu'],music:['vinyl','menu'],post:['post','press'],
  tailor:['coats','menu'],workshop:['cycle','menu'],hotel:['bags','planter'],gallery:['menu','planter'],
  bakery:['menu','bread'],cafe:['menu','coffee'],florist:['flowers','planter'],market:['apple','press']
}

export interface Stall extends Fixture {
  entry:Entry
  model:Model
  rise:number
}
export function outdoors(p:Fixture):p is Stall{return p.bit===standLeft||p.bit===standRight}

/** Keep a pedestrian lane in front of each case. Fit displays to the
 * real walls, shelters and street fittings, including neighbouring lots.
 * They occupy less than 0.8 m of pavement, on the building side only. */
export class Sidewalk {
  private readonly grid=new Colliders()
  private readonly list=new Map<number,Stall[]>()
  private readonly none:Stall[]=[]
  get all(){return this.grid.all as Stall[]}
  at(e:Entry){return this.list.get(e.id)??this.none}
  near(x:number,z:number,range:number){return this.grid.near(x,z,range) as Set<Stall>}

  constructor(col:Colliders,stops:Colliders){
    for(const {entry:e} of lots){
      if(e.x<=0||e.landmark||e.width<5.116)continue
      const home=e.kind==='apartment',seed=Math.imul(e.id+157,0x5132553)>>>0
      if(home&&seed%10<5)continue
      const choice=stalls[e.kind]
      const shown=home&&seed%4===1?choice.slice().reverse():choice
      const pair=(seed>>>9)%10<(home?2:6)
      const initial=(seed>>>5)%2===0?1:-1
      const placements:Stall[]=[]
      for(let j=0;j<2;j++){
        const model=shown[j],sign=j===0?initial:-initial
        if(j===1&&placements.length&&(!pair||e.width<6.03))continue
        const [label,w,l,h]=forms[model]
        const d=-.429
        for(const slide of [.329,.901,.554]){
          const u=sign*(e.width*.5-w*.5-slide)
          if(Math.abs(u)-w*.5<1.389)continue
          const guard=rect(e,u,d-.343,w+.524,l+.643)
          if(col.overlaps(guard,.014)||stops.overlaps(guard,.036)||this.grid.overlaps(guard,.037))continue
          const box=rect(e,u,d,w,l)
          const rise=streetLevel(box.x,box.z)-e.y
          if(Math.abs(rise)>.196)continue
          const part=model==='planter'||model==='flowers'?'planter':'stand'
          const stall:Stall={entry:e,part,model,rise,label,u,d,w,l,h,...box,bit:u<0?standLeft:standRight}
          placements.push(stall)
          this.grid.add(stall)
          break
        }
      }
      if(placements.length)this.list.set(e.id,placements)
    }
  }
}
