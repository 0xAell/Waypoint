import * as T from 'three'
import {Builder,roundedRect} from '../core/builder'
import {curve} from '../inside/art'
import {PI,brass,chestnut,cream,gold,ink,iron,linen,paper,rod,sides,steel,trim,walnut,wood,type V3} from './joinery'
import {model,relief,reedCase,signature} from './objectsArt'
import {apple,bloom,bobbin,coffee,loaf,pastry,porcelain} from './objectsMarket'
import type {Item} from './neighbours'

export type Grip='pinch'|'cup'|'loop'
export interface Print {
  x:number;y:number;z:number;w:number;h:number;round?:boolean
}
export interface Article {
  grip:Grip;focus:V3;print?:Print
}

const blue='#183952',calf='#844034',dark='#222127',silver='#cccdca'
const half=PI*.5,front:V3=[half,0,0]

// A card is pinched at the lower left corner. The zero plane touches the
// glove. The edges of a stack, the stitching and the brass corners all
// stay in relief when the hand turns.
function card(b:Builder,w:number,h:number,c:string,thickness=.002,edge=.003):Article{
  const x=w*.5-.017,y=h*.5-.027
  const shape=roundedRect(-w*.5,-h*.5,w,h,.0022,new T.Shape()) as T.Shape
  b.extrude(shape,thickness,c,[x,y,.002-thickness],undefined,.00048,3)
  return {grip:'pinch',focus:[x,y,0],print:{x,y,z:.0029,w:w-2*edge,h:h-2*edge}}
}

function tag(b:Builder,w:number,h:number,tone:string){
  const a=card(b,w,h,tone,.0027)
  const x=a.focus[0],y=h-.034
  b.cyl(.005,.005,.0015,brass,[x,y,.003],front,12)
  b.cyl(.003,.003,.0015,walnut,[x,y,.004],front,10)
  curve(b,[[x,y,.005],[x-.006,y+.021,.003],[x+.004,y+.039,-.011],[x+.011,y+.009,-.014],[x,y,-.002]],.00121,chestnut)
  b.torus(.0031,.00085,cream,[x-.002,y+.014,-.004],[half,0,0])
  return a
}

function stack(b:Builder,w:number,h:number,tone:string,stacked=3){
  const a=card(b,w,h,tone,.0031)
  for(let i=0;i<stacked;i++){
    const d=-.046*(i+1)
    b.box(w,.997*h,.00153,i%2?tone:linen,[a.focus[0]+.0024*i,a.focus[1],-.0027-i*.0018],[0,0,d])
  }
  return a
}

function binding(b:Builder,w:number,h:number,tone:string){
  const a=card(b,w,h,tone,.009,.005)
  const [x,y]=a.focus
  b.box(w-.006,h-.006,.009,paper,[x,y,-.009])
  for(let i=0;i<4;i++)b.box(w-.0057,h-.005,.00042,linen,[x,y,-.0084-.00132*i])
  b.box(w,h,.004,tone,[x,y,-.014])
  b.cyl(.0087,.0087,h,tone,[-.012,y,-.005],undefined,14)
  for(const s of sides)b.cyl(.0091,.0091,.0027,gold,[-.012,y+s*h*.384,-.005],undefined,14)
  return a
}

function picture(b:Builder,frame:boolean):Article{
  const w=.191,h=.139
  const insert=new Builder('indexed')
  const a=card(insert,w,h,frame?gold:chestnut,frame?.017:.006,.014)
  const [x,y]=a.focus
  trim(insert,w-.005,h-.005,x,y,.0048,frame?brass:wood,.007)
  trim(insert,w-.016,h-.016,x,y,.0041,frame?'#f2cc78':gold,.0034)
  trim(insert,w-.024,h-.024,x,y,.0032,walnut,.0018)
  if(frame){
    for(const s of sides)for(const t of sides){
      const color=s===-1&&t===-1?'#d17b39':'#ecc477'
      const u=x+s*(w*.5-.006),v=y+t*(h*.5-.006)
      for(let i=0;i<8;i++){
        for(const sign of sides){
          insert.box(.0026,.0026,.003,color,[u-(sign===1?.0038*i*s:0),v-(sign<0?.0038*i*t:0),.009],[0,0,.67])
        }
      }
      insert.ball(.0052,color,[u,v,.009],[1,1,.46],9)
    }
  }
  b.merge(insert,[-x,.027,0])
  const print=a.print!
  print.x=0;print.y=h*.5
  return {grip:'cup',focus:[0,h*.5,0],print}
}

