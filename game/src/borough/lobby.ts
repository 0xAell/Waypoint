import {Builder} from '../core/builder'
import {cushionSpan,cushions} from './rest'
import {PI,bark,brass,consoleCase,cream,gold,ink,iron,linen,paper,rod,shelves,sides,signs,steel,tag,till,trim,walnut,wood,workTop,type Kit} from './joinery'
import {bouquet,plant} from './botanical'
import {ledger,parcel} from './paperGoods'
import {cup} from './provisions'
import {carve,exhibit,showcase} from './specimens'
import {visitorDesk} from './visitorDesk'
import {claim,decoReception,plazaReception} from './hotels'

export function lamp(k:Kit,x:number,y:number,z:number,tall=false){
  const {b,lit}=k,h=tall?.526:.307
  b.cyl(.09,.116,.03,brass,[x,y+.02,z],undefined,14)
  b.cyl(.015,.016,h,brass,[x,y+h*.5,z],undefined,9)
  b.ball(.046,gold,[x,y+h*.38,z],[1,1.57,1],9)
  b.cyl(.093,.154,.164,cream,[x,y+h,z],undefined,14)
  b.cyl(.157,.157,.014,gold,[x,y+h-.076,z],undefined,14)
  lit.cyl(.145,.145,.006,'#ffe0ac',[x,y+h-.087,z],undefined,14,1.811)
  b.ball(.017,brass,[x,y+h+.086,z],1,8)
}

export function lobbyDesk(k:Kit){
  const {b,w,h,d,e,rng}=k
  if(e.id===660)return decoReception(k)
  if(e.id===1308){
    plazaReception(k)
    for(const s of sides)lamp(k,s*w*.344,h,.031,true)
    return
  }
  const luxury=e.kind==='hotel'
  consoleCase(k,luxury?walnut:k.tint,luxury?cream:walnut)
  if(luxury){
    for(const s of sides)lamp(k,s*w*.344,h,.031,true)
    if(w>1.46)ledger(b,0,h,.013)
    for(let i=0;i<7;i++){
      const angle=PI*(i+.5)/7
      rod(b,[0,.253,d*.5+.048],[Math.cos(angle)*.246,.253+Math.sin(angle)*.348,d*.5+.048],.011,gold)
    }
    b.cyl(.092,.092,.041,brass,[0,.246,d*.5+.052],[PI*.5,0,0],16)
  }else{
    lamp(k,-w*.303,h,.041)
    ledger(b,w*.132,h,-.011,w>1.289)
    if(w>1.74)parcel(b,rng,w*.339,h,.024,.268,.183,.207)
  }
}

export function mail(k:Kit){
  const {b,w,h,d,rng,tint}=k
  const n=Math.max(2,Math.floor(w/.313)),width=(w-.156)/n
  const levels=Math.max(3,Math.floor((h-.47)/.196)),height=(h-.33)/levels
  b.box(w,h,d,tint,[0,h*.5,0])
  b.box(w-.097,h-.243,.051,walnut,[0,h*.5+.07,d*.5])
  for(let i=0;i<n;i++)for(let row=0;row<levels;row++){
    const x=width*(i-(n-1)*.5),y=.23+(row+.5)*height,z=d*.5+.049
    b.box(width-.011,height-.012,.046,rng.chance(.9)?'#9e794f':'#856649',[x,y,z])
    b.box(width*.63,.012,.012,ink,[x,y+.041,z+.026])
    b.box(width*.472,.039,.009,paper,[x-width*.109,y-.021,z+.027])
    b.cyl(.014,.014,.014,gold,[x+width*.296,y-.026,z+.027],[PI*.5,0,0],6)
    if(rng.chance(.19))b.box(width*.476,.043,.01,linen,[x,y+.057,z+.038],[-.44,0,-.062])
  }
  if(w>1.83)for(const x of [-w*.284,w*.146,w*.302])parcel(b,rng,x,h,0,.274,.173,.248)
}

function suitcase(b:Builder,x:number,y:number,z:number,w:number,h:number,d:number,c:string){
  b.box(w,h,d,c,[x,y+h*.5,z])
  for(const s of sides){
    b.box(.038,h+.014,d+.014,'#593321',[x+s*w*.31,y+h*.5,z])
    b.box(.041,.038,.027,brass,[x+s*w*.31,y+h*.574,z+d*.5])
    b.box(.018,.047,.031,walnut,[x+s*.064,y+h+.016,z])
    b.box(.05,.041,.051,gold,[x+s*(w*.5-.019),y+h-.017,z+d*.5-.018])
  }
  b.box(.14,.022,.024,walnut,[x,y+h+.043,z])
  b.box(.064,.088,.012,linen,[x+w*.145,y+h*.642,z+d*.5+.009],[0,0,.169])
}

