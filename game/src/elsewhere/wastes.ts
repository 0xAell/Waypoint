import * as T from 'three'
import {clamp,lerp,Rng,smooth} from '../core/math'
import {elevation,FIFTH,half,latitude,MADISON,width} from '../manhattan/line'
import type {oreFields} from './outpost'
import {shore} from './surface'
import {normals} from './terrain'

type Stations=ReturnType<typeof oreFields>
export type Plateau={
  grid:T.BufferGeometry
  nx:number
  height:(x:number,z:number)=>number
}

const {left,right}=shore('ember')
const lo=latitude(97),hi=latitude(57)
const top=lo-width(97)-4.49,bottom=hi+width(57)+4.49
const a=FIFTH+half(FIFTH)+4.76
const b=MADISON-half(MADISON)-4.76
const c=MADISON+half(MADISON)+4.76

function through(line:number[],to:number,pitch:number){
  const from=line[line.length-1]
  const n=Math.ceil((to-from)/pitch)
  for(let j=1;j<=n;j++)line.push(Math.fround(lerp(from,to,j/n)))
}

/** Preserve both platforms and all cross streets as separate runs of
 * vertices. The higher-resolution edge of the desert starts beyond them.
 * Sparse vertices far from the route carry only broad undulations. */
function axes(){
  const x=[Math.fround(left-624)]
  through(x,-137,16)
  through(x,-73,6.5)
  through(x,left,2.47)
  x.push(Math.fround(a))
  through(x,b,3.62)
  x.push(Math.fround(c))
  through(x,right,3.83)
  through(x,right+624,16)
  const z=[Math.fround(lo-663)]
  through(z,top,16)
  for(let i=97;i>=57;i--){
    through(z,latitude(i),4.7)
    through(z,latitude(i)+width(i)+4.49,4.7)
    if(i>57)through(z,latitude(i-1)-width(i-1)-4.49,3.72)
  }
  through(z,hi+663,16)
  return {x,z}
}

// Reuse lattice values for neighbours within the same octave cell.
function noiseAt(field:Float32Array,x:number,z:number){
  const i=Math.floor(x),j=Math.floor(z)
  const dx=x-i,dz=z-j
  const s=dx*dx*(3-2*dx),t=dz*dz*(3-2*dz)
  const u=i&255,v=i+1&255
  const a=(j&255)*256,b=(j+1&255)*256
  return (1-t)*((1-s)*field[a+u]+s*field[a+v])+t*((1-s)*field[b+u]+s*field[b+v])
}

// Run a dune front diagonally against the dominant wind. The steep
// lee face rolls back under the crest. Crosswind variation breaks up
// the ridge line, exposing channels and occasional isolated tips.
function drift(field:Float32Array,x:number,z:number,back:number,outer:number,seam:number){
  const u=.018*x-.007*z,v=.018*z+.006*x
  const base=noiseAt(field,u,v)
  const gust=noiseAt(field,u*2.67+391.,v*2.13)
  const shift=noiseAt(field,u*.41,v*.55)
  const angle=10.31*u+5.427*base+1.183*gust
  const edge=Math.cos(angle+.57*Math.sin(angle+.47))
  const crest=(.5+.5*edge)**2*(.61+.476*base)
  const cut=.18+crest*(2.16+1.79*base)+gust*.79+(base-.5)*1.48
  const blown=(base-.52)*2.16+crest*2.39+(gust-.5)*.91
  const outside=blown+outer*((shift-.53)*9.46+blown*.96)
  return (1-back)*seam*cut+back*outside
}

function floorAt(field:Float32Array,x:number,z:number,strip:number,lots:Stations){
  const away=Math.max(left-x,x-right,top-z,z-bottom)
  if(away<.01&&!(x>a&&x<b||x>c))return -.429
  const outer=smooth(0,54,away)
  const back=smooth(0,23,away)
  const margin=Math.max(.01,Math.min(x-a,b-x),x-c)
  const seam=smooth(.02,8,Math.min(strip,margin))
  if(seam+back<.001)return -.429
  let room=1
  for(const q of lots){
    const inner=7.96*q.size+(q.x<0?4.78:5.46)
    const dx=x-q.x
    if(Math.abs(dx)>inner+6.4)continue
    const dz=z-q.z
    const clear=smooth(inner,inner+6.4,Math.sqrt(dx*dx+dz*dz))
    room=Math.min(room,clear)
  }
  if(!room)return -.429
  return -.429+drift(field,x,z,back,outer,seam)*room*Math.max(seam,back)
}

function cell(axis:number[],p:number){
  let i=0,j=axis.length-1
  while(j-i>1){
    const middle=i+j>>1
    if(axis[middle]>p)j=middle
    else i=middle
  }
  return i
}

// Use exactly the same diagonal as the indexed mesh. Grit, equipment
// and wheel contacts then share one piecewise planar ground surface.
function contact(x:number[],z:number[],points:Float32Array){
  return (u:number,v:number)=>{
    const i=cell(x,u),j=cell(z,v)
    const s=clamp((u-x[i])/(x[i+1]-x[i]),0,1)
    const t=clamp((v-z[j])/(z[j+1]-z[j]),0,1)
    const a=3*(j*x.length+i)+1,b=a+3*x.length
    if(s+t<1)return (1-s-t)*points[a]+s*points[a+3]+t*points[b]
    return (s+t-1)*points[b+3]+(1-t)*points[a+3]+(1-s)*points[b]
  }
}

export function* erode(lots:Stations):Generator<void,Plateau>{
  const {x,z}=axes()
  const field=new Float32Array(256*256),rng=new Rng(367779)
  for(let i=0;i<field.length;i++)field[i]=rng.next()
  yield
  const nx=x.length,nz=z.length
  const points=new Float32Array(nx*nz*3)
  const index=new Uint32Array((nx-1)*(nz-1)*6)
  let k=0,cross=97
  for(let j=0;j<nz;j++){
    const at=z[j],base=elevation(at)
    while(cross>57&&at>latitude(cross-1))cross--
    const north=at-latitude(cross)-width(cross)-4.49
    const south=cross>57?latitude(cross-1)-width(cross-1)-at-4.49:north
    const edge=Math.min(north,south)
    const row=lots.filter(q=>Math.abs(q.z-at)<24)
    for(let i=0;i<nx;i++){
      const p=j*nx+i,q=p+nx
      points[3*p]=x[i]
      points[3*p+1]=base+floorAt(field,x[i],at,edge,row)
      points[3*p+2]=at
      if(i===nx-1||j===nz-1)continue
      index[k++]=p;index[k++]=q;index[k++]=p+1
      index[k++]=q;index[k++]=q+1;index[k++]=p+1
    }
    if(j%47===46)yield
  }
  const grid=new T.BufferGeometry()
  grid.setAttribute('position',new T.BufferAttribute(points,3))
  grid.setIndex(new T.BufferAttribute(index,1))
  yield* normals(grid)
  return {grid,nx,height:contact(x,z,points)}
}
