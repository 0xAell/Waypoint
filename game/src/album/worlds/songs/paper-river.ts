import {halos} from '../air'
import {pane} from '../buildings'
import {banks,reeds,willow} from '../flora'
import {hoop,rod,triangle} from '../forms'
import {glasshouse} from '../glasshouse'
import {cup} from '../hearth'
import {bench} from '../keepsakes'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tilt,type Pin,type Place,type World} from '../world'

const vellum=0xf1daac,ivory=0xffffdf,ruby=0xa83430,ink=0x34413e,olive=0x467d5a,corn=0xffb217,oak=0x845334
const home=(w:World)=>.12+.84*w.cue(14.93,31.17)-.711*w.cue(59.14,68.16)+.731*w.cue(74.873,85.71)
const light=(w:World)=>.43+1.517*home(w)+.313*w.cue(151.76,164.11)
const fold=(w:World)=>1.377-1.289*home(w)

function pictureBook(w:World,plots:Pin[]){
  for(const s of [-1,1]){
    w.piece('Marbled endpapers '+s,plots,b=>{
      b.box(12.97,.331,12.17,ruby,[s*6.49,-.691,0])
      b.box(12.53,.731,11.79,vellum,[s*6.41,-.319,0])
      b.box(11.37,.037,10.731,ivory,[s*6.407,.061,0])
      for(let i=0;i<5;i++)b.box(12.541,.027,11.819,oak,[s*6.41,-.54+.113*i,0])
      for(let i=0;i<9;i++){
        const x=s*(1.931+i*1.071)
        b.box(.327,.043,.871,i%2?ink:olive,[x,.097,4.13],tilt(.071))
      }
    },{far:181,margin:14,motion:(w,o)=>{o.rotation.z=s*.543*(1-home(w))}})
    const leaves=plots.flatMap(p=>[p,p,p])
    w.piece('Accordion windows '+s,leaves,(b,l)=>{
      b.box(3.19,7.71,.217,vellum,[0,3.871,0])
      for(const d of [-1,1]){
        b.box(.139,7.71,.273,oak,[d*1.54,3.871,0])
        b.box(3.17,.213,.411,ruby,[0,3.87+d*3.217,.13])
      }
      pane(b,l,0,4.093,.21,2.17,3.49,ink,corn,true,1.39)
      for(let j=0;j<5;j++)b.box(.219,.219,.089,ruby,[j*.47-.911,1.391,.149],tilt(.761))
    },{far:179,margin:13,emission:w.lens(light),motion:(w,o,_f,i)=>{
      const j=i%3,a=fold(w)
      o.position.set(s*(j+.5)*3.191*Math.cos(a),.11,1.611+1.594*Math.sin(a))
      o.rotation.y=-s*(j%2?-a:a)
      o.scale.y=.613+.387*home(w)
    }})
  }
  w.piece('Cardboard roof',plots,(b,l)=>{
    triangle(b,vellum,[-9.71,7.731,1.61],[9.71,7.731,1.61],[0,12.337,1.61])
    b.box(19.217,.331,6.71,oak,[0,7.731,-.847])
    for(const s of [-1,1]){
      b.box(11.931,.391,8.31,ruby,[s*5.06,10.149,-.371],tilt(-s*.441))
      b.box(11.93,.113,8.51,ivory,[s*5.061,9.941,-.37],tilt(-s*.441))
      rod(b,[s*9.47,7.41,-3.41],[s*9.47,0,-3.41],.173,oak)
    }
    b.box(1.117,3.43,1.27,oak,[5.79,10.74,-1.37])
    b.box(1.371,.391,1.419,ruby,[5.791,12.49,-1.37])
    hoop(b,ink,0,9.377,1.67,1.17,1.17,.163)
    l.ball(1.051,corn,[0,9.377,1.67],[1,1,.19],13,1.93)
    for(const a of [0,Math.PI*.5])b.box(2.17,.11,.117,ink,[0,9.377,1.861],tilt(a))
  },{far:181,emission:w.lens(light),motion:(w,o)=>{
    o.scale.set(Math.cos(fold(w)),.613+.387*home(w),1)
    o.position.z=1.29*Math.sin(fold(w))
  }})
  halos(w,w.offset(plots,0,4.51,3.71),corn,21.371,9.391,.279,light)
  w.glow(w.offset(plots,0,5.41,4.67),corn,11.791,w=>1.43*light(w))
}

function desk(w:World,pins:Pin[]){
  w.piece('The river desk',pins,b=>{
    table(b,0,.13,0,26.719,4.291,13.71,oak)
    b.box(27.21,.61,14.13,ink,[0,4.34,0])
    for(const x of [-9.19,.09,9.19])b.box(8.761,1.117,.327,olive,[x,3.733,6.467])
    for(const x of [-9.19,.09,9.19])b.ball(.269,corn,[x,3.73,6.731],1,8)
    bench(b,0,.37,8.971,6.471,oak,ink)
    rod(b,[-10.71,5.33,5.71],[-4.31,5.171,5.711],.143,corn)
    cup(b,8.91,4.641,5.711,1.317,ivory)
  },{far:151,pigment:pigment(w,'wood')})
  pictureBook(w,w.offset(pins,0,5.537,0))
}

export const paperRiver:Place={
  number:27,id:'svetloe-chuvstvo',name:'Paper River',accent:'#ffd162',duration:176.784,
  description:'The cottage unfolds from the endpapers on a river desk, six windows lighting beside the greenhouse.',
  setting:{
    light:[[0x78b1bd,0xffedae,0xc7ba94,0xffdc89,.147,.549],[0x537887,0xf5a585,0xa58371,0xff9657,.417,.173],
      [0x3b7187,0xffd481,0xcc9761,0xffbd49,.279,.309]],ground:['river',0x264f48,0x75a98b],horizon:['folds',0x43583f,0x728650],
    sky:'sun',air:'seeds',lamps:'bough',wet:.591,bearing:-.441,haze:3.471,overcast:.181,changes:[.169,.369,.441,.841],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(23.37,p.sign*13.113,1,-.213,p.outer?.151:-.151))
    desk(w,plots)
    yield
    glasshouse(w,w.row((p,r)=>p.at(24.97,p.feature()?-p.sign*14.31:r.range(-13,13),r.range(1.111,1.541),-.271)),ink,0xa9d7d1,0xff7053,light)
    reeds(w,banks(w,3),[olive,0x405f41,0x8d9233],corn)
    willow(w,w.row((p,r)=>p.at(43.91,r.range(-14,13),r.range(1.37,1.93),-.77)),oak,[0x34491d,olive,0xb0ae47])
  }
}
