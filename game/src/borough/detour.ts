import type {Box} from '../world/colliders'
import type {Point} from './addresses'
import {body,clearSegment} from './landing'
import {bounds} from './streets'
import {distance} from './trail'

const spacing=.177
const radius=body+.018

/** Reconnect to a previously walked point after a change in the world.
 * Only the immediate area is rasterised, using the same oriented body
 * shapes as the continuous walking collision test. */
export function detour(start:Point,goals:Point[],blocks:Box[],reach:number){
  const r=Math.ceil(reach/spacing)+1
  const w=2*r+1,size=w*w,center=r+r*w
  const x0=start.x-r*spacing,z0=start.z-r*spacing
  const trace=new Int32Array(size).fill(-1)
  const queue=new Int32Array(size)
  for(let i=0;i<w;i++){
    trace[i]=trace[(w-1)*w+i]=trace[w*i]=trace[w*i+w-1]=-2
  }
  if(x0<bounds.west||x0+spacing*w>bounds.east||z0<bounds.north||z0+spacing*w>bounds.south){
    for(let j=1;j<w-1;j++)for(let i=1;i<w-1;i++){
      const x=x0+spacing*i,z=z0+spacing*j
      if(x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south)trace[j*w+i]=-2
    }
  }
  for(const b of blocks){
    if(b.disabled)continue
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
    const dx=Math.abs(c)*b.hx+Math.abs(s)*b.hz+radius
    const dz=Math.abs(c)*b.hz+Math.abs(s)*b.hx+radius
    const left=Math.max(1,Math.ceil((b.x-dx-x0)/spacing)),right=Math.min(w-2,Math.floor((b.x+dx-x0)/spacing))
    const top=Math.max(1,Math.ceil((b.z-dz-z0)/spacing)),bottom=Math.min(w-2,Math.floor((b.z+dz-z0)/spacing))
    for(let j=top;j<=bottom;j++){
      const z=z0+spacing*j-b.z
      for(let i=left;i<=right;i++){
        const x=x0+spacing*i-b.x
        const u=Math.max(0,Math.abs(x*c-z*s)-b.hx),v=Math.max(0,Math.abs(x*s+z*c)-b.hz)
        if(u*u+v*v<radius*radius)trace[i+j*w]=-2
      }
    }
  }
  const point=(k:number)=>({x:x0+k%w*spacing,z:z0+Math.floor(k/w)*spacing})
  const step=[1,-1,w,-w,w+1,w-1,1-w,-1-w]
  trace[center]=center;queue[0]=center
  let tail=1
  // A player may be tangent to two pieces at once. Their exact route to
  // the first open cell can lie between inflated cells on either side.
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const cell=center+j*w+i
    if(trace[cell]!==-1||!clearSegment(start,point(cell),blocks,body-.001))continue
    trace[cell]=center
    queue[tail++]=cell
  }
  for(let head=0;head<tail;head++){
    const k=queue[head]
    for(let j=0;j<8;j++){
      const next=k+step[j]
      if(trace[next]!==-1)continue
      if(j>=4){
        const dx=j%2===0?1:-1
        if(trace[k+dx]===-2||trace[next-dx]===-2)continue
      }
      trace[next]=k
      queue[tail++]=next
    }
  }
  for(const goal of goals){
    let k=Math.round((goal.x-x0)/spacing)+w*Math.round((goal.z-z0)/spacing)
    if(k===center||trace[k]<0||trace[k]===undefined||distance(point(k),goal)>.15)continue
    if(!clearSegment(point(k),goal,blocks,body-.001))continue
    const corners:Point[]=[goal]
    let heading=0
    while(k!==center){
      const prior=trace[k]
      if(prior-k!==heading)corners.push(point(k))
      heading=prior-k
      k=prior
    }
    const via:Point[]=[]
    let p=start
    // Collapse consecutive grid steps whenever the whole body fits on the
    // chord. Retain exact physical corners beside a jamb or a repaired case.
    while(corners.length){
      let i=corners.length-1
      for(let j=0;j<i;j++)if(clearSegment(p,corners[j],blocks,body+.006)){i=j;break}
      p=corners[i]
      via.push(p)
      corners.length=i
    }
    return {goal,via}
  }
}
