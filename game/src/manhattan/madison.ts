import {exposed} from '../borough/winter'
import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {names,trades,at,type Entry} from '../borough/addresses'
import {frame,register,elevationOf,silks} from '../borough/front'
import {panes} from '../borough/rooms'
import {districtViews} from '../borough/windows'
import {blade} from '../borough/awning'
import {doorway,headPrint,shingle,signAtlas} from '../borough/entrySigns'

type Brush=CanvasRenderingContext2D

// Each of the 32 tiles carries one distant room plus a strip of sign type.
// Glass has a cooler street reflection than the warm room behind it.
function pane(g:Brush,id:number,view:HTMLCanvasElement){
  g.fillStyle=silks[id%silks.length]
  g.fillRect(0,0,512,256)
  g.save()
  g.beginPath();g.rect(0,40,512,216);g.clip()
  g.drawImage(view,0,40,512,216)
  const shadow=g.createLinearGradient(0,40,0,256)
  shadow.addColorStop(0,'#22151fb3')
  shadow.addColorStop(.31,'#47343416')
  shadow.addColorStop(.69,'#23353f27')
  shadow.addColorStop(1,'#182c34a8')
  g.fillStyle=shadow;g.fillRect(0,40,512,216)
  g.fillStyle='#93c7e526'
  g.beginPath();g.moveTo(0,143);g.lineTo(512,49);g.lineTo(512,87);g.lineTo(0,207);g.fill()
  g.fillStyle='#a8cfdf13'
  for(let j=0;j<5;j++)g.fillRect(18+119*j,40,27,216)
  g.fillStyle='#1e1a1cd9';g.fillRect(0,243,512,13)
  g.fillStyle='#c09859';g.fillRect(0,241,512,2)
  g.restore()
}

// Reuse the narrow strip above each window for an alphabet in all eight
// shop palettes. Every sign can now carry its real lettering at distance
// without another texture, another material or a draw call per address.
const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 &'-"
const cells=11,cell=512/cells
const widths=new Map<string,number>()
function alphabet(g:Brush,id:number){
  g.save()
  g.translate(512*(id%4),256*Math.floor(id/4))
  g.textAlign='center'
  g.font='bold 28px Georgia'
  g.fillStyle='#ffebbf'
  for(let j=0;j<cells;j++){
    const c=letters[cells*Math.floor(id/8)+j]
    if(!c)break
    const advance=Math.min(cell-3,g.measureText(c).width+3)
    widths.set(c,advance)
    g.fillText(c,cell*(j+.5),29,advance-1)
  }
  g.fillStyle='#f1ce99'
  g.fillRect(0,2,512,.74)
  g.fillRect(0,36,512,.74)
  g.restore()
}

