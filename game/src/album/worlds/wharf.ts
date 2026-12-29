import * as T from 'three'
import {Builder} from '../../core/builder'
import {lerp,smooth} from '../../core/math'
import {bars,loft,stem,surface,triangle,twig} from './forms'
import {pigment} from './pigment'
import {tau,type Pin,type V,type World} from './world'

const {PI,sin,cos}=Math
const ink=0x192338,tar=0x19202c,metal=0x326073,bronze=0x945635,oak=0xcd8454,plank=0x795044
const straw=0xe5b568,brass=0xf0b854,sun=0xffca41,fog=0xffefd7,white=0xfffcf0
const blue=0x3db9d1,sea=0x225684,mint=0xaff5de,ice=0xc7f1f3
const scarlet=0xe94144,orange=0xff782c,dusk=0x4f3567
type Livery=readonly [hull:number,rim:number,smock:number]
const liveries:Record<number,Livery>={
  1:[0x106169,0x54efdd,0xff7551],3:[0x903532,sun,0xffb02a],12:[0x253e72,0x9cecff,0xf19c41],
  37:[0xa52736,0xffb855,0x29968b],39:[0x36457c,0xffafb0,0xed7555],42:[0x72427e,0xffd172,0x46b7be],
  47:[0x6a354e,0xff994d,0xc7553e],75:[0x7b3c48,0xffc637,0x34858c],77:[0x692c5c,0xff73aa,0xe9a032],
  94:[0x205573,0x58decf,0xffb52d],101:[0x175b58,0x84ecc7,0xe04538],103:[0x872e42,0xffbd5e,0xf8a627]
}

// An inlay is a flat cut-out set a few millimetres proud of the previous
// coat. These dozen port emblems use the same indexed batch as the sign.
function inlay(b:Builder,c:number,z:number,xy:number[]){
  const ring=[]
  for(let i=0;i<xy.length;i+=2)ring.push(new T.Vector2(xy[i],xy[i+1]))
  const geo=new T.BufferGeometry()
  geo.setIndex(T.ShapeUtils.triangulateShape(ring,[]).flat())
  geo.setAttribute('position',new T.Float32BufferAttribute(ring.flatMap(p=>[p.x,p.y,z]),3))
  b.add(geo,c)
}

