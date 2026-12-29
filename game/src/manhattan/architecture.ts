import {dress} from '../borough/courses'
import {exposed} from '../borough/winter'
import {beyond} from '../borough/horizon'
import {registerFaces,type Face} from '../borough/cladding'
import {breadth,brickwork,cornice,drop,head,measureFaces,storeys,units} from '../borough/sash'
import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {lots,type Lot} from '../borough/addresses'
import {elevation,FIFTH,MADISON} from './line'
import {shopfronts} from './madison'


// Sixteen masonry and sash patterns share one sampler. Tile numbers are
// constant across a face. Explicit gradients keep distant mullions steady.
const tones=['#bdad98','#a86c50','#b1a490','#884e3f','#d9c8ae','#b07e63','#957366','#cab695','#854739','#bfa486','#997260','#bfb9af','#88746b','#b58f78','#857267','#756459']
function fronts(night:{value:number}){
  const atlas=canvasTexture(2048,2048,(g)=>{
   const rng=new Rng(73075)
   for(let i=0;i<16;i++){
    g.save(); g.translate(i%4*512,Math.floor(i/4)*512)
    g.beginPath();g.rect(0,0,512,512);g.clip()
    g.fillStyle=tones[i];g.fillRect(0,0,512,512)
    const brick=brickwork(i)
    const bay=units(i),twin=i%3===0
    const joint=brick?6.4:512/21
    for(let k=0;k<512/joint;k++){
     const w=brick?18:56
     for(let j=-1;j<512/w;j++){
       const x=(j+(k%2)*.5)*w,y=k*joint
       g.fillStyle=rng.next()>.52?'#ffe4c216':'#36190f13';g.fillRect(x,y,w-1,joint-1)
       g.fillStyle='#20160e24';g.fillRect(x,y,w,.78);g.fillRect(x,y,1,joint)
     }
    }
    const rows=3
    for(let l=0;l<rows;l++){
     const dy=l*512/rows
     if(!brick||i===8){
       g.fillStyle='#2e1d1448';g.fillRect(0,dy,512,6)
       g.fillStyle='#f6ebcf77';g.fillRect(0,dy,512,2.4)
     }
     for(let k=0;k<bay;k++){
      const w=512/bay*breadth(i),h=drop(i)
      const x=(k+.5)*512/bay-w/2,y=dy+head
      g.fillStyle='#3f2b20a6';g.fillRect(x-5,y-6,w+11,h+13)
      g.fillStyle=brick?'#d7c1a6':'#dacbb2';g.fillRect(x-3,y-3,w+6,h+7)
      const lit=rng.next()>.78
      const pane=g.createLinearGradient(0,y,0,y+h)
      pane.addColorStop(0,lit?'#6d5042':rng.pick(['#18212a','#21313a','#23252e']))
      pane.addColorStop(.55,lit?'#e3a257':'#425765')
      pane.addColorStop(1,lit?'#9c713e':rng.pick(['#17222b','#26242a','#353235']))
      g.fillStyle=pane;g.fillRect(x,y,w,h)
      g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
      g.fillStyle='#99b9cc24';g.beginPath();g.moveTo(x,y+h*.4);g.lineTo(x+w,y+h*.17);g.lineTo(x+w,y+h*.47);g.lineTo(x,y+h*.8);g.fill()
      if(rng.next()>.46){
        const down=rng.range(0,h*.71)
        g.fillStyle=rng.pick(['#ae9d84d8','#d2b99eb5','#827672a2','#50616fe6']);g.fillRect(x,y,w,down)
        g.fillStyle='#392e2d46';for(let j=0;j<down;j+=4)g.fillRect(x,y+j,w,.84)
      }
      if(lit){
        g.fillStyle='#ffdfa958';g.fillRect(x+10,y+19,16,38)
        g.fillStyle='#5c4737aa';g.fillRect(x+w*.72,y+h*.7,8,40)
      }
      g.fillStyle=rng.pick(['#b4aba1','#1e2a32','#4b4940'])
      g.fillRect(x,y+h*.49,w,4);g.fillRect(x+w*.5-2,y,4,h)
      if(twin||i>11){g.fillRect(x+w*.25,y,3,h);g.fillRect(x+w*.75,y,3,h)}
      if(i%2)g.fillRect(x,y+17,w,2)
      g.fillStyle='#0c171e8c';g.fillRect(x,y,w,10);g.fillRect(x,y,6,h)
      g.restore()
      g.fillStyle='#2c221972';g.fillRect(x-9,y+h+4,w+19,10)
      g.fillStyle='#e2cdb2';g.fillRect(x-9,y+h+2,w+18,5)
      if(i<11){
       g.fillStyle='#2e241a59';g.fillRect(x-7,y-10,w+14,10)
       g.fillStyle=brick?'#c9a889':'#e0d5c9';g.fillRect(x-9,y-10,w+18,5)
      }
      if(brick&&rng.next()>.8){
       g.fillStyle='#1b171a90';g.fillRect(x+12,y+h-4,42,25)
       g.fillStyle='#a6a5a0';g.fillRect(x+10,y+h-8,42,22);g.fillStyle='#464445'
       for(let l=0;l<7;l++)g.fillRect(x+12,y+h-5+l*2.3,27,1)
      }
     }
    }
    g.restore()
   }
  })
  atlas.anisotropy=4
  const material=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide})
  material.name='Sash lights'
  material.shadowSide=T.DoubleSide
  dress(material,night,tones)
  return material
}

