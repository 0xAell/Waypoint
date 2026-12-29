import * as T from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {hoop,rod,stem,Strokes,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {cog} from '../works'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const marble=0xb6ada0,pearl=0xf8e9c3,slate=0x413845,copper=0xa7734f,onyx=0x182334
const moss=0x327175,blue=0x57abc9,amber=0xf6b361,fire=0xff6351
const gap=(w:World)=>.091+3.417*(1-w.cue(16.917,20.391))
const dust=(w:World)=>w.cue(26.53,32.61)*(1-w.cue(134.13,164.71))
const warmth=(w:World)=>.173+.71*dust(w)+.371*w.cue(83.91,99.119)+.27*w.strength
const ahead=(w:World)=>w.t-Math.max(0,Math.min(29.01,w.t-48.519))
const run=(w:World)=>9*3600+7*60+37.31+ahead(w)+21.17*w.cue(77.537,98.91)
const r=11.131,eyes=11,rise=1.717,hub=13.419
const hole=(i:number)=>(i-(eyes-1)/2)*rise

function dial(w:World,pins:Pin[]){
  for(const s of [-1,1]){
    const surfaceInk=pigment(w,'cloth')
    const blank=new T.Color(0x928b92),hue=new T.Color(s<0?0xffbd7d:0x81daf3)
    w.play(w=>surfaceInk.color.copy(blank).lerp(hue,dust(w)))
    w.piece('Porcelain half '+s,pins,(b,l)=>{
      for(let j=0;j<43;j++){
        const at=(k:number):V=>{
          const a=Math.PI*(k/43-.5)
          return [s*r*Math.cos(a),r*Math.sin(a),0]
        }
        triangle(b,pearl,[0,0,0],at(j),at(j+1))
      }
      surface(b,slate,51,1,(u,v)=>[s*r*Math.sin(Math.PI*u),r*Math.cos(Math.PI*u),-v*1.13])
      b.box(.231,2*r,1.379,copper,[0,0,-.591])
      for(const radius of [r,10.517,8.617,2.17])
        stem(b,radius>10?copper:onyx,t=>[s*radius*Math.sin(Math.PI*t),radius*Math.cos(Math.PI*t),.031],radius===r?.431:.093,51,7)
      for(let j=0;j<=30;j++){
        const a=j*tau/60,x=Math.sin(a),y=Math.cos(a)
        const h=j%5?.631:1.317
        b.box(j%5?.113:.291,h,.173,onyx,[s*9.619*x,9.619*y,.13],tilt(-s*a))
        if(j%5===0){
          l.ball(.183,j%3?amber:blue,[s*10.617*x,10.617*y,.27],1,9)
          const cx=s*7.717*x,cy=7.717*y
          for(const u of [-1,1])twig(b,copper,[cx,cy,.173],[cx+.47*u*y,cy-.47*u*s*x,.173],.131,.031,5)
          rod(b,[cx-.71*s*x,cy-.71*y,.113],[cx+.71*s*x,cy+.71*y,.113],.073,slate)
        }
      }
      for(let j=0;j<eyes;j++){
        const y=hole(j)
        b.cyl(.243,.243,.139,slate,[s*.871,y,.131],up,11)
        hoop(b,copper,s*.871,y,.217,.317,.317,.093,0,tau,1,13)
      }
    },{far:177,pigment:surfaceInk,emission:w.lens(w=>1.731*warmth(w)),motion:(w,o)=>{
      o.position.x=s*gap(w)
    }})
  }
}

/** Two laces advance in opposite directions. An individual link is
 * pinned to a pair of moving eyelets. Its free end can be partway
 * along the diagonal when the recording is paused or scrubbed. */
function lacing(w:World,pins:Pin[]){
  const n=(eyes-1)*2
  w.piece('Copper lacing',pins.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.cyl(.137,.137,1,amber,[0,.5,0],undefined,9)
    l.ball(.173,pearl,[0,.019,0],[1,.31,1],7)
  },{far:177,emission:w.lens(w=>.79+.731*warmth(w)),motion:(w,o,_f,i)=>{
    const j=i%n,k=Math.floor(j/2),s=j%2?1:-1,x=gap(w)+.871
    const t=15.831+k*.217
    const f=w.cue(t,t+.351)
    o.position.set(s*x,hole(k),.291+s*.079)
    o.rotation.z=Math.atan2(2*s*x,rise)
    o.scale.y=Math.hypot(2*x,rise)*f
  }})
  const hand=(name:string,colour:number,h:number,radius:number,ratio:number,depth:number)=>{
    w.piece(name,pins,(b,l)=>{
      b.box(radius,.719*h,.139,colour,[0,.273*h,0])
      twig(b,colour,[0,.591*h,0],[0,h,0],radius*1.19,.031,7)
      b.ball(.31+radius,colour,[0,-1.71,0],1,11)
      rod(b,[0,-1.719,0],[0,.13,0],radius*.619,colour)
      l.ball(radius,amber,[0,h-.71,.113],1,9)
    },{far:177,pigment:pigment(w,'foil'),emission:w.lens(warmth),motion:(w,o)=>{
      o.position.z=depth
      o.rotation.z=-tau*(run(w)/ratio)
    }})
  }
  hand('Hour hand',slate,5.391,.47,43200,.819)
  hand('Minute hand',onyx,8.371,.317,3600,1.371)
  hand('Seconds hand',fire,9.617,.139,60,1.817)
  w.piece('Rose of the dial',pins,(b,l)=>{
    b.cyl(.531,.531,5.31,copper,[0,0,-.53],up,21)
    l.cyl(.791,.891,.419,fire,[0,0,2.13],up,21)
    hoop(l,pearl,0,0,2.37,.619,.619,.081)
  },{far:193,emission:w.lens(warmth)})
}

