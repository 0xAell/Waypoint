import * as T from 'three'
import {Builder} from '../core/builder'
import type {Entry} from './addresses'
import {arch,fan,roundel} from './moulding'
import {panelPair} from './salons'
import {ledger} from './paperGoods'
import {brass,consoleCase,cream,gold,linen,paper,PI,rod,sides,trim,type Kit,type V3} from './joinery'

const ivory='#f4dfb2',metal='#d6ab63',bronze='#8a5427',warm='#ffdda1'
const onyx='#192426',jade='#204d44'

function chevron(b:Builder,x:number,y:number,z:number,w:number){
  const q=w*.5
  for(const side of sides){
    rod(b,[x,y-.113,z],[x+q*side,y+.083,z],.015,metal,true)
    rod(b,[x,y-.042,z],[x+q*side,y+.154,z],.007,brass,true)
  }
}

function burst(b:Builder,g:Builder,x:number,y:number,z:number,r:number){
  b.cyl(r,r,.041,onyx,[x,y,z],[PI*.5,0,0],18)
  b.cyl(.893*r,.893*r,.036,jade,[x,y,z+.027],[PI*.5,0,0],18)
  arch(b,x,y,z+.03,r*.856,.043,.046,brass,0,PI*1.998)
  for(let j=0;j<24;j++){
    const a=j*PI/12,s=Math.sin(a),c=Math.cos(a),l=r*(j%2?.81:.722)
    rod(b,[x,y,z+.061],[x+s*l,y+c*l,z+.061],j%2?.011:.017,j%2?gold:metal,true)
  }
  b.cyl(r*.321,r*.263,.069,metal,[x,y,z+.093],[PI*.5,0,0],12)
  g.ball(r*.241,warm,[x,y,z+.116],[1,1,.412],10,1.469)
}

/** Bronze and dark lacquer in a low lobby. The steps, lit cornice and
 * transverse gold bands lead the eye down the room to a pair of sconces. */
export function carlyle(e:Entry,b:Builder,g:Builder){
  const {width:w,height:h,depth:d}=e
  const inset=.145,pitch=(d-.61)*.25
  const wall=new Builder('indexed'),windows=new Builder('indexed')
  for(let j=-2;j<=2;j++){
    const x=j*pitch
    wall.box(.336,h-.144,.096,onyx,[x,h*.5,.166])
    wall.box(.259,h-.27,.087,jade,[x,h*.5,.181])
    for(const s of sides){
      wall.box(.014,h-.169,.024,metal,[x+s*.147,h*.5,.212])
      wall.box(.012,h-.23,.018,brass,[x+s*.107,h*.5,.222])
    }
    for(const y of [.132,.97,2.31]){
      wall.box(.355,.048,.061,bronze,[x,y,.199])
      wall.box(.376,.016,.072,gold,[x,y+.018,.213])
    }
    for(const y of [.413,.642,1.23,2.033])chevron(wall,x,y,.236,.18)
    wall.box(.178,.442,.057,metal,[x,1.611,.222])
    for(const s of [-1,0,1]){
      windows.box(.034,s?.261:.407,.044,warm,[x+s*.048,1.611,.251],undefined,1.154)
    }
  }
  wall.box(d-.127,.066,.21,onyx,[0,h-.174,.177])
  wall.box(d-.147,.014,.24,metal,[0,h-.196,.178])
  panelPair(e,wall,b)
  panelPair(e,windows,g)
  for(const s of sides){
    // The cove is shaded on its outer steps and bright along the inner lip.
    for(let i=0;i<5;i++){
      const x=s*(w*.5-inset-.217*(i+.5)),drop=.215-i*.04
      b.box(.218,drop,d-.077,i===1?jade:i===3?onyx:ivory,[x,h-drop*.5,-d*.5])
      b.box(.021,.018,d-.089,i===3?ivory:metal,[x-s*.096,h-drop,-d*.5])
      if(i===2)g.box(.086,.017,d-.153,warm,[x-s*.041,h-drop,-d*.5],undefined,1.169)
    }
    const x=s*2.326
    b.box(1.222,h-.114,.139,onyx,[x,h*.5,.163-d])
    b.box(1.063,2.243,.059,jade,[x,1.273,.238-d])
    trim(b,1.119,2.354,x,1.261,.264-d,metal,.023)
    trim(b,.981,2.211,x,1.261,.269-d,brass,.012)
    for(const y of [.472,.711,.95])chevron(b,x,y,.295-d,.693)
    burst(b,g,x,1.758,.302-d,.41)
  }
  for(const k of [-1,0,1]){
    const x=k*.812,span=k?.632:.944
    b.box(span,.069,d-.166,onyx,[x,h-.036,-d*.5])
    b.box(span-.084,.092,d-.247,jade,[x,h-.047,-d*.5])
    b.box(span-.137,.104,d-.37,ivory,[x,h-.053,-d*.5])
    for(const s of sides)b.box(.012,.061,d-.49,metal,[x+s*(span-.26)*.5,h-.086,-d*.5])
  }
  for(let j=0;j<=4;j++){
    const z=-.289-j*pitch
    b.box(w-2.375,.113,.158,onyx,[0,h-.062,z])
    for(const s of sides)b.box(w-2.374,.021,.017,metal,[0,h-.122,z+s*.058])
    for(let k=-2;k<=2;k++){
      b.box(.127,.019,.127,brass,[k*.672,h-.129,z],[0,PI*.25,0])
      b.box(.083,.017,.083,ivory,[k*.672,h-.141,z],[0,PI*.25,0])
    }
  }
}

