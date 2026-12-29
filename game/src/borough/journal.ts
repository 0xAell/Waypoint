import {lots} from './addresses'
import {readScar,type Scar,type Spot} from './stone'

const key='waypoint-borough-v1'
const stops='waypoint-visited-v1'
export const door=1, left=2, right=4, canopy=8, masonry=16
export const front=door|left|right
export const fixture=32, bent=32768
export const standLeft=65536,standRight=131072
export const collapse=front|canopy|masonry|bent
const empty:Scar[]=[]
const markLimit=12
interface Record {damage:number; helped:boolean; marks:Scar[]}

export interface Directory {
  readonly visits:number
  readonly count:number
  visited(id:number):boolean
  helped(id:number):boolean
  damage(id:number):number
  scars(id:number):readonly Readonly<Scar>[]
}

// Keep only changes to the pinned baseline. No driver positions, wall-clock
// time, player details or requirement that storage is available.
export class Journal implements Directory {
  private changed=new Map<number,Record>()
  private seen=new Set<number>()
  constructor(){
    // Keep this list independent so an earlier installation can still
    // load every completed errand and the original property journal.
    try{
      const value=localStorage.getItem(stops)
      if(value&&value.length<16384){
        const ids=JSON.parse(value)
        if(Array.isArray(ids))for(const id of ids)if(Number.isInteger(id)&&lots[id])this.seen.add(id)
      }
    }catch{ /* Keep the in-memory directory available. */ }
    try{
      const text=localStorage.getItem(key)
      if(!text||text.length>524288)return
      const rows=JSON.parse(text)
      if(!Array.isArray(rows)||rows.length>lots.length)return
      for(const row of rows){
        if(!Array.isArray(row)||row.length<3||row.length>4)continue
        const [id,bits,helped,list]=row
        if(!Number.isInteger(id)||!lots[id]||!Number.isInteger(bits)||bits<0||bits>=standRight*2||typeof helped!=='boolean')continue
        const marks:Scar[]=[]
        if(Array.isArray(list))for(const data of list.slice(0,markLimit)){
          const q=readScar(id,data)
          if(q&&!marks.some(v=>v.edge===q.edge&&Math.abs(v.cm-q.cm)<89))marks.push(q)
        }
        if(helped)this.seen.add(id)
        if(bits||helped||marks.length)this.changed.set(id,{damage:bits,helped,marks})
      }
    }catch{ /* Keep playing with an empty log in a private window. */ }
  }
  get visits(){return this.seen.size}
  visited(id:number){return this.seen.has(id)}
  visit(id:number){
    if(!Number.isInteger(id)||!lots[id]||this.seen.has(id))return
    this.seen.add(id)
    try{
      localStorage.setItem(stops,JSON.stringify([...this.seen].sort((a,b)=>a-b)))
    }catch{ /* Visits still count for this duty. */ }
  }
  *damaged(){for(const [id,r] of this.changed)if(r.damage)yield id}
  *walls(){for(const [id,r] of this.changed)if(r.marks.length)yield {id,marks:r.marks}}
  get count(){
    let total=0
    for(const state of this.changed.values())if(state.helped)total++
    return total
  }
  damage(id:number){return this.changed.get(id)?.damage??0}
  scars(id:number){return this.changed.get(id)?.marks??empty}
  helped(id:number){return this.changed.get(id)?.helped??false}
  break(id:number,bits:number){this.write(id,this.damage(id)|bits,this.helped(id))}
  mend(id:number,bits:number){this.write(id,this.damage(id)&~bits,this.helped(id))}
  help(id:number){this.visit(id);this.write(id,this.damage(id),true)}
  mark({id,edge,cm,height}:Spot,tier:number){
    const next=this.scars(id).filter(m=>m.edge!==edge||m.cm!==cm)
    if(tier)next.push({edge,cm,tier,height})
    this.write(id,this.damage(id),this.helped(id),next.slice(-markLimit))
  }
  private write(id:number,damage:number,helped:boolean,marks=this.scars(id)){
    if(this.damage(id)===damage&&this.helped(id)===helped&&this.scars(id)===marks)return
    if(damage||helped||marks.length)this.changed.set(id,{damage,helped,marks})
    else this.changed.delete(id)
    try{
      localStorage.setItem(key,JSON.stringify(Array.from(this.changed,([i,s])=>s.marks.length?
        [i,s.damage,s.helped,s.marks.map(q=>[q.edge,q.cm,q.tier,q.height])]:[i,s.damage,s.helped])))
    }catch{ /* Changes survive until this duty ends. */ }
  }
}
