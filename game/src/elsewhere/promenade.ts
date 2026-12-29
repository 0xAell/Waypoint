import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {brands,concourse,type Suite} from './arcade'
import {panels,plaque,type as letter,type Pen} from './lettering'
import {pin,scatter,type Pin,type V} from './props'
import {interiors} from './stalls'
import type {Tower} from './canopy'
import type {Site} from './site'

const teal=0x2a6c76,oak=0x9e6541,ice=0xc1f2ff
const theme=[
  ['#51251e','#ffbd7e','#ffedcd'],['#0d3f3d','#a1eb95','#e8ffd9'],
  ['#162646','#f8315a','#fff8ef'],['#123e50','#4cc2ec','#c8f6fe'],
  ['#4d2c45','#ff97a1','#ffe5c5'],['#eddfc9','#be582b','#22475b'],
  ['#2c293a','#ffd991','#fff5db'],['#eee9d5','#cf6242','#0b433e'],
]

function location(r:Suite,u:number,h:number,out:number,size:V,paint?:T.Color,turn=0){
  const c=Math.cos(r.yaw),s=Math.sin(r.yaw)
  return pin(r.x+u*c+out*s,r.y+h,r.z-u*s+out*c,r.yaw+turn,size,paint)
}

function emblem(g:Pen,i:number,x:number,y:number,scale:number){
  const [,color,ink]=theme[i%8]
  g.save();g.translate(x,y);g.scale(scale,scale)
  g.strokeStyle=color
  g.fillStyle=color
  g.lineWidth=2.47
  if(i%4===0){
    for(let k=-2;k<=2;k++){
      g.beginPath()
      g.ellipse(0,0,21,6,k*.628,0,6.29)
      g.stroke()
    }
  }else if(i%4===1){
    for(let k=0;k<5;k++){
      g.beginPath()
      g.ellipse(0,-12,4.1,11,0,0,6.29)
      g.fill()
      g.rotate(Math.PI*.4)
    }
  }else if(i%4===2){
    for(let k=-2;k<=2;k++){
      const n=21-4.18*Math.abs(k)
      g.fillRect(k*8-2.61,-n,5.22,n*2)
    }
  }else{
    for(let k=0;k<4;k++){
      g.beginPath()
      g.arc(0,0,7+k*5,.41*k,Math.PI*(1.17+.13*k))
      g.stroke()
    }
  }
  g.fillStyle=ink
  g.beginPath();g.arc(0,0,3.83,0,Math.PI*2);g.fill()
  g.restore()
}

function lettering(g:Pen,id:number){
  const [field,accent,word]=theme[id%8]
  g.fillStyle=field
  g.fillRect(0,0,384,72)
  g.fillStyle=accent
  g.fillRect(6,5,372,2)
  g.fillRect(6,65,372,2)
  emblem(g,id,41,36,.94)
  const simple=id%3===1||id%4===0
  const face=simple?'Helvetica Neue,Arial,sans-serif':'Georgia,serif'
  letter(g,brands[id],211,38,simple?33:35,266,word,face,simple?500:700)
  g.fillStyle=accent
  g.fillRect(357,29,4,15)
}

function banner(g:Pen,id:number){
  const [bottom,accent,ink]=theme[id%8]
  const grad=g.createLinearGradient(0,0,132,288)
  grad.addColorStop(0,bottom);grad.addColorStop(1,'#1f3448')
  g.fillStyle=grad
  g.fillRect(0,0,144,288)
  g.strokeStyle=accent
  for(let i=0;i<18;i++){
    const k=i/18
    g.lineWidth=1+k*2.17
    g.beginPath()
    g.moveTo(-6,192+k*93)
    g.bezierCurveTo(54,219-k*87,103,239+k*93,159,177+k*87)
    g.stroke()
  }
  emblem(g,id,72,72,2.29)
  letter(g,brands[id],72,141,16,123,ink,'Arial')
  letter(g,'2 3 1 6',72,163,12,105,ink,'Arial',500)
}