function pilaster(b:Builder,x:number){
  b.box(.317,3.394,.157,cream,[x,1.752,.186])
  for(let j=-2;j<=2;j++){
    b.cyl(.019,.021,2.456,j%2?ivory:paper,[x+.06*j,1.767,.26],undefined,7)
  }
  for(const y of [.207,3.29]){
    b.box(.469,.277,.191,linen,[x,y,.201])
    b.box(.491,.096,.203,cream,[x,y,.211])
    b.box(.508,.022,.217,metal,[x,y-.041,.214])
    b.box(.396,.042,.182,metal,[x,y+.202*(y<1?1:-1),.2])
  }
  for(const s of sides)roundel(b,x+.14*s,3.18,.291,.075,brass,ivory)
}

// Suspended polished drops and cut glass beads, strung between the
// pin at the stem and an arm of the lower hoop.
function strand(b:Builder,g:Builder,a:V3,q:V3,sag:number,segments:number){
  let last=a
  for(let j=1;j<=segments;j++){
    const t=j/segments
    const v:V3=[a[0]+t*(q[0]-a[0]),a[1]+t*(q[1]-a[1])-sag*4*t*(1-t),a[2]+t*(q[2]-a[2])]
    rod(b,last,v,.005,brass,true)
    g.add(new T.OctahedronGeometry(j%3?.021:.027),j%3?'#dfdbcb':'#b7d2d5',v,undefined,[1,1.379,1],1.147)
    last=v
  }
}