export class Blocks{
  private readonly night={value:0}
  private readonly stores=shopfronts()
  private readonly walls=fronts(this.night)
  evening(t:number){
    this.night.value=t
    this.stores.evening(t)
  }
  private readonly lots=new Map<number,Lot[]>()
  constructor(){
    for(const lot of lots){
      const {z,entry}=lot
      if(entry.landmark)continue
      const j=Math.floor(-z/96)
      if(!this.lots.has(j))this.lots.set(j,[])
      this.lots.get(j)!.push(lot)
    }
  }
  set(j:number,group:T.Group){
   beyond(j,group,this.walls)
   const rng=new Rng(7279+j),trim=new Builder('indexed')
   const shops=this.stores.block()
   const spans:Face[]=[]
   const pos:number[]=[],uv:number[]=[],rgb:number[]=[],tiles:number[]=[],tri:number[]=[]
   const houses:number[]=[]
   let style=0
   function vertex(x:number,y:number,z:number,u:number,v:number,id:number,k:number){
      pos.push(x,y,z);uv.push(u,v);rgb.push(k,k,k);tiles.push(id);houses.push(style)
   }
   for(const {x,z,roof:height,year,outline,entry} of this.lots.get(j)??[]){
    style=entry.id+1
    const a=outline.map(q=>new T.Vector2(q.x,q.z))
    const y=elevation(z)
    const f=year>1968?rng.int(11,15):rng.int(0,10)
    const nearby=Math.min(...a.map(q=>Math.min(Math.abs(q.x-FIFTH),Math.abs(q.x-MADISON))))<20
    const roofs=y+height
    const floors=storeys(height,f)
    const belt=cornice(height,floors)
    const base=tiles.length
    const faces=T.ShapeUtils.triangulateShape(a,[])
    for(const v of a)vertex(v.x,roofs,v.y,0,0,16,.14)
    for(const [i,k,l] of faces)tri.push(base+l,base+k,base+i)
    const tone=rng.range(.83,1.08),high=rng.range(.08,.31)
    for(let k=0;k<a.length;k++){
      const v=a[k],t=a[(k+1)%a.length],dx=t.x-v.x,dz=t.y-v.y,len=Math.hypot(dx,dz)
      if(len<.106)continue
      const count=Math.round(len/(f>=12?2.46:2.98))
      const hue=count===0?high:tone
      const bottom=y-1.6,u=count/(f>11?4:3),no=count===0?16:f
      const face=(left:number,right:number,low:number,top:number)=>{
        if(right-left<.005||top-low<.005)return
        const index=tiles.length
        if(low===bottom&&top===roofs&&right-left>=.56)
          spans.push({id:entry.id,edge:k,left,right,vertex:index,index:tri.length})
        const corner=(d:number,alt:number)=>{
          const k=d/len,rise=(alt-y)/height
          vertex(v.x+k*dx,alt,v.y+k*dz,u*k,rise*floors/3,no,hue*(.59+.41*Math.max(0,rise)))
        }
        corner(left,low);corner(right,low);corner(right,top);corner(left,top)
        // Survey rings are counterclockwise on XZ. Keep the outward
        // normal for the shadow bias even on a double-sided wall.
        tri.push(index,index+2,index+1,index,index+3,index+2)
      }
      if(k===entry.edge){
        const center=Math.hypot(entry.x-v.x,entry.z-v.y),r=entry.width*.5
        face(0,center-r,bottom,roofs)
        face(center+r,len,bottom,roofs)
        face(center-r,center+r,bottom,entry.y-.018)
        face(center-r,center+r,entry.y+entry.height,roofs)
        shops.front(entry)
      }else face(0,len,bottom,roofs)
      if(nearby&&len>3&&Math.min(Math.abs(v.x-FIFTH),Math.abs(v.x-MADISON))<47){
        const angle=-Math.atan2(dz,dx),mx=(v.x+t.x)*.5,mz=(v.y+t.y)*.5
        trim.box(len+.29,.242,.5,'#ada395',[mx,roofs-.137,mz],[0,angle,0])
        trim.box(len+.26,.108,.42,'#5e5952',[mx,roofs-.312,mz],[0,angle,0])
        if(height>12&&f<12){
          const band=(a:number,b:number)=>{
            const s=.5*(a+b)/len
            if(b-a>.26)trim.box(b-a,.266,.5,'#c6bbab',[v.x+s*dx,y+belt.lower,v.y+s*dz],[0,angle,0])
          }
          if(k===entry.edge&&y+belt.lower-.133<entry.y+entry.height+.08){
            const mid=Math.hypot(entry.x-v.x,entry.z-v.y),r=entry.width*.5
            band(-.15,mid-r)
            band(mid+r,len+.15)
          }else band(-.15,len+.15)
          trim.box(len+.32,.12,.47,'#d9cdb7',[mx,y+belt.upper,mz],[0,angle,0])
        }
      }
    }
    if(nearby&&height>21&&height<93&&rng.next()>.63){
      const px=x,pz=z
      trim.box(3.75,2,3.75,'#383332',[px,roofs+.95,pz])
      trim.cyl(2.135,2.035,4.05,'#74533e',[px,roofs+4,pz],undefined,13)
      for(const k of [2.35,3.6,4.8,5.68])trim.cyl(2.157,2.157,.12,'#312d2b',[px,roofs+k,pz],undefined,13)
      trim.cone(2.35,1.2,'#483c37',[px,roofs+6.6,pz],undefined,13)
    }
   }
   if(!tiles.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   geo.setAttribute('tile',new T.Uint8BufferAttribute(tiles,1))
   measureFaces(geo,houses)
   geo.setIndex(tri);geo.computeVertexNormals()
   const shell=new T.Mesh(geo,this.walls)
   shell.castShadow=shell.receiveShadow=true
   group.add(exposed(shell))
   registerFaces(group,shell,spans)
   shops.add(group)
   if(!trim.empty)group.add(exposed(trim.mesh()))
  }
}
