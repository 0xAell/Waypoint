import * as T from 'three'
import {matte,glow} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,latitude,width} from '../manhattan/line'
import type {Colliders,Box} from '../world/colliders'
import {accent,courtModels,metalwork,sizes,type Piece} from './courts'
import {remember} from './rest'
import {exposed} from './winter'
import {Endgame,brassMarker} from './endgame'

interface Trees {tree(x:number,z:number,size:number):void}
interface Hedge {shrub(x:number,z:number,size:number,color:string):void}
interface Feature extends Box {kind:Piece;street:number;board?:Endgame}
interface Stamp {
  x:number;z:number
  matrix:T.Matrix4
  color:T.Color
  board?:Endgame
}

const art=new WeakMap<Box,{title:string;detail:string}>()
export function plaque(box:Box,x:number,z:number,yaw:number){
  const label=art.get(box)
  if(!label)return
  const dx=box.x-x,dz=box.z-z,s=Math.sin(yaw),c=Math.cos(yaw)
  if(Math.hypot(dx,dz)<box.hx+2.27&&dx*s+dz*c<0&&Math.abs(dx*c-dz*s)<box.hx*.8)return label
}

// The sidewalk is graded, including underneath furniture. Shear the base
// to the paving line while keeping the columns and trunks vertical.
function stamp(x:number,z:number,yaw:number,w:number,d:number,ink:T.Color,lift=.17){
  const c=Math.cos(yaw),s=Math.sin(yaw),rise=elevation(z+.5)-elevation(z-.5)
  const matrix=new T.Matrix4().set(
    c*w,0,s*d,x,
    -s*w*rise,1,c*d*rise,elevation(z)+lift,
    -s*w,0,c*d,z,
    0,0,0,1
  )
  return {matrix,x,z,color:ink}
}

