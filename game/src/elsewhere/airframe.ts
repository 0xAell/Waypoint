import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {rod,type V} from './props'

const glass=0x26537a,edge=0x193048,slate=0x354960,sea=0x168ca2
const gold=0xff9b27,aqua=0x7df7ff
const turn=Math.PI*2
export const pods:V[]=[[-2.169,.029,-1.639],[2.169,.029,-1.639],[-2.169,.029,1.611],[2.169,.029,1.611]]

// The shell is lofted through five rounded sections at either end.
// Cabin window mullions have the same seats at each pressure bulkhead.
function fairing(body:Builder,livery:Builder,sign:number){
  const profile=sign>0?[
    [1.931,1.181,1.074,.125],[2.213,1.157,1.012,.077],[2.707,1.022,.853,-.036],
    [3.042,.826,.616,-.127],[3.281,.548,.384,-.194],[3.397,.007,.017,-.216],
  ]:[
    [1.931,1.181,1.074,.125],[2.368,1.143,.956,.134],[2.716,.983,.787,.123],
    [3.022,.786,.646,.101],[3.181,.54,.457,.069],[3.267,.007,.017,.062],
  ]
  const power=(v:number)=>Math.sign(v)*Math.abs(v)**.647
  const n=20
  function at(j:number,i:number):V{
    const a=j*turn/n
    const [z,w,h,y]=profile[i]
    return [w*power(Math.sin(a)),y+h*power(Math.cos(a)),z*sign]
  }
  function paint(i:number,j:number){
    const near=Math.min(j,n-1-j)
    if(near<=4&&i<=2){
      if(near>0&&i<3)return glass
      if(sign>0&&near===0&&i>0)return glass
      if(near===4)return edge
    }
    if(i===3&&near<=6)return edge
    if(i===4)return charcoal
    if(near===5&&i<3)return gold
    if(near>=8)return floor
    if(near===7)return silver
    return porcelain
  }
  for(let k=0;k<profile.length-1;k++){
    const bands=new Map<number,{points:number[],normals:number[],index:number[]}>()
    for(let j=0;j<n;j++){
      const pigment=paint(k,j)
      if(!bands.has(pigment))bands.set(pigment,{points:[],normals:[],index:[]})
      const {points,normals,index}=bands.get(pigment)!
      const offset=points.length/3
      for(const i of [k,k+1])for(const u of [j,j+1]){
        points.push(...at(u,i))
        const side=new T.Vector3(...at(u+.27,i)).sub(new T.Vector3(...at(u-.27,i)))
        const advance=new T.Vector3(...at(u,Math.min(i+1,profile.length-1)))
          .sub(new T.Vector3(...at(u,Math.max(i-1,0))))
        normals.push(...advance.cross(side).normalize().multiplyScalar(sign).toArray())
      }
      if(sign>0)index.push(offset,offset+2,offset+1,offset+1,offset+2,offset+3)
      else index.push(offset,offset+1,offset+2,offset+1,offset+3,offset+2)
    }
    for(const [pigment,{points,normals,index}] of bands){
      const g=new T.BufferGeometry()
      g.setIndex(index)
      g.setAttribute('position',new T.Float32BufferAttribute(points,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      if(pigment===gold)livery.add(g,0xffffff)
      else body.add(g,pigment)
    }
  }
  for(const j of [3,n-3])for(let k=0;k<2;k++)rod(body,at(j,k),at(j,k+1),.029,edge,5)
}

function engine(body:Builder,lights:Builder,livery:Builder){
  for(const [x,y,z] of pods){
    const sign=Math.sign(x)
    // Horizontal circular ducts, with an exposed hub and stator vanes.
    body.lathe([[.643,-.194],[.806,-.159],[.849,.071],[.799,.139],[.69,.167],[.63,.098],
      [.627,-.18],[.643,-.194]],porcelain,[x,y,z],undefined,16)
    body.cyl(.159,.166,.302,charcoal,[x,y,z],undefined,8)
    livery.cyl(.088,.102,.306,0xffffff,[x,y,z],undefined,8)
    for(const d of [-1,1]){
      rod(body,[sign*.804,-.344,z+d*.641],[x-sign*.691,y-.031,z+d*.271],.094,silver,5)
      rod(body,[sign*.92,-.173,z+d*.617],[x-sign*.802,y+.048,z+d*.227],.063,brass,5)
    }
    for(let i=0;i<3;i++){
      const a=i*turn/3
      body.box(.059,.052,.58,edge,[x+.371*Math.sin(a),y-.093,z+.371*Math.cos(a)],[0,a,0])
    }
    lights.ball(.074,sign>0?0xff552d:0x6effbd,[x+sign*.836,-.018,z],1,6,3.79)
    lights.lathe([[.786,-.178],[.833,-.107],[.834,-.081]],new T.Color(aqua).multiplyScalar(1.28),[x,y,z],undefined,16)
  }
}

function passenger(cabin:Builder,x:number,z:number,style:number){
  const coat=[0x356076,0x7a3a2b,0x25443d,0x643044][style]
  const face=[0xe9b783,0x925432,0xc98a57,0xedac7c][style]
  const curls=[0x231b15,0x241d1d,0x453431,0x854033][style]
  cabin.box(.513,.813,.196,0x274b61,[x,.14,z-.209],[-.084,0,0])
  cabin.box(.517,.172,.564,0x264359,[x,-.212,z+.048])
  cabin.box(.079,.416,.288,silver,[x,-.48,z-.019])
  cabin.box(.379,.546,.277,coat,[x,.091,z-.028])
  cabin.cyl(.069,.089,.142,face,[x,.384,z],undefined,6)
  cabin.ball(.117,face,[x,.526,z],[.928,1.261,1.12],8)
  cabin.ball(.12,curls,[x,.579,z-.044],[1.04,1.021,1.16],7)
  cabin.ball(.026,face,[x,.501,z+.124],[.71,.77,.89],5)
  for(const sign of [-1,1]){
    cabin.ball(.063,0x284354,[x+.111*sign,.507,z-.006],[.631,1.17,1],6)
    cabin.ball(.044,brass,[x+.137*sign,.506,z],[.5,1.052,1],6)
    const wrist=z>.5?.409:.216
    rod(cabin,[x+sign*.212,.317,z],[x+sign*.196,.113,z+wrist],.061,coat,6)
    cabin.ball(.058,face,[x+sign*.196,.113,z+wrist],1,5)
    cabin.box(.154,.141,.369,charcoal,[x+sign*.09,-.041,z+.243])
    cabin.box(.125,.435,.144,charcoal,[x+sign*.09,-.299,z+.347])
  }
}

/** Identical mechanical interfaces for all liveries. Local -X faces
 * the waiting area when the vehicle is on a berth. */
export function airframe(){
  const body=new Builder('indexed'),lights=new Builder('indexed'),livery=new Builder('indexed')
  const canopy=new Builder('indexed'),inside=new Builder('indexed')
  body.box(2.072,.251,3.879,floor,[0,-.801,0])
  body.box(1.703,.143,4.041,charcoal,[0,-.936,0])
  body.box(1.618,.058,2.343,silver,[0,-1.031,-.18])
  for(let j=-3;j<=3;j++)body.box(.891,.047,.083,edge,[0,-1.064,-.358+j*.218])
  body.box(2.243,.072,3.861,silver,[0,-.669,0])
  body.box(2.182,.23,3.897,porcelain,[0,.921,0])
  body.box(1.833,.126,3.982,porcelain,[0,1.071,0])
  body.box(1.369,.093,3.906,silver,[0,1.137,0])
  body.box(.817,.152,3.676,charcoal,[0,1.197,0])
  body.box(.791,.142,1.091,edge,[0,1.314,.017])
  livery.box(.734,.247,1.121,0xffffff,[0,1.421,.017])
  for(let j=-1;j<=1;j++){
    lights.box(.754,.103,.062,0xffdec1,[0,1.428,.017+j*.221],undefined,1.17)
  }
  for(const sign of [-1,1]){
    fairing(body,livery,sign)
    body.box(2.177,1.677,.127,edge,[0,.074,sign*1.912])
    const gap=sign===-1?.719:0
    const depth=1.939-gap
    const mid=(1.937+gap)*.5
    const side=sign*1.087
    if(sign>0)body.box(.087,1.423,.076,edge,[side,.073,0])
    for(const end of [-1,1]){
      body.box(.171,.553,depth,porcelain,[side,-.437,mid*end])
      body.box(.216,.079,depth,charcoal,[side,-.186,mid*end])
      livery.box(.18,.202,depth,0xffffff,[side,-.342,mid*end])
      body.box(.166,.133,depth,silver,[side,.806,mid*end])
      body.box(.126,1.021,.121,charcoal,[side,.309,1.847*end])
      canopy.box(.038,.974,depth-.077,0x7092a3,[sign*1.128,.311,mid*end])
      body.box(.099,1.443,.084,edge,[sign*1.104,.09,.749*end])
      body.box(.186,.247,.961,charcoal,[sign*.849,-.882,1.136*end])
      lights.box(.129,.046,.749,aqua,[sign*.932,-.907,1.128*end],undefined,1.867)
    }
    body.box(.086,.144,3.707,edge,[sign*1.014,.878,0])
    lights.box(.074,.049,3.628,0xffd4a2,[sign*.758,.792,0],undefined,1.158)
    lights.ball(.142,0xedffff,[sign*.516,-.161,3.268],[1.48,.683,.55],8,4.01)
    lights.box(.412,.123,.237,0xff4322,[sign*.461,-.051,-3.099],undefined,3.337)
    body.box(.107,.891,1.204,sea,[sign*.583,.761,-2.457],[-.58,0,-sign*.209])
    livery.box(.156,.131,.982,0xffffff,[sign*.681,1.083,-2.66],[-.58,0,-sign*.209])
  }
  engine(body,lights,livery)
  body.box(1.921,.332,.339,edge,[0,.014,1.767])
  body.box(1.687,.453,.13,slate,[0,.063,1.651])
  lights.box(1.011,.109,.157,aqua,[0,.113,1.622],undefined,1.01)
  passenger(inside,-.509,1.054,0)
  passenger(inside,.509,.996,1)
  passenger(inside,.617,-1.364,2)
  passenger(inside,-.524,-1.353,3)
  return {body,lights,livery,canopy,inside}
}

export function systems(){
  const leaf=new Builder('indexed'),skid=new Builder('indexed'),fan=new Builder('indexed')
  leaf.box(.072,1.49,.719,porcelain,[0,.143,0])
  leaf.box(.077,.883,.617,glass,[0,.341,0])
  leaf.box(.089,.194,.719,sea,[0,-.349,0])
  leaf.box(.093,.047,.715,brass,[0,-.191,0])
  for(const s of [-1,1]){
    leaf.box(.081,1.496,.027,charcoal,[0,.143,.348*s])
    const x=.637*s
    skid.box(.216,.133,3.41,charcoal,[x,.078,0])
    skid.box(.178,.051,3.49,silver,[x,.026,0])
    for(const v of [-1,1]){
      const z=v*1.03
      rod(skid,[x,.131,z],[x+s*.18,.497,z+.331*v],.068,brass,6)
      skid.box(.191,.081,.51,edge,[x,.134,z])
    }
    skid.box(.113,.072,.349,charcoal,[x,.132,1.773],[0,0,0])
  }
  for(let i=0;i<5;i++){
    const a=i*turn/5
    fan.box(.143,.038,.537,charcoal,[.357*Math.sin(a),.041,.357*Math.cos(a)],[.052,a,0])
    fan.box(.126,.043,.053,silver,[.563*Math.sin(a),.043,.563*Math.cos(a)],[.052,a,0])
  }
  return {leaf,skid,fan}
}