function crest(b:Builder,n:number,[hull,rim]:Livery){
  const plate=(k:number,c:number,...xy:number[])=>inlay(b,c,.03+.0036*k,xy)
  const round=(k:number,c:number,x:number,y:number,r:number,s=r,m=22)=>{
    const loop=[]
    for(let i=0;i<m;i++)loop.push(x+r*cos(i*tau/m),y+s*sin(i*tau/m))
    plate(k,c,...loop)
  }
  const star=(k:number,c:number,x:number,y:number,r:number)=>{
    plate(k,c,x-r,y,x-r*.2,y+.2*r,x,y+r*1.28,x+r*.2,y+.2*r,
      x+r,y,x+r*.2,y-.2*r,x,y-r*1.28,x-r*.2,y-.2*r)
  }
  const strip=(k:number,c:number,points:number[],radius:number)=>{
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y
      const t=radius/Math.hypot(dx,dy),nx=dy*t,ny=-dx*t
      plate(k,c,x+nx,y+ny,x-nx,y-ny,x+dx-nx,y+dy-ny,x+dx+nx,y+dy+ny)
    }
  }
  // A copper-edged chamfered board, pitched to the pavement, on two
  // short chains. Every port has its own badge and net colours.
  const plankShape=(w:number,h:number)=>[
    -w+.077,-h,w-.077,-h,w,-h+.077,w,h-.077,w-.077,h,-w+.077,h,-w,h-.077,-w,-h+.077
  ]
  const frame=plankShape(.559,.316)
  plate(-13,plank,...frame)
  for(let i=0;i<frame.length;i+=2){
    const j=(i+2)%frame.length
    surface(b,oak,1,1,(u,v)=>[frame[u?i:j],frame[(u?i:j)+1],-.017+.047*v])
  }
  plate(0,brass,...frame)
  plate(1,hull,...plankShape(.542,.298))
  plate(2,rim,...plankShape(.491,.261))
  plate(3,ink,...plankShape(.48,.248))
  for(const s of [-1,1]){
    for(const y of [-.154,.154])b.ball(.016,straw,[s*.517,y,.038],[1,1,.63],5)
    star(4,white,s*.404,.125,.026)
    star(4,rim,s*.325,.18,.019)
  }
  switch(n){
    case 1:{
      round(5,scarlet,-.109,.096,.094)
      round(5,sun,.081,.15,.058)
      for(const s of [-1,1]){
        plate(6,rim,s*.453,-.134,s*.27,.095,s*.14,-.039,s*.044,.066,s*.026,-.152)
        plate(7,hull,s*.39,-.132,s*.264,.045,s*.1,-.15)
      }
      plate(8,scarlet,-.427,-.127,-.152,-.081,-.025,-.11,.11,-.046,.423,-.109,.33,-.141,-.254,-.148)
      strip(9,white,[-.31,-.093,-.145,-.074,-.041,-.109,.113,-.041,.27,-.074],.005)
      break
    }
    case 3:{
      for(const s of [-1,1])for(let i=0;i<3;i++){
        const x=s*(.3+.04*i)
        plate(5,rim,x,.006,x+.033,.006,x+.012,.073,x-.018,.073)
      }
      plate(5,mint,-.292,-.097,.323,-.097,.31,-.124,-.254,-.124)
      plate(6,sun,-.262,-.038,-.243,.047,-.148,.06,-.079,.155,.09,.155,.17,.057,
        .261,.023,.273,-.054,-.222,-.054)
      plate(7,sea,-.104,.052,-.06,.125,.005,.125,.005,.052)
      plate(7,blue,.028,.125,.081,.125,.127,.052,.028,.052)
      plate(7,white,-.033,.155,-.025,.184,.043,.184,.051,.155)
      for(const s of [-1,1]){
        round(8,ink,s*.163,-.044,.056)
        round(9,white,s*.163,-.044,.024)
      }
      round(8,white,.233,-.004,.027,.016)
      for(let i=0;i<5;i++){
        const x=-.078+i*.032,y=.018-.021*(i%2)
        plate(9,ink,x,y,x+.031,y,x+.031,y+.021,x,y+.021)
      }
      break
    }
    case 12:{
      round(5,white,-.243,.095,.106)
      round(6,ink,-.205,.123,.093)
      plate(6.45,orange,-.187,.041,-.297,.085,-.267,-.046,-.18,-.068)
      round(7,ice,.003,-.014,.218,.106)
      round(8,blue,.098,-.01,.084,.082)
      round(9,sea,.098,-.009,.061,.061)
      star(10,white,.12,.006,.029)
      strip(6,fog,[-.053,.062,-.053,.132,.021,.132],.012)
      star(6,sun,.26,.107,.067)
      round(8,sea,-.077,-.013,.036)
      break
    }
    case 37:{
      for(let i=0;i<9;i++){
        const a=(i-4)*.351,d=sin(a),h=cos(a)
        const x=.419*d,y=.352*h-.122
        const cx=.311*d,cy=.252*h-.122,u=.048*h,v=.041*d
        plate(5,i%2?scarlet:orange,.064*d,.051*h-.122,cx-u,cy+v,x,y,cx+u,cy-v)
        plate(5.65,fog,x,y,cx+.44*u+.05*d,cy-.44*v+.044*h,cx-.44*u+.05*d,cy+.44*v+.044*h)
      }
      plate(6,fog,-.157,.152,-.057,.061,.057,.061,.157,.152,.143,-.065,0,-.185,-.143,-.065)
      plate(7,orange,-.125,.102,-.046,.049,.059,.049,.125,.102,.118,-.008,0,-.105,-.118,-.008)
      for(const s of [-1,1])plate(8,ink,s*.114,-.004,s*.049,-.024,s*.037,-.06,s*.086,-.044)
      round(8,ink,0,-.123,.026,.019)
      break
    }
    case 39:{
      for(let i=0;i<5;i++)round(5+i,i%2?ink:sea,0,.019,.195-i*.018)
      round(10,sun,0,.019,.083)
      round(11,ink,0,.019,.024)
      for(const s of [-1,1]){
        surface(b,s===1?rim:ice,22,1,(u,v)=>[
          .76*(u-.5),s*.085*sin(3*PI*u)-.04+.05*(v-.5),.075+s*.012*sin(2*tau*u)
        ])
      }
      break
    }
    case 42:{
      round(5,sun,0,.027,.179)
      round(6,ink,.061,.065,.17)
      for(let i=-1;i<=1;i++){
        const x=.261*i,y=.125-.05*Math.abs(i)
        round(7,[scarlet,rim,blue][i+1],x,y,.053,.067)
        plate(8,fog,x-.022,y-.051,x+.022,y-.051,x,y-.103)
      }
      strip(9,white,[-.255,-.081,-.092,-.15,.093,-.15,.247,-.067],.012)
      break
    }
    case 47:{
      for(const s of [-1,1]){
        round(5,straw,s*.153,.014,.075)
        round(6,ink,s*.153,.014,.052)
        strip(5,0x71a074,[s*.25,-.142,s*.325,.119],.006)
        for(let i=1;i<=4;i++)round(6,i%2?0xff5582:0xc755b7,s*(.278+.013*i+.015*(i%2)),-.145+i*.057,.023,.037,7)
      }
      round(7,orange,0,-.014,.169,.125)
      plate(8,bronze,-.168,.039,.168,.039,.183,.088,-.183,.088)
      for(const s of [-1,1])star(9,sun,.067*s,.147,.053)
      plate(9,rim,-.155,-.029,0,-.089,.155,-.029,.025,-.105,-.031,-.105)
      break
    }
    case 75:{
      for(let i=0;i<11;i++){
        const a=i/10*PI
        strip(5,rim,[.195*cos(a),-.07+.195*sin(a),.269*cos(a),-.07+.269*sin(a)],.012)
      }
      round(6,sun,0,-.057,.155)
      for(const s of [-1,1]){
        plate(7,hull,s*.477,-.157,s*.343,.123,s*.251,-.048,s*.05,-.157)
        plate(8,orange,s*.342,.117,s*.303,.012,s*.36,.074,s*.393,.041)
        for(let i=0;i<3;i++)strip(8,straw,[s*(.175+.044*i),-.157,s*(.198+.044*i),-.096+.036*i],.009)
      }
      break
    }
    case 77:{
      for(let i=0;i<12;i++){
        const a=i/12*tau
        plate(5,[blue,rim,sun,scarlet][i%4],0,.014,.209*cos(a),.014+.209*sin(a),
          .209*cos(a+.44),.014+.209*sin(a+.44))
      }
      plate(6,dusk,-.099,-.158,-.099,.05,-.14,.05,-.14,.108,-.079,.081,0,.161,
        .079,.081,.14,.108,.14,.05,.099,.05,.099,-.158)
      round(7,sun,0,.021,.027)
      plate(8,sun,-.115,.115,-.138,.168,-.053,.149,0,.216,.053,.149,.138,.168,.115,.115)
      plate(7,ice,-.037,-.149,-.037,-.083,0,-.058,.037,-.083,.037,-.149)
      break
    }
    case 94:{
      for(const s of [-1,1]){
        surface(b,s===1?rim:blue,19,1,(u,v)=>{
          const a=PI*(1.35+u*1.68),r=.261-.199*u-.078*v*(1-.58*u)
          return [s*(.167+r*cos(a)),.008+r*sin(a),.052+.003*s]
        })
        for(let i=1;i<5;i++)round(8,white,s*(.283+.03*i),.161-.042*i,.022-.002*i,undefined,8)
      }
      star(9,white,0,.123,.048)
      break
    }
    case 101:{
      round(5,rim,-.077,.028,.203)
      plate(6,tar,-.27,-.04,-.031,.206,-.025,-.04)
      plate(6,tar,.004,.17,.215,-.042,.004,-.042)
      strip(7,ice,[-.27,-.04,-.031,.206],.006)
      strip(7,blue,[.004,.17,.215,-.042,.004,-.042],.011)
      strip(7,straw,[-.27,-.042,-.045,-.042],.007)
      strip(7,fog,[-.018,-.065,-.018,.219],.008)
      plate(8,plank,-.275,-.056,.28,-.056,.159,-.15,-.207,-.15)
      strip(9,fog,[-.276,-.065,.282,-.065],.014)
      plate(9,scarlet,-.015,.224,.133,.185,-.015,.163)
      break
    }
    default:{
      round(5,rim,-.046,.06,.157)
      plate(6,metal,-.317,-.161,-.277,-.038,-.143,.02,-.133,.122,-.051,.168,
        .059,.11,.068,.015,.216,-.042,.241,-.137)
      plate(7,ink,-.134,.122,-.015,.097,-.018,-.013,-.086,-.031,-.09,.056,-.132,.037)
      plate(8,slate,-.068,.038,-.013,.053,-.016,-.043,-.097,-.024)
      star(9,sun,.015,.068,.047)
      plate(7,ice,-.421,-.153,-.294,.034,-.192,-.154,.211,-.147,.322,.084,.412,-.15)
      plate(8,scarlet,.1,-.149,.145,-.061,.207,-.149)
      round(8,scarlet,.145,-.054,.031,.035)
      round(9,straw,.131,-.054,.017,.012,7)
    }
  }
  for(let i=0;i<2;i++)surface(b,i?rim:white,24,1,(u,v)=>[
    .724*(u-.5),-.199+.03*i+.011*sin(u*PI*7+i)+v*.011,.088
  ])
  for(const s of [-1,1]){
    b.box(.066,.543,.022,oak,[s*.404,0,-.025])
    b.box(.867,.023,.032,hull,[0,s*.193,-.025])
    for(const y of [-.193,.193])b.box(.049,.041,.029,straw,[s*.404,y,-.038])
  }
}

