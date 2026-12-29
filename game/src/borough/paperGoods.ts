import {Builder} from '../core/builder'
import type {Rng} from '../core/math'
import {PI,bark,brass,consoleCase,cream,gold,honey,ink,iron,linen,paper,rod,shelves,sides,steel,tag,till,trim,walnut,wood,workTop,type Kit} from './joinery'

const covers=['#48583e','#264359','#76282c','#89442f','#733b42','#374c5a','#9e7642','#35605d','#714a38','#614530']
const jackets=['#873c37','#508780','#955940','#406579','#645d8a','#ac753d','#bf4942','#40414e','#daac6e']

export function ledger(b:Builder,x:number,y:number,z:number,open=true){
  if(!open){
    b.box(.204,.038,.243,walnut,[x,y+.019,z])
    b.box(.192,.028,.242,paper,[x+.004,y+.019,z+.002])
    trim(b,.16,.029,x,y+.018,z+.126,gold,.005)
    return
  }
  for(const s of sides){
    b.box(.193,.017,.265,'#762e2d',[x+s*.096,y+.013,z],[0,0,.073*s])
    b.box(.174,.033,.249,linen,[x+s*.089,y+.039,z],[0,0,.063*s])
    b.box(.179,.011,.252,paper,[x+s*.09,y+.057,z],[0,0,.058*s])
    for(let i=0;i<9;i++)b.box(.09+.023*Math.sin(i*4.12),.003,.006,i===0?'#ab5143':'#665849',
      [x+s*.09,y+.064,z-.088+i*.021],[0,0,.058*s])
  }
  b.box(.014,.005,.284,'#8a372b',[x,y+.064,z+.031])
  b.cyl(.006,.006,.18,ink,[x+.112,y+.073,z+.036],[PI*.5,.39,0],7)
}

function volumes(b:Builder,rng:Rng,x:number,y:number,z:number,count:number){
  let h=y
  for(let j=0;j<count;j++){
    const height=rng.range(.018,.046),cover=rng.pick(covers),w=rng.range(.163,.278),rot=rng.range(-.079,.098)
    b.box(w,height,.176,cover,[x,h+height*.5,z],[0,rot,0])
    b.box(w-.014,height-.008,.178,cream,[x-.003,h+height*.5,z+.003],[0,rot,0])
    if(j===count-1)b.box(.131,.003,.038,gold,[x,h+height+.002,z-.032],[0,rot,0])
    h+=height
  }
}

export function bookcase(k:Kit){
  const {b,w,d,rng}=k
  shelves(k,5,(i,y,h)=>{
    const sections=Math.max(1,Math.floor(w/.744)),width=(w-.096)/sections
    for(let j=0;j<sections;j++){
      const x=(j-sections*.5)*width
      if(j)b.box(.029,h,d-.031,walnut,[x,y+h*.5,-.011])
      const horizontal=(i+j)%4===2
      const space=width-.056-(horizontal?.289:0)
      let offset=.033
      while(offset<space-.042){
        const thick=rng.range(.035,.081),height=h*rng.range(.63,.93)
        const u=x+offset+thick*.5,z=d*.5-rng.range(.016,.061),length=Math.min(.245,d-.094)
        const color=rng.pick(covers)
        b.box(thick,height,length,color,[u,y+height*.5,z-length*.5])
        b.box(thick-.009,.006,length-.022,linen,[u,y+height,z-length*.5])
        for(const f of [.122,.844])b.box(thick-.004,.009,.005,gold,[u,y+height*f,z+.002])
        if(rng.chance(.615)){
          b.box(thick-.014,.032,.005,rng.chance(.5)?cream:bark,[u,y+height*.69,z+.002])
          b.box(thick-.021,.005,.006,gold,[u,y+height*.694,z+.004])
        }
        offset+=thick+.003
      }
      if(horizontal)volumes(b,rng,x+width-.156,y,.042,4)
    }
  })
}