function disc(b:Builder,r:number,cover:string,edge:string,label=r*.871):Article{
  const x=r*.693,y=r*.532
  b.cyl(r,r,.0038,cover,[x,y,0],front,48)
  b.torus(r*.944,r*.022,edge,[x,y,.002])
  return {grip:'pinch',focus:[x,y,0],print:{x,y,z:.00312,w:label*2,h:label*2,round:true}}
}

function vinyl(b:Builder){
  const a=disc(b,.089,dark,'#413f48',.032)
  const [x,y]=a.focus
  for(let j=0;j<18;j++){
    const r=.037+j*.00267
    b.add(new T.TorusGeometry(r,.00032,4,38),j%3?'#383642':'#29272d',[x,y,.00191])
  }
  return a
}

function keyring(b:Builder):Article{
  b.torus(.022,.00274,silver,[.021,.006,0])
  b.torus(.022,.00162,steel,[.021,.008,-.002])
  const key=new Builder('indexed')
  key.torus(.012,.0035,gold,[0,0,0])
  key.box(.012,.052,.005,brass,[0,-.036,0])
  key.box(.004,.05,.003,gold,[-.004,-.035,.002])
  key.box(.02,.004,.006,gold,[0,-.017,0])
  for(let j=0;j<4;j++){
    const size=j===1?.0045:.0073
    key.box(size,.003,.005,gold,[.005+size*.5,-.038-.006*j,0])
  }
  // Rest the heavier bow at the bottom of the split ring.
  b.merge(key,[.022,-.026,.002],-.167)
  b.box(.019,.054,.004,blue,[.042,-.031,-.006],[0,0,.297])
  b.box(.021,.004,.006,brass,[.037,-.016,-.005],[0,0,.297])
  b.cyl(.006,.006,.003,gold,[.044,-.034,-.003],front,10)
  b.cyl(.003,.003,.004,ink,[.044,-.034,-.002],front,8)
  return {grip:'pinch',focus:[.021,-.029,0]}
}

function spanner(b:Builder):Article{
  const steel='#aeb9b8'
  const q=new T.Shape()
  q.moveTo(-.011,-.072)
  q.lineTo(-.009,.075);q.lineTo(-.026,.099);q.lineTo(-.031,.122)
  q.lineTo(-.023,.134);q.lineTo(-.016,.134);q.lineTo(-.014,.111)
  q.lineTo(-.004,.103);q.lineTo(.013,.108);q.lineTo(.018,.136)
  q.lineTo(.027,.13);q.lineTo(.032,.11);q.lineTo(.027,.09)
  q.lineTo(.011,.073);q.lineTo(.011,-.072);q.closePath()
  b.extrude(q,.011,steel,[.004,0,.003],undefined,.0021,4)
  b.box(.01,.126,.001,'#7a898d',[.004,.006,.0164])
  b.torus(.016,.005,steel,[.004,-.085,.009])
  b.torus(.015,.003,silver,[.004,-.085,.012])
  for(let i=0;i<5;i++)b.box(.012,.001,.002,ink,[.004,.052+i*.003,.017])
  return {grip:'loop',focus:[.004,.064,.004]}
}

function gauge(b:Builder):Article{
  b.cyl(.014,.014,.167,iron,[.003,.007,.009],undefined,18)
  for(let i=0;i<14;i++)b.cyl(.015,.015,.002,steel,[.003,-.047+i*.007,.009],undefined,16)
  b.cyl(.012,.009,.041,brass,[.003,.091,.009],undefined,16)
  b.cyl(.042,.042,.029,iron,[.003,.143,.01],front,28)
  b.cyl(.039,.039,.009,silver,[.003,.143,.027],front,28)
  b.cyl(.009,.009,.034,brass,[.003,.195,.009],undefined,14)
  b.cyl(.011,.012,.022,iron,[.003,.214,.009],[0,0,-.7])
  return {grip:'loop',focus:[.003,.115,.01],print:{x:.003,y:.143,z:.032,w:.07,h:.07,round:true}}
}