// The common fish pattern hangs by its tail at the counter or lies on
// its silver side in the ice. Its nose is the origin, including the
// little sprat which changes hands and disappears into the bill.
type Frame=(x:number,y:number,z:number)=>V
function catchFish(b:Builder,p:Frame,pattern:number,large=false){
  const rows=[[0,.01,.012],[.051,.055,.031],[.118,.075,.041],[.221,.064,.037],[.325,.038,.022],[.381,.017,.012]]
  const part=(colour:number,a:number,arc:number,faces:number)=>{
    surface(b,colour,faces,5,(u,v)=>{
      const [y,r,d]=rows[Math.round(v*5)]
      return p(cos(a+u*arc)*r,y,sin(a+u*arc)*d)
    })
  }
  part(pattern,-1.13,2.26,3)
  part(ice,1.13,1.19,2)
  part(fog,2.32,tau-3.45,3)
  triangle(b,pattern,p(.052,.148,0),p(.112,.207,0),p(.033,.272,0))
  triangle(b,blue,p(-.04,.138,0),p(-.084,.189,0),p(-.035,.222,0))
  for(const s of [-1,1]){
    triangle(b,pattern,p(-.014*s,.362,0),p(.079*s,.454,0),p(.001,.413,0))
    triangle(b,metal,p(.022,.091,s*.036),p(-.053,.162,s*.029),p(-.008,.167,s*.044))
    if(large||s>0){
      const lid=(i:number)=>p(.012+.014*cos(i*PI*.25),.048+.014*sin(i*PI*.25),.034*s)
      for(let i=1;i<=6;i++)triangle(b,ink,lid(0),lid(i),lid(i+1))
      triangle(b,white,p(.007,.049,.036*s),p(.014,.058,.036*s),p(.018,.049,.036*s))
      for(let j=0;j<5;j++){
        const y=.144+j*.036,height=.038-j*.0025
        triangle(b,fog,p(.054-.004*j,y-.016,height*s),p(.009,y,height*s),p(.047-.004*j,y+.011,height*s))
      }
      if(large){
        stem(b,metal,t=>p(.061-.111*t,.071+.038*sin(PI*t),s*(.014+.031*sin(PI*t))),.003,7,4)
        stem(b,straw,t=>p(-.009,.123+.213*t,s*(.046-.021*t*t)),.003,6,4)
      }
    }
  }
  if(large)twig(b,ink,p(-.016,.004,-.016),p(-.016,.004,.016),.004,.004,5)
}