export function luggage(k:Kit){
  const {b,w,d,rng}=k
  shelves(k,3,(tier,y,h)=>{
    const n=Math.max(1,Math.floor(w/.571)),width=(w-.124)/n
    for(let i=0;i<n;i++){
      const x=width*(i-(n-1)*.5)
      if(k.e.landmark&&tier===1&&i===(n-1)*.5){claim(k.e,b,y);continue}
      suitcase(b,x,y,.024,Math.min(.616,width*.87),h*rng.range(.49,.82),Math.min(.319,d-.119),rng.pick(signs))
    }
  })
}

export function trolley(k:Kit){
  const {b,w,d,rng,tint}=k
  const r=w*.369
  b.box(w-.071,.107,d-.047,tint,[0,.194,0])
  b.box(w-.052,.019,d-.026,brass,[0,.211,0])
  for(const q of sides){
    const z=q*(d*.347)
    for(const s of sides){
      const x=s*r
      b.cyl(.081,.081,.044,ink,[x,.081,z],[0,0,PI*.5],12)
      b.cyl(.041,.041,.06,steel,[x,.081,z],[0,0,PI*.5],10)
      b.cyl(.028,.028,1.047,brass,[x,.764,z],undefined,10)
    }
    b.torus(r,.028,brass,[0,1.285,z],undefined,PI)
  }
  rod(b,[0,1.286+r,-d*.347],[0,1.286+r,d*.347],.029,gold)
  b.ball(.052,brass,[0,1.337+r,0],1,11)
  suitcase(b,-.071,.251,0,w*.681,.346,.41,walnut)
  suitcase(b,.024,.597,0,w*.524,.272,.312,rng.pick(signs))
  b.cyl(.172,.167,.118,'#5a4057',[.052,.937,0],undefined,16)
  b.cyl(.181,.181,.032,brass,[.052,1.007,0],undefined,16)
}

export function sofa(k:Kit){
  const {w,d,b,tint}=k
  const base=.326
  const leather=k.e.kind==='hotel'?'#7b392f':tint
  for(const i of sides)for(const j of sides)b.box(.069,.18,.059,walnut,[i*(w*.5-.092),.094,j*(d*.5-.106)])
  b.box(w,.204,d,walnut,[0,.233,0])
  const n=cushions(w),span=cushionSpan(w)
  for(let i=0;i<n;i++){
    const x=span*(i-(n-1)*.5)
    b.box(span-.018,.126,d-.139,leather,[x,base+.059,.061])
    b.box(span-.009,.419,.167,leather,[x,base+.339,-d*.5+.11],[-.143,0,0])
    for(const a of sides)for(const t of sides)b.cyl(.009,.009,.031,brass,
      [x+a*span*.19,base+.335+t*.084,-d*.5+.191-t*.012],[PI*.5,0,0],7)
  }
  for(const s of sides){
    b.box(.101,.316,d-.042,leather,[s*(w-.102)*.5,base+.151,0])
    b.box(.114,.058,d-.062,walnut,[s*(w-.102)*.5,base+.319,0])
    b.box(w-.154,.033,.042,brass,[0,.172,s*(d*.5-.011)])
  }
}

export function chair(k:Kit){
  const {b,h,tint,p}=k
  if(p.label==='stool'){
    b.cyl(.249,.25,.082,tint,[0,h-.041,0],undefined,14)
    b.cyl(.224,.224,.042,walnut,[0,h-.097,0],undefined,14)
    for(const i of sides)for(const q of sides)rod(b,[i*.167,.008,q*.167],[i*.128,h-.092,q*.128],.021,wood,true)
    b.torus(.202,.016,brass,[0,.191,0],[PI*.5,0,0])
  }else sofa(k)
}

export function sideTable(k:Kit){
  const {b,h,rng}=k
  b.cyl(.137,.202,.06,walnut,[0,.037,0],undefined,11)
  b.cyl(.043,.048,h-.081,brass,[0,h*.5,0],undefined,10)
  b.cyl(.275,.269,.043,walnut,[0,h-.022,0],undefined,18)
  b.cyl(.279,.279,.012,brass,[0,h-.036,0],undefined,18)
  if(k.e.kind==='hotel')bouquet(b,rng,0,h,0,.087,9,k.e.id%7)
  else{
    ledger(b,-.104,h,.012,false)
    cup(b,.091,h,.01)
  }
}

