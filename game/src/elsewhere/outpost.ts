import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {habitation} from './habitat'
import {freightYard} from './freight'
import {sunfield} from './sunfield'
import {pumps} from './pumps'
import {enamel} from './enamel'
import {archedPasses} from './stone'
import {sirocco,vapour} from './air'
import {blocks} from './surface'
import {pin,rod,scatter,type Pin,type V} from './props'
import type {Site} from './site'

type Kind='dish'|'habitat'|'condenser'|'array'|'freight'
interface Lot {kind:Kind;x:number;z:number;yaw:number;size:number}

/** Survey stations stagger their aerials to two sides of each avenue.
 * Leave a broad low area under the rock spans for views on the climb. */
export function oreFields(){
  const lots:Lot[]=[]
  const rng=new Rng(414062)
  for(const {i,z} of blocks())for(const x of [-36,27,128,183]){
    if(archedPasses.some(p=>Math.abs(p.z-z)<25&&Math.abs(p.x-x)<52))continue
    const dish=(x<0?[88,79,72,64]:x<50?[91,81,74,68,61]:
      x<150?[94,86,77,66,59]:[91,84,80,73,69,63]).includes(i)
    const roadFacesWest=x===27||x===183
    const angle=(roadFacesWest?-1:1)*Math.PI*.5
    const base=x+rng.range(-1.3,2.1)
    const size=x<0?rng.range(1,1.37):rng.range(.87,1.17)
    if(dish){
      lots.push({x:base,z,kind:'dish',size,yaw:rng.range(-.74,.22)+angle})
    }else if(rng.chance(x<0?.32:.71)){
      const kind=rng.pick<Kind>(['freight','habitat','condenser','array'])
      const d=12.3*(rng.chance(.5)?-1:1)
      lots.push({x:base,z:z+d,kind,size,yaw:angle+rng.range(-.19,.19)})
      if(rng.chance(.69)){
        lots.push({x:base+1.2,z:z-d,kind:kind==='array'?'habitat':'array',size:size*.79,yaw:angle+.18})
      }
    }
  }
  return lots
}

const white=0xe6ded3,brass=0xe09244,tile=0xf3f6f4,blue=0x6f9baf,
  shell=0xaba4a0,seal=0x283344,iron=0x596175,ochre=0xc44723,
  daylight=0xa3fcff,sodium=0xff9644
const TAU=Math.PI*2
function ring(r:number,t:number,y:number):V{return [r*Math.sin(t),y,r*Math.cos(t)]}

function bearing(b:Builder,l:Builder){
  b.cyl(5.21,5.87,2.61,iron,[0,-.97,0])
  b.cyl(4.8,5.22,.26,white,[0,.41,0])
  b.cyl(2.22,2.37,2.83,seal,[0,1.95,0])
  b.cyl(1.17,1.91,6.53,white,[0,5.32,0])
  b.cyl(1.24,1.44,1.78,ochre,[0,6.1,0])
  for(const y of [2.4,7.5,8.31]){
    b.cyl(1.84,1.96,.32,seal,[0,y,0])
    l.cyl(1.8,1.8,.079,daylight,[0,y+.186,0],undefined,16,1.9)
  }
  b.cyl(.79,.86,1.15,iron,[0,8.87,0])
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    rod(b,ring(4.63,a,.46),ring(1.32,a,6.73),.191,i%2?brass:shell)
    rod(b,ring(4.63,a,.46),ring(1.89,a,2.48),.163,iron)
    b.box(.78,.128,.4,seal,ring(3.61,a,.58),[0,a,0])
    l.box(.68,.074,.29,sodium,ring(3.61,a,.689),[0,a,0],1.83)
  }
  b.box(1.64,2.43,2.11,white,[-2.86,1.66,-1.21])
  for(let j=0;j<6;j++)b.box(1.39,.099,.064,seal,[-2.86,1.38+.184*j,-.154])
}

function reflector(){
  const b=new Builder('indexed')
  const n=24,r=7.84
  const a=2.54/(r*r)
  const dish=new T.LatheGeometry(Array.from({length:10},(_,i)=>{
    const x=r*(1-i/9)
    return new T.Vector2(x,a*x*x)
  }),n)
  b.add(dish,white)
  for(let i=0;i<n;i++){
    const t=i*TAU/n
    const levels=[.44,2.53,5.14,r]
    for(let k=1;k<levels.length;k++){
      const u=levels[k-1],v=levels[k]
      rod(b,ring(u,t,a*u*u-.22),ring(v,t,a*v*v-.22),.084,i%2?white:iron,5)
    }
    rod(b,ring(r,t,2.54),ring(r,t+TAU/n,2.54),.101,brass,6)
    if(i%6===0){
      rod(b,ring(r-.37,t,2.36),ring(.34,t,5.71),.092,seal,6)
      rod(b,ring(r-.15,t,2.25),ring(1.36,t,-1.75),.13,iron,6)
    }
  }
  for(const d of [2.51,5.14,7.79]){
    const at=[0,d*d*a+.025,0] as V
    b.add(new T.TorusGeometry(d,.047,5,n),iron,at,[Math.PI*.5,0,0])
  }
  b.cyl(.41,.48,1.03,seal,[0,5.61,0])
  b.cyl(.49,.49,.39,brass,[0,5.81,0])
  b.cyl(.24,.33,.46,white,[0,6.18,0])
  b.cyl(1.69,.96,1.96,iron,[0,-1.18,0])
  b.ball(1.29,seal,[0,-.81,0],1,11)
  return b.geometry()
}

