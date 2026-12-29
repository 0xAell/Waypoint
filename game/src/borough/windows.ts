import {Builder} from '../core/builder'
import {clamp} from '../core/math'
import {lots,type Kind} from './addresses'
import {Room} from './rooms'
import {finishRoom,furnishing} from './interior'
import {shade} from './joinery'
import {signboard} from './finishes'

const width=336,height=128
const display=new Uint8ClampedArray(1024)
for(let i=0;i<display.length;i++)display[i]=255*Math.min(1,(i/768)**.455)

// Project one furnished room per trade directly into the shared city atlas
// at startup. This is CPU work only. Distant glass keeps the same perspective
// across panes and the actual full-detail model takes over on approach.
function paint(b:Builder,depth:Float32Array,pixels:Uint8ClampedArray,span:number,lit=false){
  const geo=b.geometry()
  const {position,normal,color}=geo.attributes
  const index=geo.index!.array,p=position.array,n=normal.array,rgb=color.array
  const projected=new Float32Array(p.length)
  for(let i=0;i<p.length;i+=3){
    const k=12.8/(12.8-p[i+2])
    projected[i]=width*(.5+k*p[i]/span)
    projected[i+1]=height*(1-(1.612+(p[i+1]-1.612)*k)/2.66)
    projected[i+2]=k
  }
  for(let j=0;j<index.length;j+=3){
    const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3
    const x=projected[a],y=projected[a+1],z=projected[a+2]
    const bx=projected[b],by=projected[b+1],cx=projected[c],cy=projected[c+1]
    const area=(bx-x)*(cy-y)-(by-y)*(cx-x)
    if(area>-.037)continue
    const l=Math.max(0,Math.ceil(Math.min(x,bx,cx)-.5)),r=Math.min(width-1,Math.max(x,bx,cx)-.5)
    const top=Math.max(0,Math.ceil(Math.min(y,by,cy)-.5)),bottom=Math.min(height-1,Math.max(y,by,cy)-.5)
    if(l>r||top>bottom)continue
    const light=lit?1.71:.53+.26*z-.117*n[a]+.28*n[a+1]+.21*n[a+2]
    const red=display[clamp(Math.round(rgb[a]*light*932),0,1023)]
    const green=display[clamp(Math.round(rgb[a+1]*light*757),0,1023)]
    const blue=display[clamp(Math.round(rgb[a+2]*light*559),0,1023)]
    const du=(cy-y)/area,dv=(y-by)/area,dz=projected[b+2]-z,dw=projected[c+2]-z
    for(let v=top;v<=bottom;v++){
      let u=(l+.5-x)*du+(v+.5-y)*(x-cx)/area
      let q=(l+.5-x)*dv+(v+.5-y)*(bx-x)/area
      for(let i=l;i<=r;i++,u+=du,q+=dv){
        if(u<-.0001||q<-.0001||u+q>1.0001)continue
        const k=v*width+i,t=z+u*dz+q*dw
        if(t<=depth[k])continue
        depth[k]=t
        const slot=k*4
        pixels[slot]=red;pixels[slot+1]=green;pixels[slot+2]=blue;pixels[slot+3]=255
      }
    }
  }
  geo.dispose()
}

export function windowView(kind:Kind){
  const e={...lots[926].entry,kind}
  const r=new Room(e),b=new Builder('indexed'),lit=new Builder('indexed'),clear=new Builder('indexed')
  finishRoom(e,b,lit)
  for(const p of r.fixtures)furnishing(e,p,b,lit,clear)
  const x=r.host.u,z=-r.host.d
  b.box(.404,.592,.264,shade(e),[x,1.174,z])
  b.ball(.126,'#ad774d',[x,1.587,z],[.91,1.29,1],8)
  b.ball(.129,'#442e28',[x,1.678,z],[.97,.79,1],8)
  const sign=signboard(e)
  b.box(sign.w,sign.h,.041,shade(e),[0,sign.y,sign.z])
  for(let i=0;i<4;i++)b.box(1.58-.19*i,.061,.031,'#d8c297',[0,sign.y+.38-.246*i,sign.z+.031])
  const depth=new Float32Array(width*height),pixels=new Uint8ClampedArray(width*height*4)
  paint(b,depth,pixels,e.width)
  paint(lit,depth,pixels,e.width,true)
  return {width,height,pixels}
}

export function districtViews(){
  const baked=new Map<Kind,HTMLCanvasElement>()
  return (kind:Kind)=>{
    let image=baked.get(kind)
    if(!image){
      const view=windowView(kind)
      image=document.createElement('canvas')
      image.width=view.width;image.height=view.height
      image.getContext('2d')!.putImageData(new ImageData(view.pixels,view.width,view.height),0,0)
      baked.set(kind,image)
    }
    return image
  }
}
