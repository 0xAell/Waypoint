import * as T from 'three'
import type {PassingLamps} from '../bus/passingLamps'
import {interiorTrees} from '../park/groves'
import {hedge} from '../park/hedge'
import {openSpace} from '../park/chart'
import {streetTrees} from './foliage'
import {Builder,glow,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import type {Colliders} from '../world/colliders'
import {avenues,strip,cutThrough} from './pavement'
import {FIFTH,half,elevation,latitude,width,services} from './line'
import {local,lots} from '../borough/addresses'
import {buildings} from '../borough/streets'
import {remember} from '../borough/rest'
import {gardens} from '../borough/gardens'
import {plantCourts} from '../borough/forecourts'

const iron='#32383a', basestone='#796d5f', cream='#ecddba'
const bench=(b:Builder,x:number,y:number,z:number)=>{
  for(let k=0;k<5;k++)b.box(.107,.045,2,'#597055',[x-.18+k*.107,y+.49,z])
  for(let k=0;k<4;k++)b.box(.05,.10,2,'#48634f',[x-.251-.013*k,y+.65+.11*k,z],[0,0,.127])
  for(const d of [-1,1]){
    b.box(.074,.96,.084,iron,[x-.25,y+.519,z+d*.85],[0,0,.103])
    b.box(.084,.56,.087,iron,[x+.24,y+.316,z+d*.85])
    b.box(.58,.079,.079,iron,[x,y+.604,z+d*.85])
  }
}
function firePlug(b:Builder,x:number,y:number,z:number){
 b.cyl(.143,.178,.62,'#3e4242',[x,y+.304,z],undefined,9)
 b.cyl(.186,.191,.089,'#b88d60',[x,y+.58,z],undefined,10)
 b.ball(.159,'#676868',[x,y+.664,z],[1,.88,1],8)
 b.cyl(.089,.082,.49,'#535254',[x,y+.353,z],[Math.PI/2,0,0],8)
 b.box(.094,.1,.094,'#6f6b65',[x,y+.809,z])
}
function lantern(b:Builder,lights:Builder,x:number,y:number,z:number){
 b.cyl(.055,.114,3.55,iron,[x,y+1.9,z],undefined,7)
 b.cyl(.172,.222,.64,iron,[x,y+.33,z],undefined,9)
 b.cyl(.22,.056,.31,iron,[x,y+3.55,z],undefined,9)
 lights.ball(.256,cream,[x,y+3.98,z],[1,1.47,1],9,1.76)
 b.cyl(.07,.284,.239,iron,[x,y+4.35,z],undefined,9)
}
function light(b:Builder,glints:Builder,x:number,y:number,z:number,d:number,passing?:PassingLamps){
 b.cyl(.064,.134,7.8,'#555954',[x,y+3.9,z],undefined,8)
 b.cyl(.202,.243,.76,iron,[x,y+.4,z],undefined,8)
 b.cyl(.067,.09,2.78,'#585653',[x-d*1.259,y+7.83,z],[0,0,d*1.171],7)
 b.box(1.05,.207,.44,iron,[x-d*2.65,y+8.27,z])
 const bulb:[number,number,number]=[x-d*2.65,y+8.133,z]
 glints.box(.86,.11,.366,cream,bulb,undefined,2.7)
 passing?.add(...bulb)
}
export function* streetscape(scene:T.Scene,col:Colliders,lightUniforms:Record<string,T.IUniform>,register?:(batch:T.InstancedMesh)=>void,passing?:PassingLamps){
 const rng=new Rng(71190)
 const trees=streetTrees(lightUniforms)
 const grove=hedge(scene)
 const parkLots=lots.filter(q=>q.x<0).map(q=>{
    const xs=q.outline.map(a=>a.x),zs=q.outline.map(a=>a.z)
    return {w:Math.min(...xs),e:Math.max(...xs),n:Math.min(...zs),s:Math.max(...zs)}
 })
 scene.add(...trees.instances)
 for(const layer of trees.instances)register?.(layer)
 const doorway=(x:number,z:number)=>{
   for(const wall of col.near(x,z,2.4)){
     const a=buildings.get(wall)
     if(!a?.bay)continue
     const {u,d}=local(a.entry,{x,z})
     if(Math.abs(u)<1.47&&Math.abs(d)<2.4)return true
   }
   return false
 }
 const chunks:T.Group[]=[]
 const pools=new T.InstancedMesh(new T.PlaneGeometry(7.4,11).rotateX(-Math.PI/2),
 new T.MeshBasicMaterial({map:canvasTexture(96,96,g=>{
  const d=g.createRadialGradient(48,48,0,48,48,48)
  d.addColorStop(0,'#ffcd8b');d.addColorStop(1,'#ffb55d00');g.fillStyle=d;g.fillRect(0,0,96,96)
 }),transparent:true,opacity:.13,depthWrite:false,blending:T.AdditiveBlending}),500)
 pools.count=0
 scene.add(pools)
 for(let i=57;i<97;i++){
    if((i-57)%4===0)yield 'street trees and lamps'
    const from=latitude(i+1)+width(i+1),to=latitude(i)-width(i)
    const z=(from+to)/2,group=new T.Group()
    const b=new Builder('indexed'),lamps=new Builder('indexed')
    const museum=z< -1704&&z> -2025
    const park=i>=60
    group.name='East '+i+' & '+(i+1)
    group.userData.z=z
    if(park&&!museum){
      const a=cutThrough(i+1)?from:latitude(i+1),end=cutThrough(i)?to:latitude(i)
      const entry=[61,64,67,72,76,85,90,93,96].includes(i)
      const limit=entry?end-10:end
      col.add({x:-12.91,z:(a+limit)*.5,hx:.495,hz:(limit-a)*.5,yaw:0,surface:'masonry'})
      strip(b,-12.91,a,limit,.84,1.09,0,basestone)
      strip(b,-12.91,a,limit,.99,.14,1.08,'#a49681')
      strip(b,-12.91,a,limit,.89,.071,.69,'#655950')
      for(let zz=a+.6;zz<limit;zz+=2.74){
        const y=elevation(zz)
        b.box(.887,.54,.06,'#625646',[-12.91,y+.42,zz])
        b.box(.866,.37,.05,'#504a47',[-12.91,y+.91,zz-.48])
      }
      if(entry){
       const wz=end-5
       for(const d of [-1,1]){
         const v=wz+5*d
         b.box(1.42,1.9,1.15,basestone,[-12.91,elevation(v)+.89,v])
         lantern(b,lamps,-12.94,elevation(v)+1.78,v)
         col.add({x:-12.91,z:v,hx:.71,hz:.575,yaw:0,surface:'masonry'})
       }
       b.box(12,.17,9.7,'#a39682',[-22,elevation(wz)-.041,wz])
      }
      for(let k=0;k<46;k++){
        const x=-rng.range(16,131),p=rng.range(a,end)
        if(entry&&p>=limit&&x>-31)continue
        const size=rng.range(1.31,3.15)
        const gap=size*1.68
        if(parkLots.some(l=>x>l.w-gap&&x<l.e+gap&&p>l.n-gap&&p<l.s+gap))continue
        if(col.circle(x,p,.82)||!openSpace(x,p,Math.max(.73,size*.58)))continue
        trees.tree(x,p,size)
        col.post(x,p,.168*size,'timber')
      }
      for(let k=0;k<13;k++){
        const p=rng.range(a,limit)
        grove.shrub(-14.85,p,rng.range(.89,2.17),rng.pick(['#869544','#b8863f','#56733c','#78683b']))
      }
      for(const dz of [-17.44,7.7]){
        const p=z+dz
        bench(b,-11.67,elevation(p)+.17,p)
        const seat={x:-11.67,z:p,hx:.34,hz:1.02,yaw:0,surface:'timber' as const}
        col.add(seat)
        remember(seat,Math.PI*.5,.513,1.02,.34)
        col.post(-11.87,p+2.2,.17)
        lantern(b,lamps,-11.87,elevation(p)+.17,p+2.2)
      }
    }
    for(const x of avenues){
      for(const d of [-1,1]){
        const edge=x+d*half(x)
        const at=edge+d*.73
        for(const dz of [-29,3,27]){
          const p=z+dz
          if(p<from+1.66||p>to-1.66)continue
          light(b,lamps,at,elevation(p)+.17,p,d,passing)
          col.post(at,p,.15)
          pools.setMatrixAt(pools.count++,new T.Matrix4().makeTranslation(at-d*2.7,elevation(p)+.073,p))
        }
        for(const dz of [-26,-1,27]){
          const p=z+dz+rng.range(-3.4,3.4)
          if(p<=from+1.47||p>=to-1.47)continue
          const tx=edge+d*2.48
          if((!museum||x!==FIFTH||d>0)&&rng.next()>.157){
            const size=rng.range(.84,1.98)
            if(col.circle(tx,p,.93)||doorway(tx,p))continue
            trees.tree(tx,p,size)
            b.box(1.69,.077,1.91,'#564b3c',[tx,elevation(p)+.172,p])
            col.post(tx,p,.23,'timber')
          }
        }
        const p=z+24*d,y=elevation(p)+.18
        firePlug(b,edge+.835*d,y,p)
        col.post(edge+.835*d,p,.19)
        // A driver can miss the painted mark by almost five metres.
        // Keep baskets behind the shelter and outside the whole door
        // sweep on either avenue. The album streets reuse these boxes.
        let tz=z-23.85*d
        for(const line of services)for(const {point:[ax,az],uptown} of line.calls){
          if(ax===x&&uptown===(d===1)&&Math.abs(tz-az+4.38*d)<6.18)tz=az+7.8*d
        }
        col.post(at,tz,.34)
        b.cyl(.344,.284,.912,'#265344',[at,elevation(tz)+.61,tz],undefined,9)
        b.cyl(.364,.362,.057,iron,[at,elevation(tz)+1.087,tz],undefined,9)
      }
    }
    group.add(b.mesh(),lamps.mesh(glow,false))
    scene.add(group);chunks.push(group)
 }
 yield 'garden walls'
 interiorTrees(trees,col)
 const courts=gardens(scene,col,{tree:(x,z,r)=>trees.tree(x,z,r,true)},grove)
 plantCourts(trees,grove)
 let beforeX=-9999, beforeZ=-9999, compact=false
 return (x:number,z:number,night:number,small:boolean)=>{
   pools.visible=night>.27
   if(compact===small&&Math.abs(beforeX-x)+Math.abs(beforeZ-z)<5)return
   compact=small
   beforeX=x;beforeZ=z
   for(const layer of chunks)layer.visible=Math.abs(layer.userData.z-z)<(small?188:273)
   courts(x,z,night,small)
   trees.move(x,z,small)
   grove.move(x,z,small)
 }
}