function cover(b:Builder,x:number,y:number,z:number,w:number,id:number,record=false){
  const paint=record?jackets:covers
  const h=record?w:w*1.32
  const color=paint[id%paint.length],other=paint[(id+3)%paint.length]
  b.box(w,h,.038,color,[x,y+h*.5,z])
  if(!record)b.box(.014,h-.004,.042,walnut,[x-w*.389,y+h*.5,z])
  b.box(w*.81,h*.64,.012,other,[x,y+h*.423,z+.017])
  const stroke=id%2?paper:ink
  for(let i=0;i<2;i++)b.box(w*(.68-i*.23),.012,.023,stroke,
    [x-w*.052,y+h*(.871-i*.068),z+.017])
  if(id%3===0){
    b.cyl(w*.194,w*.194,.018,gold,[x,y+h*.469,z+.031],[PI*.5,0,0],15)
    for(let i=0;i<3;i++)b.box(w*.669,.015,.007,color,[x,y+h*(.296+.04*i),z+.043])
  }else if(id%3===1){
    for(let i=0;i<4;i++)b.box(w*.109,h*(.234+.081*i),.012,i%2?gold:linen,[x+w*(i-1.5)*.172,y+h*.423,z+.027],[0,0,-.157])
  }else{
    for(let j=0;j<3;j++)b.box(w*.617,.025,.014,j===1?gold:stroke,[x,y+h*(.311+.11*j),z+.027],[0,0,.358])
  }
}

export function booksTable(k:Kit){
  const {b,w,d,h,rng,p}=k
  workTop(k,wood,walnut)
  b.box(w-.09,.046,d-.121,walnut,[0,.174,0])
  const count=Math.max(2,Math.floor(w/.314)),width=(w-.081)/count
  for(let j=0;j<count;j++){
    const x=width*(j-(count-1)*.5)
    const height=p.part==='display'?.214:.26
    volumes(b,rng,x,.196,.061,5)
    volumes(b,rng,x,h,d*.198,rng.int(2,5))
    b.box(.029,height,.047,brass,[x,h+height*.5,-d*.239])
    cover(b,x,h,-d*.202,Math.min(.246,width-.022),rng.int(0,58))
  }
}

export function readingDesk(k:Kit){
  const {b,w,d,h,e,lit,rng}=k
  consoleCase(k,k.tint,walnut)
  till(b,-w*.281,h,0,e.id)
  if(w>1.86)ledger(b,0,h,.053)
  const x=w*.287
  b.cyl(.117,.129,.041,brass,[x,h+.021,0],undefined,16)
  b.cyl(.014,.015,.283,brass,[x,h+.178,0],undefined,9)
  b.cyl(.062,.063,.254,'#315744',[x,h+.314,0],[0,0,PI*.5],12)
  lit.box(.21,.026,.073,'#ffdea1',[x,h+.259,0],undefined,1.62)
  if(w>2.66){
    volumes(b,rng,w*.406,h,d*.123,6)
    tag(b,-w*.078,h-.132,d*.5+.031,.319)
  }
}

function vinyl(b:Builder,x:number,y:number,z:number,r:number,id:number,flat=false){
  const turn=flat?0:PI*.5
  const disk=(radius:number,height:number,color:string,offset:number)=>{
    b.cyl(radius,radius,height,color,[x,y+(flat?offset:0),z+(flat?0:offset)],[turn,0,0],20)
  }
  disk(r,.011,'#19191e',0)
  disk(r*.78,.012,'#25252a',.001)
  disk(r*.53,.013,'#1c1d21',.003)
  disk(r*.334,.009,jackets[id%jackets.length],.009)
  disk(r*.087,.009,paper,.013)
}

export function recordWall(k:Kit){
  const {b,w,rng}=k
  shelves(k,4,(i,y,clearance)=>{
    const count=Math.max(1,Math.floor((w-.116)/.393)),width=(w-.116)/count
    for(let j=0;j<count;j++){
      const x=width*(j-(count-1)*.5),id=rng.int(0,55),size=Math.min(.313,width*.761,clearance*.91)
      if((i+j)%3===0)vinyl(b,x+width*.136,y+size*.51,-.031,size*.491,id)
      cover(b,x-width*.043,y,.024,size,id,true)
    }
  },ink)
}

export function recordBins(k:Kit){
  const {w,h,d,b,rng}=k
  workTop(k,walnut,ink)
  const count=Math.max(2,Math.floor((w-.046)/.377)),width=(w-.088)/count
  for(let i=0;i<count;i++){
    const x=width*(i-(count-1)*.5)
    b.box(.034,.212,d,walnut,[x-width*.5,h+.11,0])
    for(let j=0;j<7;j++)b.box(width*.86,.272,.034,rng.pick(jackets),[x,h+.145,d*(j-3)*.092],[.023*j,0,0])
    cover(b,x,h+.019,d*.38,width*.841,rng.int(0,61),true)
  }
  b.box(w,.109,.046,wood,[0,h+.049,d*.473])
  b.box(.034,.212,d,walnut,[w*.461,h+.11,0])
}

