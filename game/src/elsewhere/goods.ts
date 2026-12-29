import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import type {Shop} from './fronts'
import {panels,plaque,type as letter,type Pen} from './lettering'
import {pin,rod,scatter,type Pin,type V} from './props'
import type {Site} from './site'
import {stockAt} from './windows'

type Trade='cycle'|'produce'|'flowers'|'books'|'menu'|'luggage'
interface Display {shop:Shop;item:Pin;kind:Trade}
const tile:Record<Trade,number>={cycle:1.864,produce:1.81,flowers:1.73,books:1.49,menu:.89,luggage:1.34}
const paper=0xe6d7b9,tan=0xba8450,moss=0x365843,green=0x3b6132,umber=0x6b4329,iron=0x312a2b,
  steel=0x998e81,copper=0xba8251,gold=0xc6a35e,wine=0x984328
const across:V=[Math.PI*.5,0,0]
const colours=[0x9d4231,0xc78a59,0x355453,0x2d3c57,0x774555,0xc49136,0x624433]

/** Hold the full door swing in the middle of each frontage. Keep displays
 * against the masonry, outside all shared collision and boarding paths. */
export function merchandise(rows:Shop[]){
  const displays:Display[]=[]
  const rng=new Rng(65182)
  const bicycles:number[][]=[[],[],[]]
  for(const q of rows){
    if(Math.abs(Math.cos(q.angle))>.1||q.width<3.47)continue
    const stock=stockAt(q.index)
    const side=Math.sin(q.angle)
    const line=bicycles[q.x<70?0:q.x>158?2:1]
    const spot=(kind:Trade,direction:number)=>{
      const u=.31*q.width*direction
      const x=q.x+side*(kind==='menu'?.876:.742),z=q.z-side*u
      const ground=elevation(z)+.17
      const s=Math.min(1,.293*q.width/tile[kind])
      const ink=new T.Color().setRGB(rng.range(.719,1.073),rng.range(.741,1.04),rng.range(.692,1.1))
      const item=pin(x,ground,z,q.angle,1,ink)
      const slope=elevation(z-.5*side)-elevation(z+.5*side)
      item.matrix.multiply(new T.Matrix4().makeRotationZ(Math.atan(slope)))
      item.matrix.scale(new T.Vector3(s,1,1))
      displays.push({shop:q,item,kind})
    }
    const near=rng.chance(.5)?1:-1
    if(stock==='fruit')spot('produce',near)
    if(stock==='flowers')spot('flowers',near)
    if(stock==='cases'||stock==='liner')spot('luggage',near)
    if(stock==='meal')spot('menu',near)
    if(stock==='book'||stock==='records'||stock==='piano')spot('books',near)
    if(q.width>5.72&&line.every(z=>Math.abs(z-q.z)>19)&&(q.index===21||rng.chance(.326))){
      line.push(q.z)
      spot('cycle',-near)
    }
  }
  return displays
}

