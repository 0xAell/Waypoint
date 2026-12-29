import * as T from 'three'
import {elevation} from '../manhattan/line'
import {lots,type Entry} from './addresses'
import {daylight} from './occlusion'
import {CoachShade} from './coachShade'

export interface Outside {
  solar?:T.Vector3
  source?:Pick<T.DirectionalLight,'color'|'intensity'>
}
const blocks=lots.map(l=>({
  x:l.x,z:l.z,y:elevation(l.z)+l.roof,outline:l.outline,
  r:Math.max(...l.outline.map(p=>Math.hypot(p.x-l.x,p.z-l.z))),
}))

// Cast the skyline onto the plane of the window, in metres up from the
// threshold. A narrow gap between two buildings can admit a real shaft
// of afternoon light even when both ends of a shop are in shade.
function horizon(e:Entry,sun:T.Vector3,line:Float32Array){
  line.fill(-1)
  if(sun.z<=.05)return
  const slope=sun.x/sun.z,spread=Math.hypot(1,slope)
  const n=line.length-1,scale=n/e.width,cut=1e-7
  for(const l of blocks){
    const top=l.y-e.y
    if(top<=-1)continue
    const x=l.x-e.x,z=l.z-e.z
    const outward=x*e.nx+z*e.nz
    if(outward+l.r<=cut||outward-l.r>(top+1)*sun.z)continue
    if(Math.abs(x*e.nz-z*e.nx-slope*outward)>l.r*spread+.5*e.width)continue
    const ring=l.outline
    let p=ring[ring.length-1]
    for(const q of ring){
      const ax=p.x-e.x,az=p.z-e.z,bx=q.x-e.x,bz=q.z-e.z
      p=q
      let a=ax*e.nz-az*e.nx,b=ax*e.nx+az*e.nz
      let c=bx*e.nz-bz*e.nx,d=bx*e.nx+bz*e.nz
      if(Math.max(b,d)<=cut)continue
      if(b<cut){a+=(c-a)*(cut-b)/(d-b);b=cut}
      if(d<cut){c+=(a-c)*(cut-d)/(b-d);d=cut}
      const u=(a-slope*b)*scale+.5*n,v=(c-slope*d)*scale+.5*n
      const from=Math.max(0,Math.ceil(Math.min(u,v)-cut))
      const end=Math.min(n,Math.floor(Math.max(u,v)+cut))
      if(end<from||Math.abs(u-v)<cut)continue
      const step=(d-b)/(v-u)
      for(let k=from;k<=end;k++){
        const y=top-(b+(k-u)*step)/sun.z
        if(y>line[k])line[k]=Math.min(e.height+1,y)
      }
    }
  }
}

export class Exposure {
  readonly direction=new T.Vector3()
  readonly beam=new T.Color(1,.876,.651)
  readonly roofline=new Float32Array(33)
  readonly coach
  private readonly last=new T.Vector3()
  private readonly cast=new T.Vector3()
  private open=false
  get exposed(){return this.open}
  constructor(private readonly e:Entry,private readonly outside?:Outside){
    this.coach=new CoachShade(e)
    this.update()
  }
  // Tint and angle follow the light each tick. The surrounding buildings
  // need a new projection only as it moves. Refresh floor shadows when
  // the tip of a tall cabinet's shadow has moved about two centimetres.
  update(day=true){
    const source=this.outside?.source
    if(source)this.beam.copy(source.color).multiplyScalar(source.intensity/3.23)
    const v=daylight(this.e,this.outside?.solar,this.direction)
    const facing=v.z>.05
    if(facing!==(this.last.z>.05)||this.last.distanceToSquared(v)>6.25e-8){
      horizon(this.e,v,this.roofline)
      this.open=facing&&this.roofline.some(y=>y<3.09)
      this.last.copy(v)
    }
    if(!day||!this.open||this.cast.distanceToSquared(v)<.000121)return false
    this.cast.copy(v)
    return true
  }
}
