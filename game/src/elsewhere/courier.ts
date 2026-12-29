import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {doorOffsets} from './interchange'
import {rod,type V} from './props'

const blue=0x178996,glass=0x1d425f,edge=0x162c3e,aqua=0x83f3ff
const lamp=0xffdec4

// Each half of the door slides on two tracks. A train and a station
// use the same opening profile. Neither neighbor's pocket is needed.
export const pair=(open:number)=>[.189+.743*open,.567+.378*open]
export const coachFace=(body:number,yaw:number)=>(body<0?-1:1)*(Math.cos(yaw)<0?-1:1)

export function panes(lead:boolean){
  const [a,b]=doorOffsets(lead)
  const count=lead?2:3
  const pitch=(b-a-1.66)/count
  return Array.from({length:count},(_,i)=>({z:a+.83+(i+.5)*pitch,w:pitch-.123}))
}

// A continuous nose from a sequence of half ellipses. Adjacent pieces
// have identical boundaries. No coincident glass or embedded spheres.
function nose(body:Builder,lights:Builder,ends:Builder){
  const z=2.903
  const rings:[number,number,number,number][]=[
    [-.966,.001,.001,porcelain],[-.966,1.221,1.145,porcelain],
    [-1.036,1.388,1.418,porcelain],[-1.164,1.485,1.586,porcelain],
    [-1.238,1.519,1.654,edge],[-1.331,1.537,1.724,0x335975],
    [-1.473,1.548,1.845,0x26435d],[-2.241,1.548,2.069,glass],
    [-2.427,1.55,2.103,edge],[-2.508,1.55,2.111,porcelain],
    [-2.649,1.55,2.103,edge],[-2.911,1.549,2.047,porcelain],
    [-3.137,1.54,1.933,blue],[-3.258,1.517,1.852,porcelain],
    [-3.448,1.469,1.656,porcelain],[-3.528,1.389,1.489,silver],
    [-3.616,1.123,1.077,charcoal],[-3.633,1.078,.915,charcoal],
    [-3.633,.001,.001,charcoal],
  ]
  function seat(k:number,a:number,stand=0):V{
    const [y,r,l]=rings[k]
    return [(r+stand)*Math.cos(a),y,z+(l+stand)*Math.sin(a)]
  }
  const n=20
  for(let i=0;i<rings.length-1;i++){
    const v:number[]=[],normal:number[]=[],faces:number[]=[]
    for(let j=0;j<=n;j++){
      const a=j/n*Math.PI
      for(const k of [i,i+1]){
        const [,r,d]=rings[k]
        v.push(...seat(k,a))
        const side=new T.Vector3(-r*Math.sin(a),0,d*Math.cos(a))
        const up=new T.Vector3(...seat(Math.min(k+1,rings.length-1),a))
          .sub(new T.Vector3(...seat(Math.max(k-1,0),a)))
        normal.push(...side.cross(up).normalize().toArray())
      }
      const m=j*2
      if(j<n)faces.push(m,m+2,m+1,m+1,m+2,m+3)
    }
    const g=new T.BufferGeometry()
    g.setIndex(faces)
    g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    body.add(g,rings[i][3])
  }
  for(const a of [.12,1.002,Math.PI*.5,Math.PI-1.002,Math.PI-.12]){
    for(let i=4;i<9;i++)rod(body,seat(i,a,.009),seat(i+1,a,.009),.038,edge,5)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
      const a=Math.PI*.5+sign*(.324+.091*i)
      const p=seat(11,a,.044)
      const y=i>2?-2.741:-2.778
      ends.box(.134,i===4?.058:.119,.1,0xffffff,[p[0],y,p[2]],[.122,(Math.PI*.5-a)*1.167,0])
    }
    const a=Math.PI*.5+sign*1.076
    lights.box(.189,.071,.43,0xffb14d,seat(12,a,.025),[.063,-sign*.355,0],1.57)
  }
  body.box(.812,.239,.094,charcoal,[0,-2.743,z+2.076])
  lights.box(.408,.037,.057,0xffc885,[0,-2.728,z+2.127],undefined,1.36)
  for(let i=0;i<3;i++){
    const w=.347-i*.056
    body.box(w,.023,.074,silver,[0,-2.981-.053*i,z+1.994-i*.027])
  }
}