function tracking(site:Site,lots:Lot[]){
  const g=reflector()
  const finish=enamel(site,1.65,false,true)
  for(const {x,z,yaw,size} of lots){
    const bowl=new T.Mesh(g,finish)
    bowl.position.set(x,elevation(z)+(x<0?-.41:.17)+9.59*size,z)
    bowl.scale.setScalar(size)
    bowl.name='Tracking dish'
    bowl.receiveShadow=bowl.castShadow=true
    site.root.add(bowl)
    site.move.push(()=>{
      const t=site.time*.081+(z+x)*.163
      bowl.visible=site.focus.distanceToSquared(bowl.position)<(site.small?264:510)**2
      bowl.rotation.set(.87+.29*Math.sin(.67*t),yaw+.58*Math.cos(t),0,'YXZ')
    })
  }
}

function habitat(b:Builder,l:Builder){
  b.cyl(6.73,7.18,2.38,iron,[0,-.63,0],undefined,16)
  b.cyl(6.29,6.64,1.49,shell,[0,1.25,0],undefined,16)
  b.cyl(6.37,6.35,1.81,seal,[0,2.83,0],undefined,16)
  b.cyl(6.71,6.83,.33,white,[0,3.81,0],undefined,16)
  b.cyl(6.67,6.71,.25,ochre,[0,4.08,0],undefined,16)
  b.add(new T.SphereGeometry(6.66,16,7,0,TAU,0,1.571),white,[0,4.19,0],undefined,[1,.59,1])
  b.cyl(1.07,1.26,.46,iron,[0,8.07,0])
  b.cyl(.089,.141,2.18,seal,[0,9.11,0])
  l.ball(.163,0xff4a23,[0,10.2,0],1,7,3.41)
  for(let i=0;i<16;i++){
    const angle=(i+.5)*TAU/16
    const yaw:V=[0,angle,0]
    const k=i%3===0?iron:i%2===0?shell:brass
    b.box(2.38,.71,.192,k,ring(6.48,angle,1.04),yaw)
    b.box(.112,1.58,.19,white,ring(6.3,angle,2.88),yaw)
    b.box(.096,2.02,.216,iron,ring(6.41,i*TAU/16,2.89),[0,i*TAU/16,0])
    if(i%2===0){
      let prior=ring(6.69,angle,4.19)
      for(let k=1;k<=7;k++){
        const a=k*Math.PI/14
        const next=ring(6.69*Math.cos(a),angle,4.19+3.97*Math.sin(a))
        rod(b,prior,next,.105,i%4?shell:brass,5)
        prior=next
      }
    }
  }
}

function tower(b:Builder,l:Builder){
  b.box(12.47,3.08,8.36,seal,[0,-.68,0])
  b.box(12.46,.33,8.43,white,[0,.97,0])
  b.box(6.92,3.68,5.18,ochre,[0,2.56,1.03])
  b.box(7.54,.38,5.88,white,[0,4.54,1.03])
  for(const x of [-4.34,4.34]){
    const height=x<0?14.39:10.17
    b.cyl(1.78,1.83,height,white,[x,.5+height*.5,0])
    b.ball(1.78,shell,[x,.5+height,0],[1,.67,1],12)
    b.cyl(1.88,1.9,1.57,ochre,[x,height-1.8,0])
    b.cyl(.64,.64,1.72,iron,[x,height+1.69,0])
    l.cyl(.73,.74,.15,sodium,[x,height+2.61,0],undefined,10,3.37)
    for(let i=0;i<4;i++)b.cyl(1.89,1.89,.19,iron,[x,1.71+height*.223*i,0])
    for(const sign of [-1,1]){
      const u=x+sign*.46
      const y=height-.17
      rod(b,[u,1.2,2.27],[u,y,2.27],.114,iron)
      rod(b,[u,y,2.27],[u,y,1.63],.129,iron)
    }
    for(let j=0;j<Math.floor(height*2.1);j++)b.box(.97,.062,.13,brass,[x,1.52+j*.41,2.28])
  }
  b.cyl(2.78,2.78,4.19,blue,[0,2.37,-2.57])
  for(const y of [4.61,6.18,7.41])rod(b,[-4.43,y,-1.15],[4.43,y,-1.15],.323,iron)
  for(let j=0;j<7;j++)l.box(.65,1.1,.097,daylight,[-2.43+.81*j,3.11,3.66],undefined,.92)
  b.box(3.75,2.47,1.92,tile,[.19,2.19,4.37])
  for(let i=0;i<7;i++)b.box(2.87,.12,.13,seal,[.19,1.59+.21*i,5.29])
  b.box(7.36,.07,7.17,iron,[0,6.73,-.92])
  for(let k=0;k<8;k++){
    const x=-3.5+k
    rod(b,[x,6.72,2.48],[x,7.81,2.48],.041,brass)
  }
  rod(b,[-3.6,7.81,2.48],[3.6,7.81,2.48],.061,brass)
}

