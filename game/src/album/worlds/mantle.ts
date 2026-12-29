import * as T from 'three'
import type {V} from './world'

/** Sample each meridian from its fixed collar point. The wind changes
 * the direction of successive fabric strips, never their length. A
 * pressure wave reaches the hem after the shoulders. Every pose can
 * be sampled on its own, including a jump back to an earlier gust. */
export class Mantle {
  readonly steps=31
  readonly columns=79
  readonly stride=this.columns+1
  readonly count=this.stride*(this.steps+1)
  private readonly x=new Float64Array(this.stride)
  private readonly z=new Float64Array(this.stride)
  private readonly fold=new Float64Array(this.stride)
  readonly length=new Float64Array(this.stride)
  readonly points=new Float32Array(this.count*3)
  private lastTime=-1
  private lastWind=-1
  constructor(){
    for(let i=0;i<this.stride;i++){
      const a=(i/this.columns-.5)*4.371
      this.x[i]=Math.sin(a)
      this.z[i]=-Math.cos(a)
      this.fold[i]=Math.cos(17.137*a)
      this.length[i]=16.31+.719*Math.cos(7.131*a)+.513*Math.sin(3.17*a)-.291*this.fold[i]
    }
    this.solve(0,.31)
  }
  solve(time:number,wind:number){
    if(this.lastTime===time&&this.lastWind===wind)return false
    this.lastTime=time
    this.lastWind=wind
    for(let i=0;i<this.stride;i++){
      const sx=this.x[i],sz=this.z[i],fold=this.fold[i]
      const at=i*3
      const q=this.points
      let x=q[at]=(4.137+.119*fold)*sx
      let y=.39*sz
      // The neck is a gently raised arc along the cut front edges.
      q[at+1]=y
      let z=q[at+2]=(3.319+.093*fold)*sz
      const length=this.length[i]/this.steps
      for(let j=1;j<=this.steps;j++){
        const p=j/this.steps
        const phase=time*2.191-p*7.937+sx*.917+sz*.419
        const ripple=.69*Math.sin(phase)+.31*Math.cos(phase*1.71)
        const fill=.439+.279*fold+.061*Math.sin(phase*.917)
        const near=.231+.769*p
        const dx=sx*fill+wind*near*(1.031+.731*ripple)
        const dy=-1+.113*p*wind*ripple
        const dz=sz*fill-near*wind*(.671+.391*Math.sin(phase+.917))
        const k=length/Math.hypot(dx,dy,dz)
        const index=(j*this.stride+i)*3
        q[index]=x+=k*dx
        q[index+1]=y+=k*dy
        q[index+2]=z+=k*dz
      }
    }
    return true
  }
  point(u:number,v:number):V{
    const i=3*(Math.round(v*this.steps)*this.stride+Math.round(u*this.columns))
    return [this.points[i],this.points[i+1],this.points[i+2]]
  }
  dress(g:T.BufferGeometry){
    const position=g.getAttribute('position') as T.BufferAttribute
    const normal=g.getAttribute('normal') as T.BufferAttribute
    const colour=g.getAttribute('color') as T.BufferAttribute
    if(position.count!==this.count)throw Error('Wrong mantle topology')
    position.setUsage(T.DynamicDrawUsage)
    normal.setUsage(T.DynamicDrawUsage)
    const edge=new T.Color(0xc59b62),hem=new T.Color(0x453165),slate=new T.Color(0x283151)
    const lining=new T.Color(0x66498b),tips=new T.Color(0xd8e6ff)
    for(let j=0;j<=this.steps;j++)for(let i=0;i<this.stride;i++){
      const row=this.steps-j
      const side=Math.min(i,this.columns-i)
      const point=j*this.stride+i
      const cut=(i+3)%6
      let paint=this.fold[i]<0?slate:hem
      if(row<7||side<5)paint=lining
      if(row===0||side===0||row===6||side===4||j===0)paint=edge
      if(row===2+Math.min(cut,6-cut))paint=tips
      colour.setXYZ(point,paint.r,paint.g,paint.b)
    }
    return (time:number,wind:number)=>{
      if(!this.solve(time,wind))return
      position.copyArray(this.points)
      position.needsUpdate=true
      g.computeVertexNormals()
    }
  }
}
