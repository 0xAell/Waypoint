import {roofOnly} from '../borough/winter'
import * as T from 'three'
import {PedHeads} from './pedHeads'
import {shelter} from '../borough/shelter'
import {flagCode,placards,poleChart,stopPrint,type Times} from '../borough/stopPrint'
import {flag,stopFurniture,stopLights} from '../borough/stops'
import {Builder,canvasTexture,glow} from '../core/builder'
import type {Route} from '../world/route'
import {elevation,FIFTH,type Service} from './line'
import {lamp,type Signal} from './schedule'
import {softSprite} from '../world/props'

type Face=[number,number,number,number]
const paint='#d79e35', pole='#595b59', dark='#1e2c36',blue='#17578a'
const colours=[new T.Color('#ff2a18').multiplyScalar(5.9),new T.Color('#ffb718').multiplyScalar(6.2),new T.Color('#1cff94').multiplyScalar(4.72)]
const bulbs=[new T.Color('#522024'),new T.Color('#523d19'),new T.Color('#123f37')]

// A sheet of bus flags and street blades. Each blade on a route points
// to the matching cross street even on a short turn.
function names(sheet:string[][],line:Service){
 const map=canvasTexture(2048,2048,(g)=>{
   // A strip diagram of the calls is the last atlas entry. Rotate its UVs
   // below so the same draw call covers both street and pole signs.
   g.save();g.translate(1536,2048);g.rotate(-Math.PI/2)
   poleChart(g,line)
   g.restore()
   sheet.forEach(([name,extra],i)=>{
    const x=i%4*512, y=Math.floor(i/4)*128
    g.fillStyle='#efe9d8'
    g.fillRect(x,y,512,128)
    g.fillStyle=extra?blue:'#145b42'
    g.fillRect(x+5,y+5,502,118)
    g.fillStyle='#fffdee'
    g.textAlign='center';g.font='700 '+(extra?'71':'93')+'px "Barlow Condensed"'
    g.fillText(name,x+256,y+(extra?67:96),478)
    if(extra){
      g.font='600 44px "Overpass Mono"'
      g.fillText(extra,x+256,y+111,470)
    }
   })
 })
 const pos:number[]=[],uv:number[]=[],index:number[]=[]
 const p=new T.Vector3()
 const put=(id:number,at:Face,w:number,h:number,matrix?:T.Matrix4)=>{
   const [x,y,z,a]=at,n=pos.length/3,l=(id%4)/4+.0007,b=1-(Math.floor(id/4)+1)/16+.0008
   for(const side of [-1,1])for(const v of [-1,1]){
    p.set(x+Math.cos(a)*.5*w*side,y+v*h*.5,z-Math.sin(a)*.5*w*side)
    if(matrix)p.applyMatrix4(matrix)
    pos.push(p.x,p.y,p.z)
    if(id===63)uv.push(l+(v>0?0:.2486),b+(side>0?.0609:0))
    else uv.push(l+(side>0?.2486:0),b+(v>0?.0609:0))
   }
   index.push(n,n+2,n+1,n+1,n+2,n+3)
 }
 const finish=()=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(index)
   const m=new T.Mesh(g,new T.MeshBasicMaterial({map}))
   return m
 }
 return {put,finish}
}