function freight(b:Builder,l:Builder){
  // Dustproof transfer cases waiting for the next off-world launch window.
  for(const [x,y,z,color] of [[0,0,0,iron],[-2.93,0,.82,white],[3.41,0,-1.4,brass],
      [-2.93,2.75,.82,ochre],[3.41,2.75,-1.4,white],[0,2.75,0,blue]]){
    b.box(2.53,2.69,9.1,color,[x,y+1.42,z])
    for(const sign of [-1,1]){
      for(const h of [.12,2.72])b.box(.192,.154,9.23,iron,[x+sign*1.29,y+h,z])
      b.box(2.28,2.36,.137,iron,[x,y+1.42,z+sign*4.52])
      for(const d of [-1,1]){
        b.box(1.02,2.09,.169,color,[x+d*.55,y+1.46,z+sign*4.6])
        b.box(.079,2.21,.125,shell,[x+d*.27,y+1.46,z+sign*4.72])
      }
      b.box(.73,.29,.07,seal,[x+.62,y+2.29,z+sign*4.72])
      l.box(.39,.11,.081,sodium,[x+.62,y+2.29,z+sign*4.75],undefined,1.3)
      for(let i=0;i<8;i++)b.box(.19,2.7,.42,color,[x+sign*1.277,y+1.42,z+i*1.13-3.79],undefined,1.21)
    }
  }
  b.box(11.04,1.34,12.59,shell,[0,-.6,0])
}

function markers(site:Site,timber:Pin[]){
  const b=new Builder('indexed'),l=new Builder('indexed')
  b.cyl(.245,.279,.77,seal,[0,.39,0],undefined,8)
  b.cyl(.238,.277,.133,brass,[0,.78,0],undefined,8)
  b.cyl(.19,.19,1.04,white,[0,1.31,0],undefined,8)
  for(const y of [.98,1.43])b.cyl(.198,.198,.153,ochre,[0,y,0],undefined,8)
  b.cyl(.286,.191,.161,iron,[0,1.83,0],undefined,8)
  l.cyl(.219,.214,.319,daylight,[0,2.034,0],undefined,8,1.56)
  b.cyl(.141,.267,.15,seal,[0,2.234,0],undefined,8)
  b.cyl(.021,.044,.767,white,[0,2.636,0],undefined,5)
  for(let i=0;i<3;i++)b.box(.084,.395,.084,iron,ring(.222,i*TAU/3,2.03))
  scatter(site,'Rescue beacons',b,enamel(site,.69),timber,{far:119,cast:true})
  scatter(site,'Locator lenses',l,site.lit,timber,{far:173})
}

export function* outpost(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void,lots:Lot[]){
  const groups:Record<Kind,Pin[]>={dish:[],array:[],habitat:[],condenser:[],freight:[]}
  for(const q of lots){
    const yaw=q.kind==='array'?Math.atan2(site.light.direction.x,site.light.direction.z):q.yaw
    const p=pin(q.x,elevation(q.z)+(q.x<0?-.41:.17),q.z,yaw,q.size)
    groups[q.kind].push(p)
  }
  const finish=enamel(site,1.794)
  shade(groups.array.filter(p=>p.matrix.elements[12]>0),27,26)
  yield* sunfield(site,lots)
  yield
  for(const kind of ['dish','habitat','condenser','freight'] as const){
    const b=new Builder('indexed'),l=new Builder('indexed')
    if(kind==='freight')freight(b,l)
    if(kind==='dish')bearing(b,l)
    if(kind==='habitat')habitat(b,l)
    if(kind==='condenser')tower(b,l)
    const pins=groups[kind]
    scatter(site,kind,b,finish,pins,{far:kind==='dish'?528:358,cast:true})
    if(!l.empty)scatter(site,'Survey lamps',l,site.lit,pins,{far:366})
    shade(pins.filter(p=>p.matrix.elements[12]>0),27,26)
    yield
  }
  const steam:Pin[]=[]
  for(const q of groups.condenser){
    for(const [x,y] of [[-4.34,17.08],[4.34,12.86]]){
      const p=new T.Vector3(x,y,0).applyMatrix4(q.matrix)
      steam.push(pin(p.x,p.y,p.z,0,[3.34,9.23,1]))
    }
  }
  vapour(site,'Condenser clouds',steam,'steam')
  sirocco(site)
  tracking(site,lots.filter(p=>p.kind==='dish'))
  markers(site,timber)
  shade(timber,1.83,1.78)
  yield
  yield* pumps(site)
  yield
  yield* habitation(site,lots)
  yield
  yield* freightYard(site,lots)
}
