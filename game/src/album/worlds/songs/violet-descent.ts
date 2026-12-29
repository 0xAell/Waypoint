import {halos} from '../air'
import {hoop,rod,stem,Strokes,wire} from '../forms'
import {flame} from '../hearth'
import {towers} from '../metro'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {cog} from '../works'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const onyx=0x11172d,blue=0x26365c,steel=0x566281,pink=0xff2071,cyan=0x38e5fe,orange=0xff742d
const heat=(w:World)=>w.cue(124.71,135.28)*(1-w.cue(157.973,189.71))
const flare=(w:World)=>.193+.71*w.cue(38.73,44.91)-.69*w.cue(213.861,257.131)
function level(w:World,s:number){
  if(s<0)return .119+.817*w.cue(21.51,73.47)-.931*w.cue(89.19,101.67)+
    .861*w.cue(123.11,147.31)-.73*w.cue(161.497,171.431)+.314*w.cue(191.473,202.691)-.449*w.cue(214.173,231.43)
  return .89-.773*w.cue(44.071,62.37)+.819*w.cue(68.13,89.79)-.741*w.cue(151.371,163.97)+
    .47*w.cue(177.37,184.37)-.591*w.cue(192.93,204.44)
}

function derrick(w:World,pins:Pin[]){
  w.piece('Overhead winding stage',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*9.47
      for(const sign of [-1,1]){
        b.box(.761,33.17,.821,blue,[x,15.93,sign*3.39])
        l.box(.19,28.977,.843,s<0?pink:cyan,[x,16.971,sign*3.491])
      }
      for(let i=0;i<8;i++){
        const y=4.091*i+.31
        rod(b,[x,y,-3.41],[x,y+3.981,3.41],.151,steel)
        rod(b,[x,y,3.41],[x,y+3.981,-3.41],.151,steel)
        b.box(1.371,.413,9.37,blue,[x,y,0])
        l.box(.719,.221,.129,orange,[x,y,4.73],undefined,1.943)
      }
      b.box(4.271,1.179,8.39,steel,[x,-.129,0])
      b.box(1.17,32.71,.913,blue,[s*.87,15.93,-1.531])
      for(let j=0;j<4;j++)l.box(.241,29,.241,cyan,[s*(.279+j*.25),16.63,-1.031],undefined,.411)
    }
    b.box(24.19,2.67,8.19,onyx,[0,31.74,0])
    b.box(24.93,.841,8.91,steel,[0,30.711,0])
    for(let i=0;i<17;i++){
      b.box(.497,1.741,.191,steel,[i*1.37-10.761,32.13,4.17],tilt(.267))
      l.box(.641,.911,.211,0x6d69df,[i*1.37-10.13,32.13,4.21],tilt(.267),1.17)
    }
    l.box(24.97,.197,.19,pink,[0,30.73,4.491],undefined,2.341)
    wire(b,[-11.31,30.73,1.37],[11.31,30.73,1.37],.113,onyx,.69)
  },{far:214,emission:w.lens(flare)})
  w.piece('Ground level landing',pins,(b,l)=>{
    b.box(22.73,.73,11.71,blue,[0,.37,0])
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const y=.73+.613*j
        b.box(6.79,.641,6.73,onyx,[s*4.91,y,0])
        l.box(6.91,.073,6.79,s<0?pink:cyan,[s*4.91,y+.19,0],undefined,1.61)
      }
      for(let j=0;j<5;j++)b.box(2.11,.179,.91,steel,[s*8.417,.741-.169*j,6.13+j*.791])
    }
  },{far:161,emission:w.lens(flare)})
}