// An inclined, slatted counter. Uprights carry their own lamps so that
// the loops of the sign, the keeper and the gull have separate space.
const shoulderPost=1.25
const lowPost=-1.16
const pivot=new T.Vector3(.556,2.43,-.304)
const piling=new T.Vector3(.899,1.012,.15)
const lampKey=new T.Vector3(-.627,2.016,.207)
const lampRim=new T.Vector3(1.25,1.677,.112)
function stall(b:Builder,l:Builder,[hull,rim]:Livery,n:number){
  for(const x of [-.815,.335]){
    twig(b,metal,[x,.286,-.134],[x,.286,.58],.033,.033,8)
    for(const s of [-1,1]){
      const z=s===1?.515:-.079
      surface(b,tar,16,3,(u,v)=>{
        const r=v===0||v===1?.23:.286
        return [x+r*sin(u*tau),.286+r*cos(u*tau),z+(v-.5)*.081]
      })
      for(let i=0;i<4;i++){
        const a=i*PI/4
        b.box(.018,.495,.026,oak,[x,.286,z],[0,0,a])
      }
      twig(b,brass,[x,.286,z-.049],[x,.286,z+.049],.053,.053,9)
      if(s===1)b.cyl(.024,.024,.028,hull,[x,.286,z+.055],[PI/2,0,0],6)
    }
  }
  b.box(1.798,.296,.532,hull,[-.237,.463,.218])
  for(const y of [.317,.58])b.box(1.848,.043,.579,oak,[-.237,y,.21])
  for(let j=0;j<8;j++)b.box(.182,.224,.023,j%2?metal:hull,[-.945+.204*j,.458,.483])
  // A little brass anchor under the serving lip, between the wheels.
  b.box(.395,.241,.034,ink,[-.238,.454,.502])
  for(const h of [.332,.575])b.box(.409,.018,.045,straw,[-.238,h,.508])
  stem(b,brass,t=>[-.238+.027*cos(tau*t),.523+.027*sin(tau*t),.533],.007,12,4)
  bars(b,brass,[-.238,.492,.534],[-.238,.376,.534],.019)
  bars(b,brass,[-.303,.468,.534],[-.173,.468,.534],.018)
  stem(b,brass,t=>[-.238+.108*cos(PI*t),.434-.059*sin(PI*t),.534],.012,10,5)
  for(const s of [-1,1]){
    const x=-.238+s*.107
    triangle(b,brass,[x,.456,.534],[x+.029*s,.413,.534],[x-.024*s,.42,.534])
  }
  for(const x of [-.52,.044]){
    b.box(.038,.32,.03,bronze,[x,.466,.493])
    for(const y of [.372,.517])b.box(.054,.032,.031,straw,[x,y,.498])
  }
  for(const s of [-1,1]){
    const x=-.239+.907*s
    b.box(.048,.481,.544,plank,[x,.559,.21])
  }
  b.box(.375,.046,.578,plank,[-1.293,.636,.207],[0,0,-.06])
  for(const z of [-.01,.431])b.box(.206,.053,.052,bronze,[-1.386,.672,z])
  // The polished rim and the ice both follow the tilt of the tray.
  const angle=.32
  const at=(x:number,y:number,z:number):V=>[x,.834+y*cos(angle)-z*sin(angle),.264+y*sin(angle)+z*cos(angle)]
  const tilt:V=[angle,0,0]
  b.box(1.891,.119,.786,oak,at(-.227,-.084,0),tilt)
  b.box(1.857,.047,.744,ice,at(-.227,-.028,0),tilt)
  for(const s of [-1,1]){
    b.box(1.932,.145,.04,hull,at(-.229,-.035,s*.374),tilt)
    b.box(1.932,.026,.047,rim,at(-.229,.042,s*.374),tilt)
    b.box(.042,.152,.758,oak,at(-.229+.945*s,-.037,0),tilt)
    b.box(.044,.022,.763,brass,at(-.229+.945*s,.043,0),tilt)
  }
  for(const x of [-.463,.115])b.box(.024,.109,.714,plank,at(x,-.006,0),tilt)
  b.box(1.928,.057,.052,oak,[-.226,.619,.608])
  for(let i=0;i<34;i++){
    const x=-1.098+1.735*((i*.622)%1),z=-.33+.65*((i*.419)%1)
    const p=at(x,.007,z)
    b.box(.054,.034,.058,[white,blue,ice][i%3],p,[.24+i%5*.07,.8*i,.23])
  }
  const patterns=[sea,0xd94f3e,0x0c8192]
  for(let i=0;i<6;i++){
    const row=i%3,column=Math.floor(i/3)
    const sx=-1.049+.632*column
    catchFish(b,(x,y,z)=>at(sx+y*1.09,.041+z,-.247+row*.224+x+.066*y),patterns[(i+n)%3])
  }
  // A pair of little red crabs and lemon quarters.
  for(let i=0;i<2;i++){
    const a=.317+i*.17,d=i===1?.179:-.047
    b.ball(.094,scarlet,at(a,.056,d),[1.15,.492,.83],7)
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)twig(b,orange,at(a+s*.074,.047,d-.023*j),
        at(a+s*(.158-.019*j),.017,d-.049*j),.014,.007,4)
      twig(b,scarlet,at(a+.061*s,.049,d+.039),at(a+.119*s,.055,d+.1),.019,.029,5)
      triangle(b,orange,at(a+.143*s,.058,d+.082),at(a+.087*s,.049,d+.097),at(a+.091*s,.068,d+.149))
      b.ball(.011,ink,at(a+.043*s,.081,d+.067),1,5)
    }
  }
  for(const x of [-1.008,-.227,.266]){
    const front=(u:number,v:number,h=.316):V=>at(x+u,.054+v,h-v*.066)
    b.cyl(.051,.051,.028,sun,at(x,.054,.295),[1.87,0,0],10)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      triangle(b,white,front(0,0),front(.042*sin(a),.042*cos(a)),
        front(.042*sin(a+.128),.042*cos(a+.128)))
    }
  }
  // An enamel bait saucer at hand height, separate from the fish.
  b.cyl(.052,.095,.173,hull,[.239,.961,.107],undefined,9)
  b.cyl(.173,.119,.038,metal,[.239,1.045,.107],undefined,13)
  b.cyl(.175,.173,.013,rim,[.239,1.063,.107],undefined,13)
  b.cyl(.159,.157,.009,ice,[.239,1.071,.107],undefined,13)
  for(const s of [-1,1])catchFish(b,(x,y,z)=>[.285-.282*y,1.089+.283*z,.157+.054*s+.261*x],sea)
  // A turned lip retains the ice and conceals the bait behind the hand.
  for(let j=0;j<2;j++)surface(b,j?straw:hull,15,1,(u,v)=>{
    const a=(u-.5)*PI,h=.003+.047*cos(a)
    return [.239+.172*sin(a),1.059+(j?h+.008*v:h*v),.107+.172*cos(a)]
  })

  // Work lamps on curved rails, a dock post, cork floats and a small
  // sprung trap. The bird's feet close over the end of the post.
  for(const x of [lowPost,shoulderPost]){
    const y=x<0?2.244:2.476
    b.cyl(.049,.057,y,plank,[x,y*.5,-.38],undefined,9)
    b.cyl(.087,.107,.092,tar,[x,.047,-.38],undefined,9)
    for(const j of [.47,1.718,y-.066])b.cyl(.061,.061,.042,brass,[x,j,-.38],undefined,8)
    b.cyl(.045,.069,.073,rim,[x,y+.031,-.38],undefined,8)
  }
  b.box(1.417,.062,.067,oak,[.596,2.47,-.308])
  bars(b,bronze,[1.244,2.462,-.389],[1.244,2.462,-.288],.05)
  bars(b,oak,[1.24,2.062,-.396],[.959,2.442,-.406],.051)
  for(const p of [lampKey,lampRim]){
    const [x,y,z]=p.toArray()
    const mast=x<0?lowPost:shoulderPost
    bars(b,brass,[mast,y+.139,-.377],[x,y+.172,z],.034)
    bars(b,bronze,[mast,y-.059,-.38],[lerp(mast,x,.52),y+.156,lerp(-.38,z,.52)],.025)
    b.cyl(.022,.026,.132,ink,[x,y+.114,z],undefined,7)
    b.cyl(.059,.132,.073,metal,[x,y+.072,z],undefined,10)
    b.cyl(.131,.129,.016,brass,[x,y+.044,z],undefined,10)
    l.ball(.077,0xffd073,[x,y-.009,z],[1,1.27,1],8,1.95)
    b.cyl(.063,.048,.023,bronze,[x,y-.095,z],undefined,8)
    for(const s of [-1,1])twig(b,brass,[x+s*.068,y-.091,z],[x+s*.098,y+.044,z],.008,.008,4)
  }

  const [x,y,z]=piling.toArray()
  b.cyl(.134,.156,y-.029,plank,[x,.5*(y-.029),z],undefined,11)
  b.cyl(.151,.152,.057,metal,[x,y-.036,z],undefined,11)
  b.cyl(.145,.145,.018,oak,[x,y-.009,z],undefined,11)
  for(const h of [.702,.737,.772,.808])b.cyl(.154,.155,.027,straw,[x,h,z],undefined,11)
  stem(b,straw,t=>[x+.118*t,.767-.247*sin(t*PI)+.048*t,z+.125+.06*sin(t*PI)],.014,10,5)
  for(const s of [-1,1]){
    const u=x+s*.081
    twig(b,straw,[u,.715,.297],[u,.541+s*.058,.36],.009,.009,4)
    b.ball(.06,s<0?rim:orange,[u,.515+s*.058,.359],[1,1.36,1],6)
    b.cyl(.062,.062,.022,fog,[u,.515+s*.058,.359],undefined,7)
  }
  const cx=1.236,cz=.451
  for(let i=0;i<13;i++){
    const a=i*tau/13
    twig(b,oak,[cx+.213*sin(a),.019,cz+.215*cos(a)],
      [cx+.178*sin(a),.413,cz+.179*cos(a)],.014,.013,5)
  }
  for(let i=0;i<13;i++){
    const a=tau*i/13,q=tau*(i+1)/13
    for(const s of [-1,1]){
      const u=s===1?a:q,v=s===1?q:a
      twig(b,s===1?straw:bronze,[cx+.212*sin(u),.033,cz+.213*cos(u)],
        [cx+.183*sin(v),.398,cz+.184*cos(v)],.005,.005,4)
    }
  }
  for(const h of [.025,.215,.403]){
    const r=.221-.081*h
    b.cyl(r,r,.033,h<.1?tar:hull,[cx,h,cz],undefined,13)
  }
  for(let j=0;j<2;j++)b.cyl(.225,.226,.016,straw,[cx,.018+.021*j,cz],undefined,13)
  b.cyl(.156,.156,.012,ink,[cx,.422,cz],undefined,12)
  b.cyl(.092,.106,.022,oak,[cx,.434,cz],undefined,10)
  b.cyl(.069,.069,.01,tar,[cx,.444,cz],undefined,10)
}