function lamp(b:Builder):Article{
  b.box(.071,.035,.045,iron,[0,.02,0])
  b.cyl(.032,.036,.054,ink,[0,.05,.001],front,20)
  b.cyl(.034,.034,.011,steel,[0,.05,.027],front,24)
  b.cyl(.03,.03,.016,'#971e19',[0,.05,.039],front,28)
  for(let i=-3;i<=3;i++){
    const y=.05+i*.0068,w=2*Math.sqrt(.000762-(i*.0068)**2)
    b.box(w,.0048,.003,'#f35532',[0,y,.048],undefined,1.328)
    b.ball(.0031,'#ffe9ac',[0,y,.051],1,9,1.85)
  }
  b.box(.026,.009,.016,steel,[0,.082,-.008])
  return {grip:'cup',focus:[0,.041,.002]}
}

function ruler(b:Builder):Article{
  const arm=(x:number,y:number,a:number,depth:number)=>{
    const c=Math.cos(a),s=Math.sin(a)
    const p=(u:number,v:number,z:number):V3=>[x+u*c-v*s,y+u*s+v*c,depth+z]
    b.box(.019,.122,.005,'#e5b568',p(0,.054,0),[0,0,a])
    for(let i=0;i<43;i++){
      const len=i%10===0?.0117:i%5===0?.009:.0046
      b.box(len,.0006,.001,i%10?chestnut:ink,p((len-.019)*.5,i*.00247,.00261),[0,0,a])
    }
    b.cyl(.006,.006,.004,brass,p(0,.107,.0033),front,10)
    b.cyl(.0021,.0021,.004,steel,p(0,.107,.0042),front,9)
    return p(0,.107,.00534)
  }
  const [x,y,z]=arm(.008,-.048,.025,.003)
  const [u,v]=arm(x,y,-1.132,z)
  arm(u,v,.146,.0139)
  return {grip:'loop',focus:[.051,.081,0]}
}

function ribbon(b:Builder):Article{
  const c='#2c6b9b'
  b.cyl(.026,.024,.089,c,[.003,.008,.009],undefined,26)
  for(const t of sides)b.cyl(.028,.028,.004,linen,[.003,.008+t*.044,.009],undefined,26)
  for(let j=0;j<25;j++){
    const t=j/24,x=.009+.139*t,y=.019+.092*t-.042*t*t+.021*Math.sin(4.39*t-.738)
    const slope=(.092-.084*t+.0922*Math.cos(4.39*t-.738))/.139
    const a=Math.atan(slope),w=.0067*Math.sqrt(1+slope*slope)+.002
    b.box(w,.039,.002,c,[x,y,.031],[0,0,a])
    for(const s of sides)b.box(w,.0016,.003,'#92bfd9',[x-s*.016*Math.sin(a),y+s*.016*Math.cos(a),.031],[0,0,a])
  }
  return {grip:'loop',focus:[.067,.047,.026]}
}

function gloves(b:Builder):Article{
  for(const s of sides){
    const x=.015*s,z=s*.011
    b.box(.067,.027,.013,cream,[x,.011,z])
    b.ball(.038,chestnut,[x,.061,z],[1,1.291,.231],16)
    for(let j=0;j<4;j++){
      const h=.064-.007*Math.abs(1-j)
      b.cyl(.008,.009,h,s<0?walnut:chestnut,[x+s*(j-1.5)*.016,.114,z],undefined,8)
      b.ball(.008,chestnut,[x+s*(j-1.5)*.016,.114+.5*h,z],1,8)
    }
    rod(b,[x+s*.026,.049,z],[x+s*.054,.092,z],.0097,chestnut)
    for(let j=0;j<3;j++)b.box(.0011,.04,.003,wood,[x+s*(j-1)*.013,.061,z+.009])
  }
  return {grip:'cup',focus:[0,.077,0]}
}

