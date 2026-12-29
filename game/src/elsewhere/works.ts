import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {blocks} from './surface'
import {windward,leeward} from './reefs'
import {seaLevel} from './water'
import {pin,rod,scatter,type V} from './props'
import {reflect} from './film'
import {marine as enamel} from './marine'
import {gallery,intakes} from './keeper'
import type {Site} from './site'

export function farms(){
  const rng=new Rng(398679)
  const sites:{x:number;z:number;r:number;spin:number}[]=[]
  for(const {i,z} of blocks()){
    for(const [sector,x] of [[windward,-43],[leeward,212]] as const){
      if(!sector.includes(i))continue
      sites.push({x,z,r:rng.range(9.17,12.71),spin:rng.range(.53,.93)})
    }
  }
  return sites
}

const shell=0xf2f6eb,coral=0xee6433,marine=0x196977,seal=0x223749,
  nickel=0x87a2ae,gold=0xe89e3f,tracer=0x8affde
const full=2*Math.PI
const around=(r:number,y:number,a:number):V=>[r*Math.sin(a),y,r*Math.cos(a)]

function foundation(){
  const hull=new Builder('indexed'),deck=new Builder('indexed')
  hull.cyl(6.19,5.62,3.3,marine,[0,.46,0],undefined,16)
  hull.cyl(6.34,6.34,.69,coral,[0,.89,0],undefined,16)
  hull.cyl(6.74,6.59,.57,seal,[0,2.19,0],undefined,16)
  hull.cyl(6.43,6.61,.19,shell,[0,2.53,0],undefined,16)
  hull.cyl(4.3,4.59,2.06,marine,[0,3.69,0],undefined,16)
  hull.cyl(4.39,4.4,1.621,seal,[0,5.46,0],undefined,16)
  hull.cyl(4.87,5.07,.46,shell,[0,6.49,0],undefined,16)
  hull.cyl(1.93,4.53,.98,coral,[0,7.03,0],undefined,16)
  hull.cyl(1.28,1.95,5.36,shell,[0,9.68,0],undefined,12)
  hull.cyl(1.58,1.57,.69,seal,[0,12.24,0])
  hull.cyl(.56,.58,31.74,nickel,[0,27.84,0])
  hull.cyl(1.08,1.09,1.22,shell,[0,44.19,0])
  hull.cyl(.15,.2,3.79,seal,[0,46.3,0],undefined,6)
  deck.ball(.253,0xff6938,[0,48.23,0],1,8,2.9)
  deck.cyl(1.63,1.64,.17,tracer,[0,11.91,0],undefined,14,1.75)
  for(let k=0;k<16;k++){
    const t=(k+.5)*full/16
    const a=k*full/16
    deck.box(1.21,.86,.24,k%3?0x9bffe2:0xffc167,around(4.2,5.44,t),[0,t,0],1.19)
    rod(hull,around(6.31,2.57,a),around(6.31,3.66,a),.046,gold,5)
    rod(hull,around(6.31,3.66,a),around(6.31,3.66,a+full/16),.051,shell,5)
    if(k%4===0){
      const anchor=around(5.71,2.21,a)
      rod(hull,anchor,around(7.21,-2.4,a),.19,seal)
      hull.box(.81,1.32,1.49,nickel,around(5.14,3.31,t),[0,t,0])
      hull.cyl(.21,.28,3.22,seal,around(6.09,3.92,t),undefined,6)
      deck.ball(.27,0xffc565,around(6.09,5.52,t),1,8,2.22)
    }
  }
  return {hull,deck}
}

/** Three curved, closed airfoils on a vertical shaft. Their chords
 * follow the tangent as the radius changes between the bearings. */
function rotor(){
  const position:number[]=[],colors:number[]=[],index:number[]=[]
  const b=new Builder('indexed')
  const n=26,m=7
  function arc(t:number,j:number){
    const r=2.41+5.74*Math.sin(t*Math.PI)**.79
    const a=full*j/3+2.55*(t-.5)
    const y=t*30.41
    return {r,a,y}
  }
  // Narrow paint joins retain hard bands without splitting the
  // airfoil normals or doubling vertices along the entire blade.
  const steps=Array.from({length:n+1},(_,i)=>[3,4,5,22,23,24].includes(i)?[i-.006,i]:[i]).flat()
  for(let j=0;j<3;j++){
    for(const i of steps){
      const {r,a,y}=arc(i/n,j)
      const row=Math.floor(i)
      const paint=new T.Color(row<3||row>=24?coral:row===4||row===22?marine:shell)
      const c=Math.cos(a),s=Math.sin(a)
      const start=position.length/3
      for(let k=0;k<m;k++){
        const phi=full*k/m
        const wide=1.74*Math.cos(phi)
        const thick=r+.24*Math.sin(phi)*(1+.36*Math.cos(phi))
        position.push(s*thick+c*wide,y,c*thick-s*wide)
        colors.push(paint.r,paint.g,paint.b)
        if(i<n){
          const lo=start+k,hi=start+(k+1)%m
          index.push(lo,lo+m,hi,hi,lo+m,hi+m)
        }
      }
    }
    for(const t of [0,.27,.73,1]){
      const {r,a,y}=arc(t,j)
      rod(b,[0,y,0],around(r,y,a),t===1||t===0?.263:.118,shell,6)
    }
  }
  for(const y of [0,30.41]){
    b.cyl(1.07,1.09,.71,coral,[0,y,0])
    b.cyl(1.09,1.11,.27,nickel,[0,y+.24,0])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return {g,braces:b.geometry()}
}

export function windmills(site:Site,metal=enamel(site)){
  const locations=farms()
  const {hull,deck}=foundation()
  const pins=locations.map(({x,z,r})=>pin(x,seaLevel,z,0,r/9))
  const paint=enamel(site,true)
  paint.side=T.DoubleSide
  const {g,braces}=rotor()
  const mills=new T.InstancedMesh(g,paint,pins.length)
  const bearings=new T.InstancedMesh(braces,site.paint,pins.length)
  mills.name='Wind rotors'
  bearings.name='Rotor bracing'
  mills.castShadow=true
  scatter(site,'Turbine keepers',hull,metal,pins,{far:549,cast:true,mirror:true})
  scatter(site,'Intakes',intakes(),metal,pins,{far:103,mirror:true})
  scatter(site,'Platform beacons',deck,gallery(site),pins,{far:539,mirror:true})
  for(const moving of [mills,bearings]){
    moving.frustumCulled=false
    moving.instanceMatrix.setUsage(T.DynamicDrawUsage)
    site.root.add(reflect(moving))
  }
  const m=new T.Matrix4(),size=new T.Vector3()
  site.move.push(()=>{
    let count=0
    for(const {x,z,r,spin} of locations){
      if(Math.hypot(x-site.focus.x,z-site.focus.z)>(site.small?327:541))continue
      m.makeRotationY(site.time*spin*(site.mode===1?1.19:1)+z)
      m.scale(size.setScalar(r/9))
      m.setPosition(x,seaLevel+12.92*r/9,z)
      mills.setMatrixAt(count,m)
      bearings.setMatrixAt(count++,m)
    }
    for(const moving of [mills,bearings]){
      moving.count=count
      moving.visible=count>0
      moving.instanceMatrix.needsUpdate=true
    }
  })
}
