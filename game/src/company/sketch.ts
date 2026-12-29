import {clamp01,lerp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'
import type {Point,Sculpt} from '../passengers/sculpt'

// A whale in the margin of the laundromat. Positions here are millimetres
// on the turned page. One path drives both the graphite and the pencil.
type Stroke={start:number,end:number,x:number,y:number,u:number,v:number}
const strokes:Stroke[]=[]
function line(start:number,end:number,...corners:[number,number][]){
  let from=start
  for(let j=1;j<corners.length;j++){
    const [a,b]=corners[j-1],[c,d]=corners[j]
    const to=lerp(start,end,j/(corners.length-1))
    strokes.push({start:from,end:to,x:.06+b*.001,y:-a*.001,u:(d-b)*.001,v:(a-c)*.001})
    from=to
  }
}
line(6.23,7.57,[-8,0],[-6,4],[5,8],[22,9],[44,6],[48,8],[52,5],[66,3],[77,5])
line(7.57,8.51,[77,5],[81,12],[89,13],[85,6],[92,1],[84,0],[77,3])
line(8.51,9.62,[77,3],[65,0],[49,-1],[35,-6],[12,-9],[-3,-6],[-8,0])
// She looks up, adds a fin, then comes back for the face and the spray.
line(10.97,11.58,[20,-5],[39,-16],[31,-7])
line(11.84,12.18,[-6,-1],[8,-4],[16,-3])
line(12.32,12.46,[12,0],[13,1],[13,-1],[12,0])
line(12.87,13.18,[9,9],[7,15],[2,16])
line(13.25,13.51,[9,9],[13,16],[17,16])

export function margin(b:Sculpt,f:Figure){
  for(const [index,{x,y,u,v}] of strokes.entries()){
    // Hide the unwritten lines just beneath the paper. Small joints in
    // the existing skin let each stroke grow without uploading a texture.
    f.extra(b,'stroke'+index,f.extras.item,[x,y,.0055],()=>{
      const width=.00189/Math.hypot(u,v)
      b.grid('#5e4b42',1,1,(s,t)=>[
        u*(s*1.07-.035)-v*width*(t-.5),
        v*(s*1.07-.035)+u*width*(t-.5),0,
      ],false,true)
    })
  }
}

export function sketch(f:Figure,time:number):Point{
  let previous:Stroke|undefined
  for(const [i,stroke] of strokes.entries()){
    const {x,y,u,v,start,end}=stroke
    if(time<start){
      if(!previous)return [x,y,.023]
      const gap=smooth(previous.end+.025,start-.025,time)
      const along=smooth(0,1,gap)
      return [lerp(previous.x+previous.u,x,along),lerp(previous.y+previous.v,y,along),
        .0094+.019*Math.sin(Math.PI*gap)]
    }
    const amount=clamp01((time-start)/(end-start))
    const ink=f.extras['stroke'+i]
    ink.position.z=.0094+i*.000006
    ink.scale.x=ink.scale.y=amount
    if(time<end)return [x+u*amount,y+v*amount,.0094]
    previous=stroke
  }
  return [.076,-.017,.0094+.013*smooth(13.56,13.84,time)]
}
