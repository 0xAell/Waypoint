import {BoxGeometry} from 'three'
import type {Builder} from '../core/builder'
import {at,type Entry} from './addresses'
import {streetLevel} from './streets'
import {brass,iron,linen,sides,steel} from './joinery'

const reach=.81
// The pavement follows the surveyed grade. Project a separate toe at
// each end of the sill so one corner never sinks beneath the slabs.
function apron(e:Entry,u:number){
  const p=at(e,u,-reach)
  return streetLevel(p.x,p.z)-e.y
}

function plate(b:Builder,r:number,a:number,c:number,detail:boolean,metal:string,stone:string){
  const x0=a+.007,x1=c+.007
  const strip=(from:number,to:number,tint:string)=>{
    const shape=new BoxGeometry(r*2,1,to-from)
    const p=shape.attributes.position
    for(let j=0;j<p.count;j++){
      const z=p.getZ(j)>0?to:from
      const y=p.getY(j)>0?(p.getX(j)<0?x0:x1)*z/reach:Math.min(a,c)-.059
      p.setXYZ(j,p.getX(j),y,z)
    }
    shape.computeVertexNormals()
    b.add(shape,tint)
  }
  if(!detail){strip(0,reach,stone);return}
  strip(0,.062,metal)
  const n=9,step=.707/n
  for(let i=0;i<n;i++){
    const z=.062+i*step
    strip(z,z+step-.009,stone)
    strip(z+step-.009,z+step,iron)
  }
  strip(.769,reach,metal)
}

export function threshold(e:Entry,b:Builder,r:number,detail:boolean,stone:string){
  const left=apron(e,-r),right=apron(e,r),rise=-apron(e,0)
  const metal=e.kind==='post'||e.kind==='workshop'?steel:brass
  if(rise<.146){
    plate(b,r,left,right,detail,metal,e.landmark?linen:'#9b9384')
    return
  }
  const n=Math.max(2,Math.ceil(rise/.156))
  const tread=reach/n,step=rise/n
  for(let j=0;j<n;j++){
    const z=(j+.5)*tread,y=-j*step,thick=step+.081
    b.box(r*2,thick,tread,stone,[0,y-thick*.5,z])
    if(!detail)continue
    const front=(j+1)*tread
    b.box(r*2+.003,.036,.053,linen,[0,y-.016,front-.016])
    b.box(r*2-.081,.005,.015,metal,[0,y+.001,front-.02])
    b.box(r*2-.126,.004,.019,iron,[0,y+.001,front-.054])
    for(const s of sides)b.box(.036,.007,tread-.077,linen,[s*(r-.041),y+.001,z-.022])
  }
}