function streets(w:World,pins:Pin[]){
  w.piece('Disc cradle',pins,(b,l)=>{
    b.box(17.713,2.617,9.317,slate,[0,.83,-1.317])
    b.box(17.917,.37,9.731,copper,[0,2.317,-1.317])
    for(const s of [-1,1]){
      const x=s*6.371
      b.box(2.31,15.717,2.317,copper,[x,8.71,-4.731])
      rod(b,[x,1.719,-4.731],[0,hub,-3.13],.417,slate)
      rod(b,[x,hub,-4.731],[0,hub,-3.13],.417,slate)
      for(const y of [5.313,7.91,11.319,14.317]){
        b.box(2.73,.317,2.619,onyx,[x,y,-4.731])
        l.box(2.93,.137,2.731,s>0?amber:blue,[x,y+.137,-4.731])
      }
      for(let j=0;j<17;j++){
        const q=s*(.371+j*.479)
        l.box(.131,1.117,.139,j%4?blue:amber,[q,1.219,3.391])
      }
    }
  },{far:193,pigment:pigment(w,'stone'),emission:w.lens(warmth)})
  const gear=pigment(w,'foil')
  // Both wheels have the same 0.171 m pitch radius per tooth. The
  // odd tooth count puts a gap opposite a tip on the common radius.
  for(const [j,teeth] of [23,17].entries()){
    w.piece('Brass wheel '+j,pins,b=>cog(b,teeth*.171,teeth,7,copper,marble),{
      far:179,pigment:gear,motion:(w,o)=>{
        o.position.set(j?3.417:-3.423,hub,-1.917)
        o.rotation.z=run(w)*.517*(j?-1:1)/teeth
      }})
  }
  const glints=new Strokes()
  w.piece('Street dust',banks(w,3),(_,l)=>{
    for(let j=0;j<59;j++){
      const x=2.717*Math.cos(j*1.13),y=.073+3.917*(j*.391%1),z=1.171*Math.sin(7.13*j)
      glints.line([x,y,z],[x+.093,y+.137,z],.027)
    }
    glints.merge(l,amber,1.317)
  },{far:99,cast:false,emission:w.lens(warmth),motion:(w,o,f)=>{
    o.scale.y=.071+1.317*dust(w)
    o.rotation.y=f+w.t*.371
  }})
  halos(w,w.offset(pins,0,hub,1.317),amber,21.73,25.317,.31,w=>warmth(w)*.731)
  w.glow(w.offset(pins,0,hub,8.31),pearl,27.71,w=>1.73*warmth(w))
}

export const stitchedHour:Place={
  number:106,id:'byl',name:'The Stitched Hour',accent:'#ffbc6e',duration:170.518,
  description:'Two colours spread through a clock as copper laces draw its broken halves together and dust begins to shine.',
  setting:{
    light:[[0x272638,0x747283,0x4c505c,0xa49a9f,.741,.217],[0x284665,0xf9a65d,0x965964,0xffaa63,.691,.171],
      [0x101039,0x543571,0x372553,0xa175d9,.971,.131]],ground:['paving',0x282737,0x514054],horizon:['city',0x191e33,0x55425a],
    sky:'binary',air:'motes',lamps:'copper',haze:4.417,wet:.71,bearing:1.319,overcast:.291,changes:[.117,.193,.531,.631],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(37.139,p.sign*10.371,1,-.171,p.outer?.097:-.097))
    w.assembly(sites,177)
    const centre=w.offset(sites,0,hub,0)
    dial(w,centre)
    lacing(w,centre)
    yield
    streets(w,sites)
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(31.17,p.sign*7.137,r.range(.817,1.117),-.17)),
      {wall:0x85604d,band:slate,trim:moss,pane:amber,floors:5,bays:6,bright:.21,power:warmth})
    mist(w,0xce8349,.231,w=>.31+.417*dust(w))
    w.play(w=>{w.brush.sparks.value=.131+1.731*dust(w)})
  },
}
