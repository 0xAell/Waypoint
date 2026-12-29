import * as T from 'three'
import {Builder} from '../core/builder'
import {rod,type V} from './props'

const ink=0x241b27,black=0x1f1f22,wood=0x5e301d,panel=0x722f28,lead=0x544844,
  moss=0x294242,gold=0xd39b49,white=0xf4eacf,leather=0x723927
const axle:V=[0,0,Math.PI*.5]
const bend:V=[0,Math.PI*.5,0]

export function wheel(){
  const b=new Builder('indexed')
  b.add(new T.TorusGeometry(.946,.054,6,24),black,undefined,bend)
  b.add(new T.TorusGeometry(.877,.059,5,24),wood,undefined,bend)
  b.add(new T.TorusGeometry(.87,.016,4,24),gold,[.057,0,0],bend)
  b.cyl(.167,.167,.336,ink,undefined,axle,9)
  b.cyl(.116,.116,.372,gold,undefined,axle,9)
  for(let j=0;j<8;j++){
    b.box(.072,1.751,.042,j%2?wood:leather,[0,0,0],[j*Math.PI/8,0,0])
  }
  return b
}

function person(b:Builder,x:number,y:number,z:number,coat:number,skin:number,hat:number,driver=false){
  const wool=driver?0x211e20:coat
  b.ball(.181,coat,[x,y+.219,z],[1.16,1.68,.81],9)
  b.cyl(.066,.079,.126,skin,[x,y+.539,z],undefined,7)
  b.ball(.124,skin,[x,y+.662,z+.026],[.91,1.25,1],9)
  b.ball(.039,skin,[x,y+.646,z+.131],[.57,.98,.79],7)
  b.ball(.112,ink,[x,y+.701,z-.021],[1.04,1.173,.94],8)
  b.box(.059,.007,.012,0x64332a,[x,y+.604,z+.132])
  for(const k of [-1,1])b.ball(.029,skin,[x+k*.108,y+.655,z+.014],[.66,1.29,.82],6)
  b.cyl(.189,.176,.032,hat,[x,y+.751,z+.026],[.066,0,0],12)
  b.cyl(.127,.134,driver?.21:.123,hat,[x,y+.786,z+.02],[.066,0,0],12)
  b.cyl(.139,.139,.025,driver?0x824136:gold,[x,y+.791,z+.026],undefined,12)
  b.box(.086,.242,.031,white,[x,y+.389,z+.121],[-.091,0,0])
  b.box(.034,.186,.021,driver?0x5d2d2a:hat,[x,y+.407,z+.144],[-.091,0,0])
  for(const k of [-1,1]){
    const side=x+k*.103
    b.ball(.114,wool,[side,y+.021,z+.17],[.973,.97,2.261],7)
    rod(b,[side,y+.044,z+.389],[side,y-.31,z+.43],.071,wool,6)
    b.ball(.089,black,[side,y-.376,z+.487],[.951,.785,1.44],6)
    const elbow:V=[x+k*.241,y+.222,z+.109]
    const hand:V=[x+k*(driver?.157:.09),y+(driver?.337:.144),z+.38]
    rod(b,[x+k*.183,y+.418,z],elbow,.068,coat,7)
    rod(b,elbow,hand,.061,coat,7)
    b.ball(.064,driver?0x4d332c:skin,hand,[.92,1.08,.879],7)
    b.ball(.015,black,[x+k*.046,y+.686,z+.131],1,5)
  }
}

/** Passenger hood, laminated coach springs and a higher box seat. */
export function landau(){
  const b=new Builder('indexed'),lit=new Builder('indexed')
  for(const k of [-1,1]){
    const y=k>0?.487:.621
    b.cyl(.056,.056,1.66,black,[0,y,.914*k],axle,8)
    b.box(1.197,.12,.282,wood,[0,y+.1,.914*k])
    b.box(1.31,.088,.07,wood,[0,y+.22,.914*k+.126])
    for(const x of [-.371,.371]){
      for(let j=0;j<5;j++){
        const u=j-2
        b.box(.131,.039,.228,lead,[x,y+.208+.028*u*u,.914*k+.2*u],[-.244*u,0,0])
      }
    }
  }
  b.box(1.223,.243,2.33,black,[0,.823,-.078],[-.052,0,0])
  b.box(1.151,.363,1.283,panel,[0,1.018,-.636])
  b.box(1.198,.141,1.372,leather,[0,1.22,-.679])
  b.box(1.198,.514,.13,leather,[0,1.51,-1.23],[-.18,0,0])
  b.box(1.052,.472,.683,panel,[0,1.174,.517])
  b.box(1.173,.146,.741,ink,[0,1.431,.529])
  b.box(1.142,.117,.334,wood,[0,1,.997])
  b.box(1.108,.257,.091,ink,[0,1.112,1.132],[-.24,0,0])
  for(const k of [-1,1]){
    const x=k*.608
    b.box(.099,.411,1.411,panel,[x,1.313,-.696])
    b.box(.131,.084,1.512,ink,[x,1.541,-.726])
    for(const y of [1.29,1.479])b.box(.117,.021,1.436,gold,[x,y,-.686])
    b.box(.284,.061,.569,wood,[x,.698,.024])
    for(const t of [-1,1]){
      b.box(.25,.041,.53,black,[x,1.119,t*.923])
      b.box(.217,.052,.613,ink,[x,1.246,t*.912])
      rod(b,[x,.774,t*.47],[x,.71,t*.177],.034,black,5)
    }
    for(let j=0;j<=4;j++){
      const a=j*Math.PI*.125
      if(j!==3)rod(b,[x,1.516,-.471],[x,1.51+.933*Math.sin(a),-.471-.96*Math.cos(a)],.016,gold,5)
      if(j===4)continue
      const u=a+Math.PI*.0625
      b.box(1.318,.057,.39,ink,[0,1.51+.928*Math.sin(u),-.471-.957*Math.cos(u)],[u-1.571,0,0])
    }
    b.ball(.057,gold,[x*1.098,1.516,-.471],1,6)
    const post=x*1.06
    b.cyl(.028,.031,.461,black,[post,1.473,.872],undefined,6)
    b.cyl(.085,.044,.084,gold,[post,1.633,.872],undefined,6)
    lit.cyl(.092,.069,.153,0xffbd6f,[post,1.743,.872],undefined,6,1.92)
    b.cyl(.021,.103,.111,ink,[post,1.844,.872],undefined,6)
  }
  b.box(1.34,.062,.24,black,[0,2.446,-.365])
  b.box(1.18,.23,.201,black,[0,.942,-1.311])
  for(const y of [.911,1.061])b.box(1.068,.02,.023,gold,[0,y,-1.42])
  person(b,0,1.49,.534,moss,0xb87856,ink,true)
  person(b,-.241,1.311,-.837,0x485463,0xcd8a66,0x4c302d)
  person(b,.23,1.311,-.813,0x914333,0x855034,0xe2b978)
  return {b,lit}
}
