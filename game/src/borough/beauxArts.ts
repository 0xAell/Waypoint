import {Builder} from '../core/builder'
import type {Entry} from './addresses'
import {PI,brass,gold,sides} from './joinery'
import {arch,fan,roundel} from './moulding'

const pale='#e0cdb0',stone='#c9b28e',shade='#87775c',paper='#fff4d6'
const limestone='#eedfc9',grille='#665440',green='#355448'
const spring=5.121,radius=3.753,endAngle=1.126

function crown(b:Builder,x:number,y:number,z:number,w:number){
  for(const [up,h,wider,depth,color] of [
    [0,.084,.023,.195,stone],[.073,.061,.054,.214,pale],[.132,.046,.084,.231,shade],
    [.181,.073,.136,.253,limestone],[.234,.039,.147,.283,pale]
  ] as const)b.box(w+wider,h,depth,color,[x,up+y,z+.5*depth])
}

/** Flat pilasters stay behind the pedestrian clearance line. Above the
 * cornice the vault springs from the full width of the abacus. */
function pilaster(b:Builder,x:number,w:number,h:number){
  b.box(w,h,.194,stone,[x,h*.5,.109])
  for(let i=-3;i<=3;i++){
    const u=x+w*i*.114
    b.cyl(.042*w,.048*w,h-.731,pale,[u,(h-.731)*.5+.45,.209],undefined,7)
  }
  for(const [y,height,k,d,c] of [
    [.24,.475,1.17,.217,stone],[.061,.119,1.32,.249,shade],[.484,.061,1.218,.241,pale],
    [.55,.069,1.17,.215,stone],[h-.369,.073,1.03,.224,shade],[h-.308,.071,1.103,.239,pale]
  ] as const)b.box(w*k,height,d,c,[x,y,d*.5])
  crown(b,x,h-.27,.006,w*1.13)
}

function bayWindow(b:Builder,g:Builder,x:number){
  const y=3.439,r=1.112
  fan(b,g,x,y,.156,r,2.878,pale,grille,'#c2bca4',8)
  for(let i=0;i<15;i++){
    arch(b,x,y,.214,1.179,.16,.094,i%2?stone:pale,PI*i/15+.004,PI*(i+1)/15-.004,2)
  }
  for(const s of sides){
    b.box(.084,.691,.153,pale,[x+s*1.183,3.115,.19])
    b.box(.223,.107,.18,limestone,[x+s*1.199,3.416,.179])
  }
  b.box(2.444,.083,.238,shade,[x,2.811,.122])
  b.box(2.569,.037,.237,pale,[x,2.856,.143])
  b.box(.293,.316,.148,stone,[x,4.706,.28])
  b.box(.236,.319,.167,pale,[x,4.727,.278])
  roundel(b,x,4.726,.372,.102,grille,brass)
}

function arcades(e:Entry,b:Builder,g:Builder){
  const archway=new Builder('indexed'),lit=new Builder('indexed')
  const d=e.depth,pitch=(d-.61)/5
  for(let j=0;j<=5;j++){
    const x=pitch*(j-2.5)
    if(j>0&&j<5)pilaster(archway,x,.477,3.433)
    if(j<5)bayWindow(archway,lit,x+pitch*.5)
  }
  for(const s of sides)archway.box(.288,4.837,.206,pale,[s*(d*.5-.199),2.42,.107])
  archway.box(d,.079,.191,stone,[0,.841,.095])
  for(const [y,h,depth,c] of [
    [4.872,.122,.514,stone],[4.932,.055,.653,shade],[4.979,.061,.798,limestone],
    [5.058,.113,.87,pale],[5.12,.037,1.028,shade],[5.196,.087,1.098,stone]
  ] as const)archway.box(d-.073,h,depth,c,[0,y,depth*.5])
  for(let j=0;j<60;j++){
    const x=(j-29.5)*(d-.247)/60
    archway.box(.107,.088,.176,pale,[x,4.863,.53])
  }
  for(const s of sides){
    b.merge(archway,[s*e.width*.5,0,-d*.5],-s*PI*.5)
    g.merge(lit,[s*e.width*.5,0,-d*.5],-s*PI*.5)
  }
}