function chandelier(h:number,y:number){
  const b=new Builder('indexed'),g=new Builder('indexed')
  for(const [r,v,c] of [[.937,.026,paper],[.716,.074,ivory],[.314,.123,gold]] as const)
    b.cyl(r,r+.027,.069,c,[0,h-v,0],undefined,32)
  for(const r of [.941,.772,.617,.242])b.torus(r,.019,metal,[0,h-.099,0],[PI*.5,0,0])
  for(let j=0;j<16;j++){
    const a=j*PI*.125
    b.box(.066,.049,.298,j%2?cream:metal,[Math.sin(a)*.472,h-.135,Math.cos(a)*.472],[0,a,0])
  }
  b.cyl(.021,.039,h-y+.533,bronze,[0,(h+y-.533)*.5,0],undefined,9)
  for(const [r,d] of [[.087,.865],[.171,.609],[.135,.427],[.214,.144],[.306,-.27],[.141,-.53]]){
    b.cyl(r,r*.873,.071,metal,[0,y+d,0],undefined,16)
    b.cyl(r*.611,r*.977,.063,brass,[0,y+d+.062,0],undefined,16)
  }
  g.ball(.222,'#ffebbd',[0,y-.117,0],[1,1.495,1],14,1.483)
  g.add(new T.OctahedronGeometry(.091),ivory,[0,y-.693,0],undefined,[1,2.077,1],1.698)
  // Two candelabra tiers share a stem. Each drip tray carries a pendant.
  for(const [r,v,n] of [[.672,-.159,12],[.459,.221,8]]){
    b.torus(r,.018,metal,[0,y+v,0],[PI*.5,0,0])
    for(let j=0;j<n;j++){
      const a=j*PI*2/n,s=Math.sin(a),c=Math.cos(a)
      const point=(u:number,d:number):V3=>[u*s,y+v+d,u*c]
      const foot=point(r,0)
      rod(b,point(.084,.02),point(r*.63,-.097),.014,brass)
      rod(b,point(r*.63,-.097),foot,.017,metal)
      b.cyl(.063,.019,.057,gold,point(r,.031),undefined,10)
      b.cyl(.019,.021,.137,ivory,point(r,.118),undefined,7)
      g.ball(.045,'#ffe0a4',point(r,.216),[1,1.71,1],7,3.717)
      g.add(new T.OctahedronGeometry(.041),'#aecad1',point(r,-.094),undefined,[1,2.362,1],1.163)
      strand(b,g,[0,y+.827,0],foot,.142,9)
      if(n===12)strand(b,g,foot,[0,y-.54,0],.077,8)
      if(n===12)strand(b,g,foot,[r*Math.sin(a+2*PI/n),y+v,r*Math.cos(a+2*PI/n)],.137,6)
    }
  }
  return {b,g}
}

function drapes(b:Builder,x:number,z:number){
  for(let j=0;j<8;j++){
    const u=x+(j-3.5)*.087
    b.cyl(.087,.097,4.068,j%2?'#65232b':'#813636',[u,2.123,z+(j%2)*.034],undefined,9)
    if(j%2)b.cyl(.013,.012,4.056,gold,[u,2.122,z+.114],undefined,6)
  }
  b.cyl(.044,.044,.88,bronze,[x,4.17,z],[0,0,PI*.5],10)
  for(const s of sides)b.ball(.059,metal,[x+s*.441,4.17,z],1,7)
  b.box(.752,.163,.047,bronze,[x,1.413,z+.101])
  for(const s of sides)b.box(.772,.025,.051,gold,[x,1.413+s*.069,z+.12])
}

export function plaza(e:Entry,b:Builder,g:Builder,points:T.Vector3[]){
  const {width:w,height:h,depth:d}=e
  const wall=new Builder('indexed'),pitch=(d-.61)*.25
  for(let j=-2;j<=2;j++)pilaster(wall,j*pitch)
  for(let k=-1.5;k<2;k++){
    const x=k*pitch
    arch(wall,x,3.411,.145,1.367,.152,.106,cream)
    arch(wall,x,3.411,.22,1.309,.062,.079,metal)
    arch(wall,x,3.411,.22,1.501,.027,.063,brass)
    for(let j=0;j<13;j++){
      const a=(j+.5)*PI/13
      wall.box(.041,.147,.031,ivory,[x+1.435*Math.cos(a),3.411+1.435*Math.sin(a),.273],[0,0,a-PI*.5])
    }
    roundel(wall,x,3.949,.138,.32,ivory,gold)
    for(const s of sides){
      wall.box(.076,2.438,.051,ivory,[x+s*1.338,2.182,.187])
      wall.box(.029,2.418,.037,metal,[x+s*1.313,2.182,.221])
    }
  }
  panelPair(e,wall,b)
  for(const s of sides){
    const u=s*(w*.5-.146)
    b.box(.202,.24,d-.209,cream,[u,h-.269,-d*.5])
    b.box(.276,.046,d-.217,metal,[u,h-.303,-d*.5])
    g.box(.147,.037,d-.259,warm,[u-s*.152,h-.223,-d*.5],undefined,1.281)
    drapes(b,1.739*s,.234-d)
  }
  b.box(w-.128,.181,.122,cream,[0,3.496,.234-d])
  b.box(w-.126,.031,.086,gold,[0,3.429,.303-d])
  fan(b,g,0,3.921,.25-d,1.363,3.534,bronze,metal,'#d6d9c1',14)
  const lamp=chandelier(h,points[0].y)
  for(const p of points){
    b.merge(lamp.b,[p.x,0,p.z])
    g.merge(lamp.g,[p.x,0,p.z])
  }
}

