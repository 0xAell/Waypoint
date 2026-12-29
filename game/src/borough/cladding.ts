import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng,lerp} from '../core/math'
import {type Point} from './addresses'
import {streetLevel} from './streets'
import {wall,type Scar,type Spot} from './stone'
import type {Journal} from './journal'
import {distance} from './trail'
import {sash} from './sash'

export interface Face {
  id:number;edge:number;left:number;right:number
  vertex:number;index:number
}
const facades=new WeakMap<T.Object3D,{mesh:T.Mesh;faces:Face[]}>()
export function registerFaces(group:T.Group,mesh:T.Mesh,faces:Face[]){
  facades.set(group,{mesh,faces})
}

function suppress(mesh:T.Mesh,f:Face,hidden:boolean){
  const index=mesh.geometry.index!,k=f.vertex
  if(hidden)index.array.fill(0,f.index,f.index+6)
  else index.array.set([k,k+2,k+1,k,k+3,k+2],f.index)
  index.addUpdateRange(f.index,6)
  index.needsUpdate=true
}

// A blown window reveals the dark back of the sash. A brick reveals
// older mortar.
function core(width:number,height:number,depth:number,tier:number,window:boolean,rng:Rng){
  const b=new Builder('indexed')
  const color=window?'#14191f':'#625244'
  b.box(width*2.03,height*2.04,.014,color,[0,0,-depth-.008])
  if(window){
    for(const s of [-1,1]){
      b.box(.032,height*1.72,.037,'#463932',[width*s*.44,height*s*.09,-depth+.018],[0,0,.14*s])
      b.box(.015,height*1.62,.023,'#837c6d',[width*s*.44,height*s*.09,-depth+.032],[0,0,.14*s])
      if(tier===3)b.box(width*.91,.038,.04,'#5d5146',[width*s*.478,height*s*.48,-depth+.023],[0,0,.169])
    }
    for(let j=0;j<9;j++)b.box(width*1.77,.019,.009,'#393333',[0,(j-4)*height*.196,-depth+.008],[0,0,.04])
  }else{
    const count=Math.max(3,Math.floor(height*2/.099)),cols=Math.max(3,Math.floor(width*2/.243))
    for(let i=0;i<count;i++)for(let k=0;k<cols;k++){
      const x=width*2*((k+.39+.24*(i%2))/cols-.5)
      const y=height*2*((i+.5)/count-.5)
      if(rng.chance(.121))continue
      b.box(width*1.91/cols,height*1.83/count,.032,rng.pick(['#713d2e','#824430','#623326','#976347']),
        [x,y,-depth+rng.range(-.004,.007)],[.038,rng.range(-.014,.024),rng.range(-.023,.011)])
    }
  }
  return b
}

