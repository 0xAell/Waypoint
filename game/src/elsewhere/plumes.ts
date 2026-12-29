import * as T from 'three'
import {Rng} from '../core/math'

/** One rosette of seven soft corals. Each feeding tube is capped by
 * luminous lobes. Short cupped blades shade their common root. */
export function plumes(remote=false){
  const rng=new Rng(181971)
  const p:number[]=[],uv:number[]=[],seed:number[]=[],indices:number[]=[]
  const tau=Math.PI*2
  function vertex(x:number,y:number,z:number,u:number,t:number,phase:number,stride:number){
    const k=p.length/3
    p.push(x,y,z)
    uv.push(u,t)
    seed.push(phase)
    if(stride)indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
  }
  for(let i=0;i<7;i++){
    const angle=i*2.39996
    const height=i===0?1.017:rng.range(.423,.836)
    const extent=i===0?.079:rng.range(.261,.417)
    const size=rng.range(.87,1.23)
    const stem=(t:number)=>{
      const reach=extent*t**1.36
      const lateral=.049*Math.sin(angle+t*6.31)*t
      const s=Math.sin(angle),c=Math.cos(angle)
      return [s*reach+c*lateral,height*t,c*reach-s*lateral]
    }
    const phase=1.13+i*.184
    const rings=remote?7:13,n=remote?4:6
    const [tx,ty,tz]=stem(1)
    for(let j=0;j<=rings;j++){
      const lip=remote&&j===rings-1
      const t=lip?.969:j/rings,[x,y,z]=stem(t)
      const r=(j===rings?.003:lip?.076:.017+.032*(1-t)**2+.042*Math.exp(-174*(t-.842)**2))*size
      for(let a=0;a<=n;a++){
        const u=a/n
        vertex(x+r*Math.sin(tau*u),y,z+r*Math.cos(tau*u),u*2-1,t,phase,j<rings&&a<n?n+1:0)
      }
    }
    if(remote)continue
    for(let k=0;k<4;k++){
      const yaw=angle+tau*k*.25
      for(let j=0;j<=5;j++){
        const t=j*.2
        for(const side of [-1,0,1]){
          const r=size*t*(.104+.017*side*side)
          const d=side*size*.044*Math.sin(t*Math.PI)
          const y=size*(.133*Math.sin(2.581*t)-.087+.034*t*Math.sin(2.114*yaw))
          vertex(tx+Math.sin(yaw)*r+Math.cos(yaw)*d,ty+y,tz+Math.cos(yaw)*r-Math.sin(yaw)*d,
            side,.921+.079*t,phase,j<5&&side<1?3:0)
        }
      }
    }
  }
  for(let i=0;i<11;i++){
    const angle=i*2.39996
    const height=rng.range(.219,.497)
    const reach=rng.range(.218,.431)
    for(let j=0;j<=4;j++)for(const side of [-1,0,1]){
      const t=j*.25
      const r=reach*t*t
      const x=side*.113*Math.sin(3.14*t)
      const y=.056+height*Math.sin(2.07*t)+Math.abs(x)*.531
      vertex(r*Math.sin(angle)+x*Math.cos(angle),y,r*Math.cos(angle)-x*Math.sin(angle),
        side,t,2.7+i*.073,j<4&&side<1?3:0)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new T.Float32BufferAttribute(seed,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