export function turntable(k:Kit,x:number,y:number,z:number){
  const {b}=k
  b.box(.449,.079,.361,walnut,[x,y+.043,z])
  b.box(.431,.024,.34,steel,[x,y+.091,z])
  vinyl(b,x-.029,y+.118,z,.149,k.e.id,true)
  b.cyl(.026,.026,.058,ink,[x+.168,y+.13,z-.091],undefined,13)
  rod(b,[x+.168,y+.167,z-.091],[x+.086,y+.158,z+.063],.008,steel)
  b.box(.023,.027,.05,iron,[x+.086,y+.147,z+.072],[0,.268,0])
  b.box(.026,.011,.033,'#b53125',[x-.182,y+.112,z+.119])
}

export function soundDesk(k:Kit){
  const {b,w,d,h,e}=k
  consoleCase(k,walnut,ink)
  till(b,-w*.263,h,0,e.id)
  turntable(k,w*.217,h,.014)
  for(let i=0;i<2;i++){
    const x=w*(i-.5)*.71,z=d*.5+.028
    b.box(.254,.54,.084,bark,[x,h*.469,z])
    for(const j of [0,1]){
      const r=j?.057:.092,y=h*(.391+j*.211)
      b.cyl(r,r,.055,ink,[x,y,z+.034],[PI*.5,0,0],14)
      b.cyl(r*.51,r*.51,.057,iron,[x,y,z+.045],[PI*.5,0,0],14)
    }
  }
}

export function parcel(b:Builder,rng:Rng,x:number,y:number,z:number,w:number,h:number,d:number){
  const color=rng.pick([honey,'#b98a56','#926947','#b58149','#c29561'])
  b.box(w,h,d,color,[x,y+h*.5,z])
  b.box(w+.004,.018,d+.006,walnut,[x,y+h*.71,z])
  b.box(.027,h+.004,d+.008,paper,[x-w*.114,y+h*.5,z])
  b.box(w*.343,h*.37,.009,cream,[x+w*.22,y+h*.391,z+d*.5])
  b.box(w*.236,.008,.009,ink,[x+w*.207,y+h*.442,z+d*.5+.004])
}

export function sorting(k:Kit){
  const {w,b,d,rng}=k
  shelves(k,5,(i,y,h)=>{
    const n=Math.max(2,Math.floor((w-.088)/.413)),width=(w-.088)/n
    for(let j=0;j<n;j++){
      const x=width*(j-(n-1)*.5)
      if(j)b.box(.02,h,d-.012,wood,[x-width*.5,y+h*.5,0])
      if((i+j)%4===2){
        const count=Math.floor((width-.039)/.057)
        for(let l=0;l<count;l++){
          const u=x+(l-(count-1)*.5)*.054
          b.cyl(.022,.022,d*.78,paper,[u,y+.037,.02],[PI*.5,0,0],8)
        }
      }else if(rng.chance(.724))parcel(b,rng,x,y,.026,width*.78,h*.61,d*.66)
      else for(let l=0;l<4;l++)b.box(width*.751,.019,d*.691,linen,[x,y+.011+l*.02,.027],[0,rng.range(-.08,.14),0])
      tag(b,x,y-.017,d*.5+.009,.094)
    }
  },wood)
}

export function postalDesk(k:Kit){
  const {w,b,h,rng,e}=k
  consoleCase(k,k.tint,wood)
  till(b,-w*.264,h,.046,e.id)
  const x=w*.264
  b.box(.298,.098,.243,steel,[x,h+.052,0])
  b.box(.167,.042,.022,ink,[x,h+.052,.113])
  b.box(.303,.022,.23,brass,[x,h+.114,0])
  parcel(b,rng,x,h+.126,0,.251,.166,.174)
  if(w>1.76)for(let j=0;j<4;j++)b.box(.244,.008,.154,paper,[0,h+.009+j*.009,.081],[0,.06*j,0])
}