function westEnd(e:Entry,b:Builder,g:Builder){
  const wall=new Builder('indexed'),lit=new Builder('indexed')
  fan(wall,lit,0,5.123,.219,3.183,3.983,stone,grille,'#e4d8bd',18)
  for(let j=0;j<25;j++){
    arch(wall,0,5.123,.264,3.317,.241,.104,j%2?pale:stone,j*PI/25+.003,(j+1)*PI/25-.003,2)
  }
  for(const r of [3.296,3.572]){
    arch(wall,0,5.123,.261,r,.058,.161,limestone)
    for(const s of sides)wall.box(.062,1.219,.157,limestone,[s*(r+.03),4.538,.336])
  }
  for(const s of sides){
    const x=s*3.803
    pilaster(wall,x,.736,4.867)
    const u=s*2.743
    wall.box(1.492,3.324,.189,stone,[u,1.663,.101])
    wall.box(1.503,.184,.277,shade,[u,.092,.139])
    wall.box(1.54,.071,.286,pale,[u,.532,.147])
    wall.box(1.201,.239,.266,grille,[u,.338,.137])
    for(let k=-8;k<=8;k++)wall.box(.039,.246,.041,green,[u+k*.068,.336,.272])
    wall.box(1.203,2.621,.214,shade,[u,1.916,.119])
    for(let j=0;j<2;j++){
      const v=u+(j-.5)*.581
      wall.box(.544,2.554,.091,green,[v,1.916,.219])
      for(let i=-1;i<=1;i++){
        wall.box(.442,.688,.042,grille,[v,1.917+i*.841,.258])
        wall.box(.399,.651,.021,green,[v,1.917+i*.841,.271])
      }
      wall.cyl(.024,.029,.073,brass,[u+(j-.5)*.144,1.914,.311],[PI*.5,0,0],9)
    }
    crown(wall,u,3.333,.026,1.413)
    roundel(wall,u,3.684,.243,.166,stone,gold)
  }
  wall.box(7.883,.149,.293,stone,[0,3.871,.164])
  wall.box(7.941,.058,.334,pale,[0,3.957,.181])
  wall.box(7.966,.044,.345,shade,[0,3.79,.174])
  b.merge(wall,[0,0,-e.depth])
  g.merge(lit,[0,0,-e.depth])
}

function barrel(e:Entry,b:Builder,g:Builder){
  const d=e.depth,gap=radius*Math.cos(endAngle)
  const glass=spring+radius*Math.sin(endAngle)
  const pitch=(d-.722)/3
  // The ribs, coffers and centre light follow the same barrel section.
  for(const s of sides){
    const lo=s>0?0:PI-endAngle
    arch(b,0,spring,-d+.025,radius,.121,d-.05,pale,lo,lo+endAngle,27)
    b.box(radius*.109,.139,d-.082,stone,[s*gap,glass-.02,-d*.5])
    b.box(.071,.264,d-.069,limestone,[s*(gap-.137),glass-.067,-d*.5])
    for(let i=0;i<5;i++){
      const a=lo+endAngle*(i+.5)/5,w=2*radius*Math.tan(endAngle/10)
      const patch=(r:number,depth:number,z:number,t:number,wid:number,color:string)=>
        b.box(wid,t,depth,color,[Math.cos(a)*r,spring+Math.sin(a)*r,z],[0,0,a+PI*.5])
      for(let bay=0;bay<3;bay++)for(let cell=0;cell<4;cell++){
        const z=-.361-pitch*(bay+(cell+.5)*.25),h=pitch*.25-.129
        patch(radius-.038,h,z,.079,w-.081,stone)
        patch(radius-.084,h-.084,z,.031,w-.157,limestone)
        patch(radius-.103,h-.143,z,.015,w-.212,pale)
        patch(radius-.126,h-.199,z,.029,w-.276,stone)
      }
    }
    for(let j=0;j<4;j++){
      const z=-.361-j*pitch
      arch(b,0,spring,z-.137,radius-.245,.291,.274,stone,lo,lo+endAngle)
      arch(b,0,spring,z-.165,radius-.287,.061,.33,limestone,lo,lo+endAngle)
      arch(b,0,spring,z-.117,radius-.311,.051,.234,pale,lo,lo+endAngle)
    }
  }
  for(let j=0;j<3;j++){
    const z=-.361-pitch*(j+.5)
    g.box(2*gap,.039,pitch-.031,paper,[0,glass-.026,z],undefined,.971)
    for(let k=-2;k<=2;k++)b.box(.053,.142,pitch,grille,[k*gap*.332,glass-.105,z])
    for(let k=1;k<8;k++)b.box(gap*2,.114,.052,grille,[0,glass-.114,z+pitch*(k/8-.5)])
  }
  for(let j=0;j<4;j++){
    const z=-.361-j*pitch
    b.box(2*gap+.265,.284,.299,stone,[0,glass-.141,z])
    b.box(2*gap+.295,.058,.331,limestone,[0,glass-.29,z])
  }
}

export function greatHall(e:Entry,b:Builder,g:Builder){
  arcades(e,b,g)
  westEnd(e,b,g)
  barrel(e,b,g)
}
