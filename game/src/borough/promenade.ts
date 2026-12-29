import {clamp,lerp,smooth} from '../core/math'
import {FIFTH,half,latitude,width} from '../manhattan/line'
import type {Box} from '../world/colliders'
import type {Route,Sample} from '../world/route'
import type {Point} from './addresses'

interface Grid {near(x:number,z:number,r:number):Iterable<Box>}
interface Walker {edge:number;path:number;lane:number;offset:number}
interface Position extends Point {yaw:number}

// Lay out one block at a time. A bend shifts the tread slightly, so plan
// with a margin larger than a shoulder and sample by actual arc length.
const pitch=.421,step=.178,first=.816
class Line {
  private readonly distances:Float32Array
  constructor(private top:number,private x:Float32Array,readonly length:number){
    const d=this.distances=new Float32Array(x.length)
    for(let k=1;k<d.length;k++)d[k]=d[k-1]+Math.hypot(x[k]-x[k-1],pitch)
  }
  read(progress:number,place:Position){
    const xs=this.x,d=this.distances,end=d.length-1
    if(!this.length){
      place.x=xs[0];place.z=this.top;place.yaw=0
      return
    }
    const u=.5*d[end]+(.5-clamp(progress,0,1))*this.length
    let a=0,b=end
    while(b-a>1){
      const m=(a+b)>>>1
      if(d[m]<u)a=m
      else b=m
    }
    const f=(u-d[a])/(d[b]-d[a])
    place.x=lerp(xs[a],xs[b],f)
    place.z=this.top+pitch*(a+f)
    const before=Math.max(0,a-1),after=Math.min(end,b+1)
    const v=(xs[b]-xs[before])/(b-before)
    const w=(xs[after]-xs[a])/(after-a)
    place.yaw=Math.atan2(lerp(v,w,f),pitch)
  }
}