export class Shopfronts{
  readonly mat:T.MeshBasicMaterial
  constructor(views=districtViews()){
     const map=canvasTexture(2048,2048,g=>{
       names.forEach((_,i)=>{
         g.save();g.translate(512*(i%4),256*Math.floor(i/4));pane(g,i,views(trades[i]));g.restore();alphabet(g,i)
       })
       signAtlas(g)
     })
     this.mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true})
  }
  evening(t:number){
    this.mat.color.setRGB(.71+t*.48,.75+t*.25,.81+t*.09)
  }
  block(){
    const pos:number[]=[],uv:number[]=[],indices:number[]=[],light:number[]=[]
    const trim=new Builder('indexed')
    const solid:[number,number][]=[],prints:[number,number][]=[]
    const label=(e:Entry,p:ReturnType<typeof headPrint>,x:number,y:number,z:number,w:number,h:number,yaw=0)=>{
      const idx=pos.length/3,c=Math.cos(yaw),s=Math.sin(yaw)
      for(const u of [-1,1])for(const up of [-1,1]){
        const q=at(e,x+c*u*w*.5,-z+s*u*w*.5)
        pos.push(q.x,e.y+y+up*h*.5,q.z)
        uv.push((p.x+(u<0?1:p.w-1))/2048,1-(p.y+(up<0?p.h-1:1))/2048)
        light.push(1.099,1.064,1.025)
      }
      indices.push(idx,idx+2,idx+1,idx+1,idx+2,idx+3)
    }
    const pane=(e:Entry,i:number,x:number,y:number,out:number,w:number,h:number,start=.001,end=.249,sign=false)=>{
      const idx=pos.length/3
      const v0=1-Math.floor(i/4)*.125,k=sign?.97:.69+.3*Math.sin(10.24*e.z)**2
      for(const u of [-1,1])for(const up of [-1,1]){
        const q=at(e,x+w*u*.5,-out)
        pos.push(q.x,e.y+y+h*up*.5,q.z)
        uv.push((i%4)*.25+(u<0?start:end),v0-(sign?up<0?.0184:.0005:up<0?.124:.021))
        light.push(k,k,k)
      }
      indices.push(idx,idx+2,idx+1,idx+1,idx+2,idx+3)
    }
    return {
      front:(e:Entry)=>{
        const {y,h,caption,overhang,nameWidth}=elevationOf(e)
        const b=new Builder('indexed')
        frame(e,b)
        for(const p of panes(e)){
          const gap=p.bit===1
          const count=gap?1:Math.ceil(p.w/2.22)
          for(let j=0;j<count;j++){
            const w=p.w/count,u=p.u+(j+.5-.5*count)*w
            const k=(e.id%2?-1:1)*.248/Math.max(e.width,5.08)
            pane(e,e.sign,u,y*.5,.006,w+.014,y,.125+(u-w*.5)*k,.125+(u+w*.5)*k)
            if(j)b.box(.089,y,.12,'#704528',[u-w*.5,y*.5,.025])
          }
          if(gap){
            b.box(.086,y,.124,'#4a3f34',[0,y*.5,.037])
            for(const d of [-1,1])b.box(.042,.62,.072,'#deb471',[d*.126,1.18,.15])
          }
        }
        const entry=doorway(e),bladeSign=blade(e)
        if(entry)label(e,headPrint(entry.text),0,entry.y,entry.z,entry.w,entry.h)
        if(bladeSign){
          const {x,y,z,w,h}=bladeSign
          const {print}=shingle(e.kind)
          for(const s of [-1,1])label(e,print,x+s*.035,y,z,w,h,s*Math.PI*.5)
        }
        const name=' '+e.name.toUpperCase()+' '
        let length=0,x=-nameWidth*.5
        for(const c of name)length+=widths.get(c)!
        for(const c of name){
          const i=letters.indexOf(c),tile=e.sign%8+Math.floor(i/cells)*8
          const center=cell*(i%cells+.5),advance=widths.get(c)!
          const span=advance*nameWidth/length
          pane(e,tile,x+span*.5,caption,overhang,span,h,(center-advance*.5)/2048,(center+advance*.5)/2048,true)
          x+=span
        }
        trim.merge(b,[e.x,e.y,e.z],e.yaw)
        prints.push([e.id,pos.length/3]);solid.push([e.id,trim.vertexCount])
      },
      add:(group:T.Group)=>{
         if(!indices.length)return
         const geo=new T.BufferGeometry()
         geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
         geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
         geo.setAttribute('color',new T.Float32BufferAttribute(light,3))
         geo.setIndex(indices)
         const mesh=new T.Mesh(geo,this.mat),frames=trim.mesh()
         mesh.name='Madison windows'
         group.add(mesh,exposed(frames))
         register(group,mesh,prints)
         register(group,frames,solid)
      }
    }
  }
}

let windows:Shopfronts|undefined
export const shopfronts=()=>windows??=new Shopfronts()

// Paint one distinct shop window at a time. The atlas still owns a
// single texture and the temporary sketches are released at the end.
export function* dressWindows(){
  if(windows)return
  const views=districtViews()
  for(const kind of new Set(trades)){
    views(kind)
    yield 'shop window'
  }
  windows=new Shopfronts(views)
}