function bicycle(b:Builder,style:number){
  const tint=[moss,wine,steel][style]
  for(const x of [-.54,.54]){
    b.add(new T.TorusGeometry(.316,.024,7,22),iron,[x,.341,0])
    b.add(new T.TorusGeometry(.294,.01,5,20),steel,[x,.341,0])
    b.cyl(.041,.041,.17,iron,[x,.341,0],across,7)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12
      const dx=.296*Math.cos(a),dy=.296*Math.sin(a)
      rod(b,[x+dx,.341+dy,.003],[x-dx,.341-dy,.003],.0041,steel,4)
    }
  }
  const crank:V=[-.069,.312,0],neck:V=[.401,.833,0],saddle:V=[-.21,.821,0]
  const back:V=[-.54,.341,0],fork:V=[.54,.341,0]
  const crossbar:V=style===2?[-.119,.449,0]:saddle
  for(const [u,v] of [[back,crank],[back,saddle],[saddle,crank],[crank,neck],[crossbar,neck],[neck,fork]]){
    rod(b,u,v,.021,tint,7)
  }
  b.add(new T.TorusGeometry(.103,.013,5,12),steel,[crank[0],crank[1],.043])
  b.add(new T.TorusGeometry(.046,.008,4,9),steel,[back[0],back[1],.043])
  for(const k of [-1,1]){
    rod(b,[back[0],back[1]+k*.046,.043],[crank[0],crank[1]+k*.103,.043],.009,iron,4)
    rod(b,[crank[0],crank[1],k*.067],[crank[0]+k*.1,crank[1]+k*.11,k*.089],.011,copper,5)
    b.box(.061,.022,.134,iron,[crank[0]+.1*k,crank[1]+.11*k,.153*k])
    rod(b,[.384,.983,0],[.293,.994,.242*k],.016,steel,6)
    b.add(new T.CylinderGeometry(.021,.021,.113,7),umber,[.244,1,.246*k],[0,0,1.57])
  }
  rod(b,neck,[.391,.978,0],.019,steel)
  b.cyl(.024,.029,.141,steel,[-.211,.864,0],undefined,7)
  b.ball(.094,umber,[-.223,.934,0],[1.49,.41,.72],8)
  rod(b,[.047,.32,0],[-.054,.01,-.194],.012,iron,5)
  b.box(.439,.028,.223,steel,[-.583,.708,0])
  for(const z of [-.089,.089])rod(b,[-.717,.71,z],[-.54,.342,z],.012,steel,5)
  if(style===1){
    for(const side of [-1,1]){
      const z=side*.139
      b.box(.34,.249,.116,umber,[-.557,.61,z])
      b.box(.357,.122,.13,tan,[-.557,.681,z])
      b.box(.056,.119,.137,iron,[-.557,.642,z])
      b.box(.066,.045,.144,gold,[-.557,.611,z])
      rod(b,[.54,.341,0],[.639,.693,side*.04],.011,tint,5)
    }
    b.cyl(.072,.036,.171,iron,[.583,.803,0],[0,0,-1.64],8)
    b.cyl(.068,.071,.03,paper,[.674,.796,0],[0,0,-Math.PI*.5],8)
    return
  }
  if(style===0){
    b.box(.358,.227,.189,tan,[-.618,.832,0])
    b.box(.036,.234,.195,paper,[-.591,.832,0])
    b.box(.361,.025,.196,paper,[-.618,.832,0])
  }
  for(let j=0;j<8;j++){
    const r=.144+j*.007
    b.cyl(r+.003,r,.033,j%2?copper:tan,[.617,.744+j*.034,0],undefined,11)
  }
  for(let i=0;i<11;i++){
    const a=i*Math.PI*2/11,s=Math.sin(a),c=Math.cos(a)
    rod(b,[.617+.15*c,.737,.15*s],[.617+.199*c,.999,.199*s],.012,umber,4)
  }
  b.cyl(.179,.183,.018,0x573925,[.617,.996,0],undefined,11)
  if(style===2){
    const petal=blossoms(0)
    for(let i=0;i<9;i++){
      const x=.617+.112*Math.sin(2.41*i),z=.127*Math.cos(2.41*i)
      const y=1.089+.057*Math.sin(i*1.93)
      rod(b,[.617,.969,0],[x,y,z],.016,green,4)
      b.add(petal,i%2?0xe4573d:0xffd29a,[x,y,z],[.89,i*2.1,.34])
      b.ball(.02,0xeba234,[x,y+.016,z],1,6)
    }
  }else for(let i=0;i<3;i++){
    const a=.546+.081*i
    b.ball(.057,i%2?0xffd279:0xe7a756,[a,1.037+.023*i,.057*(i%2)],[.83,2.84,.922],8)
    for(const h of [1.067,1.113,1.152])b.box(.053,.019,.089,0xb87945,[a,h+.017*i,.057*(i%2)],[0,0,.381])
  }
  b.box(.031,.197,.162,iron,[.429,.836,0])
}

function blossoms(layer:number){
  const pts:number[]=[],idx:number[]=[]
  const n=layer?7:12
  for(let j=0;j<n;j++){
    const a=(j+.31*layer)*Math.PI*2/n
    const x=Math.sin(a),z=Math.cos(a)
    const width=layer?.014:.022
    const r=layer?.061:.093
    const h=layer?.038:.026+.009*Math.sin(a+1.78*j)
    const k=pts.length/3
    const pt=(u:number,w:number,y:number)=>pts.push(u*r*x+w*width*z,y,u*r*z-w*width*x)
    pt(.101,0,0)
    pt(.646,-1,h*.51);pt(.646,1,h*.51)
    pt(.881,-.767,h*.87);pt(1,0,h);pt(.878,.767,h*.87)
    idx.push(k,k+1,k+2,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function leaf(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0,.077,.091,-.054,.076,.123,0,.082,.096,.054,.193,.169,0,
  ],3))
  g.setIndex([0,1,2,0,2,3,1,4,2,2,4,3])
  g.computeVertexNormals()
  return g
}