export function lounge(k:Kit){
  const {b,w,h,rng}=k
  workTop(k,walnut,wood)
  lamp(k,w*.28,h,.078,true)
  plant(b,rng,-w*.26,h,-.033,.109)
  trim(b,w-.221,.102,0,h-.118,k.d*.5-.028,brass)
  // A small rack of local guides and postcards sits between them.
  const z=k.d*.278
  b.box(.296,.026,.119,walnut,[0,h+.014,z])
  for(const side of sides)b.box(.011,.093,.115,brass,[side*.142,h+.053,z])
  for(let i=0;i<4;i++){
    const x=(i%2-.5)*.132,level=h+.103+(i>1?.038:0),front=z+(i>1?-.019:.019)
    b.box(.123,.194,.034,linen,[x,level,front])
    b.box(.123,.181,.005,['#31567d','#304540','#dcad5d','#8b3b31'][i],[x,level,front+.018])
    b.box(.092,.009,.003,paper,[x,level+.063,front+.021])
    b.box(.068,.007,.003,paper,[x-.012,level+.041,front+.021])
  }
  b.box(.286,.018,.008,brass,[0,h+.078,z+.053])
}

// Gallery pieces are fictional studies for these rooms. Dimensions follow
// the plinth and actual ceiling height of each exhibition.
function sculpture(k:Kit,x:number,y:number,z:number,w:number,size:number,index:number){
  const {b,e,p}=k,art=new Builder('indexed')
  carve(art,exhibit(e,p,index).model)
  b.merge(art,[x,y,z],.19*(index%4-1),Math.min(size,w*1.158))
}

export function wallExhibit(k:Kit){
  const {w,b,d,h}=k
  b.box(w-.012,.148,d,bark,[0,.074,0])
  b.box(w-.041,.58,d-.058,k.tint,[0,.421,0])
  b.box(w,.06,d,cream,[0,.741,0])
  const count=showcase(k.p)
  const span=w/count
  for(let i=0;i<count;i++){
    const x=span*(i-(count-1)*.5)
    const width=Math.min(d*.88,span*.65)
    b.box(width,.051,d*.717,walnut,[x,.795,-.011])
    sculpture(k,x,.821,-.012,width,h-.83,i)
    tag(b,x,.641,d*.5,.193)
    rod(b,[x-.197,.764,d*.5-.054],[x-.197,h-.21,d*.5-.054],.008,brass)
  }
  k.clear.box(w-.048,h-.773,d-.028,'#8dabbd',[0,(h+.78)*.5,0])
  b.box(w,.049,d,brass,[0,h-.018,0])
}
export function plinth(k:Kit){
  const {b,w,h,d,tint}=k
  const width=Math.min(w,d)
  b.box(width*.818,h-.071,width*.818,cream,[0,h*.5,0])
  b.box(width*.879,.071,width*.879,tint,[0,.041,0])
  b.box(width*.889,.056,width*.889,tint,[0,h-.024,0])
  tag(b,0,h-.193,width*.412,.224)
  sculpture(k,0,h,0,width*.756,Math.min(1.29,k.e.height-h-.31),k.p.bit)
}
export function galleryDesk(k:Kit){
  const {b,e,w,h,d,tint}=k
  if(e.landmark)visitorDesk(k)
  else consoleCase(k,cream,tint)
  till(b,-w*.294,h,.013,e.id)
  const x=w*.29
  b.box(.211,.236,.057,brass,[x,h+.113,0],[-.22,0,0])
  for(let i=0;i<4;i++)b.box(.146,.163,.015,signs[(i+e.id)%signs.length],
    [x,h+.111,.051+i*.016],[-.169,.014,.013*i])
  if(w>1.82)ledger(b,0,h,d*.117)
}

export function parcels(k:Kit){
  const {w,d,h,b,rng}=k
  workTop(k,wood,iron)
  const cols=Math.max(2,Math.floor(w/.336))
  for(let j=0;j<cols;j++){
    const x=w*((j+.5)/cols-.5)
    parcel(b,rng,x,h,-.038,w/cols-.03,.179,d*.616)
    if(j%2===0)parcel(b,rng,x,h+.179,-.068,w/cols-.087,.124,d*.433)
  }
}
