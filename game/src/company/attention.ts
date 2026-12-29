import {BUS} from '../bus/physics'
import {damp,smooth} from '../core/math'
import type {CompanyContext,Response} from './company'
import type {Identity} from './casting'

const {abs,hypot,max}=Math

export interface Overheard {
  kind:'feet'|'nod'|'chuckle'|'pane'|'grin'|'perplexed'
  speaker:number
  x:number
  y:number
  z:number
  time:number
  duration:number
}

// A few remarks carry far enough for one person nearby to look up.
// Their response starts partway through the line, after the telling
// word. Leave the quiet memories to the two friends.
export const overheard:Partial<Record<string,[Overheard['kind'],number]>>={
  shoes2:['feet',.38],
  coats3:['grin',.71],
  turn4:['nod',.69],
  hem4:['chuckle',.77],
  squeak1:['pane',.64],
  drawing4:['grin',.63],
  knock3:['perplexed',.74],
  seed3:['chuckle',.51],
  nest2:['perplexed',.72],
  bowl4:['grin',.74],
  name4:['nod',.61],
  sandwich4:['chuckle',.59],
}

// The driver's position outside is optional. A nearby figure is visible
// through the existing windows. Inside an address the saloon is quiet
// and the occupants can no longer see the player.
export function inSight(c:CompanyContext){
  if(c.position!=='street'||c.quiet||c.x===undefined||c.y===undefined||c.z===undefined)return false
  return hypot(max(0,abs(c.x)-BUS.width*.5),max(0,abs(c.z)-BUS.length*.5))<8
}

export class Attention {
  private time=0
  private strength=0
  private x=0
  private z=0
  private interest:number

  constructor(part:Identity){
    this.interest=((part.look>>>12)&255)/255
  }

  step(c:CompanyContext,q:Response,nearby:boolean,dt:number,phase:number){
    const {x=0,z=-4.46}=c
    const passing=c.position==='aisle'&&abs(z-q.z)<1.33
    const visible=nearby&&abs(z-q.z)<4.3&&x*q.x>0
    if(!passing&&!visible){
      this.time=0
      this.strength=0
      return 0
    }
    const limit=visible?1.52:.71
    if(!this.time||hypot(this.x-x,this.z-z)>limit){
      this.x=x
      this.z=z
      this.time=this.time?.37:0
    }
    this.time+=dt
    const delay=.027+.193*this.interest,end=1.35+1.281*this.interest
    // A glance follows someone going by. Once they stop, go back to
    // the book. Another small look later need not interrupt a reader.
    const held=smooth(delay,delay+.245,this.time)*smooth(end,end-.603,this.time)
    const casual=.45*smooth(.893,.992,Math.sin(phase*.472))*smooth(4,6,this.time)
    const range=visible?smooth(4.3,1.98,abs(z-q.z))*smooth(9,4,abs(x)):
      smooth(1.33,.768,abs(z-q.z))*smooth(2.02,1.14,abs(x-q.x))
    this.strength=damp(this.strength,range*max(held,casual),11,dt)
    return this.strength
  }
}