function planter(b:Builder){
  const rng=new Rng(726848)
  const outer=blossoms(0),inner=blossoms(1),petiole=leaf()
  for(let j=-1;j<=1;j++){
    const x=.511*j
    b.cyl(.201,.128,.518,0x7c8a91,[x,.263,0],undefined,12)
    b.cyl(.193,.194,.013,0x443b37,[x,.521,0],undefined,12)
    for(const y of [.063,.45,.494]){
      const radius=.141+.141*y
      b.cyl(radius,radius-.005,.023,steel,[x,y,0],undefined,12)
    }
    for(let i=0;i<19;i++){
      const a=i*2.41,r=i/77+.018
      const v=x+r*Math.sin(a),w=r*Math.cos(a)
      const y=rng.range(.982,1.18)-r*1.316
      rod(b,[x,.398,0],[v,y,w],.0091,green,4)
      const shade=rng.pick([0x7a8e36,0x215737,0x498f52,0x244332])
      const mid:V=[x+.689*(v-x),.33*.398+.67*y,.648*w]
      b.add(petiole,shade,mid,[0,a-1.43,.1])
      if(i%2)b.add(petiole,shade,[.5*(x+v),y-.153,.5*w],[0,a+1,.33],.82)
      const tint=rng.pick([0xffd298,0xe45c61,0xfec32d,0xff7548,0xfff0af,0x9b304e])
      const pos:V=[v,y,w]
      const turn:V=[rng.range(.46,1.29),a,rng.range(-.61,.68)]
      const scale=rng.range(.69,1.148)
      b.add(outer,tint,pos,turn,scale)
      b.add(inner,tint,pos,turn,scale,1.286)
      const c=new T.Vector3(0,.036*scale,0).applyEuler(new T.Euler(...turn))
      b.add(new T.IcosahedronGeometry(.021,0),j===1?0xffd151:0x843e20,[v+c.x,y+c.y,w+c.z])
    }
  }
}

function produce(b:Builder){
  const rng=new Rng(6918)
  for(const k of [-1,1]){
    const x=k*.427
    b.box(.791,.677,.543,umber,[x,.364,0])
    for(const side of [-1,1]){
      b.box(.072,.669,.642,tan,[x+.353*side,.336,0])
      b.box(.067,.258,.681,copper,[x+.372*side,.821,0],[.24,0,0])
    }
    for(let i=0;i<5;i++)b.box(.784,.098,.047,copper,[x,.142+i*.129,.287])
    b.box(.784,.119,.652,umber,[x,.79,0],[.24,0,0])
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const y=.978-j*.04+rng.range(-.018,.015)
      const v=x+(i-2)*.126+rng.range(-.024,.024)
      const w=(j-1.5)*.153
      const color=k>0?rng.pick([0xd03d27,0xb63521,0x891d18]):rng.pick([0xe5991b,0xf5bb35,0xde8122])
      b.ball(.079,color,[v,y,w],[1,1.02,1],7)
    }
    b.box(.579,.176,.027,paper,[x,.522,.323])
  }
}

function shelves(b:Builder){
  const rng=new Rng(4757)
  b.box(1.36,.954,.041,umber,[0,.477,-.21])
  for(const k of [-1,1])b.box(.056,.956,.476,tan,[k*.663,.48,0])
  for(let j=0;j<4;j++)b.box(1.37,.043,.486,oak,[0,.081+j*.291,0])
  for(let k=0;k<3;k++){
    let x=-.623
    while(x<.54){
      const w=rng.range(.035,.087),h=rng.range(.169,.244),y=.114+k*.291
      b.box(w,h,.269,rng.pick(colours),[x+w*.5,y+h*.5,.064])
      b.box(w*.792,.014,.018,gold,[x+w*.5,y+h-.044,.203])
      x+=w+.006
    }
  }
}