/** A velvet hatbox and an opened leather instrument case sit in the
 * middle shelf exactly under the respective guest's claim check. */
export function claim(e:Entry,b:Builder,y:number){
  if(e.id===1308){
    const velvet='#294d84'
    b.cyl(.207,.211,.284,velvet,[0,y+.143,.021],undefined,22)
    b.cyl(.215,.215,.071,velvet,[0,y+.279,.021],undefined,22)
    b.cyl(.218,.218,.023,metal,[0,y+.244,.021],undefined,22)
    b.cyl(.212,.212,.016,metal,[0,y+.022,.021],undefined,22)
    for(const s of sides){
      b.cyl(.019,.019,.011,metal,[s*.156,y+.216,.162],[PI*.5,.754*s,0],9)
      rod(b,[s*.156,y+.218,.171],[0,y+.087,.245],.006,ivory)
    }
    b.box(.037,.107,.021,brass,[0,y+.231,.237])
    b.ball(.027,'#fff4e6',[0,y+.21,.255],1,11)
    return
  }
  const lining='#7b2042',leather='#442521'
  b.box(.526,.104,.312,leather,[0,y+.054,.054])
  b.box(.483,.094,.253,lining,[0,y+.083,.051])
  b.box(.528,.302,.073,leather,[0,y+.237,-.107],[-.116,0,0])
  b.box(.487,.262,.033,lining,[0,y+.244,-.068],[-.116,0,0])
  for(const s of sides)b.box(.048,.051,.021,metal,[s*.171,y+.077,.216])
  b.box(.161,.031,.044,bronze,[0,y+.072,.236])
  for(let j=0;j<2;j++){
    const height=y+.19+j*.096
    b.cyl(.021,.022,.333,onyx,[.026,height,-.011],[0,0,PI*.5],11)
    for(const x of [-.131,-.052,.122,.178])b.cyl(.026,.026,.009,ivory,[x,height,-.011],[0,0,PI*.5],10)
    for(let k=0;k<5;k++)b.ball(.007,paper,[-.023+k*.027,height,.012],1,6)
    rod(b,[-.102,height-.014,.012],[.081,height-.014,.012],.003,linen)
  }
  b.cyl(.049,.021,.078,onyx,[-.174,y+.19,-.011],[0,0,PI*.5],13)
  b.cyl(.051,.051,.009,metal,[-.211,y+.19,-.011],[0,0,PI*.5],13)
  b.cyl(.01,.021,.073,onyx,[-.173,y+.286,-.011],[0,0,PI*.5],9)
}

function mantel(b:Builder,x:number,y:number,z:number){
  b.box(.313,.028,.132,onyx,[x,y+.014,z])
  b.box(.261,.017,.116,metal,[x,y+.034,z])
  b.cyl(.118,.117,.076,bronze,[x,y+.139,z],[PI*.5,0,0],24)
  b.cyl(.101,.102,.086,ivory,[x,y+.139,z],[PI*.5,0,0],24)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    b.box(.007,i%3?.011:.022,.006,onyx,[x+.08*Math.sin(a),y+.139+.08*Math.cos(a),z+.046],[0,0,-a])
  }
  rod(b,[x,y+.139,z+.053],[x-.042,y+.168,z+.053],.004,onyx,true)
  rod(b,[x,y+.139,z+.053],[x+.054,y+.183,z+.053],.002,onyx,true)
  b.cyl(.009,.007,.011,gold,[x,y+.139,z+.058],[PI*.5,0,0],8)
}

