import type {Builder} from '../core/builder'
import type {Rng} from '../core/math'
import {PI,bark,brass,consoleCase,cream,gold,honey,ink,linen,paper,rod,sides,steel,till,walnut,wood,workTop,type Kit,type V3} from './joinery'

const greens=['#355237','#678445','#3f6639','#75844b','#667543']
const flowers=['#c44241','#df8781','#e69427','#f2d4bd','#c8553d','#924d80','#e5bb5d','#dedddb']
const pottery=['#9c5640','#8f6054','#67888c','#aa8a5f',cream]

// Foliage grows from the surface of the soil, leaving space between
// stems. Wider leaves taper into a second, bent segment.
function blade(b:Builder,rng:Rng,p:V3,a:number,length:number,width:number,tilt:number){
  const color=rng.pick(greens),sin=Math.sin(a),cos=Math.cos(a)
  const end:V3=[p[0]+length*Math.sin(tilt)*sin,p[1]+length*Math.cos(tilt),p[2]+length*Math.sin(tilt)*cos]
  const mid:V3=[(p[0]+end[0])*.5,(p[1]+end[1])*.5+.038,(p[2]+end[2])*.5]
  const direction=(a:V3,q:V3,w:number)=>{
    const dx=q[0]-a[0],dy=q[1]-a[1],dz=q[2]-a[2]
    const l=Math.hypot(dx,dy,dz)
    b.box(w,l+.004,.009,color,[a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5],
      [Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz))])
  }
  direction(p,mid,width)
  direction(mid,end,width*.67)
}
export function plant(b:Builder,rng:Rng,x:number,y:number,z:number,r:number,count=16){
  const color=rng.pick(pottery)
  b.cyl(r,r*.69,r*1.43,color,[x,y+.715*r,z],undefined,11)
  b.cyl(r*1.09,r*1.09,r*.17,brass,[x,y+r*1.34,z],undefined,12)
  b.cyl(r,r,.021,bark,[x,y+r*1.435,z],undefined,12)
  for(let i=0;i<count;i++){
    const a=i*2.399,w=rng.range(.16,.71)*r,h=r*rng.range(.94,2.58)
    const dx=Math.cos(a)*w,dz=Math.sin(a)*w
    const end:V3=[x+dx,y+r*1.41+h,z+dz]
    rod(b,[x+.46*dx,y+r*1.43,z+.46*dz],end,.007,rng.pick(greens),true)
    for(const k of sides)blade(b,rng,end,a+k*.784,rng.range(.67,1.23)*r,.31*r,rng.range(.119,1.36))
  }
}

function bloom(b:Builder,x:number,y:number,z:number,color:string,i:number){
  if(i%3===0){
    b.cyl(.031,.012,.069,color,[x,y+.017,z],undefined,7)
    for(const s of sides)b.box(.019,.046,.034,color,[x+s*.019,y+.033,z],[.16,.17,-.217*s])
  }else if(i%3===1){
    b.ball(.037,color,[x,y,z],[1.134,.874,1],6)
    for(let k=0;k<4;k++)b.box(.044,.018,.029,color,[x+.022*Math.cos(k*1.57),y+.018,z+.022*Math.sin(k*1.57)],[.22,k*1.57,.059],1.28)
  }else{
    for(let j=0;j<6;j++){
      const a=j*PI/3
      b.box(.035,.013,.061,color,[x+Math.sin(a)*.027,y,z+Math.cos(a)*.027],[.15,a,.24])
    }
    b.cyl(.017,.017,.021,gold,[x,y+.009,z],undefined,7)
  }
}

export function bouquet(b:Builder,rng:Rng,x:number,y:number,z:number,r:number,count:number,kind:number){
  const h=r*1.77,color=rng.pick(pottery)
  b.cyl(r,r*.71,h,color,[x,y+h*.5,z],undefined,11)
  b.cyl(r*1.035,r*1.035,.013,brass,[x,y+h-.006,z],undefined,12)
  b.cyl(r*.96,r*.96,.005,'#384846',[x,y+h+.002,z],undefined,12)
  for(let j=0;j<count;j++){
    const a=j*2.3981+kind,w=r*rng.range(.24,1.28)
    const u=x+w*Math.sin(a),v=z+w*Math.cos(a),dy=y+h+r*rng.range(1.04,2.21)
    rod(b,[x,y+h*.78,z],[u,dy,v],.004,'#52743b',true)
    blade(b,rng,[u,dy-r*.93,v],a,.102,.033,.82)
    bloom(b,u,dy,v,flowers[(kind+Number(j%5===1)*2)%flowers.length],kind)
  }
}

export function flowerShelves(k:Kit){
  const {w,d,h,rng,b,tint}=k
  const levels=k.p.part==='case'?3:2
  const rise=(h-.27)/levels,sections=Math.max(1,Math.floor(w/.433)),width=(w-.08)/sections
  for(const side of sides){
    b.box(.072,h,d,tint,[side*(w-.073)*.5,h*.5,0])
    b.box(.019,h,.027,gold,[side*(w-.073)*.5,h*.5,d*.5])
  }
  for(let j=0;j<=levels;j++){
    const y=.121+rise*j
    b.box(w,.056,d,walnut,[0,y,0])
    b.box(w,.036,.015,honey,[0,y,d*.5])
    if(j===levels)break
    const r=Math.min(rise*.201,d*.34)
    for(let i=0;i<sections;i++){
      const x=width*(i-(sections-1)*.5)
      if(j===0&&i%3===1)plant(b,rng,x,y+.028,0,r*.806,9)
      else bouquet(b,rng,x,y+.028,0,r,7,(i+3*j)%8)
    }
  }
  if(levels===2&&d>.47){
    for(const s of sides)bouquet(b,rng,w*.216*s,h-.116,.011,.127,11,s+2)
  }
}

export function flowerDesk(k:Kit){
  const {b,w,h,e,rng}=k
  consoleCase(k,k.tint,cream)
  till(b,-w*.289,h,.033,e.id)
  bouquet(b,rng,w*.281,h,0,.111,9,4)
  if(w<1.69)return
  for(let j=0;j<5;j++)b.box(.437,.006,.336,j%2?linen:paper,[0,h+.007*(j+1),.026],[0,rng.range(-.062,.067),0])
  b.box(.051,.01,.349,'#853242',[0,h+.042,.03],[0,.403,0])
  for(let i=0;i<2;i++)b.torus(.029,.007,ink,[-.117+i*.049,h+.059,.122],[PI*.5,0,0])
  b.box(.039,.009,.157,steel,[-.095,h+.056,.022],[0,.161,0])
}

export function flowersStand(k:Kit){
  const {b,w,h,rng}=k
  workTop(k,wood,walnut)
  bouquet(b,rng,0,h,-.121,.19,15,2)
  for(const s of sides)bouquet(b,rng,w*.233*s,h,.202,.125,10,5+s)
}