function hangers(body:Builder){
  for(const sign of [-1,1]){
    const z=sign*2.97
    body.box(.41,1.181,.61,charcoal,[0,-.618,z])
    body.box(1.082,.39,1.11,silver,[0,-.136,z])
    for(const side of [-1,1]){
      rod(body,[side*.117,-.216,z],[side*.83,-1.068,z],.096,charcoal,5)
      body.box(.244,.329,.943,glass,[side*.57,-.228,z])
    }
  }
}

/** Open vestibules and solid sills register with the platform floor.
 * The taller bridge seats above the roof double as running gear. */
export function cabinet(lead:boolean){
  const body=new Builder('indexed'),lights=new Builder('indexed'),ends=new Builder('indexed')
  const a=-4.55,b=lead?2.903:4.55
  const depth=b-a,center=(b+a)*.5
  const [tail,head]=doorOffsets(lead)
  const saloon=head-tail-1.524
  const mid=(head+tail)*.5
  body.box(2.631,.124,depth,porcelain,[0,-1.027,center])
  body.box(3.071,.231,depth,porcelain,[0,-1.196,center])
  body.box(3.098,.143,depth,charcoal,[0,-1.313,center])
  body.box(3.103,.133,depth,porcelain,[0,-3.5395,center])
  body.box(2.751,.114,depth,silver,[0,-3.64,center])
  body.box(1.881,.203,depth-.151,charcoal,[0,-3.747,center])
  body.box(1.594,.14,2.934,floor,[0,-3.866,.78])
  body.box(1.596,.093,1.952,blue,[0,-3.851,-2.37])
  body.box(1.321,2.201,saloon,edge,[0,-2.36,mid])
  for(let i=0;i<6;i++)body.box(1.129,.048,.09,silver,[0,-3.943,-.34+i*.401])
  for(const z of doorOffsets(lead)){
    body.box(.943,2.108,1.649,silver,[0,-2.418,z])
    for(const side of [-1,1]){
      body.box(.184,1.762,1.413,0x809d9e,[side*.427,-2.362,z])
      body.box(.181,.418,1.286,blue,[side*.459,-3.185,z])
      body.box(.118,.811,.433,edge,[side*.514,-2.012,z-.289])
      lights.box(.069,.726,.355,0x8ae9ef,[side*.564,-2.016,z-.293],undefined,.799)
      for(let i=0;i<5;i++)body.box(.074,.026,.263,charcoal,[side*.566,-1.841-.089*i,z-.288])
      lights.box(.848,.046,1.304,lamp,[side*1.028,-1.401,z],undefined,1.48)
      body.box(.927,.043,1.469,brass,[side*1.091,-3.489,z])
      for(const k of [-1,1]){
        body.box(1.042,2.134,.142,porcelain,[side*.989,-2.418,z+k*.827])
        body.cyl(.034,.034,2.071,brass,[side*.918,-2.406,z+k*.706],undefined,6)
        body.box(.281,2.195,.081,edge,[side*1.41,-2.381,z+k*.796])
      }
    }
  }
  for(const sign of [-1,1]){
    body.box(.283,2.109,saloon,glass,[sign*1.411,-2.419,mid])
    body.box(.247,.578,saloon,porcelain,[sign*1.44,-3.189,mid])
    body.box(.216,.106,saloon,blue,[sign*1.462,-3.188,mid])
    lights.box(.086,.054,saloon,aqua,[sign*1.532,-3.286,mid],undefined,1.63)
    lights.box(.095,.057,depth-.15,aqua,[sign*1.217,-3.692,center],undefined,1.69)
    for(const {z,w} of panes(lead)){
      body.box(.091,.089,w+.109,edge,[sign*1.52,-1.499,z])
      body.box(.097,.081,w+.109,brass,[sign*1.528,-2.819,z])
      body.box(.119,.072,w+.043,edge,[sign*1.519,-1.859,z])
    }
  }
  body.box(3.104,2.22,.099,edge,[0,-2.386,a+.041])
  body.box(3.103,2.22,.084,edge,[0,-2.386,b-.036])
  hangers(body)
  if(lead)nose(body,lights,ends)
  else for(const sign of [-1,1]){
    const z=sign*4.966
    body.box(2.36,2.371,.976,floor,[0,-2.213,z])
    for(let i=-2;i<=2;i++)body.box(2.52,2.43,.049,charcoal,[0,-2.213,z+.149*i])
  }
  return {body,lights,ends}
}