function facade(kind:number){
  const body=new Builder('indexed')
  const dark=kind===2?teal:charcoal
  const rim=kind===0?oak:kind===1?silver:brass
  body.box(1,.289,.47,dark,[0,.088,.218])
  body.box(1.006,.082,.49,rim,[0,.248,.218])
  body.box(1.03,.46,.68,dark,[0,3.418,.199])
  for(const sign of [-1,1]){
    body.box(.031,3.68,.49,rim,[sign*.489,1.771,.18])
    body.box(.016,3.61,.31,dark,[sign*.45,1.744,.171])
    for(const u of [.143,.31]){
      body.box(.009,3.17,.121,silver,[sign*u,1.657,.174])
    }
  }
  if(kind===0){
    body.box(1.049,.281,1.41,floor,[0,3.38,.739])
    for(let i=0;i<14;i++){
      body.box(.048,.078,1.248,rim,[(i-6.5)*.072,3.194,.793])
    }
    body.box(1.052,.21,.119,brass,[0,3.478,1.427])
  }else if(kind===1){
    body.box(1.03,.171,.85,porcelain,[0,3.717,.356])
    for(const sign of [-1,1]){
      body.box(.08,.697,.87,porcelain,[sign*.471,3.389,.424])
      body.box(.043,3.514,.634,porcelain,[sign*.497,1.746,.337])
    }
  }else{
    body.box(1.019,.144,1.456,teal,[0,3.351,.674],[-.091,0,0])
    for(const sign of [-1,1]){
      body.box(.019,3.84,.487,brass,[sign*.476,1.927,.415])
      for(let j=0;j<4;j++)body.box(.027,.296,.976,brass,[sign*(.268+.047*j),3.568,.417],[-.24,0,0])
    }
  }
  return body
}

function vestibule(){
  const b=new Builder('indexed')
  b.box(2.44,.164,.88,silver,[0,.067,.418])
  b.box(2.71,.208,.536,charcoal,[0,3.069,.403])
  b.box(2.59,.093,.41,brass,[0,2.957,.437])
  for(const s of [-1,1]){
    b.box(.106,3.04,.266,charcoal,[s*1.177,1.524,.325])
    b.box(.059,2.74,.121,silver,[s*.038,1.531,.372])
    b.box(.066,.716,.086,brass,[s*.239,1.13,.509])
    for(const y of [.941,1.364])b.box(.031,.033,.207,brass,[s*.237,y,.382])
    b.box(1.074,.199,.043,charcoal,[s*.588,.262,.329])
    b.box(1.01,.046,.069,silver,[s*.603,1.543,.332])
  }
  b.box(.23,.344,.143,floor,[1.37,1.192,.462])
  return b
}

export function* promenade(site:Site,towers:Tower[]){
  const tenants=concourse(towers)
  const portals:Pin[][]=[[],[],[]]
  const rooms:Pin[][]=[[],[],[]]
  const doors:Pin[]=[],posters:Pin[]=[],letters:Pin[]=[]
  const boards:Pin[]=[],lights:Pin[]=[],frames:Pin[]=[]
  for(const r of tenants){
    const w=r.w,h=3.34,theme=r.portal
    portals[theme].push(location(r,0,0,0,[w,1,1]))
    doors.push(location(r,0,0,0,[1,1,1]))
    rooms[Math.floor(r.id%12/4)].push(location(r,0,h*.5,.084,[w,h,1],plaque(r.id%12)))
    lights.push(location(r,0,0,0,[1,1,1]))
    const sign=Math.min(w*.729,7.39)
    const height=theme===1?4.47:4.15
    const offset=theme===1?.38:.743
    boards.push(location(r,0,height,offset*.5,[sign+.189,1.153,offset+.039]))
    letters.push(location(r,0,height,offset+.03,[sign,1.027,1],plaque(r.id,.89)))
    if(r.portal===2||r.tower.seed%3===1)continue
    if(r.yaw===0||r.yaw===Math.PI)continue
    const u=w*.461
    const at=5.84
    frames.push(location(r,u,at,.83,[1,1,1]))
    for(const turn of [-1,1]){
      posters.push(location(r,u+turn*.109,at,.83,[1.256,2.723,1],plaque(r.id,1.18),turn*Math.PI*.5))
    }
  }
  const fly=new Builder('indexed')
  fly.box(.193,2.84,1.348,floor)
  for(const y of [-1.422,1.422])fly.box(.221,.104,1.51,silver,[0,y,-.048])
  const glow=new Builder('indexed')
  glow.box(2.24,.069,.123,ice,[0,2.884,.579],undefined,2.27)
  glow.box(.161,.231,.044,ice,[1.37,1.202,.546],undefined,1.61)
  const board=new Builder('indexed').box(1,1,1,charcoal)
  for(let i=0;i<3;i++){
    scatter(site,'Retail facade '+i,facade(i),site.paint,portals[i],{far:143,mirror:true,cast:true})
  }
  for(const [page,row] of rooms.entries()){
    yield
    scatter(site,'Shop interiors',new T.PlaneGeometry(1,1),interiors(site,page),row,{far:174,mirror:true})
  }
  yield
  scatter(site,'Arcade doors',vestibule(),site.paint,doors,{far:92})
  scatter(site,'Entrance lights',glow,site.lit,lights,{far:126,mirror:true})
  scatter(site,'Advertisement brackets',fly,site.paint,frames,{far:148})
  scatter(site,'Shop sign backs',board,site.paint,boards,{far:176})
  panels(site,'Arcade lettering',letters,384,72,6,brands.length,lettering,176)
  panels(site,'Vertical emblems',posters,144,288,8,brands.length,banner,148)
}