function writingSet(b:Builder,x:number,y:number,z:number){
  b.box(.164,.021,.102,onyx,[x,y+.013,z])
  for(const s of sides){
    const u=x+s*.051
    b.cyl(.022,.031,.027,metal,[u,y+.037,z],undefined,9)
    b.cyl(.007,.008,.124,onyx,[u+s*.012,y+.098,z],[0,0,-s*.21],8)
    b.cyl(.006,.007,.026,metal,[u+s*.025,y+.167,z],[0,0,-s*.21],8)
  }
}

export function decoReception(k:Kit){
  const {b,lit,w,h,d}=k
  consoleCase({...k,tint:jade},onyx,onyx)
  const z=d*.5+.037
  b.box(w-.038,h-.158,.011,jade,[0,h*.5,z])
  for(const y of [.083,.127,h-.088])b.box(w-.013,.017,.018,metal,[0,y,z+.008])
  for(const s of sides){
    for(let j=0;j<8;j++){
      const x=s*(.43+j*.164)
      for(const y of [.291,.571])chevron(b,x,y,z+.022,.151)
      b.box(.016,.741,.014,metal,[x+s*.081,.51,z+.014])
    }
    const x=s*w*.374
    b.cyl(.146,.17,.028,onyx,[x,h+.017,-.012],undefined,8)
    b.cyl(.112,.148,.038,metal,[x,h+.049,-.012],undefined,8)
    b.cyl(.026,.064,.166,brass,[x,h+.143,-.012],undefined,8)
    lit.ball(.136,warm,[x,h+.316,-.012],[1,1.031,1],13,1.619)
    b.torus(.138,.008,metal,[x,h+.298,-.012],[PI*.5,0,0])
  }
  burst(b,lit,0,.397,z+.012,.223)
  b.box(.381,.183,.009,onyx,[0,.787,z+.011])
  b.box(1.107,.011,.384,'#632b2a',[0,h+.009,0])
  ledger(b,-.067,h+.012,.021)
  mantel(b,-.698,h+.004,.053)
  writingSet(b,.263,h+.019,.061)
}

export function plazaReception(k:Kit){
  const {b,w,h,d}=k
  consoleCase({...k,tint:cream},ivory,paper)
  const z=d*.5+.041
  for(let j=-2;j<=2;j++){
    const x=j*.654
    b.box(.598,.715,.014,j?ivory:'#72452e',[x,h*.5,z-.013])
    trim(b,.564,.686,x,h*.5,z-.001,gold,.023)
    trim(b,.511,.619,x,h*.5,z+.001,bronze,.009)
    const y=j?.473:.386
    roundel(b,x,y,z+.009,j?.121:.173,bronze,metal)
    if(j){
      for(const s of sides)for(const t of sides){
        const u=x+s*.166,v=y+t*.201
        rod(b,[u,v,z+.014],[x,y,z+.014],.007,brass)
        b.ball(.022,metal,[u,v,z+.029],[1.071,1.61,.571],7)
      }
    }
  }
  for(let k=-2.5;k<=2.5;k++){
    const x=k*.654
    b.cyl(.034,.041,.691,metal,[x,.47,z+.022],undefined,10)
    for(const y of [.118,.806])b.cyl(.047,.061,.081,cream,[x,y,z+.019],undefined,10)
  }
  for(const y of [.079,.883])b.box(w+.044,.029,.038,metal,[0,y,z+.023])
  b.box(.457,.187,.013,bronze,[0,.787,z+.003])
  b.box(w+.079,.017,d+.092,brass,[0,h-.039,0])
  b.box(1.381,.009,.511,jade,[0,h+.009,0])
  ledger(b,.041,h+.012,.034)
  writingSet(b,-.34,h+.014,.077)
}