function funicular(w:World,p:Pin[],s:number){
  const tone=s<0?pink:cyan
  const strength=(w:World)=>.19+.93*flare(w)+.39*level(w,s)
  const at=w.offset(p,4.933*s,0,0)
  const bottom=(w:World)=>2.37+20.91*level(w,s)
  w.piece('Hoist and drums',w.offset(at,0,31.691,4.277),b=>{
    cog(b,1.761,23,6,steel,onyx)
  },{far:167,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.z=-bottom(w)*.619}})
  w.piece('Hoist suspension',w.offset(at,0,30.391,0),b=>{
    for(const x of [-1.81,-.911,.911,1.81])rod(b,[x,0,0],[x,-1,0],.063,onyx,5)
  },{far:183,margin:31,cast:false,motion:(w,o)=>{o.scale.y=30.391-6.061-bottom(w)}})
  w.piece(s<0?'Rose lift':'Violet lift',at,(b,l)=>{
    b.box(6.71,.667,5.691,steel,[0,.333,0])
    b.box(5.71,.861,4.71,blue,[0,5.431,0])
    b.box(6.93,.471,6.11,blue,[0,4.957,0])
    b.box(6.41,4.231,4.21,onyx,[0,2.69,-.67])
    for(const d of [-1,1]){
      b.box(2.871,4.14,.213,steel,[d*1.439,2.657,2.04])
      l.box(2.31,2.79,.219,tone,[d*1.446,2.939,2.11],undefined,.471)
      b.box(.317,4.41,5.63,blue,[d*3.057,2.739,0])
      b.box(.217,4.31,.211,steel,[d*2.941,2.761,2.651])
      l.box(.179,4.47,.179,tone,[d*3.277,2.753,2.851],undefined,2.773)
      b.cyl(.311,.34,1.731,steel,[d*1.41,5.71,0],tilt(Math.PI/2),11)
      for(let j=0;j<2;j++)l.box(1.71,.193,.151,0xddddff,[d*.63,2.173+j*.911,2.46],tilt(d*.571),2.47)
      for(let i=0;i<3;i++)b.box(.717,.149,.791,onyx,[d*3.49,2.87+i*.413,-.391])
    }
    for(const y of [.19,4.93])l.box(6.917,.147,6.13,tone,[0,y,0],undefined,2.731)
    hoop(l,tone,0,2.89,2.43,2.191,1.793,.091,0,tau,2.69)
    l.cyl(.141,.141,.91,orange,[1.31,5.331,2.67],up,8,1.91)
  },{far:181,margin:31,pigment:pigment(w,'foil'),emission:w.lens(strength),motion:(w,o)=>{
    o.position.y=bottom(w)
  }})
  const flameSpot=w.offset(p,10.181*s,2.13,3.46,2.813)
  flame(w,flameSpot,heat)
  vapour(w,'Steam vent',flameSpot,0xd299cf,4.871,7.731,.37,w=>.071+.781*heat(w))
  w.glow(flameSpot,orange,5.47,w=>2.31*heat(w))
  halos(w,w.offset(at,0,3.437,4.61),tone,11.17,9.491,.391,w=>strength(w)*(1-level(w,s)))
}

export const violetDescent:Place={
  number:23,id:'let-you-down',name:'Violet Descent',accent:'#ff438b',duration:283.423,
  description:'A pair of neon lifts rise together and fall apart while the cooling vents breathe fire.',
  setting:{
    light:[[0x12162d,0x491f5d,0x292749,0x738afb,.963,.367],[0x221339,0xff3845,0xa13651,0xff611e,.717,.197],
      [0x071734,0x153f61,0x18375c,0x64baff,.973,.291]],ground:['yard',0x111627,0x383155],horizon:['city',0x0d1634,0x462c46],
    sky:'crescent',air:'embers',lamps:'mast',wet:.831,bearing:.761,haze:4.19,changes:[.39,.473,.521,.769],
  },
  *build(w){
    w.play(w=>{w.brush.sparks.value=.131+1.791*heat(w)})
    const posts=w.row(p=>p.feature()&&p.at(28.417,p.sign*13.731,1,-.23,p.outer?.13:-.13))
    w.assembly(posts,183)
    derrick(w,posts)
    for(const s of [-1,1])funicular(w,posts,s)
    yield
    const lofts=w.row((p,r)=>p.at(p.feature()?49:28,-p.sign*6.93,[r.range(1.11,1.47),r.range(.741,1.81),.771],-.77))
    towers(w,lofts,{shell:onyx,line:cyan,edge:blue,light:pink,sky:0x6456da,power:w=>.57+flare(w)})
    const fences=w.row((p,r)=>p.at(11.37,-p.sign*11.071,r.range(.77,1.3),-.17))
    w.piece('Direction vanes',fences,(b,l)=>{
      const rails=new Strokes()
      for(let i=0;i<15;i++){
        const x=i*.671-4.71
        rails.line([x,0,0],[x,1.731,0],.057)
      }
      rails.merge(b,steel)
      b.box(10.17,.14,.127,steel,[0,1.69,0])
      for(let i=0;i<4;i++)stem(l,i%2?pink:cyan,t=>[-3.71+i*2.191+1.43*t,1.269-Math.sin(t*Math.PI)*.73,.11],.087,7,4,2.39)
    },{far:124,cast:false,emission:w.lens(flare)})
  }
}