function layout(col:Colliders,trees:Trees,hedge:Hedge,marker:T.Mesh){
  const pieces:Feature[]=[],roads:Stamp[]=[]
  const plot=(n:number,left:number,right:number,top:number,bottom:number,style:number)=>{
    const rng=new Rng(Math.round(left*73+n*102731)),span=right-left,h=bottom-top
    const cx=(left+right)*.5,cz=(top+bottom)*.5
    const add=(kind:Piece,x:number,z:number,yaw=0,w=sizes[kind][0],d=sizes[kind][1])=>{
      const m:Feature={kind,street:n,x,z,yaw,hx:w*.5,hz:d*.5,
        surface:kind==='bench'?'timber':kind==='lamp'?'metal':'masonry'}
      if(col.overlaps(m,.036))return
      col.add(m)
      pieces.push(m)
      if(kind==='coil')art.set(m,{title:'Cross Currents',detail:'Two bronze rings lean together. Walk around to see them separate.'})
      if(kind==='fold')art.set(m,{title:'September Fan',detail:'Three copper leaves curl around the same stem.'})
      if(kind==='bench')remember(m,yaw,.5,w*.5,d*.5)
      return m
    }
    const bed=(x:number,z:number,yaw:number,w:number,d:number)=>{
      if(!add('bed',x,z,yaw,w,d))return
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const count=w>15?3:w>9?2:1
      for(let j=0;j<count;j++){
        const u=w*((j+.5)/count-.5)*.858
        trees.tree(x+u*c,z-u*s,rng.range(1.08,2.03))
      }
      const shade=rng.pick(['#616b31','#567a41','#798738','#566532','#9b6637'])
      for(const sign of [-1,1])for(let j=0;j<5;j++){
        const u=(j-2)*w*.184,v=sign*d*rng.range(.247,.343)
        hedge.shrub(x+u*c+v*s,z-u*s+v*c,rng.range(.986,1.719),shade)
      }
    }
    // The survey reaches beyond Park Avenue in two places. Leave a broad
    // path to both addresses and keep the trees outside their lot lines.
    if(n===61||n===75){
      for(const s of [-1,1]){
        const x=s<0?left+7.86:right-6.36
        for(const d of [-1,1]){
          const z=cz+d*h*.24
          bed(x,z,Math.PI/2,h*.288,4.3)
          add('bench',x-s*2.736,z,-s*Math.PI*.5)
          add('lamp',x,cz+d*3.122)
        }
      }
      return
    }
    const spread=rng.range(.252,.313)*span
    const depth=Math.min(7.49,rng.range(.123,.165)*h)
    const widthOfWalk=style===2?6.98:5.183
    for(const end of [-1,1]){
      const z=cz+end*(h*.5-widthOfWalk-depth*.5)
      for(const side of [-1,1]){
        const x=cx+side*((span-spread)*.5-5.176)
        bed(x,z,0,spread,depth)
        const seatZ=z-end*(depth*.5+.542)
        for(const index of [-1,1])add('bench',x+index*2.338,seatZ,end>0?Math.PI:0)
        add('lamp',cx+side*4.318,z)
      }
    }
    const length=Math.min(23.84,h-2*(widthOfWalk+depth+3.458))
    const flank=span*.372
    for(const s of [-1,1]){
      const x=cx+flank*s
      bed(x,cz,Math.PI*.5,length,4.31)
      add('bench',x-s*2.717,cz,-s*Math.PI*.5)
      for(const sign of [-1,1])add('lamp',x,cz+sign*(length*.5+1.606))
    }
    switch(style){
      case 0:
        for(const s of [-1,1])bed(cx+7.22*s,cz,Math.PI*.5,length*.887,4.324)
        break
      case 1:
        for(const u of [-11,-4,4,11])for(const t of [-1,1]){
          const x=cx+u,z=cz+t*3.61
          const table=add('table',x,z)
          if(!table)continue
          const board=table.board=new Endgame(x,z,1+(n+u*3+(t>0?2:0)+40)%4,marker)
          for(const side of [-1,1]){
            const stool=add('stool',x,z+side*1.017,Math.PI*.5)
            if(stool)remember(stool,stool.yaw,.5,stool.hx,stool.hz,false,{angle:side>0?Math.PI:0,board})
          }
        }
        break
      default:
        add(style===2?'coil':'fold',cx,cz,rng.range(-1.126,1.126))
        for(const side of [-1,1])for(const group of [-1,1])
          add('bench',cx+12.26*side,cz+group*2.846,-side*Math.PI*.5)
        break
    }
  }
  // This fictional line of public gardens and outdoor works occupies
  // only the large unbuilt paved strips at the survey edges.
  for(let n=57;n<=97;n++){
    const start=n===97?-3137:latitude(n+1)+width(n+1),end=latitude(n)-width(n)
    plot(n,310,380,start,end,n%4)
    if(n<97)roads.push(stamp(302,(start+end)*.5,0,1,(end-start)/60,new T.Color(1,1,1),0))
  }
  for(let j=0;j<3;j++)plot(97,-212+j*68,-144+j*68,-3137,latitude(97)-width(97),[2,1,0][j])
  return {pieces,roads}
}

type Model=keyof ReturnType<typeof courtModels>
const range:Record<Model,number>={
  bed:156,rail:56,bench:110,lamp:156,lens:156,
  stool:69,table:104,board:27,rook:27,fold:163,coil:163,street:141,dial:88,inset:47
}

class Batch {
  readonly mesh
  readonly stamps:Stamp[]=[]
  constructor(root:T.Object3D,geometry:T.BufferGeometry,readonly kind:Model,metal:T.MeshLambertMaterial){
    const lens=kind==='lens'
    const mesh=this.mesh=new T.InstancedMesh(geometry,lens?glow:kind==='coil'||kind==='fold'?metal:matte,160)
    mesh.name='Garden · '+kind
    mesh.receiveShadow=!lens
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0;mesh.visible=false
    root.add(lens||kind==='board'||kind==='rook'?mesh:exposed(mesh))
  }
  update(x:number,z:number,small:boolean){
    const mesh=this.mesh,r=range[this.kind]*(small?.674:1)
    let close=Infinity
    mesh.count=0
    for(const p of this.stamps){
      if(Math.abs(z-p.z)>r||Math.abs(x-p.x)>r)continue
      const d=(x-p.x)**2+(z-p.z)**2
      if(d>r*r)continue
      close=Math.min(close,d)
      p.board?.bind(mesh,mesh.count)
      mesh.setColorAt(mesh.count,p.color)
      mesh.setMatrixAt(mesh.count++,p.matrix)
    }
    mesh.visible=mesh.count>0
    if(!mesh.visible)return
    mesh.castShadow=close<66*66&&this.kind!=='lens'&&this.kind!=='street'&&this.kind!=='dial'&&this.kind!=='inset'
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  }
}