const hip=new T.Vector3(-.314,.917,-.361)
const skin=0xd58a60,flush=0xba5c42,hair=0xeee5cf,slate=0x85858f,mitt=0x1f6882
const brim=0x4b3541
function seaBoots(b:Builder){
  for(const s of [-1,1]){
    const leg=new Builder('indexed')
    loft(leg,ink,[[.238,.09],[.386,.091,.093],[.492,.085,.107,0,.04],
      [.715,.105,.104,-.04*s,-.05*s],[.972,.106,.124,-.078*s,-.069*s]],9)
    loft(leg,metal,[[.025,.092,.156,0,.048],[.102,.087,.161,0,.046],[.157,.082,.089,0,-.021],[.325,.105,.099]],9)
    leg.cyl(.106,.109,.046,brass,[0,.306,0],undefined,9)
    loft(leg,tar,[[.001,.092,.159,0,.049],[.037,.097,.174,0,.05]],9)
    b.merge(leg,[hip.x+.168*s,0,hip.z+.069*s],s*.207)
  }
}

function seller(b:Builder,[hull,rim,coat]:Livery){
  loft(b,coat,[
    [-.157,.26,.199],[-.088,.267,.179],[.114,.219,.161,0,.013],[.28,.224,.167,0,.012],
    [.389,.252,.159],[.486,.242,.149],[.563,.132,.117],[.577,.029,.03]
  ],13)
  loft(b,bronze,[[-.136,.265,.204],[-.111,.268,.201]],13)
  // A salt-bleached canvas apron with a pencil tucked under its tab.
  for(const s of [-1,1]){
    surface(b,plank,1,13,(u,v)=>{
      const x=(.143-.273*v+.036*(u-.5))*s
      return [x,.54-.409*v,-.129-.054*sin(PI*v)+.042*(1-v)+.009*s]
    })
    bars(b,plank,[s*.136,.519,.121],[s*.136,.519,-.098],.038)
    surface(b,straw,12,1,(u,v)=>[
      s*.235*sin(u*1.99),.093+v*.034,-.183*cos(u*1.99)
    ])
    twig(b,straw,[.005*s,.108,-.185],[s*.072,-.061,-.215],.017,.018,5)
  }
  b.ball(.019,brass,[0,.313,-.17],1,5)
  surface(b,hull,12,5,(u,v)=>{
    const a=(u-.5)*(2.71-1.345*v),r=.263-.032*v
    return [sin(a)*r,v*.616-.182-.016*sin(u*PI),.029+(.192-.034*v)*cos(a)]
  })
  for(const s of [-1,1]){
    bars(b,plank,[s*.105,.367,.166],[s*.138,.514,.119],.042)
    b.ball(.014,brass,[s*.111,.391,.179],[1,1,.65],5)
    b.ball(.104,coat,[s*.214,.48,.027],[.94,1,1.01],7)
  }
  b.box(.194,.114,.022,metal,[-.018,.244,.2])
  b.box(.199,.016,.025,straw,[-.018,.297,.203])
  twig(b,scarlet,[-.066,.29,.203],[-.084,.374,.205],.006,.006,5)
  twig(b,straw,[-.084,.374,.205],[-.087,.396,.205],.006,.001,4)
  b.cyl(.083,.091,.139,skin,[0,.569,.032],undefined,10)
  loft(b,rim,[[.475,.155,.141],[.487,.17,.145],[.541,.146,.154],[.558,.109,.134]],12)
  loft(b,ink,[[.504,.163,.15],[.516,.163,.151]],12)
  surface(b,rim,3,7,(u,v)=>[.062+.068*u+.012*sin(v*PI),.5-.279*v,.14+.073*sin(v*2.01)+.008*sin(u*PI)])

  // The free hand lifts the largest of the morning catch by its tail.
  twig(b,coat,[-.227,.484,.034],[-.381,.254,.119],.098,.084,10)
  b.ball(.082,coat,[-.381,.254,.119],1,7)
  twig(b,coat,[-.381,.254,.119],[-.458,.458,.236],.084,.079,9)
  twig(b,rim,[-.441,.409,.208],[-.457,.451,.233],.084,.084,9)
  twig(b,mitt,[-.454,.436,.225],[-.493,.524,.28],.071,.047,8)
  b.ball(.052,mitt,[-.507,.543,.29],[1.11,.81,.98],7)
  catchFish(b,(x,y,z)=>[-.525+1.03*x,.126+1.059*y,.318+z],sea,true)
  for(let i=0;i<3;i++)twig(b,mitt,[-.558,.527+.016*i,.301],[-.504,.531+.016*i,.344],.012,.011,5)
  twig(b,mitt,[-.464,.564,.293],[-.487,.537,.341],.021,.016,6)
}

