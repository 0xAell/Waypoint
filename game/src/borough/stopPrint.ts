import * as T from 'three'
import {canvasTexture} from '../core/builder'
import type {Service,Stop} from '../manhattan/line'
import {serviceName} from '../manhattan/patterns'
import {casePlate,shelter} from './shelter'

type Brush=CanvasRenderingContext2D
export type Times=readonly {due:number}[]
export interface Row { index:number;stop:Stop;x:number;y:number }
const blue='#13466d',ink='#1d3442',warm='#b83f23',milk='#fff8e9',mint='#1d5b58'
const width=1024,height=640
export const stopTime=(t:number)=>[t/3600%24,t/60%60,t%60].map(n=>Math.floor(n).toString().padStart(2,'0')).join(':')

const variant=(line:Service)=>line.pattern&&line.pattern!=='local'?serviceName[line.pattern]:''
const band=(line:Service)=>line.pattern==='limited'?'#913b22':line.pattern==='rush'?'#713550':line.pattern==='request'?'#235e52':blue
export const heading=(line:Service)=>variant(line)?line.code+' '+variant(line):line.code
export const flagCode=(line:Service)=>line.code+(line.pattern==='limited'?' LTD':line.pattern==='rush'?' RUSH':line.pattern==='request'?' REQ':'')

// Both columns run in travel order. One printed timetable serves the whole
// duty. A round enamel marker picks out the actual stop on each side.
export function placards(line:Service):Row[]{
  const down=line.calls.findIndex(stop=>stop.uptown)
  return line.calls.map((stop,index)=>{
    const count=stop.uptown?line.calls.length-down:down
    const i=stop.uptown?index-down:index
    return {stop,index,x:stop.uptown?.534:.041,y:.223+.637*(i+.5)/count}
  })
}

export function stampPlate(row:Pick<Row,'x'|'y'>,side:number):[number,number,number]{
  const {w,h,y,z}=casePlate
  return [shelter.back+side*.066,y+(.5-row.y)*h,z+side*(.5-row.x)*w]
}

function brush(g:Brush){
  g.textBaseline='middle'
  return (t:string,x:number,y:number,size:number,c=ink,w=width,align:CanvasTextAlign='left',mono=false)=>{
    g.fillStyle=c
    g.font='700 '+size+(mono?'px "Overpass Mono",monospace':'px "Barlow Condensed",sans-serif')
    g.textAlign=align
    g.fillText(t,x,y,w)
  }
}

// A small strip on the mast lists the real cross streets, one line per
// call. Letter spacing accounts for the tall, narrow plate in the atlas.
export function poleChart(g:Brush,line:Service){
  g.save()
  g.scale(128/192,1)
  g.fillStyle=milk;g.fillRect(0,0,192,512)
  g.fillStyle=band(line);g.fillRect(0,0,192,72)
  const put=brush(g)
  put(variant(line).toUpperCase()||'LINE 13',96,23,25,milk,168,'center')
  put(line.code,96,51,36,milk,161,'center')
  g.fillStyle=mint;g.fillRect(1,73,190,38)
  put('5 AV ↓',48,92,23,milk,76,'center')
  put('MAD ↑',143,92,23,milk,76,'center')
  for(const {stop,y} of placards(line)){
    const x=stop.uptown?112:18,v=118+(y-.223)*465
    g.fillStyle=blue;g.fillRect(x-1,118,2,292)
    g.beginPath();g.arc(x,v,5,0,2*Math.PI);g.fill()
    put('E '+stop.cross,x+11,v,20,ink,55)
  }
  g.fillStyle=blue;g.fillRect(0,424,192,88)
  put('TIMES AT',96,446,23,milk,146,'center')
  put('THE SHELTER',96,481,24,milk,164,'center')
  g.restore()
}

