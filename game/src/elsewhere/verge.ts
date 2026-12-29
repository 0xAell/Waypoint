import * as T from 'three'
import {Builder} from '../core/builder'
import {noise2,Rng,smooth} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {blocks,west} from './surface'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'
import {stoops} from './steps'
import type {Lot} from './village'

const dark=0x38373a,wood=0x714a36,red=0xc03921,snow=0xecf4ff

function span(x:number,a:number,b:number,nominal:number,w=1,h=1):Pin{
  const y=elevation(a),end=elevation(b)
  const item=pin(x,.17+(y+end)*.5,(a+b)*.5)
  const m=item.matrix
  const z=b-a
  m.multiply(new T.Matrix4().makeRotationX(Math.atan2(y-end,z)))
  m.scale(new T.Vector3(w,h,Math.hypot(z,y-end)/nominal))
  return item
}

function drift(){
  const ground=new T.PlaneGeometry(1,1,10,34).rotateX(-Math.PI*.5)
  const p=ground.attributes.position,tint=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const wet=noise2(x*5+5,z*50+7)
    const lines=noise2(x*2,z*13)
    const fold=(.21+.47*lines+.44*wet)
    const edge=1-smooth(.03,.5,Math.abs(x+.06*(lines-.5)))
    const h=edge*(1-smooth(.24,.5,Math.abs(z)))*fold-.06
    p.setY(i,h)
    const k=.87+.1*wet+.086*lines
    tint.set([k*.87,k*.93,k],i*3)
  }
  ground.setAttribute('color',new T.BufferAttribute(tint,3))
  ground.computeVertexNormals()
  return ground
}

/** Snowplough ridges retreat behind the pedestrian path at intersections.
 * The lake barrier follows the same grade break as both wheel tracks. */
export function* verge(site:Site,homes:Lot[]){
  stoops(site,homes)
  yield
  const rails:Pin[]=[],fences:Pin[]=[],drifts:Pin[]=[]
  const rng=new Rng(819321)
  for(const {i,a,b,n,s} of blocks()){
    if((i-57)%10===0&&i>57)yield
    const parts=Math.ceil((s-n)/3.2)
    for(let j=0;j<parts;j++){
      const lo=n+(s-n)*j/parts,hi=n+(s-n)*(j+1)/parts
      rails.push(span(west-5.71,lo,hi,3))
    }
    const inland:[[number,number],[number,number],[number,number]]=[
      [FIFTH+half(FIFTH),1],[MADISON-half(MADISON),-1],[MADISON+half(MADISON),1],
    ]
    for(const [base,side] of inland){
      const p=base+side*5.2
      const gaps=homes.filter(l=>Math.abs(l.x-p)<21&&l.z>a&&l.z<b).map(l=>l.z)
      for(let j=0;j<4;j++){
        const z=a+6+(b-a-9)*j/4+rng.range(-3,4)
        const x=p+rng.range(-.27,.48)
        let lo=z-4,hi=z+12
        const w=rng.range(1.62,2.73),h=rng.range(.48,1.39)
        for(const gap of gaps){
          if(gap>z+4)hi=Math.min(hi,gap-1.84)
          else lo=Math.max(lo,gap+1.84)
        }
        if(hi-lo>2.1)drifts.push(span(x,lo,hi,1,w,h))
      }
      for(let z=a+5;z<b-6;z+=2.65){
        if(Math.abs(Math.sin(z/7.48))<.33||gaps.some(q=>Math.abs(q-z-1.32)<3.007))continue
        fences.push(span(p,z,z+2.64,2.61))
      }
    }
    for(let j=0;j<6;j++){
      const z=a+3+j*11.4
      drifts.push(span(west-5.61,z-6,z+9,1,1.64,rng.range(.43,.81)))
    }
  }
  const b=new Builder('indexed')
  b.box(.149,.814,.15,dark,[0,.397,-1.43])
  b.box(.195,.086,.221,red,[0,.653,-1.43])
  b.box(.238,.095,.256,snow,[0,.871,-1.43])
  b.box(.196,.143,3.04,wood,[0,.781,0])
  b.box(.219,.07,3.04,snow,[0,.868,0])
  for(const y of [.27,.487])b.cyl(.027,.027,3.06,dark,[0,y,0],[Math.PI*.5,0,0],5)
  scatter(site,'Parapet above the water',b,site.paint,rails,{far:285,cast:true})
  const f=new Builder('indexed')
  f.box(.18,.99,.18,wood,[0,.45,-1.26])
  f.box(.227,.097,.224,snow,[0,.961,-1.26])
  f.box(.149,.185,2.69,wood,[0,.756,0])
  f.box(.171,.098,2.69,snow,[0,.894,0])
  f.box(.114,.153,2.69,wood,[0,.443,0])
  scatter(site,'Larch rails',f,site.paint,fences,{far:116,cast:true})
  scatter(site,'Ploughed snow',drift(),site.paint,drifts,{far:145,cast:true})
}