function illumination(root:T.Object3D,pieces:Feature[]){
  const geometry=new T.PlaneGeometry(2,2).rotateX(-Math.PI*.5)
  const profile=new T.InstancedBufferAttribute(new Float32Array(3*232),3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('profile',profile)
  const dusk={value:0}
  const surface=new T.ShaderMaterial({
    uniforms:{dusk},transparent:true,premultipliedAlpha:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec3 profile;
      varying vec2 pos;
      varying vec3 spec;
      void main(){
        pos=position.xz;
        spec=profile;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float dusk;
      varying vec2 pos;
      varying vec3 spec;
      void main(){
        float d=mix(max(abs(pos.x),abs(pos.y)),length(pos),spec.x);
        float shade=(1.-smoothstep(spec.y,1.,d))*spec.z;
        vec3 pool=vec3(0.);
        if(spec.z<.01){
          pool=vec3(.251,.132,.051)*dusk*(1.-smoothstep(.01,1.,d));
          shade=.77*(1.-smoothstep(.021,.108,d));
        }
        gl_FragColor=vec4(pool,shade);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.InstancedMesh(geometry,surface,232)
  mesh.name='Garden · light and shadows'
  mesh.count=0;mesh.visible=false;mesh.renderOrder=-2
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  const pads=pieces.map(({x,z,hx,hz,yaw,kind})=>{
    const lamp=kind==='lamp',bed=kind==='bed'
    const round=kind==='coil'||kind==='fold'||lamp||kind==='stool'
    const p=stamp(x,z,yaw,lamp?4.71:hx+.359,lamp?4.71:hz+.285,
      new T.Color(round?1:0,bed?.827:round?.652:.064,lamp?0:bed?.384:.407),lamp||bed||kind==='bench'?.174:.193)
    return p
  })
  return (x:number,z:number,night:number,small:boolean)=>{
    dusk.value=night
    mesh.count=0
    const r=small?51:81
    for(const p of pads){
      if((x-p.x)**2+(z-p.z)**2>r*r)continue
      mesh.setMatrixAt(mesh.count,p.matrix)
      profile.setXYZ(mesh.count++,p.color.r,p.color.g,p.color.b)
    }
    mesh.visible=mesh.count>0
    if(mesh.visible){
      mesh.instanceMatrix.needsUpdate=true;profile.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
}

export function gardens(root:T.Object3D,col:Colliders,trees:Trees,hedge:Hedge){
  const marker=brassMarker(root)
  const {pieces,roads}=layout(col,trees,hedge,marker),models=courtModels()
  const pools={} as Record<Model,Batch>
  const dusk={value:0},metal=metalwork(dusk)
  for(const k of Object.keys(models) as Model[])pools[k]=new Batch(root,models[k],k,metal)
  for(const [id,p] of pieces.entries()){
    const [w,d]=sizes[p.kind]
    const q=stamp(p.x,p.z,p.yaw,2*p.hx/w,2*p.hz/d,accent(p.kind,id+2393))
    pools[p.kind].stamps.push(q)
    if(p.kind==='bed')pools.rail.stamps.push(q)
    if(p.kind==='coil'||p.kind==='fold')pools.dial.stamps.push(q)
    if(p.board){
      pools.board.stamps.push(q)
      pools.inset.stamps.push(q)
      pools.rook.stamps.push({...q,matrix:p.board.rook,board:p.board})
    }
    if(p.kind==='lamp')pools.lens.stamps.push(q)
  }
  pools.street.stamps.push(...roads)
  const glow=illumination(root,pieces)
  const draws=Object.values(pools)
  return (x:number,z:number,night:number,small:boolean)=>{
    dusk.value=night
    glow(x,z,night,small)
    for(const draw of draws)draw.update(x,z,small)
  }
}
