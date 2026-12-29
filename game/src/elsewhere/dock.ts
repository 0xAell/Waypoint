import * as T from 'three'
import {Builder} from '../core/builder'
import {smooth} from '../core/math'
import {attendants} from './attendants'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {panels,plaque,type as letter} from './lettering'
import {publish,transitBatch} from './lifts'
import {pin,rod,scatter,type Pin} from './props'
import {passage,type AirLine} from './skyports'
import type {Site} from './site'

const ink=0x103953,slate=0x3c5267,sea=0x228482,gold=0xffad47
const cyan=0x89f5ff,peach=0xffdd9b
const circle=Math.PI*2

function platform(){
  const b=new Builder('indexed'),l=new Builder('indexed'),signals=new Builder('indexed')
  b.cyl(4.28,2.29,.782,slate,[0,-1.087,0],undefined,24)
  b.cyl(5.136,4.312,.474,porcelain,[0,-.731,0],undefined,32)
  b.cyl(5.53,5.21,.28,charcoal,[0,-.373,0],undefined,36)
  b.cyl(5.568,5.523,.149,silver,[0,-.167,0],undefined,36)
  b.cyl(5.5,5.5,.122,slate,[0,-.061,0],undefined,38)
  b.cyl(2.107,2.107,.049,0x526875,[0,-.019,0],undefined,32)
  for(const [r,w,dye] of [[2.117,.061,porcelain],[3.69,.127,brass],[4.106,.056,porcelain],[5.191,.124,sea]]){
    b.lathe([[r,.008],[r-w,.008]],dye,undefined,undefined,36)
  }
  for(let i=0;i<24;i++){
    const a=i*circle/24
    const sx=Math.sin(a),sz=Math.cos(a)
    const yaw:[number,number,number]=[0,a,0]
    b.box(.034,.016,1.137,ink,[sx*4.782,-.002,sz*4.782],yaw)
    b.box(.649,.027,.176,floor,[sx*4.647,.005,sz*4.647],yaw)
    signals.box(.471,.042,.127,0xffffff,[sx*4.647,.024,sz*4.647],yaw)
    b.box(.619,.183,.269,porcelain,[sx*5.393,-.153,sz*5.393],yaw)
    signals.box(.446,.071,.168,0xffffff,[sx*5.517,-.143,sz*5.517],yaw)
    for(const sign of [-1,1]){
      const beta=a+.071*sign
      b.box(.107,.013,.264,gold,[Math.sin(beta)*4.304,.007,Math.cos(beta)*4.304],[0,beta+.361,0])
    }
    if(i%3===0){
      rod(b,[sx*1.94,-1.333,sz*1.94],[sx*4.174,-.448,sz*4.174],.106,silver,6)
      l.box(.448,.053,.115,cyan,[sx*5.406,-.31,sz*5.406],yaw,1.73)
    }
  }
  for(const s of [-1,1]){
    b.box(.197,.011,3.641,porcelain,[s*.977,.011,0])
    b.box(.369,.024,3.497,charcoal,[s*.637,.003,0])
    for(const z of [-1.64,1.64]){
      b.box(.538,.012,.117,porcelain,[s*.812,.011,z])
      b.box(.192,.021,.201,gold,[s*2.13,.009,z])
    }
    b.box(.171,.015,.881,brass,[s*.269,.012,-2.854],[0,s*.729,0])
  }
  b.box(.271,.016,1.013,sea,[0,.014,.031])
  // Passenger bridge and sheltered equipment bay, behind the fans.
  b.box(9.896,.494,3.81,porcelain,[-.482,-.261,5.35])
  b.box(9.89,.203,3.428,ink,[-.479,-.574,5.282])
  b.box(9.865,.054,3.67,slate,[-.462,-.027,5.33])
  b.box(9.716,.019,.199,brass,[-.452,.01,4.788])
  b.box(9.792,.019,.089,porcelain,[-.462,.008,6.787])
  for(const z of [4.32,7.107]){
    b.box(.191,3.443,.182,silver,[4.228,1.702,z])
    b.box(.234,.373,.262,charcoal,[4.231,.181,z])
    l.box(.058,1.776,.108,cyan,[4.342,1.463,z],undefined,1.2)
    b.box(.164,2.853,.177,brass,[-1.667,1.381,z])
  }
  b.box(.169,1.027,3.22,ink,[4.224,2.953,5.713])
  b.box(.22,.069,3.36,brass,[4.232,2.471,5.716])
  b.box(1.571,.184,3.665,porcelain,[3.914,3.559,5.712])
  b.box(1.613,.065,3.695,sea,[3.919,3.68,5.711])
  l.box(.718,.072,2.819,peach,[3.972,3.44,5.711],undefined,1.51)
  b.box(3.556,2.703,3.264,ink,[-3.559,1.288,5.336])
  b.box(3.943,.237,3.691,porcelain,[-3.477,2.709,5.383])
  b.box(3.92,.122,3.685,sea,[-3.477,2.881,5.383])
  for(let j=0;j<9;j++)b.box(.329,.047,3.177,slate,[-5.021+.383*j,2.946,5.412])
  for(const x of [-4.679,-3.46,-2.241]){
    b.box(1.111,1.441,.102,slate,[x,1.43,3.687])
    b.box(1.053,1.352,.094,0x34737f,[x,1.43,3.661])
    l.box(1.024,.048,.104,peach,[x,2.017,3.599],undefined,.93)
  }
  b.box(.183,2.342,2.63,silver,[-1.707,1.196,5.617])
  b.box(.191,2.253,1.864,sea,[-1.673,1.117,5.662])
  b.box(.221,1.171,1.612,ink,[-1.656,1.346,5.66])
  b.box(.284,2.201,.091,silver,[-1.669,1.129,5.663])
  signals.box(.344,.162,1.177,0xffffff,[-1.691,2.348,5.669],undefined,1.382)
  b.box(5.899,.097,.103,brass,[1.272,1.042,7.107])
  for(let i=0;i<5;i++)b.box(.072,1.043,.091,charcoal,[-.733+i*1.069,.517,7.107])
  return {b,l,signals}
}

