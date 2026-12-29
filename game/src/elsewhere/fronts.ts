import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,latitude,width} from '../manhattan/line'
import type {Plot} from './boulevard'
import {podium} from './masonry'
import {panels,plaque} from './lettering'
import {counters} from './goods'
import {shopCount,windowArt} from './windows'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

export interface Shop{
  x:number;y:number;z:number
  width:number;height:number;angle:number;index:number
  canopy:boolean
}

const trim=[0x20534e,0x883e39,0x394c63,0x54392e,0x4b6044,0x283637,0x75475a]
export function retail(q:Plot){
  return q.kind!=='gallery'&&q.kind!=='theatre'&&q.kind!=='tower'&&q.kind!=='hotel'&&
    (q.side===1?q.seed%4===0:q.side<4&&q.seed%8!==0)
}

export function addresses(plots:Plot[]){
  const shops:Shop[]=[]
  const rng=new Rng(17412)
  const stack=Array.from({length:shopCount},(_,i)=>i)
  let k=0
  for(const p of plots){
    if(p.side>3)continue
    function row(x:number,z:number,w:number,angle:number){
      const count=Math.ceil(w/rng.range(7.32,9.54))
      const unit=w/count
      for(let i=0;i<count;i++){
        if(!k)rng.shuffle(stack)
        const index=stack[k]
        k=(k+1)%stack.length
        const u=-.5*w+(i+.5)*unit
        const cx=x+Math.cos(angle)*u,cz=z-Math.sin(angle)*u
        const y=elevation(cz)+.17
        const height=Math.max(3.11,Math.min(4.26,podium(p)-.74-y+p.y))
        shops.push({x:cx,z:cz,y,width:unit-.16,height,index,angle,canopy:rng.chance(.37)&&height>3.69})
      }
    }
    if(retail(p))row(p.front,p.z,p.width-.13,p.yaw)
    if(p.kind==='theatre'||p.kind==='gallery')continue
    const side=p.width*.5
    const a=latitude(p.block+1)+width(p.block+1)
    const b=latitude(p.block)-width(p.block)
    if(p.z-side-a<5.4)row(p.x,p.z-side,p.depth-.43,Math.PI)
    if(b-p.z-side<5.4)row(p.x,p.z+side,p.depth-.43,0)
  }
  return shops
}

function casing(){
  const b=new Builder('indexed')
  b.box(1,1,.062,0xf7ebd2,[0,0,.016])
  for(const sign of [-1,1]){
    b.box(.043,1.057,.194,0xe8e6de,[sign*.483,0,.112])
    b.box(.022,.69,.143,0xaca699,[sign*.13,-.089,.078])
    b.box(.007,.58,.087,0xcbc9ca,[sign*.306,-.07,.103])
    b.box(.383,.123,.21,0x918976,[sign*.315,-.469,.121])
    b.box(.39,.037,.275,0xecd8be,[sign*.312,-.357,.125])
    b.box(.326,.014,.13,0x9b9791,[sign*.31,.136,.092])
  }
  b.box(1.025,.021,.26,0xbdb4a7,[0,.489,.104])
  b.box(1,.033,.207,0xece3d2,[0,.264,.094])
  b.box(.256,.039,.29,0xcfb8a5,[0,-.492,.114])
  return b
}


const dyes=[0x134937,0x924027,0x2c4673,0x79314c,0xa86421,0x872432,0x536a33,0x20625f]

