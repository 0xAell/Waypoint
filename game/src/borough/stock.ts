import type {BufferAttribute,BufferGeometry} from 'three'
import type {Builder} from '../core/builder'

interface Part {
  bit:number
  start:number
  end:number
  restore?:()=>void
}
interface Batch {
  builder:Builder
  parts:Part[]
  index?:BufferAttribute
}

// The room is batched by finish. Remember which triangles within each
// batch form a particular item, so breaking a stool never rebuilds the
// other furniture or interrupts the member of staff at the counter.
export class Stock {
  private readonly batches:Batch[]
  constructor(streams:Builder[]){
    this.batches=streams.map(builder=>({builder,parts:[]}))
  }
  add(bit:number,build:()=>void){
    const starts=this.batches.map(b=>b.builder.vertexCount)
    build()
    this.batches.forEach(({builder,parts},i)=>{
      const start=starts[i],end=builder.vertexCount
      if(end>start)parts.push({bit,start,end})
    })
  }
  bind(geometry:(BufferGeometry|undefined)[]){
    this.batches.forEach((batch,i)=>{
      const index=geometry[i]?.index
      if(!index)return
      batch.index=index
      // Each call appends a contiguous range of its own vertices and
      // indices. A threshold on the boundary partitions the index buffer
      // even when triangles inside an item have non-sequential winding.
      const first=(vertex:number)=>{
        let lo=0,hi=index.count
        while(lo<hi){
          const mid=(lo+hi)>>>1
          if(index.array[mid]<vertex)lo=mid+1
          else hi=mid
        }
        return lo
      }
      for(const part of batch.parts){
        part.start=first(part.start)
        part.end=first(part.end)
      }
    })
  }
  show(damage:number){
    for(const {index,parts} of this.batches){
      if(!index)continue
      const data=index.array
      let dirty=false
      for(const part of parts){
        if(damage&part.bit){
          if(part.restore)continue
          // Keep the spare index strip only while the item is broken.
          const original=data.slice(part.start,part.end)
          part.restore=()=>data.set(original,part.start)
          data.fill(0,part.start,part.end)
        }else{
          if(!part.restore)continue
          part.restore()
          part.restore=undefined
        }
        dirty=true
      }
      if(dirty)index.needsUpdate=true
    }
  }
}