function walkway(){
  const b=new Builder('indexed')
  b.box(1.009,.181,2.879,porcelain,[.5,-.093,0])
  b.box(1.014,.234,2.733,slate,[.5,-.271,0])
  b.box(1.012,.036,2.718,0x63838a,[.5,-.014,0])
  for(const k of [-1,1]){
    b.box(1.009,.112,.081,sea,[.5,.058,1.367*k])
    b.box(1.013,.081,.087,brass,[.5,1.074,1.367*k])
    b.box(1,.048,.037,silver,[.5,.526,1.368*k])
    b.box(1.015,.016,.124,brass,[.5,.012,1.095*k])
  }
  for(let i=0;i<10;i++){
    const x=(i+.5)*.1
    b.box(.004,.015,2.027,slate,[x,.007,0])
    for(const sign of [-1,1])b.box(.009,1.073,.107,porcelain,[x,.539,sign*1.371])
  }
  return b
}

function guidance(site:Site,signals:Builder,services:AirLine[]){
  const lamps=transitBatch(site,'Arrival beacons',signals,site.lit,services.length)
  const at=new T.Matrix4()
  const color=new T.Color()
  const cold=new T.Color(0x81deec).multiplyScalar(.267)
  const call=new T.Color(0xffaf47).multiplyScalar(2.11)
  const safe=new T.Color(0x53ffcf).multiplyScalar(1.77)
  lamps.setColorAt(0,cold)
  lamps.instanceColor!.setUsage(T.DynamicDrawUsage)
  site.move.push(()=>{
    const far=site.small?159:286
    let n=0
    for(const line of services){
      const {x,y,z}=line.port!
      if((site.focus.x-x)**2+(site.focus.z-z)**2>far*far)continue
      const gap=line.period/line.count
      const s=site.time+line.offset
      const age=s-Math.floor(s/gap)*gap
      const ready=smooth(.26,1.13,age)*smooth(6.01,5.02,age)
      const arriving=Math.max(smooth(11.37,7.76,age),smooth(gap-8,gap-4,age))
      color.copy(cold).lerp(call,arriving).lerp(safe,ready)
      lamps.setColorAt(n,color)
      lamps.setMatrixAt(n++,at.setPosition(x,y,z))
    }
    publish(lamps,n)
    lamps.instanceColor!.needsUpdate=true
  })
}

/** Short pile-supported berths in seven of the long level reservoirs.
 * The gangway is fitted between the apron and the actual bank height. */
export function airTerminals(site:Site,flights:AirLine[]){
  const services=flights.filter(q=>q.port)
  const berths:Pin[]=[],posts:Pin[]=[],links:Pin[]=[],plates:Pin[]=[]
  for(const [i,line] of services.entries()){
    const dock=line.port!
    const {x,y,z,level}=dock
    const walk=passage(dock)
    berths.push(pin(x,y,z))
    const link=pin(walk.from,y,walk.z)
    link.matrix.makeRotationZ(walk.pitch)
    link.matrix.scale(new T.Vector3(walk.length,1,1))
    link.matrix.setPosition(walk.from,y,walk.z)
    links.push(link)
    for(const [u,v] of [[0,0],[-3.266,5.527],[3.411,5.527],[-3.37,-1.572],[3.37,-1.572]]){
      posts.push(pin(x+u,level-.229,z+v,0,[1,y-level,1]))
    }
    plates.push(pin(x+4.341,y+2.964,z+5.71,Math.PI*.5,[3.11,.913,1],plaque(i,1.05)))
  }
  const support=new Builder('indexed')
  support.cyl(.287,.347,1,slate,[0,.5,0],undefined,9)
  support.cyl(.368,.411,.17,brass,[0,.183,0],undefined,9)
  support.cyl(.527,.376,.21,porcelain,[0,.807,0],undefined,10)
  const {b,l,signals}=platform()
  scatter(site,'River landings',b,site.paint,berths,{far:224,cast:true,mirror:true})
  scatter(site,'Landing rings',l,site.lit,berths,{far:277,mirror:true})
  scatter(site,'Skyport passages',walkway(),site.paint,links,{far:172,cast:true,mirror:true})
  scatter(site,'Landing piles',support,site.paint,posts,{far:187,mirror:true})
  panels(site,'Flight boards',plates,320,96,4,services.length,(g,i)=>{
    const {path,port}=services[i]
    g.fillStyle='#183549';g.fillRect(0,0,320,96)
    g.fillStyle='#ffc34b';g.fillRect(8,7,72,81)
    letter(g,''+path.block,44,48,49,63,'#1b2e3a','Arial')
    letter(g,'AIR   /   CROSSTOWN',198,25,18,213,'#89f8f2','Arial',700)
    letter(g,port!.name,197,64,38,205,'#fff3de','Arial')
  },157)
  guidance(site,signals,services)
  attendants(site,services)
}