function skipper(b:Builder,[hull,rim,coat]:Livery){
  loft(b,skin,[
    [.004,.051,.074,0,.017],[.054,.091,.093,0,.013],[.117,.104,.115,0,.004],
    [.166,.11,.108],[.247,.083,.084],[.258,.018,.024]
  ],14)
  loft(b,hair,[[-.047,.032,.037,.004,.089],[-.019,.073,.059,0,.068],
    [.046,.101,.095,0,.029],[.087,.106,.105,0,.014],[.107,.092,.084]],13)
  for(const s of [-1,1]){
    b.ball(.021,skin,[s*.103,.103,.002],[.83,1.67,1],6)
    b.ball(.023,hair,[s*.091,.132,.033],[.83,2.13,1.25],6)
    stem(b,hair,t=>[s*(.084+.014*sin(PI*t)),.121-.071*t,-.024-.048*t],.018,5,4)
    stem(b,hair,t=>[s*(.065+.016*sin(PI*t)),.035-.061*t,.097-.013*t],.012,5,4)
    b.ball(.022,flush,[s*.069,.105,.091],[1.12,.55,.317],7)
    b.ball(.025,slate,[s*.069,.029,.079],[.87,1.73,.568],6)
    stem(b,hair,t=>[s*(.014+.071*t),.163+.01*sin(PI*t)-.012*t,.114-.047*t*t],
      t=>.011-.005*t,7,5)
  }
  b.ball(.107,hair,[0,.124,-.042],[1.04,1.02,.828],9)
  // The chin, moustache and brows overlap, with a hint of a smile.
  stem(b,brim,t=>[(t-.5)*.091,.039+.046*(t-.5)**2,.13-.02*(t-.5)**2],.0045,7,5)
  for(const s of [-1,1])stem(b,fog,t=>[
    s*(.007+.074*t),.069-.023*t+.014*sin(PI*t),.13-.042*t*t
  ],t=>.021-.015*t,8,6)
  twig(b,skin,[0,.153,.099],[0,.098,.133],.013,.025,7)
  b.ball(.023,skin,[0,.1,.128],[1.1,.934,1],8)
  // A varnished sou'wester with the brim dropped over the nape.
  loft(b,coat,[[.201,.134,.148],[.221,.125,.143],[.272,.103,.109],[.29,.054,.064],[.296,.001,.001]],15)
  surface(b,coat,18,3,(u,v)=>{
    const a=u*tau
    return [(.116+.06*v)*sin(a),.217-v*(.042-.047*cos(a)),(.119+.066*v)*cos(a)-.011]
  })
  loft(b,hull,[[.213,.137,.156],[.24,.128,.145]],15)
  loft(b,brim,[[.219,.138,.157],[.227,.136,.155]],15)
  b.ball(.02,rim,[0,.224,.154],[1.1,.87,.4],6)
  surface(b,bronze,18,1,(u,v)=>{
    const a=u*tau
    return [.1765*sin(a),.175-.008*v+.047*cos(a),.1855*cos(a)-.011]
  })
}

function eyes(b:Builder){
  for(const s of [-1,1]){
    b.ball(.018,white,[s*.043,0,.106],[1.17,.69,.57],7)
    b.ball(.01,ink,[s*.042+.002,0,.113],[.97,1,.63],7)
    b.ball(.003,white,[s*.042-.001,.003,.12],1,5)
    twig(b,brim,[s*.023,.009,.116],[s*.061,.008,.101],.0027,.0036,5)
  }
}

function glove(b:Builder){
  b.ball(.044,mitt,[.012,0,0],[1.16,.993,1],7)
  b.ball(.044,mitt,[.051,0,.002],[1.13,.89,1],7)
  for(let i=0;i<4;i++){
    const x=.116-.007*i,y=.019-i*.015
    twig(b,mitt,[.056,y-.002,.029],[x,y,.023],.013,.011,6)
    twig(b,mitt,[x,y,.023],[x-.003,y+.003,-.006],.011,.009,6)
  }
  twig(b,mitt,[.029,.027,-.025],[.071,.037,-.029],.022,.016)
  twig(b,mitt,[.071,.037,-.029],[.107,.027,-.008],.017,.011)
}

const ankle=new T.Vector3(piling.x,1.089,piling.z)
const roost=new T.Vector3(-.179,.212,0)
const bill=new T.Vector3(-.176,-.016,0)
const smelt=new T.Vector3(.239,.022,0)
function webbing(b:Builder){
  for(const s of [-1,1]){
    const z=.15+.038*s
    twig(b,orange,[.9,1.021,z],[.899,1.116,z],.01,.013,6)
    for(const q of [-1,1]){
      triangle(b,sun,[.925,1.017,z],[.796,1.015,z+q*.03],[.79,1.017,z])
      twig(b,orange,[.9,1.02,z],[.794,1.018,z+q*.026],.006,.003,5)
    }
    twig(b,orange,[.898,1.019,z],[.776,1.014,z],.009,.004,6)
  }
}

function gull(b:Builder){
  // Long scapulars overlap the white belly. A few black tips are
  // picked out in white, recognisable even against the water.
  const rows=[[-.212,.109,.008,.012],[-.144,.108,.09,.084],[.014,.097,.097,.104],
    [.161,.12,.052,.059],[.243,.112,.029,.029]]
  surface(b,white,12,rows.length-1,(u,v)=>{
    const [x,y,h,r]=rows[Math.round(v*(rows.length-1))]
    return [x,y+h*cos(u*tau),r*sin(u*tau)]
  })
  twig(b,white,[-.111,.102,0],[-.179,.214,0],.093,.066,11)
  for(const s of [-1,1]){
    surface(b,0x89a4bd,13,5,(u,v)=>{
      const x=-.139+.415*u
      const bow=sin(u*PI)**.69
      return [x,.141+.031*u+.053*bow-(.029+.153*bow)*v,
        s*(.044+.075*sin(PI*(u+.165))-.009*u+.016*sin(v*PI))]
    })
    for(let i=0;i<4;i++){
      const x=.024+i*.037,y=.054+i*.023,z=s*(.121-i*.012)
      surface(b,i===0?metal:0x6685a4,5,1,(u,v)=>[
        x-.089+.267*u,y+.067*u+.034*v-.019*sin(PI*u),z*(1-.47*u+.213*sin(PI*u))
      ])
      surface(b,ink,5,1,(u,v)=>[x+.09+u*.126,y+.046+.039*u+.038*v-.021*v*u,
        z*(.869-.45*u)+.003*s])
      triangle(b,fog,[x+.163,y+.078,z*.644],[x+.201,y+.094,z*.517],[x+.177,y+.105,z*.597])
    }
    triangle(b,white,[.108,.103,0],[.309,.139,s*.062],[.301,.124,0])
  }
}