class Side {
  readonly paths=new Map<number,Line|null>()
  private readonly columns:number
  private readonly rows:number
  private readonly blocked:Uint8Array
  private readonly top:number
  private readonly centre:number
  private readonly x:number
  private readonly dx:number
  constructor(private n:number,avenue:number,private sign:number,stops:Sample[],grids:Grid[]){
    const a=latitude(n+1),b=latitude(n)
    this.centre=(a+b)*.5
    this.top=a+width(n+1)+4.54
    this.rows=Math.floor((b-width(n)-4.54-this.top)/pitch)+1
    const columns=this.columns=avenue===FIFTH?26:17
    this.x=avenue+sign*(half(avenue)+first)
    this.dx=step*sign
    this.blocked=new Uint8Array(this.rows*columns)
    for(const grid of grids){
      for(const box of grid.near(this.x,this.centre,(b-a)*.5+1.27))this.block(box)
    }
    const berth=stops.find(p=>Math.abs(p.x-avenue)<.12&&p.z>a&&p.z<b&&p.tz*sign<0)
    if(!berth)return
    // Keep clear of both door lines when a bus stops a little short or
    // long. Ease back to the kerb only after the last person in the queue.
    for(let j=0;j<this.rows;j++){
      const dist=Math.abs(this.top+j*pitch-berth.z)
      const margin=3.202*(1-smooth(10.71,18.76,dist))
      for(let i=0;i<columns&&first+step*i<margin;i++)this.blocked[j*columns+i]=1
    }
  }
  private block(b:Box){
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
    const hx=b.hx+.579,hz=b.hz+.579
    const w=Math.abs(c)*hx+Math.abs(s)*hz,d=Math.abs(s)*hx+Math.abs(c)*hz
    const offset=(b.x-this.x)*this.sign,cols=this.columns
    const left=Math.max(0,Math.ceil((offset-w)/step))
    const right=Math.min(cols-1,Math.floor((offset+w)/step))
    if(right<left)return
    const top=Math.max(0,Math.ceil((b.z-d-this.top)/pitch))
    const bottom=Math.min(this.rows-1,Math.floor((b.z+d-this.top)/pitch))
    for(let j=top;j<=bottom;j++){
      const dz=this.top+j*pitch-b.z
      for(let i=left;i<=right;i++){
        const dx=this.x+i*this.dx-b.x
        if(Math.abs(c*dx-s*dz)<hx&&Math.abs(s*dx+c*dz)<hz)this.blocked[j*cols+i]=1
      }
    }
  }
  private claim(start:number,xs:Float32Array,length:number){
    const m=this.columns
    for(let k=0;k<xs.length;k++){
      const v=(xs[k]-this.x)*this.sign
      for(let j=Math.max(0,start+k-2);j<=Math.min(this.rows-1,start+k+2);j++){
        const dz=(start+k-j)*pitch
        for(let i=Math.max(0,Math.ceil((v-1)/step));i<m&&step*i<v+1;i++){
          if((step*i-v)**2+dz*dz<.986)this.blocked[j*m+i]=1
        }
      }
    }
    return new Line(this.top+start*pitch,xs,length)
  }
  // Minimise deviation from the actor's preferred side of the walk. A
  // step can cross at most one lateral interval. Try a nearby span before
  // assigning a place to pause where there is no unobstructed long run.
  trace({path,offset,lane}:Walker){
    const m=this.columns,count=Math.ceil(path/pitch)+1
    const mid=this.centre+((offset+this.n*.6131)%1-.5)*(47-path)
    const pivot=Math.round((mid-this.top)/pitch)
    const start=clamp(pivot-Math.floor(count/2),0,this.rows-count)
    const prev=new Int8Array(count*m)
    let prices=new Float32Array(m),next=new Float32Array(m)
    const cost=new Float32Array(m)
    for(let i=0;i<m;i++)cost[i]=(first+i*step-lane)**2*.079
    if(path){
      const tried=new Set<number>()
      for(const shift of [0,9,-9,21,-21,42,-42,69,-69,130,-130]){
        const a=clamp(start+shift,0,this.rows-count)
        if(tried.has(a))continue
        tried.add(a)
        prices.fill(0)
        let last=-1
        for(let j=0;j<count;j++){
          last=-1
          for(let i=0;i<m;i++){
            if(this.blocked[(a+j)*m+i]){next[i]=Infinity;continue}
            let p=i,v=prices[p]
            if(i&&prices[i-1]+.61<v){p=i-1;v=prices[p]+.61}
            if(i<m-1&&prices[i+1]+.61<v){p=i+1;v=prices[p]+.61}
            prev[j*m+i]=p
            next[i]=v+cost[i]
            if(v<Infinity&&(last<0||next[i]<next[last]))last=i
          }
          if(last<0)break
          const temp=prices;prices=next;next=temp
        }
        if(last<0)continue
        const raw=new Float32Array(count)
        for(let j=count-1;j>=0;j--){
          raw[j]=this.x+last*this.dx
          last=prev[j*m+last]
        }
        const xs=raw.slice()
        for(let j=1;j<count-1;j++)xs[j]=(raw[j-1]+2*raw[j]+raw[j+1])*.25
        return this.claim(a,xs,path)
      }
    }
    let score=Infinity,row=-1,col=-1
    for(let j=0;j<this.rows;j++)for(let i=0;i<m;i++){
      if(this.blocked[j*m+i])continue
      const k=cost[i]+.0031*(j-pivot)**2
      if(k<score){score=k;row=j;col=i}
    }
    return row<0?null:this.claim(row,new Float32Array([this.x+this.dx*col]),0)
  }
}

export class Promenade {
  private readonly streets=new Map<number,Side>()
  private readonly stops:Sample[]
  private readonly grids:Grid[]
  constructor(route:Route,...grids:Grid[]){
    this.stops=route.stops.map(s=>route.at(s))
    this.grids=grids
  }
  track(n:number,avenue:number,id:number,actor:Walker){
    const key=n*4+(avenue===FIFTH?0:2)+(actor.edge>0?1:0)
    let side=this.streets.get(key)
    if(!side){
      side=new Side(n,avenue,actor.edge,this.stops,this.grids)
      this.streets.set(key,side)
    }
    const path=side.paths.get(id)
    if(path!==undefined)return path
    const line=side.trace(actor)
    side.paths.set(id,line)
    return line
  }
}