const oak=0x995231
export function showroom(kind:Trade,style=0){
  const b=new Builder('indexed')
  if(kind==='cycle')bicycle(b,style)
  if(kind==='flowers')planter(b)
  if(kind==='produce')produce(b)
  if(kind==='books')shelves(b)
  if(kind==='luggage'){
    for(const [i,w] of [1.19,1.025,.873].entries()){
      const x=i===1?.089:-.031,y=.169+i*.322
      b.box(w,.317,.563,[wine,umber,moss][i],[x,y,0])
      for(const sign of [-1,1]){
        b.box(.042,.323,.569,tan,[x+sign*.32*w,y,0])
        b.box(.064,.071,.033,gold,[x+sign*.22*w,y+.082,.291])
        b.box(.034,.047,.099,iron,[x+sign*.073,y,.326])
      }
      b.box(.186,.042,.036,tan,[x,y,.347])
    }
  }
  if(kind==='menu'){
    for(const sign of [-1,1]){
      b.box(.751,1.071,.072,umber,[0,.731,sign*.141],[-.191*sign,0,0])
      for(const side of [-1,1])b.box(.067,1.29,.072,tan,[side*.363,.643,sign*.157],[-.191*sign,0,0])
    }
    b.box(.877,.052,.161,tan,[0,1.263,0])
  }
  return b
}

function blackboard(g:Pen,i:number){
  if(i>2){
    g.fillStyle='#e6d5b3';g.fillRect(0,0,256,353)
    g.scale(1,4.62)
    g.strokeStyle='#6e4a29';g.lineWidth=2.9;g.strokeRect(5,4,245,67)
    letter(g,i===4?'APPLES • 5¢':'ORANGES • 7¢',128,40,39,223,'#743826')
    return
  }
  const light='#f1ebd3',aqua='#a3ccc0'
  g.fillStyle='#233539';g.fillRect(0,0,256,353)
  g.strokeStyle=aqua;g.lineWidth=3;g.strokeRect(6,6,244,341)
  letter(g,['LUNCH','HOT COFFEE','TODAY'][i],128,48,41,199,light)
  const item=[['Soup & rye','Roast turkey','Apple pie'],['Sweet roll','Tea for two','Chocolate'],['Egg sandwich','Hotcakes','Malted milk']][i]
  for(const [j,name] of item.entries()){
    letter(g,name,128,99+j*73,27,226,light)
    letter(g,['10¢','25¢','15¢'][j],128,131+j*73,31,211,aqua)
  }
  letter(g,'OPEN TILL LATE',128,317,21,197,'#eebc77')
}

const titles:Record<Trade,string>={cycle:'Delivery cycles',books:'Books on the pavement',flowers:'Dahlias',produce:'Orchard crates',luggage:'Steamer trunks',menu:'Menu frames'}
export function* counters(site:Site,shops:Shop[]){
  const stalls=merchandise(shops)
  const boards:Pin[]=[]
  for(const model of Object.keys(titles) as Trade[]){
    const pins=stalls.filter(p=>p.kind===model).map(p=>p.item)
    const near=model==='cycle'||model==='flowers'
    const mat=model==='flowers'?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):site.paint
    if(model==='cycle'){
      for(let style=0;style<3;style++){
        const group=pins.filter((_,i)=>i%3===style)
        scatter(site,['Baker’s cycles','Postal cycles','Step-through cycles'][style],showroom(model,style),mat,group,{far:51,cast:true})
      }
    }else scatter(site,titles[model],showroom(model),mat,pins,{far:near?51:69,cast:true})
    if(model==='produce')for(const p of pins)for(const k of [-1,1]){
      const tag=pin(k*.427,.522,.338,0,[.569,.168,1],plaque(k>0?4:3,.39))
      tag.matrix.premultiply(p.matrix)
      boards.push(tag)
    }
    if(model==='menu')for(const [j,p] of pins.entries()){
      const sign=pin(0,.732,.191,0,1,plaque(j%3,.31))
      sign.matrix.multiply(new T.Matrix4().makeRotationX(-.191))
      sign.matrix.scale(new T.Vector3(.661,.951,1)).premultiply(p.matrix)
      boards.push(sign)
    }
    if(near)yield
  }
  panels(site,'Lunch boards',boards,256,353,3,5,blackboard,68)
  return stalls.map(p=>p.item)
}