function gullHead(b:Builder){
  b.ball(.081,white,[0,0,0],[1.09,1,.952],12)
  for(const s of [-1,1]){
    b.ball(.014,brass,[-.039,.019,s*.063],[1,1,.61],7)
    b.ball(.011,ink,[-.039,.019,s*.069],[1,1,.69],6)
    b.ball(.003,white,[-.042,.022,s*.076],1,5)
    twig(b,fog,[-.071,.038,s*.035],[-.019,.047,s*.062],.008,.003)
  }
  // An orange hook with the characteristic red mark on its lower side.
  twig(b,sun,[-.068,.002,0],[-.16,-.001,0],.022,.013,9)
  twig(b,sun,[-.158,-.001,0],[-.177,-.016,0],.013,.004,8)
  twig(b,orange,[-.063,-.021,0],[-.165,-.017,0],.015,.006,7)
  for(const s of [-1,1]){
    b.ball(.01,scarlet,[-.143,-.019,s*.005],[1,.93,1],6)
    twig(b,bronze,[-.087,.009,s*.019],[-.11,.008,s*.016],.0026,.002,4)
  }
}

const up=new T.Vector3(0,1,0)
const tray=new T.Vector3(.309,1.094,.109)
const elbowLength=.319,lowerLength=.29
const clear=new T.Vector3(.375,1.285,.118)
const pivotToArm=new T.Vector3(.216,.502,.041)

/** The keeper and the gull share a single rendezvous on the tip of
 * the bill. The glove is solved backwards from there, so seeking the
 * performance can never leave a sprat floating in the air. */
class Exchange {
  private readonly basis:T.Matrix4
  private readonly vector=new T.Vector3()
  private readonly elbowPole=new T.Vector3()
  private readonly rotation=new T.Euler()
  private frame=-1
  board=new T.Quaternion()
  body=new T.Quaternion()
  face=new T.Quaternion()
  wing=new T.Quaternion()
  gull=new T.Quaternion()
  upper=new T.Quaternion()
  lower=new T.Quaternion()
  hand=new T.Quaternion()
  tail=new T.Quaternion()
  shoulder=new T.Vector3()
  elbow=new T.Vector3()
  wrist=new T.Vector3()
  chin=new T.Vector3()
  eye=new T.Vector3()
  head=new T.Vector3()
  tip=new T.Vector3()
  sprat=new T.Vector3()
  size=0
  blink=1
  constructor(address:Pin){this.basis=address.matrix.clone().invert()}
  at(index:number,w:World,phase:number){
    if(this.frame===index)return this
    this.frame=index
    const local=this.vector.copy(w.site.focus).applyMatrix4(this.basis)
    const glance=Math.min(.84,Math.max(-.84,Math.atan2(local.x-hip.x,Math.max(1,local.z))))
    const close=w.reduced?0:1-smooth(6,16,Math.hypot(local.x,local.z))
    const t=w.t+phase*9.6/tau,u=t%9.6
    const span=(a:number,b:number,c:number,d:number)=>smooth(a,b,u)-smooth(c,d,u)
    const lift=span(1.06,2.03,7.62,9.6)
    const offer=span(2.53,3.83,4.36,5.173)
    const lean=span(2.98,3.83,4.56,5.24)
    const gulp=span(4.83,5.255,5.47,5.96)
    const interest=span(5.34,6.02,7.41,8.41)
    const aware=(1-offer)*close
    const beat=w.strength
    const air=sin(t*2.45+.64)
    const e=this.rotation
    this.board.setFromEuler(e.set(.021*air+.073*beat+.029*close,-.045+.047*sin(t*1.195),.015*air,'YXZ'))
    this.body.setFromEuler(e.set(.061+.1*offer+.013*air,.068+.14*offer,
      -.027-.06*offer+.008*sin(t*1.945),'YXZ'))
    this.chin.set(0,.571,.041).applyQuaternion(this.body).add(hip)
    const look=aware*(.7+.256*interest)
    this.face.setFromEuler(e.set(
      lerp(.397-.18*lift+.094*offer,-.057,look),
      lerp(.912+.163*offer-.479*interest,glance,look),
      -.023-.049*lean+.051*interest,'YXZ'))
    this.eye.set(0,.127,0).applyQuaternion(this.face).add(this.chin)
    this.blink=1-.946*(span(1.491,1.559,1.601,1.72)+span(5.548,5.624,5.666,5.75)+span(8.12,8.19,8.24,8.34))

    // The feet remain planted. The bird leans from the hocks to take
    // the fish, then lifts its bill and follows the passing coach.
    this.wing.setFromEuler(e.set(0,.105+.093*interest,
      -.036+.315*lean-.073*gulp+.019*sin(t*4.41),'YXZ'))
    this.head.copy(roost).applyQuaternion(this.wing).add(ankle)
    this.gull.setFromEuler(e.set(.152*interest,.166+interest*(.429+.319*close),
      .018+.124*lean+.201*(1-lift)-.581*gulp+.037*sin(4.317*t),'YXZ'))
    this.tip.copy(bill).applyQuaternion(this.gull).add(this.head)

    // Pick up, present, let go and return. Keep the tail inside the
    // gloved fingertips until the fingers and bill meet the same fish.
    this.hand.setFromEuler(e.set(0,-.936+.323*offer,-.302+.319*lift+.079*offer,'YXZ'))
    this.sprat.copy(tray).lerp(clear,lift).lerp(this.tip,offer)
    this.wrist.copy(this.sprat).sub(this.vector.copy(smelt).applyQuaternion(this.hand))
    this.size=span(.696,1.032,5.174,5.542)
    if(u<=4.21){
      this.tail.copy(this.hand)
      // The tail stays in the glove while the silver side is revealed
      // above the ice. At full length the nose reaches the bill.
      this.sprat.addScaledVector(this.vector.set(.121,0,0).applyQuaternion(this.hand),this.size-1)
    }else{
      const d=smooth(4.312,5.063,u)
      this.sprat.copy(this.tip)
      this.tail.setFromEuler(e.set(0,-.613+.528*d,.096+1.256*d,'YXZ'))
    }

    this.shoulder.copy(pivotToArm).applyQuaternion(this.body).add(hip)
    const line=this.vector.subVectors(this.wrist,this.shoulder)
    const length=line.length()
    const h=(elbowLength**2+length**2-lowerLength**2)/(2*length)
    line.divideScalar(length)
    const pole=this.elbowPole.set(.25,-1,-.61)
    pole.addScaledVector(line,-pole.dot(line)).normalize()
    this.elbow.copy(this.shoulder).addScaledVector(line,h)
      .addScaledVector(pole,Math.sqrt(Math.max(0,elbowLength**2-h*h)))
    this.upper.setFromUnitVectors(up,line.subVectors(this.elbow,this.shoulder).normalize())
    this.lower.setFromUnitVectors(up,line.subVectors(this.wrist,this.elbow).normalize())
    return this
  }
}

