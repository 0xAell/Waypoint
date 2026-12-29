import {Builder} from '../core/builder'
import type {Rng} from '../core/math'
import type {Entry,Kind} from './addresses'
import type {Fixture} from './rooms'

export const paper='#f5e6c4',cream='#ecdbc3',honey='#ce9456',gold='#c39755',brass='#ae8147'
export const ink='#27262a',iron='#403e3e',glass='#42585c',steel='#a3a4a1',linen='#d2c9b7'
export const wood='#965b3a',walnut='#593621',bark='#412d22',chestnut='#70412a',cherry='#84412c'
export const signs=['#973832','#285553','#385365','#885a3e','#afb195','#deac6c','#8f884b','#3f393c']
export const sides=[-1,1]
export const PI=Math.PI
export type V3=[number,number,number]

const pigments:Record<Kind,string[]>={
  bakery:['#9a4738','#772f38','#7d3f32','#59674e'],cafe:['#345849','#446055','#774138','#633a33'],
  market:['#467354','#505f3d','#44675f','#7e392a'],florist:['#7f9175','#456667','#57735d','#496455'],
  books:['#274540','#465340','#5c352f','#334253'],music:['#5c3544','#62403d','#434057','#273843'],
  workshop:['#284753','#375970','#485750','#904539'],tailor:['#303a4a','#334c68','#602f36','#343c43'],
  apartment:['#485348','#37515a','#7d5b4b','#563f38'],hotel:['#303842','#663134','#20413a','#795136'],
  post:['#385265','#574438','#5e3235','#305256'],gallery:['#766858','#514842','#ae9e83','#504940']
}
export const shade=(e:Entry)=>pigments[e.kind][(e.id>>>3)%4]

// The joinery is made in a common local frame. Positive Z always faces
// the customer. A piece against a side wall turns as a unit, contents too.
export interface Kit {
  e:Entry; p:Fixture; rng:Rng; b:Builder; lit:Builder; clear:Builder
  w:number; h:number; d:number; tint:string
}

export function rod(b:Builder,a:V3,q:V3,r:number,color:string,square=false){
  const x=q[0]-a[0],y=q[1]-a[1],z=q[2]-a[2]
  const length=Math.hypot(x,y,z)
  if(length<.0001)return
  const center:V3=[a[0]+.5*x,a[1]+.5*y,a[2]+.5*z]
  const turn:V3=[Math.atan2(z,y),0,-Math.atan2(x,Math.hypot(y,z))]
  if(square)b.box(r*2,length,r*2,color,center,turn)
  else b.cyl(r,r,length,color,center,turn,7)
}

export function tag(b:Builder,x:number,y:number,z:number,width=.134){
  b.box(width,.057,.012,brass,[x,y,z])
  b.box(width-.012,.047,.008,paper,[x,y,z+.008])
  b.box(width*.61,.006,.005,ink,[x-.008,y+.009,z+.013])
  b.box(width*.42,.005,.005,ink,[x-width*.15,y-.007,z+.013])
}

export function trim(b:Builder,w:number,h:number,x:number,y:number,z:number,color=brass,t=.019){
  for(const s of sides){
    b.box(w,t,t,color,[x,y+s*(h-t)*.5,z])
    b.box(t,h-t*2,t,color,[x+s*(w-t)*.5,y,z])
  }
}

export function consoleCase(k:Kit,counter=wood,top=walnut){
  const {b,w,h,d,tint}=k
  const count=Math.max(2,Math.round(w/.591))
  b.box(w-.04,h-.081,d-.039,counter,[0,h*.5,0])
  for(let i=0;i<count;i++){
    const x=w*((i+.5)/count-.5)
    b.box(w/count-.021,h-.179,.038,tint,[x,h*.5,d*.5-.004])
    trim(b,w/count-.079,h-.243,x,h*.5,d*.5+.012,top,.021)
    b.box(w/count-.115,h-.284,.021,counter,[x,h*.5,d*.5+.011])
  }
  b.box(w-.092,.087,d-.074,bark,[0,.043,0])
  for(const s of sides)b.box(.047,h-.034,d+.011,top,[s*(w-.052)*.5,h*.5,0])
  b.box(w+.021,.041,d+.012,top,[0,h-.049,0])
  b.box(w+.043,.016,d+.039,brass,[0,h-.047,0])
  b.box(w+.073,.045,d+.057,top,[0,h-.018,0])
}

export function shelves(k:Kit,count:number,fill:(i:number,y:number,clearance:number)=>void,paint=walnut){
  const {b,w,d,h,tint}=k
  const thickness=.032,base=.143
  const layers=Math.min(count,Math.floor((h-base)/.263))
  const step=(h-base)/layers
  b.box(w-.03,.14,d-.024,tint,[0,.07,-.008])
  b.box(w-.04,h-.16,.039,bark,[0,h*.5+.072,-d*.5+.019])
  for(const x of sides)b.box(.047,h,d,paint,[x*(w-.047)*.5,h*.5,0])
  for(let i=0;i<=layers;i++){
    const y=base+step*i
    b.box(w,thickness,d,paint,[0,y,0])
    b.box(w-.018,.012,.012,brass,[0,y+.003,d*.5+.004])
    if(i<layers)fill(i,y+.017,step-thickness)
  }
}

export function workTop(k:Kit,top=walnut,legs=iron){
  const {b,w,h,d}=k
  b.box(w,.069,d,top,[0,h-.034,0])
  for(const s of sides){
    b.box(.067,.054,d-.111,legs,[s*(w*.5-.086),.16,0])
    for(const q of sides){
      const x=s*(w*.5-.086),z=q*(d*.5-.078)
      b.box(.076,h-.072,.076,legs,[x,(h-.065)*.5,z])
      b.box(.082,.057,.082,brass,[x,.031,z])
    }
  }
}

export function till(b:Builder,x:number,y:number,z:number,id:number){
  const tilt=-.21
  b.box(.336,.102,.258,iron,[x,y+.051,z])
  b.box(.298,.069,.022,ink,[x,y+.048,z+.122])
  b.box(.141,.014,.027,steel,[x,y+.057,z+.139])
  b.box(.047,.17,.066,iron,[x,y+.168,z])
  b.box(.317,.208,.044,ink,[x,y+.293,z],[tilt,0,0])
  b.box(.289,.174,.013,'#1f3340',[x,y+.293,z+.023],[tilt,0,0])
  for(let i=0;i<5;i++){
    const w=.072+Math.abs(Math.sin(id*.11+i*1.07))*.082
    const dy=.058-i*.029
    const yy=y+.293+dy*.978,zz=z+.032-dy*.21
    for(const [u,l] of [[-.125+w*.5,w],[.104,.042]])
      b.box(l,.007,.005,i===4?'#e6c675':'#9ec7c4',[x+u,yy,zz],[tilt,0,0])
  }
}
