import * as T from 'three'
import {Builder} from '../core/builder'
import {lerp,Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {flowerBeds} from './blossoms'
import {blocks} from './surface'
import {panels,plaque,type as letter} from './lettering'
import {corridors,onRamp} from './skyports'
import {nearBank,reservoirs} from './watershed'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

export function edgeRail(lo:number,hi:number){
  const points=[]
  let start=lo+1.87
  const gaps=corridors.filter(z=>z>lo&&z<hi).sort((a,b)=>a-b)
  for(const gap of [...gaps,hi]){
    const end=gap-(gap===hi?1.87:1.67)
    const n=Math.ceil((end-start)/4.28)
    for(let i=0;i<=n;i++){
      const z=lerp(start,end,i/n)
      points.push({x:nearBank(z)+.21,y:elevation(z)+.34,z,gap:i===n&&gap!==hi})
    }
    start=gap+1.67
  }
  return points
}

export function amenities(){
  const rng=new Rng(72713)
  const seats=[]
  for(const {i,z} of blocks()){
    const side=i%2?1:-1
    const type=i%5
    const at=z+side*rng.range(11,24.2)
    const x=-12.87
    seats.push({x,y:elevation(at)+.17,z:at,type,street:i})
    if(i%3===1){
      const at=z-side*13.97
      seats.push({x,y:elevation(at)+.17,z:at,type:3,street:i})
    }
  }
  return seats
}

function railings(site:Site){
  const rails:Pin[]=[],glow:Pin[]=[]
  const rot=new T.Euler(),scale=new T.Vector3()
  for(const {lo,hi} of reservoirs){
    const walk=edgeRail(lo,hi)
    for(let i=1;i<walk.length;i++){
      const a=walk[i-1],b=walk[i]
      if(a.gap)continue
      const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
      const pitch=-Math.atan2(dy,Math.hypot(dx,dz)),yaw=Math.atan2(dx,dz)
      const matrix=new T.Matrix4().makeRotationFromEuler(rot.set(pitch,yaw,0,'YXZ'))
      matrix.scale(scale.set(1,1,Math.hypot(dx,dy,dz)+.047))
      matrix.setPosition(a.x,a.y,a.z)
      rails.push({matrix})
      if(i%2===1)glow.push(pin(a.x,a.y,a.z))
    }
  }
  const b=new Builder('indexed')
  b.box(.137,1.021,.032,floor,[0,.478,0])
  b.box(.105,.072,1,brass,[0,1.047,.5])
  for(const h of [.31,.71])b.box(.04,.051,1,silver,[0,h,.5])
  const l=new Builder('indexed')
  l.box(.172,.149,.176,0x93edff,[0,1.067,0],undefined,1+site.light.dark*2.49)
  scatter(site,'Walk railings',b,site.paint,rails,{far:194})
  scatter(site,'Garden markers',l,site.lit,glow,{far:257,mirror:true})
}

function furniture(site:Site,shade:(p:Pin[],w:number,h:number)=>void){
  const benches:Pin[]=[],arches:Pin[]=[],plinths:Pin[]=[],maps:Pin[]=[]
  const brackets:Pin[]=[],hoods:Pin[]=[],uplit:Pin[]=[]
  const seat=new Builder('indexed')
  const wood=0xb77943
  for(let i=0;i<6;i++){
    seat.box(3.12,.061,.104,wood,[0,.462,.312-.116*i])
    seat.box(3.12,.087,.057,wood,[0,.593+.097*i,-.277-i*.018],[-.173,0,0])
  }
  for(const k of [-1,1]){
    seat.box(.181,.411,.757,charcoal,[k*1.267,.226,0])
    seat.box(.121,.98,.118,silver,[k*1.267,.526,-.302],[-.162,0,0])
    seat.box(.078,.311,.11,brass,[k*1.277,.623,.27])
    seat.box(.079,.073,.63,brass,[k*1.277,.721,.022])
  }
  const arch=new Builder('indexed')
  for(const sign of [-1,1]){
    const x=sign*1.706
    arch.box(.18,2.36,.208,charcoal,[x,1.182,-.471])
    arch.box(.263,.176,.316,brass,[x,.109,-.471])
    rod(arch,[x,1.431,-.463],[x,2.42,.847],.068,silver,6)
  }
  for(let i=0;i<13;i++)arch.box(.119,.101,1.933,wood,[-1.78+i*.296,2.534,.213])
  const canopy=new Builder('indexed')
  canopy.box(4.038,.148,2.134,porcelain,[0,2.433,.227])
  canopy.box(4.114,.113,.169,silver,[0,2.531,1.25])
  const beam=new Builder('indexed')
  beam.box(3.364,.034,.147,0xe6fdff,[0,2.352,.861],undefined,1.41)
  const bracket=new Builder('indexed')
  bracket.box(1.636,2.21,.29,charcoal,[0,1.369,0])
  bracket.box(1.667,.081,.32,porcelain,[0,2.487,0])
  bracket.box(.493,.271,.286,floor,[0,.137,0])
  for(const spot of amenities()){
    const {x,y,z,street,type}=spot
    const pinAt=pin(x,y,z,Math.PI*.5)
    benches.push(pinAt)
    plinths.push(pinAt)
    if(type<=1){
      arches.push(pinAt)
      hoods.push(pinAt)
      uplit.push(pinAt)
    }
    if(type===2||type===4){
      const dz=z+(type===2?3.367:-3.367)
      const h=elevation(dz)+.17
      brackets.push(pin(x,h,dz,Math.PI*.5))
      maps.push(pin(x+.152,h+1.37,dz,Math.PI*.5,[1.555,2.086,1],plaque(street-57,.811)))
    }
  }
  scatter(site,'Cedar seats',seat,site.paint,benches,{far:112,cast:true})
  scatter(site,'Garden shades',arch,site.paint,arches,{far:157,cast:true})
  scatter(site,'Rest roofs',canopy,site.paint,hoods,{far:194,mirror:true})
  scatter(site,'Seat lighting',beam,site.lit,uplit,{far:144,mirror:true})
  scatter(site,'District boards',bracket,site.paint,brackets,{far:123})
  shade(plinths,2.41,4.71)
  panels(site,'Water garden addresses',maps,160,216,8,40,(g,i)=>{
    g.fillStyle='#123441';g.fillRect(0,0,160,216)
    g.fillStyle='#1f5865';g.fillRect(8,58,144,114)
    letter(g,'WATER GARDENS',80,23,15,133,'#bbf5f9','Arial')
    letter(g,'EAST  '+(57+i),80,43,11,114,'#f8ce83','Arial')
    for(let j=0;j<7;j++){
      g.fillStyle=j===3?'#d6d899':'#4d94a4'
      g.fillRect(23,65+j*15,74+j%3*8,11)
      g.fillStyle='#ecfcff';g.fillRect(15,65+j*15,4,11)
    }
    g.strokeStyle='#b3ffce';g.lineWidth=3.8
    g.beginPath();g.moveTo(123,65);g.bezierCurveTo(101,99,147,129,116,165);g.stroke()
    g.fillStyle='#ff995c'
    g.beginPath();g.arc(113,111,7,0,6.29);g.fill()
    letter(g,'CANOPY  •  2316',80,193,12,122,'#d8fdff','Arial')
  },126)
}

function reeds(){
  const p:number[]=[],uv:number[]=[],n:number[]=[],tints:number[]=[],indices:number[]=[]
  const rng=new Rng(1938)
  for(let j=0;j<92;j++){
    const angle=rng.next()*Math.PI*2
    const c=Math.cos(angle),s=Math.sin(angle)
    const dx=rng.range(-.769,.77),dz=rng.range(-1.86,1.84)
    const h=rng.range(.342,1.07),w=rng.range(.023,.097)
    const flower=rng.chance(.27)
    const color=new T.Color(rng.pick(flower?[0xff7763,0xffaf67,0xc8413e]:[0x86a444,0x7ac664,0x29815f]))
    for(let k=0;k<=2;k++){
      const start=p.length/3
      const f=k*.5,l=f**2*.49*h
      const edge=k===2?(flower?w*.37:.002):w
      for(const sign of [-1,1]){
        p.push(dx+l*c-edge*s*sign,h*f-.028,dz+l*s+edge*c*sign)
        n.push(c,.84,s)
        uv.push(sign,f)
        const pigment=color.clone().multiplyScalar(.24+f*.94)
        if(k===0)pigment.set(0x1e472d)
        tints.push(pigment.r,pigment.g,pigment.b)
      }
      if(k<2)indices.push(start,start+2,start+1,start+1,start+2,start+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  return g
}

function shadeGrass(site:Site){
  const grass:Pin[]=[]
  const rng=new Rng(5447)
  for(const {lo,hi} of reservoirs){
    for(let z=lo+7;z<hi-4;z+=rng.range(2.33,5.16)){
      if(onRamp(z,2.17))continue
      const x=nearBank(z)
      const tilt=-Math.atan((nearBank(z+2)-nearBank(z-2))*.25)
      grass.push(pin(x+1.941,elevation(z)+.33,z,-tilt,[1,rng.range(.76,1.37),1]))
    }
  }
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.vertexShader='uniform float seconds,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      float t=seconds*2.21+instanceMatrix[3].z*.417+position.z;
      transformed.x+=uv.y*uv.y*(.171+.071*storm)*sin(t);
      transformed.z+=uv.y*uv.y*.117*cos(t*1.76);
    `)
  }
  scatter(site,'Fire grass',reeds(),m,grass,{far:104})
}

export function* walks(site:Site,shade:(p:Pin[],w:number,h:number)=>void){
  shadeGrass(site)
  railings(site)
  furniture(site,shade)
  yield
  yield* flowerBeds(site)
}