// The two lamps colour only the barrow. They use the shared noise field
// and leave all four moving lamp slots available to the rest of the port.
function lampOil(w:World,sites:Pin[]){
  const timber=pigment(w,'wood'),cloth=pigment(w,'cloth')
  const light=sites.map(p=>[lampKey.clone().applyMatrix4(p.matrix),lampRim.clone().applyMatrix4(p.matrix)])
  const key={value:new T.Vector4()},rim={value:new T.Vector3()}
  w.site.move.push(()=>{
    let near=Infinity,index=0
    for(let j=0;j<light.length;j++){
      const d=light[j][0].distanceToSquared(w.site.focus)
      if(d<near){near=d;index=j}
    }
    const [a,b]=light[index]
    key.value.set(a.x,a.y,a.z,(1-smooth(32*32,64*64,near))*(.972+.168*w.strength))
    rim.value.copy(b)
  })
  for(const material of [timber,cloth]){
    const prep=material.onBeforeCompile
    material.customProgramCacheKey=()=>'quayside-oil-1'
    material.onBeforeCompile=(shader,r)=>{
      prep.call(material,shader,r)
      Object.assign(shader.uniforms,{barrowKey:key,barrowRim:rim})
      shader.fragmentShader=/*glsl*/`
        uniform vec4 barrowKey;
        uniform vec3 barrowRim;
        float lantern(vec3 v,vec3 n) {
          float d=dot(v,v);
          float f=1.-smoothstep(.054,5.9,d);
          return f*f*(.215+.785*max(.0,dot(v,n)*inversesqrt(d+.026)));
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
        vec3 pier=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        vec3 weave=transpose(mat3(viewMatrix))*normal;
        vec3 keyOil=vec3(.979,.678,.412)*lantern(barrowKey.xyz-pier,weave);
        vec3 sideOil=vec3(.846,.657,.517)*lantern(barrowRim-pier,weave);
        outgoingLight+=diffuseColor.rgb*(vec3(.067,.076,.111)+barrowKey.w*(keyOil+sideOil));
        #include <opaque_fragment>
      `)
    }
  }
  return {wood:{far:95,pigment:timber},oilskin:{far:95,pigment:cloth}}
}

/** The port supplies grade-corrected pitches. One pass of the world
 * clock feeds every joint, even on frames with no change in the song. */
export function wharf(w:World,sites:Pin[]){
  if(!sites.length)return
  const n=w.place.number,colours=liveries[n]??liveries[1]
  const {wood,oilskin}=lampOil(w,sites)
  const actors:Exchange[]=[]
  let frame=0
  w.site.move.push(()=>{frame++})
  const show=(i:number,f:number)=>(actors[i]??=new Exchange(sites[i])).at(frame,w,f)
  w.piece('Morning auction',sites,(b,l)=>{
    stall(b,l,colours,n)
    seaBoots(b)
    webbing(b)
  },{...wood,emission:w.lens(w=>.918+.083*w.strength)})
  w.piece('Painted harbour',sites,b=>{
    const board=new Builder('indexed')
    crest(board,n,colours)
    b.merge(board,[0,-.448,0])
    for(const s of [-1,1]){
      const x=.406*s
      twig(b,brass,[x,0,0],[x,-.147,0],.01,.011,5)
      b.cyl(.019,.016,.038,bronze,[x,-.115,0],undefined,7)
    }
  },{...wood,motion:(_,o,f,i)=>{
    o.position.copy(pivot)
    o.quaternion.copy(show(i,f).board)
  }})
  w.piece('Shore leave',sites,b=>seller(b,colours),{...oilskin,motion:(_,o,f,i)=>{
    o.position.copy(hip)
    o.quaternion.copy(show(i,f).body)
  }})
  w.piece('Salt beard',sites,b=>skipper(b,colours),{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.chin)
    o.quaternion.copy(a.face)
  }})
  w.piece('Counting customers',sites,eyes,{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.eye)
    o.quaternion.copy(a.face)
    o.scale.y=a.blink
  }})
  w.piece('Oilskin shoulder',sites,b=>{
    const coat=colours[2]
    loft(b,coat,[[0,.098],[.083,.094],[.181,.079],[.26,.09],[elbowLength,.075]],9)
    b.ball(.077,coat,[0,elbowLength,0],1,7)
    b.cyl(.089,.089,.026,metal,[0,.237,0],undefined,9)
  },{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.shoulder)
    o.quaternion.copy(a.upper)
  }})
  w.piece('Waxed cuff',sites,b=>{
    loft(b,colours[2],[[.007,.072],[.065,.081],[.191,.072],[.215,.067]],9)
    b.cyl(.081,.082,.033,colours[1],[0,.157,0],undefined,9)
    b.ball(.066,mitt,[0,.188,0],[1,.82,1],6)
    b.cyl(.079,.08,.012,ink,[0,.143,0],undefined,9)
    loft(b,mitt,[[.186,.077],[.201,.075],[.24,.043],[lowerLength,.039]],9)
  },{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.elbow)
    o.quaternion.copy(a.lower)
  }})
  w.piece('Fisher’s glove',sites,glove,{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.wrist)
    o.quaternion.copy(a.hand)
  }})
  w.piece('Herring gull',sites,gull,{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(ankle)
    o.quaternion.copy(a.wing)
  }})
  w.piece('Red spot',sites,gullHead,{...oilskin,motion:(_,o,f,i)=>{
    const a=show(i,f)
    o.position.copy(a.head)
    o.quaternion.copy(a.gull)
  }})
  w.piece('First sprat',sites,b=>catchFish(b,(x,y,z)=>[-.294*y,x*.319,z*.288],blue),
    {...oilskin,motion:(_,o,f,i)=>{
      const a=show(i,f)
      o.position.copy(a.sprat)
      o.quaternion.copy(a.tail)
      o.scale.setScalar(a.size)
    }})
}