function print(g:Brush,line:Service,times?:Times,start=0){
  g.save()
  const put=brush(g),rows=placards(line)
  g.fillStyle=milk;g.fillRect(0,0,width,height)
  const pattern=variant(line).toUpperCase()
  g.fillStyle=band(line);g.fillRect(0,0,width,88)
  g.fillStyle='#f6c261';g.fillRect(19,13,136,62)
  put(line.code,87,46,54,ink,122,'center')
  put(line.name,179,43,48,milk,507)
  put(pattern||'LINE 13    /    EAST SIDE',993,44,pattern?39:29,milk,303,'right')
  const dot=(x:number,y:number,c:string,r:number)=>{
    g.fillStyle=c
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
  }
  for(const up of [false,true]){
    const x=(up?.534:.041)*width,c=up?mint:blue
    g.fillStyle=c;g.fillRect(x-24,97,484,44)
    put(up?'MADISON AV     ↑   UPTOWN':'FIFTH AV     ↓   DOWNTOWN',x-9,119,26,milk,339)
    if(times)put('DUE',x+438,118,20,milk,91,'right',true)
    const leg=rows.filter(row=>row.stop.uptown===up)
    const first=leg[0].y,last=leg[leg.length-1].y
    g.fillStyle=c;g.fillRect(x-3,first*height,6,(last-first)*height)
    for(const [n,{stop,y,index}] of leg.entries()){
      const v=height*y
      if(n%2===0){
        g.fillStyle=up?'#dce9dc':'#e8ece8'
        g.fillRect(x+14,v-14,446,30)
      }
      dot(x,v,c,8.9);dot(x,v,milk,4.6)
      put('E '+stop.cross,x+21,v,20,c,57,'left',true)
      put(stop.name,x+91,v,25,ink,times?216:340)
      if(times?.[index])put(stopTime(start+times[index].due),x+438,v,21,ink,116,'right',true)
    }
  }
  g.fillStyle=ink;g.fillRect(0,562,width,78)
  dot(42,598,milk,15);dot(42,598,warm,11)
  put('This stop',69,599,29,milk,131)
  const last=times?.[line.calls.length]
  if(last){
    put('Return to',599,598,23,'#c3d6cf',93,'right')
    put(line.calls[0].name,618,598,26,milk,222)
    put(stopTime(start+last.due),988,598,24,'#f6c261',132,'right',true)
  }else put('Board at the front',990,598,26,milk,486,'right')
  g.restore()
}

class Faces {
  private pos:number[]=[]
  private uv:number[]=[]
  private color:number[]=[]
  private index:number[]=[]
  add(matrix:T.Matrix4,at:(x:number,y:number)=>[number,number,number]){
    const i=this.pos.length/3
    for(const x of [0,1])for(const y of [0,1]){
      const p=new T.Vector3(...at(x,y)).applyMatrix4(matrix)
      this.pos.push(p.x,p.y,p.z)
      this.uv.push(x,1-y)
      if(y)this.color.push(.18,.343,.324)
      else this.color.push(.61,.805,.82)
    }
    this.index.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  mesh(name:string,mat:T.MeshBasicMaterial){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    if(mat.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    else g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.index)
    const m=new T.Mesh(g,mat)
    m.name=name
    return m
  }
}

export function stopPrint(line:Service,times?:Times,start?:number){
  const cards=new Faces(),glass=new Faces()
  const map=canvasTexture(width,height,g=>print(g,line,times,start))
  const {centre,radius,back}=shelter
  return {
    reprint(times:Times,start:number){
      print(map.image.getContext('2d')!,line,times,start)
      map.needsUpdate=true
    },
    place(matrix:T.Matrix4){
      for(const side of [-1,1])cards.add(matrix,(x,y)=>stampPlate({x,y},side))
      glass.add(matrix,(x,y)=>[back,2.378-2.167*y,centre+(x*2-1)*(radius-.031)])
    },
    add(group:T.Group){
      const glazing=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.208,depthWrite:false,side:T.DoubleSide})
      glazing.forceSinglePass=true
      group.add(cards.mesh('Shelter timetable',new T.MeshBasicMaterial({map})),glass.mesh('Shelter rear glass',glazing))
    }
  }
}
