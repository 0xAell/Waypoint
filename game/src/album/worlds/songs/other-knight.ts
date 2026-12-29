import type {Builder} from '../../../core/builder'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,loft,ring,stem,twig,wire} from '../forms'
import {pigment} from '../pigment'
import {saloon} from '../wheels'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const ivory=0xffe2b1,ink=0x292036,black=0x120f21,gilt=0xb57540,hot=0xff3619,night=0x62d9ff
const pitch=3.319
const echo=(w:World)=>w.cue(35.91,45.63)*(1-w.cue(55.71,67.31))+
  w.cue(103.71,110.53)*(1-w.cue(118.31,126.73))+w.cue(169.41,176.71)
const light=(w:World)=>.47+echo(w)*1.37+.153*w.strength

// Each knight travels one file and two ranks or two files and one
// rank. The replies lag by three seconds, always a half-turn around
// the board from the opening move.
const plays:readonly [number,number,number][]=[
  [0,1,2],[13.63,0,0],[22.91,1,2],[34.39,2,4],[45.57,3,2],
  [64.77,1,3],[78.41,0,1],[87.71,2,2],[110.47,3,4],[122,1,3],
  [136.71,2,5],[153.2,0,4],[164.97,1,2],[176.67,2,4],[187.91,3,2],
]
function horse(b:Builder,l:Builder,body:number,border:number,eye:number){
  loft(b,body,[[-.03,1.513],[.427,1.593],[.713,1.27],[.93,1.379],[1.29,1.113],[1.531,1.173],
    [2.31,1.287,1.081,-.08],[3.91,1.41,1.03,-.31],[5.31,1.319,.872,-.671],
    [6.74,1.173,.833,-.59],[7.93,1.397,.93,-.199],[8.41,1.311,.861,.119],
    [8.931,1.133,.717,.391],[9.213,.617,.57,.411]],19)
  for(const y of [.479,.979,1.357])ring(b,border,0,y,0,1.551-.27*y,1.551-.27*y,.093)
  b.ball(1.071,body,[.77,7.771,0],[1.227,1.241,.987],13)
  b.ball(.973,body,[1.831,7.491,0],[1.791,.913,.741],13)
  b.ball(.83,body,[2.863,6.893,0],[1.171,1.011,.841],11)
  for(const s of [-1,1]){
    twig(b,body,[.131,8.57,.517*s],[-.237,10.441,.913*s],.453,.051,8)
    twig(b,border,[.321,8.791,.673*s],[-.179,10.217,.923*s],.171,.029,6)
    b.ball(.277,black,[1.13,8.071,.941*s],[1.13,.91,.571],9)
    l.ball(.141,eye,[1.173,8.09,1.041*s],1,7,1.97)
    b.ball(.181,black,[3.31,7.119,.59*s],[1,.743,.611],7)
    l.box(1.63,.077,.117,eye,[.73,8.543,.941*s],tilt(-.31),.69)
    b.box(1.63,.147,.173,border,[.73,8.531,.877*s],tilt(-.31))
    b.box(.173,1.741,.181,border,[2.41,7.017,.71*s],tilt(.31))
    stem(b,border,t=>[2.697-2.74*t,6.497+1.537*t,.717*s+.357*s*Math.sin(t*2.91)],.077,15,5)
    hoop(b,gilt,2.71,6.39,.749*s,.291,.287,.071)
    wire(b,[2.71,6.131,.749*s],[-.731,2.317,1.12*s],.081,border,.873,13)
  }
  for(let i=0;i<13;i++){
    const q=i/12,x=-.73-1.17*Math.sin(Math.PI*q),y=9.17-q*6.41
    stem(b,border,t=>[x-.913*t,y+.371*Math.sin(t*tau*.67)-.671*t,.191*Math.cos(t*2.71+i)],t=>.343-.31*t,11)
    for(const s of [-1,1])stem(l,eye,t=>[x-.967*t,y+.379*Math.sin(t*tau*.67)-.671*t,s*(.36-.31*t)+.191*Math.cos(t*2.71+i)],.039,11,5,.43)
  }
}
function knight(w:World,boards:Pin[],s:number){
  const paint=s>0?ink:ivory,rim=s>0?gilt:0x8b392f,glint=s>0?night:hot
  w.piece(s>0?'Jet knight':'Bone knight',boards,(b,l)=>horse(b,l,paint,rim,glint),
    {far:181,margin:21,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
      const delay=s>0?3:0
      let x=1,z=2,h=0
      for(let i=1;i<plays.length;i++){
        const [at,file,rank]=plays[i]
        if(at+delay>w.seconds)break
        const u=w.cue(at+delay,at+delay+2.83)
        x+=(file-x)*u
        z+=(rank-z)*u
        h=4*u*(1-u)
      }
      o.position.set((3.5-x)*pitch*s,.597+4.917*h,(3.5-z)*pitch*s)
      o.rotation.z=.117*h
      o.rotation.y=s>0?Math.PI:0
    }})
}
function board(w:World,pins:Pin[]){
  w.piece('Marquetry board',pins,(b,l)=>{
    b.box(27.73,1.089,27.73,ink,[0,-.231,0])
    b.box(27.39,.379,27.39,gilt,[0,.219,0])
    for(let j=0;j<8;j++)for(let k=0;k<8;k++){
      const x=pitch*(j-3.5),z=pitch*(k-3.5)
      b.box(pitch-.019,.19,pitch-.019,(j+k)%2?0xd9a680:black,[x,.497,z])
    }
    for(const s of [-1,1])for(const j of [-1,1]){
      l.box(13.41,.073,.089,j>0?night:hot,[6.71*j,.39,13.59*s])
      l.box(.089,.073,13.41,s>0?night:hot,[13.59*s,.39,6.71*j])
    }
  },{far:169,pigment:pigment(w,'wood'),emission:w.lens(light)})
  for(const s of [-1,1]){
    knight(w,pins,s)
    w.glow(w.offset(pins,s*5.47,7.631,4.19),s>0?night:hot,14.319,w=>1.747*light(w))
  }
}

export const otherKnight:Place={
  number:45,id:'enemy',name:'The Other Knight',accent:'#ff8249',duration:214.994,
  description:'A jet knight answers every jump of its ivory rival on a rain-soaked city chessboard.',
  setting:{
    light:[[0x1c162a,0xb13535,0x672e31,0xff7355,.911,.117],[0x071332,0x287a9e,0x2c4d79,0x7ae0ff,.973,.213],
      [0x28162c,0xb31b41,0x732640,0xff8551,.937,.131]],ground:['paving',0x21182d,0x684153],horizon:['city',0x20182f,0x465470],
    sky:'eclipse',air:'rain',lamps:'boulevard',wet:.987,bearing:1.231,haze:3.171,changes:[.223,.411,.653,.849],
  },
  *build(w){
    const plots=w.grade(w.row(p=>p.feature()&&p.at(26.973,p.sign*12.917,1,-.117,p.outer?.117:-.117)))
    w.assembly(plots,175)
    board(w,plots)
    yield
    apartments(w,w.row((p,r)=>p.at(p.feature()?53:36,p.feature()?-p.sign*15.73:r.range(-11,11),[p.feature()?1.11:1.71,p.feature()?.51:r.range(.79,1.319),1.31],-.71)),
      {wall:0x484157,band:black,pane:0xffca73,floors:6,bays:8,balconies:true})
    orchard(w,belt(w,1,41.79,6.43),ink,[0x59333f,0x341849],undefined,true)
    w.piece('Outbound taxi rank',banks(w,1,1.13,1.19),(b,l)=>saloon(b,l,0x9e2937,true),{far:129})
  },
}