function sampleBook(b:Builder,item:Item):Article{
  switch(item){
    case 'Rye loaf':return loaf(b,false)
    case 'Rolls':return loaf(b,true)
    case 'Glaze':return pastry(b)
    case 'Cups':return porcelain(b,false)
    case 'Saucer':return porcelain(b,true)
    case 'Coffee':return coffee(b)
    case 'Map':return card(b,.208,.151,linen)
    case 'Bookmark':return binding(b,.181,.126,blue)
    case 'Book':{
      const a=binding(b,.121,.173,'#264b45')
      for(let i=0;i<7;i++)b.box(.012,.002,.003,linen,[-.013,.115-i*.012,.004],[0,0,.197*i])
      return a
    }
    case 'Ribbon':return ribbon(b)
    case 'Thread':return bobbin(b,true)
    case 'Coat':return tag(b,.087,.12,cream)
    case 'Tulips':return bloom(b,false)
    case 'Roses':return bloom(b,true)
    case 'Twine':return bobbin(b,false)
    case 'Sleeve':return stack(b,.164,.164,dark,1)
    case 'Label':return vinyl(b)
    case 'Notes':return binding(b,.113,.164,blue)
    case 'Apples':return apple(b)
    case 'Milk':return card(b,.129,.082,'#e9c755')
    case 'Bags':return stack(b,.122,.182,'#b78659',5)
    case 'Tire':return gauge(b)
    case 'Tools':return spanner(b)
    case 'Light':return lamp(b)
    case 'Mail':return card(b,.158,.097,paper)
    case 'Package':return card(b,.116,.086,cream)
    case 'Keys':return keyring(b)
    case 'Seeds':return card(b,.099,.148,'#66855c')
    case 'Photo':return card(b,.139,.099,cream,.002,.006)
    case 'Recipe':return card(b,.147,.095,'#e4d7af')
    case 'Paint':return stack(b,.074,.137,paper,4)
    case 'Transfer':return card(b,.132,.081,cream)
    case 'Supper':return card(b,.144,.105,'#2e514c')
    case 'Tile':return card(b,.11,.083,cream,.009)
    case 'Race':return card(b,.189,.12,paper,.0011)
    case 'Tag':return disc(b,.031,brass,gold)
    case 'Swatch':return binding(b,.173,.149,'#69795d')
    case 'Chess':return card(b,.121,.151,blue)
    case 'Badge':return disc(b,.034,blue,gold)
    case 'Ticket':return card(b,.154,.081,'#c96843')
    case 'Garden':{
      b.box(.026,.216,.011,wood,[.004,.051,.009])
      b.box(.076,.057,.009,'#c2955c',[.004,.134,.018])
      return {grip:'loop',focus:[.004,.085,.009],print:{x:.004,y:.134,z:.023,w:.071,h:.052}}
    }
    case 'Ruler':return ruler(b)
    case 'Bag':return tag(b,.082,.144,calf)
    case 'Gloves':return gloves(b)
    case 'Post':return stack(b,.157,.103,cream,4)
    case 'Print':return picture(b,false)
    case 'Maker':return signature(b)
    case 'Guide':{
      const a=stack(b,.109,.142,paper,5)
      for(let j=0;j<3;j++)b.box(.002,.142,.0015,blue,[.048+j*.002, .044,.004])
      b.box(.109,.003,.002,blue,[.037,.045,.005])
      for(const s of sides)b.torus(.009,.0013,blue,[.05+s*.009,.052,.005])
      return a
    }
    case 'Parcel':return card(b,.169,.111,cream)
    case 'Stamps':return card(b,.134,.126,paper)
    case 'Paper':return stack(b,.165,.093,paper,6)
    case 'Card':return card(b,.182,.113,calf,.004)
    case 'Pattern':return card(b,.152,.152,'#755345')
    case 'Model':return model(b)
    case 'Sketch':return binding(b,.168,.134,calf)
    case 'Case':return reedCase(b)
    case 'Shadow':return relief(b)
    case 'Frame':return picture(b,true)
    case 'Hatbox':{
      b.cyl(.104,.104,.111,'#1d406e',[0,.055,0],undefined,32)
      b.cyl(.107,.107,.027,'#244c80',[0,.111,0],undefined,32)
      for(const y of [.009,.106,.12])b.cyl(.1074,.1074,.003,'#a5b9c7',[0,y,0],undefined,36)
      b.box(.036,.056,.01,'#2c5282',[0,.091,.107])
      b.cyl(.016,.016,.007,brass,[0,.077,.114],front,22)
      b.ball(.012,'#fff1dd',[0,.077,.119],1,15)
      curve(b,[[-.043,.125,0],[-.021,.149,0],[.023,.149,0],[.043,.125,0]],.006,'#204371')
      return {grip:'cup',focus:[0,.073,.01]}
    }
  }
}

export function sample(item:Item){
  const b=new Builder('indexed')
  const spec=sampleBook(b,item)
  return {...spec,geometry:b.geometry()}
}