// Split the original wall quad into a fan round a jagged hole. Include
// every corner as a spoke, so no wedges are lost at the outer rectangle.
// UVs are sampled on the original two axes and the rim recesses physically.
function damaged(mesh:T.Mesh,span:Face,marks:Scar[]){
  const source=mesh.geometry.attributes
  const {left,right,vertex:k,edge,id}=span
  const field=wall(id,edge)!
  const bottom=source.position.getY(k),top=source.position.getY(k+2)
  const u0=source.uv.getX(k),u1=source.uv.getX(k+1),v0=source.uv.getY(k),v1=source.uv.getY(k+2)
  const hue0=source.color.getX(k),hue1=source.color.getX(k+2),tile=source.tile.getX(k)
  const u=(s:number)=>lerp(u0,u1,(s-left)/(right-left)),v=(y:number)=>lerp(v0,v1,(y-bottom)/(top-bottom))
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],triangles:number[]=[],tiles:number[]=[]
  const b=new Builder('indexed')
  const vertex=(s:number,y:number,depth:number,shade:number)=>{
    const {x,z,nx,nz}=field.point(s)
    positions.push(x-depth*nx,y,z-depth*nz)
    const hue=shade*lerp(hue0,hue1,(y-bottom)/(top-bottom))
    colors.push(hue,hue,hue)
    uv.push(u(s),v(y));tiles.push(tile)
  }
  const sorted=marks.slice().sort((a,b)=>a.cm-b.cm)
  for(let j=0;j<sorted.length;j++){
    // Several blows along one wall may touch. Give each its own strip.
    const {cm,tier}=sorted[j],s=cm*.01
    const lo=j>0?.005*(cm+sorted[j-1].cm):left
    const hi=j+1<sorted.length?.005*(cm+sorted[j+1].cm):right
    const {x,z,nx,nz}=field.point(s),floor=streetLevel(x,z)
    const y=Math.min(floor+sorted[j].height*.01,top-.41)
    const glass=sash(tile,u(s),v(y)),rng=new Rng(cm*193+id*775+43*edge)
    const width=Math.min(.871*(s-lo),.871*(hi-s),[0,.171,.382,.754][tier])
    const height=Math.min(.872*(top-y),.933*(y-floor),[0,.154,.331,.664][tier])
    const depth=[0,.046,.079,.119][tier]
    const fill=core(width,height,depth,tier,glass,rng)
    const yaw=Math.atan2(nx,nz)
    const angles=[]
    for(const dx of [lo-s,hi-s])for(const dy of [bottom-y,top-y])angles.push(Math.atan2(dy,dx))
    const count=13+tier*6
    for(let i=0;i<count;i++)angles.push(-Math.PI+(i+rng.range(.111,.912))*Math.PI*2/count)
    angles.sort((a,b)=>a-b)
    const first=tiles.length
    for(const [i,angle] of angles.entries()){
      const c=Math.cos(angle),d=Math.sin(angle)
      const far=Math.min((c<0?lo-s:hi-s)/c,(d<0?bottom-y:top-y)/d)
      const r=rng.range(.67,.962)/Math.hypot(c/width,d/height)
      const crust=Math.min(far*.98,r+.029)
      vertex(s+c*far,y+d*far,0,1)
      vertex(s+c*crust,y+d*crust,0,.966)
      vertex(s+c*r,y+d*r,rng.range(.013,.027),.43)
      vertex(s+c*r*.91,y+d*r*.91,depth+.004,.213)
      const index=first+4*i,next=first+4*((i+1)%angles.length)
      for(let t=0;t<3;t++)triangles.push(index+t,index+t+1,next+t,index+t+1,next+t+1,next+t)
      if(glass&&rng.chance(.84)){
        const height=rng.range(.026,.117)
        fill.cone(rng.range(.009,.023),height,rng.pick(['#8b978f','#a2aeb1','#849a9e','#6d919b']),
          [-c*(r-.016),d*(r-.016),-.009],[rng.range(-.31,.21),.042,-Math.PI*.5-angle],3)
      }
      if(i%3===0){
        // Fine surface cracks run out from the damaged rim, respecting
        // the adjacent surviving face and both edges of the door cut.
        let a=-c*crust,h=d*crust
        for(let k=0;k<3;k++){
          const ang=angle+rng.range(-.391,.391),length=(.046+.047*tier)*rng.range(.73,1.43)
          const da=-Math.cos(ang)*length,dh=Math.sin(ang)*length
          if(s-a-da>hi||s-a-da<lo||y+h+dh>top)break
          if(glass&&!sash(tile,u(s-a-da),v(y+h+dh)))break
          fill.box(length+.006,(3-k)*.0037,.008,glass?'#84939a':'#31241e',
            [a+.5*da,h+.5*dh,.006],[0,0,-ang])
          a+=da;h+=dh
        }
      }
    }
    for(let i=0;i<12*tier;i++){
      const size=rng.range(.018,.059)*(glass?.87:1.26)
      fill.cone(size,glass?.014:size,glass?'#96aab4':'#9e7d66',
        [rng.range(-width,width),floor-y+(glass?.014:size*.61),rng.range(.062,.614)],
        [rng.range(-.21,.186),rng.next()*5,.024],glass?3:5)
    }
    b.merge(fill,[x,y,z],yaw)
  }

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('tile',new T.Uint8BufferAttribute(tiles,1))
  geo.setAttribute('house',new T.Uint16BufferAttribute(new Uint16Array(tiles.length).fill(source.house.getX(k)),1))
  const course=new T.Int16BufferAttribute(new Int16Array(tiles.length*4),4,true)
  const q=source.course
  const basis:[number,number,number,number]=[q.getX(k),q.getY(k),q.getZ(k),q.getW(k)]
  for(let i=0;i<course.count;i++)course.setXYZW(i,...basis)
  geo.setAttribute('course',course)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(triangles);geo.computeVertexNormals()
  const skin=new T.Mesh(geo,mesh.material)
  skin.name='Broken facing'
  skin.castShadow=skin.receiveShadow=true
  const interior=b.mesh()
  interior.name='Brick core'
  const pair=new T.Group()
  pair.add(skin,interior)
  return {pair,marks,dispose(){
    pair.removeFromParent()
    suppress(mesh,span,false)
    geo.dispose()
    interior.geometry.dispose()
  }}
}

export class Cladding {
  private readonly facades=new Map<number,{mesh:T.Mesh;face:Face}[]>()
  private readonly shown=new Map<Face,ReturnType<typeof damaged>>()
  constructor(private readonly scene:T.Scene,private readonly root:T.Group){}
  private collect(){
    this.scene.traverse(group=>{
      const cover=facades.get(group)
      if(!cover)return
      for(const face of cover.faces){
        let row=this.facades.get(face.id)
        if(!row)this.facades.set(face.id,row=[])
        row.push({mesh:cover.mesh,face})
      }
    })
  }
  glass(spot:Spot){
    if(!this.facades.size)this.collect()
    const x=spot.cm*.01
    const panel=this.facades.get(spot.id)?.find(({face})=>face.edge===spot.edge&&face.left<x&&face.right>x)
    if(!panel)return false
    const {left,right,vertex:k}=panel.face
    const {position,uv,tile}=panel.mesh.geometry.attributes
    const bottom=position.getY(k),top=position.getY(k+2)
    const h=Math.min(streetLevel(spot.x,spot.z)+spot.height*.01,top-.41)
    return sash(tile.getX(k),lerp(uv.getX(k),uv.getX(k+1),(x-left)/(right-left)),
      lerp(uv.getY(k),uv.getY(k+2),(h-bottom)/(top-bottom)))
  }
  sync(eye:Point,log:Journal,small:boolean){
    const wanted=new Set<Face>()
    const range=small?34:58
    for(const {id,marks} of log.walls()){
      if(!this.facades.size)this.collect()
      for(const {mesh,face} of this.facades.get(id)??[]){
        const take=marks.filter(q=>q.edge===face.edge&&q.cm*.01>face.left&&q.cm*.01<face.right)
        if(!take.length)continue
        const field=wall(id,face.edge)!
        if(take.every(m=>distance(eye,field.point(m.cm*.01))>range))continue
        wanted.add(face)
        const old=this.shown.get(face)
        if(old&&old.marks.length===take.length&&old.marks.every((q,i)=>q===take[i]))continue
        old?.dispose()
        const replacement=damaged(mesh,face,take)
        suppress(mesh,face,true)
        this.root.add(replacement.pair)
        this.shown.set(face,replacement)
      }
    }
    for(const [face,view] of this.shown)if(!wanted.has(face)){
      view.dispose()
      this.shown.delete(face)
    }
  }
  clear(){
    for(const view of this.shown.values())view.dispose()
    this.shown.clear()
  }
}