export class Junctions {
 readonly root=new T.Group()
 readonly ped:PedHeads
 readonly reprint:(times:Times,start:number)=>void
 private readonly blocks:{mesh:T.Mesh;x:number;z:number}[]=[]
 private bulbs:T.InstancedMesh
 private blooms:T.InstancedMesh
 private points:{head:T.Matrix4;glow:T.Matrix4}[][]=[]
 private positions:{x:number;z:number}[]=[]
 constructor(private plan:Signal[],line:Service,r:Route,times?:Times,start?:number){
   // Each pair of crossings shares one static draw. A single batch for
   // the whole island would defeat culling in the shadow and mirror views.
   const banks=new Map<number,Builder>()
   const bank=(l:Signal)=>{
     const key=Math.floor(-l.z/187)*2+Number(l.x>80)
     let b=banks.get(key)
     if(!b)banks.set(key,b=new Builder('indexed'))
     return b
   }
   const glints=new Builder('indexed')
   const sheet=names([...Array.from({length:38},(_,k)=>['E '+(59+k)+' St']),['Fifth Avenue'],['Madison Ave'],...line.calls.map(c=>[c.name,flagCode(line)+'  /  E '+c.cross+' ST'])],line)
   const display=stopPrint(line,times,start),rows=placards(line)
   this.reprint=display.reprint
   const obj=new T.Object3D()
   for(const l of plan){
     const body=new Builder('indexed')
     const lightX=l.axis?(l.x===FIFTH?7:8):l.width
     const h=l.width+1.14
     const y=elevation(l.z-Math.cos(l.face)*h)
     const at=(dx:number,dy:number,dz:number):Face=>[
       l.x+Math.cos(l.face)*dx-Math.sin(l.face)*(h-dz),y+dy,
       l.z-Math.cos(l.face)*(h-dz)-Math.sin(l.face)*dx,l.face
     ]
     const edge=lightX+.755
     body.cyl(.084,.121,6.13,pole,[edge,3.1,0],undefined,9)
     body.cyl(.18,.25,.88,dark,[edge,.54,0],undefined,9)
     body.cyl(.072,.087,lightX+4.19,pole,[(edge-3.11)*.5,5.81,0],[0,0,Math.PI*.5],8)
     body.cyl(.058,.057,4.84,pole,[edge-2.27,5.028,0],[0,0,1.288],8)
     if(l.turn){
       body.box(.49,.66,.29,paint,[edge,2.566,0])
       body.box(.421,.51,.12,dark,[edge,2.589,.177])
       body.box(.222,.178,.07,'#d36229',[edge,2.619,.249])
     }
     const blades=at(edge-1.179,4.12,0)
     body.box(2.39,.549,.08,dark,[edge-1.179,4.12,0])
     sheet.put(l.axis?l.street-59:l.x===FIFTH?38:39,at(edge-1.179,4.12,.042),2.39,.54)
     if(l.axis)sheet.put(l.x===FIFTH?38:39,[blades[0],y+3.62,blades[2],l.face+Math.PI/2],1.94,.39)
     for(const u of [lightX-2.08,-2.2]){
       body.box(.53,1.38,.351,paint,[u,5.003,.021])
       body.box(.409,1.292,.075,'#443522',[u,5.006,.221])
       const heads=[]
       for(let k=0;k<3;k++){
         const dy=5.414-k*.42
         body.cyl(.201,.201,.263,paint,[u,dy,.366],[Math.PI/2,0,0],11)
         body.cyl(.17,.17,.057,dark,[u,dy,.492],[Math.PI/2,0,0],11)
         const [x,height,z]=at(u,dy,.528)
         obj.position.set(x,height,z);obj.rotation.set(0,l.face,0)
         obj.updateMatrix();const head=obj.matrix.clone()
         const point=at(u,dy,.56)
         obj.position.set(point[0],point[1],point[2]);obj.updateMatrix()
         heads.push({head,glow:obj.matrix.clone()})
       }
       this.points.push(heads);this.positions.push(l)
     }
     const [ax,,az]=at(0,0,0)
     bank(l).merge(body,[ax,y,az],l.face)
   }
   for(const [i,s] of r.stops.entries()){
     const p=r.at(s),angle=Math.atan2(-p.tx,-p.tz),g=new Builder('indexed')
     const q=r.offset(s+shelter.mast,p.hw+shelter.offset)
     stopFurniture(g,rows[i])
     const tilt=-Math.atan2(r.at(s+7).y-r.at(s-1).y,8)
     const thing=roofOnly(g.mesh())
     thing.position.set(q.x,q.y+.17,q.z)
     thing.rotation.set(-tilt,angle,0,'YXZ')
     thing.updateMatrix()
     stopLights(glints,thing.matrix)
     display.place(thing.matrix)
     this.root.add(thing)
     for(const sign of [-1,1]){
       const yaw=sign<0?Math.PI:0
       sheet.put(63,[0,1.46,sign*.103,yaw],.28,.739,thing.matrix)
       sheet.put(40+i,[flag.x,flag.y,sign*flag.z,yaw],flag.w,flag.h,thing.matrix)
     }
   }
   display.add(this.root)
   this.ped=new PedHeads(plan,bank,this.root)
   for(const b of banks.values()){
     const mesh=b.mesh()
     mesh.name='Junction metalwork'
     mesh.geometry.computeBoundingSphere()
     const {x,z}=mesh.geometry.boundingSphere!.center
     this.blocks.push({mesh,x,z})
     this.root.add(mesh)
   }
   this.bulbs=new T.InstancedMesh(new T.CircleGeometry(.148,14),new T.MeshBasicMaterial(),this.points.length*3)
   this.blooms=new T.InstancedMesh(new T.PlaneGeometry(1.369,1.369),new T.MeshBasicMaterial({transparent:true,map:softSprite,opacity:.36,blending:T.AdditiveBlending,depthWrite:false}),this.points.length)
   this.blooms.frustumCulled=this.bulbs.frustumCulled=false
   this.root.add(this.bulbs,this.blooms,sheet.finish(),glints.mesh(glow,false))
   this.update(0,0,0)
 }
 update(time:number,x:number,z:number){
   this.ped.update(time,x,z)
   for(const b of this.blocks)b.mesh.visible=Math.abs(b.z-z)<649&&Math.abs(b.x-x)<492
   const lamps=this.bulbs,halos=this.blooms
   lamps.count=halos.count=0
   for(const [i,points] of this.points.entries()){
     const l=this.positions[i]
     if(Math.abs(l.z-z)>337||Math.abs(l.x-x)>270)continue
     const state=lamp(this.plan[i>>1],time)
     const on=state==='green'?2:state==='amber'?1:0
     for(let k=0;k<3;k++){
       lamps.setMatrixAt(lamps.count,points[k].head)
       lamps.setColorAt(lamps.count++,k===on?colours[k]:bulbs[k])
     }
     halos.setMatrixAt(halos.count,points[on].glow);halos.setColorAt(halos.count++,colours[on])
   }
   for(const m of [lamps,halos]){
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
 dispose(){
   this.root.removeFromParent()
   this.root.traverse(o=>{
     if(o instanceof T.InstancedMesh)o.dispose()
     if(o instanceof T.Mesh){
      o.geometry.dispose()
      if(o.material!==glow&&o.material.isMeshBasicMaterial){
        if(o.material.map!==softSprite)o.material.map?.dispose()
        o.material.dispose()
      }
     }
   })
 }
}
