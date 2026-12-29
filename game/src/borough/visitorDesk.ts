import * as T from 'three'
import {PI,bark,brass,chestnut,cream,gold,honey,ink,iron,linen,paper,rod,sides,steel,trim,walnut,wood,type Kit} from './joinery'
import {arch,roundel} from './moulding'

const stone='#dbc8a4',grey='#737675',green='#24473b',white='#f3ede1'

function base(k:Kit,field:string,edge:string,top:string){
  const {b,w,h,d}=k
  b.box(w-.144,.146,d-.057,edge,[0,.077,0])
  b.box(w-.069,h-.209,d-.071,field,[0,.11+(h-.209)*.5,0])
  b.box(w,.059,d,edge,[0,.139,0])
  b.box(w,.073,d,edge,[0,h-.092,0])
  b.box(w+.061,.067,d+.063,top,[0,h-.034,0])
}

function marble(k:Kit){
  const {b,w,h,d}=k,z=d*.5
  base(k,green,stone,cream)
  for(const u of [-.448,-.156,.156,.448]){
    const x=w*u
    b.box(.164,h-.257,.076,stone,[x,h*.5,z-.014])
    for(let i=-2;i<=2;i++)b.cyl(.013,.013,.542,cream,[x+i*.029,.482,z+.024],undefined,7)
    for(const y of [.222,.786]){
      b.box(.201,.083,.092,cream,[x,y,z+.011])
      b.box(.217,.024,.101,brass,[x,y,z+.014])
    }
  }
  for(const s of sides){
    const x=w*.302*s
    trim(b,w*.207,.529,x,.514,z-.017,brass,.019)
    trim(b,w*.179,.45,x,.514,z-.011,gold,.009)
  }
  roundel(b,0,.396,z-.006,.193,green,gold)
}

function curved(k:Kit){
  const {b,w,d,h}=k
  const skin=(inset:number,y:number,height:number,color:string)=>{
    const q=w*.5-inset,t=d*.5-inset,r=t*.891
    const s=new T.Shape()
    s.moveTo(-q+r,-t);s.lineTo(q-r,-t)
    s.quadraticCurveTo(q,-t,q,-t+r);s.lineTo(q,t-r)
    s.quadraticCurveTo(q,t,q-r,t);s.lineTo(-q+r,t)
    s.quadraticCurveTo(-q,t,-q,t-r);s.lineTo(-q,-t+r)
    s.quadraticCurveTo(-q,-t,-q+r,-t)
    b.extrude(s,height,color,[0,y,0],[-PI*.5,0,0],0,7)
  }
  skin(.083,0,.19,iron)
  for(let j=0;j<4;j++){
    skin(.044,.151+j*.179,.066,grey)
    skin(.02,.165+j*.179,.161,white)
  }
  skin(.064,h-.121,.052,steel)
  skin(-.038,h-.081,.081,cream)
}

function modern(k:Kit){
  const {b,w,h,d}=k
  b.box(w*.625,h-.071,d-.153,iron,[w*.101,(h-.071)*.5,-.012])
  for(let i=-9;i<=9;i++)b.box(.041,h-.138,.096,steel,[w*(i*.0304+.104),h*.46,d*.5-.08])
  b.box(w-.391,.348,d-.047,grey,[-.172,h-.278,.006])
  b.box(w,.083,d,ink,[0,h-.112,0])
  b.box(w+.044,.071,d+.057,linen,[0,h-.037,0])
  b.box(.198,h-.062,d-.087,grey,[.456*w,(h-.062)*.5,-.012])
  for(const x of [-1.31,-.932,.811,1.114]){
    if(Math.abs(x)>w*.5-.23)continue
    for(const y of [.606,.781])b.cyl(.019,.016,.012,iron,[x,y,d*.5-.014],[PI*.5,0,0],8)
  }
}

function carved(k:Kit){
  const {b,w,h,d,e}=k,z=d*.5
  const dark=e.id===879
  base(k,dark?bark:walnut,walnut,dark?green:wood)
  const count=e.id===248?5:3,pitch=(w-.17)/count
  for(let j=0;j<count;j++){
    const x=(j-.5*(count-1))*pitch
    trim(b,pitch-.057,.597,x,.507,z-.009,dark?brass:chestnut,.038)
    if(e.id===248){
      const r=pitch*.208
      b.box(.217,.217,.044,green,[x,.48,z-.007],[0,0,PI*.25])
      b.box(.143,.143,.041,gold,[x,.48,z+.009],[0,0,PI*.25])
      for(const a of sides)for(const c of sides)rod(b,[x,.48+a*r*1.44,z+.012],[x+c*r*1.221,.48,z+.012],.012,honey,true)
    }else if(e.id===165){
      const r=Math.min(.197,pitch*.337)
      arch(b,x,.487,z,r,.025,.035,brass)
      for(const s of sides)b.cyl(.014,.017,.246,gold,[x+s*r,.37,z+.008],undefined,7)
      roundel(b,x,.406,z,.092,green,brass)
    }else{
      trim(b,pitch-.147,.497,x,.507,z+.006,honey,.011)
      for(let i=0;i<9;i++){
        const a=(i-4)*.294
        rod(b,[x,.299,z],[x+Math.sin(a)*.248,.299+Math.cos(a)*.297,z],.012,brass,true)
      }
      b.box(.119,.081,.032,gold,[x,.312,z+.014])
    }
  }
  for(const s of sides){
    const x=s*(w*.5-.064)
    b.box(.078,h-.171,.059,walnut,[x,h*.466,z-.003])
    b.cyl(.014,.014,.743,dark?gold:honey,[x,.474,z+.028],undefined,9)
  }
  k.lit.box(w-.158,.011,.018,paper,[0,h-.094,z+.007],undefined,.811)
}

export function visitorDesk(k:Kit){
  switch(k.e.id){
    case 421:marble(k);break
    case 283:curved(k);break
    case 728:modern(k);break
    default:carved(k)
  }
}
