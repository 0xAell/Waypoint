import * as T from 'three'
import {grass,meadow,parkEntrances,parkHeight,pathDistance} from './meadow'
import {vendors} from './vendors'
import {coaches} from './carriage'
import {thickets} from './thickets'
import {bedrock,exposed,outcrops,understory} from './schist'
export {parkHeight} from './meadow'
import {Builder,canvasTexture} from '../core/builder'
import {noise2,Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {pin,scatter,type Pin} from './props'
import {blocks,parkRoads as roads} from './surface'
import {trestles} from './viaduct'
import {doves,flightGap} from './doves'
import {litter} from './litter'
import {trees} from './deciduous'
import type {Site} from './site'

export function parkGrove(at=parkHeight,rocks=outcrops()){
  const rng=new Rng(547181)
  const result:{x:number;y:number;z:number;yaw:number;size:number}[]=[]
  for(const {a,b} of blocks()){
    const out=rocks.find(p=>p.z>a&&p.z<b)
    const start=result.length
    for(let j=0;j<86;j++){
      const x=j<11?rng.range(-24.1,-14.64):rng.range(-236,-24)
      const z=rng.range(a+6,b-5)
      if(trestles.some(t=>Math.abs(t.z-z)<12))continue
      if(j>10&&noise2(x*.018,z*.021)<.31)continue
      if(pathDistance(x,z)<2.31||out&&exposed(x,z,out))continue
      const size=rng.range(.84,2.13)
      let close=false
      for(let k=start;k<result.length;k++){
        const t=result[k]
        if((x-t.x)**2+(z-t.z)**2<(.92*(size+t.size))**2){close=true;break}
      }
      if(close)continue
      const y=at(x,z)-.21
      result.push({x,y,z,yaw:rng.range(0,6.28),size})
    }
  }
  return result.filter(tree=>!flightGap(tree))
}

function plinth(site:Site){
  const map=site.texture(canvasTexture(512,128,(g,w,h)=>{
    const rng=new Rng(40610)
    g.fillStyle='#574e44';g.fillRect(0,0,w,h)
    for(let j=0;j<4;j++){
      const row=j*32
      for(let i=0;i<8;i++){
        const x=i*64
        g.fillStyle=rng.pick(['#938778','#998c7d','#ac9383','#806c5f','#7f786f','#a3917b'])
        g.fillRect(x+1,row+1,62,30)
        g.fillStyle='#fff3d267';g.fillRect(x+1,row+1,61,2)
        g.fillStyle='#2e2b2452';g.fillRect(x+1,row+28,61,3)
      }
    }
    for(let i=0;i<8500;i++){
      g.fillStyle=i%2?'#eedebb35':'#41322638'
      g.fillRect(rng.next()*w,rng.next()*h,rng.next()*3.1,rng.next()*2.3)
    }
  }))
  return site.material(new T.MeshLambertMaterial({map}))
}

function rail(site:Site){
  const runs:Pin[]=[],stone:Pin[]=[],pillars:Pin[]=[],lights:Pin[]=[],benches:Pin[]=[]
  const x=-12.04
  function segment(a:number,b:number){
    const count=Math.ceil((b-a)/5.29)
    const step=(b-a)/count
    for(let j=0;j<count;j++){
      const z=a+j*step
      const y=elevation(z)
      const next=z+step
      const dy=elevation(next)-y
      const span=pin(x,y+.15,z)
      span.matrix.multiply(new T.Matrix4().makeRotationX(-Math.atan2(dy,step)))
      span.matrix.scale(new T.Vector3(1,1,Math.hypot(dy,step)))
      runs.push(span)
      const wall=span.matrix.clone().multiply(new T.Matrix4().makeTranslation(0,.302,.5))
      wall.scale(new T.Vector3(.48,.826,1.001))
      stone.push({matrix:wall})
      if(j%4===0||j%9===0)pillars.push(pin(x,y+.17,z))
      if(j%9===0)lights.push(pin(x,y+.17,z))
      if(j===2)benches.push(pin(x+1.02,y+.17,z,Math.PI*.5))
    }
    pillars.push(pin(x,elevation(b)+.17,b))
  }
  for(const {i,n,s,a,b,z} of blocks()){
    const lo=roads.includes(i+1)?a+.49:n,hi=roads.includes(i)?b-.49:s-.41
    if(parkEntrances.includes(z)){
      segment(lo,z-3.51)
      segment(z+3.51,hi)
      lights.push(pin(x,elevation(z-3.51)+.17,z-3.51))
    }
    else segment(lo,hi)
  }
  const iron=0x244039,cap=0xb5a081,timber=0x835036
  const bars=new Builder('indexed')
  bars.box(.55,.146,1.006,cap,[0,.758,.5])
  for(let j=0;j<15;j++){
    bars.box(.037,.71,.008,iron,[0,1.154,j/15])
  }
  for(const y of [.919,1.38])bars.box(.058,.054,1.01,iron,[0,y,.5])
  const pier=new Builder('indexed')
  pier.box(.783,1.64,.744,0x967e68,[0,.786,0])
  for(const y of [.19,1.36])pier.box(.861,.108,.795,cap,[0,y,0])
  pier.box(.918,.148,.928,cap,[0,1.67,0])
  pier.cyl(.43,.624,.113,cap,[0,1.78,0],[0,.785,0],4)
  const pillarLamp=new Builder('indexed')
  pillarLamp.cyl(.071,.139,.914,iron,[0,2.216,0],undefined,7)
  pillarLamp.cyl(.221,.093,.176,iron,[0,2.66,0],undefined,8)
  pillarLamp.cyl(.026,.199,.188,iron,[0,3.13,0],undefined,8)
  const globe=new Builder('indexed').ball(.218,0xffcc80,[0,2.906,0],[1,1.18,1],9,site.mode?2.47:.88)
  const bench=new Builder('indexed')
  for(const k of [-1,1]){
    bench.box(.102,.461,.51,iron,[k*.85,.231,0])
    bench.box(.08,.62,.087,iron,[k*.85,.681,-.234],[-.15,0,0])
  }
  for(let j=0;j<4;j++){
    bench.box(2.34,.063,.114,timber,[0,.481,.198-.131*j])
    bench.box(2.34,.107,.061,timber,[0,.581+.124*j,-.184-.019*j],[-.147,0,0])
  }
  scatter(site,'Park stone',new T.BoxGeometry(),plinth(site),stone,{far:286})
  scatter(site,'Iron railings',bars,site.paint,runs,{far:124})
  scatter(site,'Granite piers',pier,site.paint,pillars,{far:176,cast:true})
  scatter(site,'Walk lanterns',pillarLamp,site.paint,lights,{far:184})
  scatter(site,'Garden lights',globe,site.lit,lights,{far:212,mirror:true})
  scatter(site,'Slatted benches',bench,site.paint,benches,{far:119,cast:true})
  return benches
}

export function* park(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void){
  const lawn=yield* meadow()
  const rocks=outcrops()
  const greenery=parkGrove(lawn.at,rocks)
  yield
  const grove=greenery.map(p=>{
    lawn.shadow(p.x,p.z,4.56*p.size,.91)
    return pin(p.x,p.y,p.z,p.yaw,p.size)
  })
  yield
  bedrock(site,lawn,rocks)
  yield
  const garden=yield* understory(lawn,rocks)
  thickets(site,garden)
  yield
  yield* grass(site,lawn)
  yield
  yield* trees(site,timber,grove)
  yield
  litter(site,timber,grove)
  shade(timber,4.33,4.59)
  yield
  const benches=rail(site)
  yield
  const stalls=yield* vendors(site)
  shade([...benches,...stalls],2.83,5.17)
  yield
  doves(site,timber)
  yield
  yield* coaches(site,lawn)
}