export function awningFrame(){
  const p:number[]=[],n:number[]=[],uv:number[]=[],indices:number[]=[]
  const nx=65
  const ribs=[[.136,0,.972,.234],[.736,-.215,.966,.233],
    [1.446,-.382,.831,.481],[1.489,-.58,.11,.984]]
  for(const [j,[z,y,ny,nz]] of ribs.entries())for(let i=0;i<nx;i++){
    const u=i/(nx-1),start=p.length/3
    p.push(u-.5,y,z)
    n.push(0,ny,nz)
    uv.push(u,j/3)
    if(j<ribs.length-1&&i<nx-1)indices.push(start,start+nx,start+1,start+1,start+nx,start+nx+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}

function canvas(site:Site,linen:Pin[]){
  const mat=site.material(new T.MeshLambertMaterial({side:T.DoubleSide}))
  const cloth=scatter(site,'Canvas sunshades',awningFrame(),mat,linen,{far:153,cast:true,mirror:true})
  const depth=site.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  cloth.customDepthMaterial=depth
  for(const m of [mat,depth]){
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,site.u)
      const varying='varying vec3 canvas;'
      s.vertexShader=varying+'uniform float seconds,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
        #include <begin_vertex>
        vec2 corner=instanceMatrix[3].xz;
        float wide=length(instanceMatrix[0].xyz);
        float strips=2.*floor(wide*1.28+.51);
        float tip=step(.91,uv.y);
        float flow=corner.x*.12+corner.y*.42+wide*uv.x;
        float gust=sin(flow*2.32+seconds*2.4)+.32*sin(flow*4.11-seconds*1.44);
        float fold=sin(6.2832*uv.x*strips);
        float scallop=.5-.5*cos(6.2832*uv.x*strips);
        float ripples=(1.+.54*storm)*gust;
        transformed.y+=.008*fold+(.011*uv.y+.016*tip)*ripples-.048*tip*scallop;
        transformed.z+=tip*(.061*ripples+.021*fold);
        canvas=vec3(uv.x*strips,uv.y,flow);
      `)
      if(m===depth)return
      s.fragmentShader=varying+'uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
        float u=canvas.x*.5;
        float d=max(.002,fwidth(u)*.61);
        float shade=smoothstep(-d,d,.25-abs(fract(u)-.5));
        float roll=smoothstep(.427,.499,abs(fract(canvas.x)-.5));
        float seam=smoothstep(.867,.921,canvas.y);
        vec3 ink=mix(vColor.rgb,vec3(.92,.789,.574),shade);
        vec4 weave=texture2D(field,vec2(canvas.z*.236,canvas.y*.64));
        float finish=(.83+.19*weave.y+.119*weave.a)*(1.-.107*roll);
        diffuseColor.rgb=ink*finish*mix(1.,.79,seam);
      `)
    }
  }
  const bars=new Builder('indexed')
  bars.box(1.004,.073,.137,0x88603a,[0,.012,.15])
  bars.box(.993,.052,.038,0xb58a4b,[0,-.396,1.435])
  for(const k of [-1,1]){
    bars.box(.008,.034,1.39,0x644531,[k*.479,-.233,.781],[.296,0,0])
    bars.box(.009,.03,1.293,0x42312c,[k*.476,-.523,.76],[-.159,0,0])
  }
  scatter(site,'Awning brackets',bars,site.paint,linen.map(p=>({matrix:p.matrix})),{far:71})
}

export function* shops(site:Site,plots:Plot[]){
  const market=addresses(plots)
  const glass:Pin[][]=Array.from({length:Math.ceil(shopCount/4)},()=>[])
  const frames:Pin[]=[],linen:Pin[]=[]
  for(const q of market){
    const {x,y,z,angle,width,height,index}=q
    const dx=Math.sin(angle),dz=Math.cos(angle)
    const at=y+.5*height
    glass[index>>2].push(pin(x+.069*dx,at,z+.069*dz,angle,[width,height,1],plaque(index%4,.81,1)))
    frames.push(pin(x,at,z,angle,[width,height,1],new T.Color(trim[index%trim.length])))
    if(q.canopy)linen.push(pin(x,y+height*.759,z,angle,[width,1,1],new T.Color(dyes[index%dyes.length])))
  }
  // Keep all thirty-two paintings at full resolution. A single large
  // 2048-square upload can otherwise occupy several driving frames.
  for(const [page,rows] of glass.entries()){
    yield
    panels(site,'Shop windows',rows,512,256,2,4,(g,i)=>windowArt(g,page*4+i),294,true)
  }
  scatter(site,'Enamel fronts',casing(),site.paint,frames,{far:116,cast:true})
  canvas(site,linen)
  yield
  return yield* counters(site,market)
}
