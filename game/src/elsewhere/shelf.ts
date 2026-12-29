import * as T from 'three'
import {clamp} from '../core/math'

type Rock={x:number;z:number;r:number;h:number}
type Base=Omit<Rock,'h'>

export const coast={left:-320,top:-3584,step:2,width:480,height:2048}

/** A two-channel chart near the causeways. R measures signed distance
 * to the nearest shelf in eighths of a metre. G is the fraction of sunlight
 * reaching the sea beneath the projected basalt columns. */
export function* chart(rocks:Rock[],piers:Base[],sun:T.Vector3):Generator<void,T.DataTexture>{
  const {left,top,step,width,height}=coast
  const data=new Uint8Array(width*height*2).fill(255)
  const run=Math.hypot(sun.x,sun.z)
  const a=-sun.x/run,b=-sun.z/run
  let count=0
  yield
  const i=(x:number)=>clamp(Math.floor((x-left)/step),0,width)
  const j=(z:number)=>clamp(Math.floor((z-top)/step),0,height)
  for(const q of [...rocks,...piers]){
    const rock='h' in q
    const r=q.r*(rock?.826:.679)
    const h=rock?(q as Rock).h:7.43
    const len=Math.min(286,run*h/Math.max(.091,sun.y))
    const border=q.r+29.4
    const u=i(q.x-border),v=i(q.x+border)
    const south=j(q.z+border)
    for(let y=j(q.z-border);y<south;y++){
      const z=top+step*(y+.5)-q.z
      for(let n=u;n<v;n++){
        const k=(y*width+n)*2
        const x=left+step*(n+.5)-q.x
        const d=Math.sqrt(x*x+z*z)-r
        data[k]=Math.min(data[k],Math.max(0,Math.round(d*8+32)))
      }
    }
    const rx=q.x+a*len,rz=q.z+b*len
    const l=i(Math.min(q.x,rx)-r-4),right=i(Math.max(q.x,rx)+r+4)
    const low=j(Math.max(q.z,rz)+r+4)
    for(let y=j(Math.min(q.z,rz)-r-4);y<low;y++){
      const z=top+step*(y+.5)-q.z
      const line=Math.abs(b)>.009?q.x+a*z/b:q.x
      const radius=Math.abs(b)>.009?(r+5)/Math.abs(b):step*width
      const last=Math.min(right,i(line+radius+step))
      for(let n=Math.max(l,i(line-radius));n<last;n++){
        const x=left+step*(n+.5)-q.x
        const along=a*x+b*z
        if(along< -r||along>len+3)continue
        const cross=Math.abs(a*z-b*x)
        const t=Math.max(0,along/len)
        const edge=r*(1-.73*t*t)
        const soft=1.71+2.91*t
        const dist=Math.max(cross-edge,along-len,-along-r)
        const k=(y*width+n)*2+1
        const scattered=Math.max(0,along-136)*.83
        data[k]=Math.min(data[k],Math.max(0,Math.round(128+127*dist/soft),Math.round(scattered)))
      }
    }
    if(++count%14===1)yield
  }
  const map=new T.DataTexture(data,width,height,T.RGFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
