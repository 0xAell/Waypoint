import {halos} from '../air'
import {apartments,pane} from '../buildings'
import {leaves} from '../flora'
import {boulder,hoop,loft,ring,rod,stem,Strokes,wire} from '../forms'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,type Pin,type Place,type World} from '../world'

const cedar=0x643626,rose=0x9b4431,walnut=0x331f25,green=0x41544b,ivory=0xfadfab
const brass=0xca8547,wine=0x791532,crystal=0xb7ddd4,snow=0xc2dcdf,ember=0xffb053
const winter=(w:World)=>w.cue(115.17,128.141)
const duet=(w:World)=>w.cue(147.19,158.61)
const wait=(w:World)=>w.cue(37.73,48.37)*(1-w.cue(83.14,98.91))
const heat=(w:World)=>1.237-.971*winter(w)+.761*duet(w)

function piano(w:World,site:Pin[]){
  for(const s of [-1,1]){
    w.piece('Walnut upright '+s,site,(b,l)=>{
      const x=s*3.671
      b.box(7.37,7.71,2.917,cedar,[x,4.13,-.871])
      b.box(7.41,.71,3.411,walnut,[x,7.941,-.637])
      b.box(7.413,.19,3.437,brass,[x,7.73,-.637])
      b.box(6.71,2.39,.273,rose,[x,6.113,.719])
      b.box(6.37,2.13,.181,walnut,[x,6.11,.817])
      b.box(7.37,.491,3.417,rose,[x,4.117,1.719],[.47,0,0])
      b.box(7.37,.143,3.497,brass,[x,3.791,1.719],[.47,0,0])
      for(let i=0;i<21;i++){
        const u=s*(i+.5)*.341
        b.box(.311,.237,2.371,ivory,[u,4.281,2.291],[.47,0,0])
        if(i%7!==2&&i%7!==6)b.box(.191,.467,1.513,0x150e15,[u+s*.173,4.791,1.931],[.47,0,0])
      }
      for(const q of [1.091,6.731]){
        b.cyl(.191,.231,3.91,walnut,[s*q,1.973,2.877],undefined,7)
        b.cyl(.291,.327,.741,brass,[s*q,.611,2.877],undefined,7)
        b.box(.331,3.91,.337,rose,[s*q,2.171,.831])
      }
      for(let k=0;k<9;k++){
        const u=s*(.841+k*.713)
        rod(b,[u,5.117,1.017],[u+.14*s,7.047,1.017],.037,brass,5)
        l.ball(.096,ember,[u,6.171+.441*Math.cos(k*1.47),1.07],1,7,.937)
      }
      for(const x of [1.47,2.417])b.box(.53,.181,1.471,brass,[s*x,.637,1.389],[-.19,0,0])
      table(b,s*4.13,.11,5.441,4.911,2.791,2.441,walnut)
      b.box(4.91,.471,2.47,wine,[s*4.13,3.037,5.441])
      const g=s*1.931
      b.cyl(.319,.419,.091,brass,[g,8.347,.391],undefined,11)
      rod(b,[g,8.337,.391],[g,8.961,.391],.047,brass)
      loft(b,crystal,[[8.91,.173,.173,g,.391],[9.171,.479,.479,g,.391],[9.91,.411,.411,g,.391]],13)
      b.cyl(.407,.413,.193,wine,[g,9.731,.391],undefined,13)
      ring(b,brass,g,9.91,.391,.411,.411,.039,1,13)
    },{far:171,pigment:pigment(w,'wood'),emission:w.lens(heat),margin:7,motion:(w,o)=>{
      const apart=(1-duet(w))*(.63+.37*wait(w))
      o.position.x=s*(.023+3.719*apart)
      o.rotation.y=-.139*s*apart
    }})
  }
}

function chandelier(w:World,p:Pin[]){
  w.piece('A light in the crack',p,(b,l)=>{
    b.box(25.91,.77,12.31,green,[0,18.71,-2.613])
    b.box(26.671,.471,13.21,ivory,[0,18.391,-2.391])
    for(const s of [-1,1]){
      b.box(.967,18.71,.871,green,[s*12.431,9.07,-6.17])
      b.box(.951,18.03,.619,rose,[s*12.431,8.97,2.491])
      b.box(25.41,.73,.617,cedar,[0,17.917,s*3.931-.91])
      wire(b,[0,18.171,0],[s*9.07,18.379,-1.71],.073,walnut,.971)
    }
    const splits=new Strokes()
    let x=-11
    for(let i=0;i<23;i++){
      const z=.81*Math.sin(i*3.73)+.33*Math.cos(i*1.77)
      splits.band([x,18.111,z],[x+1,18.111,.81*Math.sin((i+1)*3.73)+.33*Math.cos((i+1)*1.77)],[.01,0,.113])
      if(i%3===0)splits.line([x,18.111,z],[x+1.171,18.111,z+1.491],.063,.071)
      x++
    }
    splits.merge(l,ivory,1.71)
  },{far:159,emission:w.lens(w=>.071+1.691*w.arc(.276,.331,.447,.533))})
  w.piece('Cut crystal and brass',w.offset(p,0,18.171,0),(b,l)=>{
    b.cyl(.113,.177,4.81,brass,[0,-2.391,0],undefined,9)
    for(const y of [-2.173,-4.661]){
      b.ball(.571,brass,[0,y,0],[1,1.29,1],9)
      ring(b,brass,0,y+.21,0,.671,.671,.091)
    }
    ring(b,brass,0,-4.171,0,3.941,3.941,.11,1,19)
    for(let i=0;i<12;i++){
      const a=i*tau/12,x=Math.cos(a)*4.071,z=Math.sin(a)*4.071
      stem(b,brass,t=>[x*t,-4.917-1.07*Math.sin(t*Math.PI)+1.131*t,z*t],.111,11)
      b.cyl(.271,.311,.31,rose,[x,-3.657,z],undefined,8)
      l.ball(.377,ember,[x,-2.971,z],[.93,1.877,.93],8,2.671)
      wire(b,[0,-1.67,0],[x,-4.11,z],.039,crystal,.479)
      rod(b,[x,-4.071,z],[x,-5.391,z],.039,brass)
      brilliant(l,i%3?crystal:ember,[x,-5.613,z],[.371,.741,.371],7,a)
    }
    hoop(l,ivory,0,-5.19,.31,.711,.713,.107,0,tau,1.71,15)
  },{far:157,pigment:pigment(w,'foil'),emission:w.lens(heat),margin:7,motion:(w,o,f)=>{
    o.rotation.z=.117*Math.sin(.991*w.t+f)*(1-duet(w))
    o.rotation.y=.371*Math.cos(.271*w.t+f)*(1-duet(w))
  }})
  halos(w,w.offset(p,0,14.73,0),ember,16.71,9.69,.37,heat)
  w.glow(w.offset(p,0,13.131,0),ember,14.071,w=>2.731*heat(w))
}

export const quietDuet:Place={
  number:30,id:'gde-ty',name:'The Empty Duet',accent:'#eab878',duration:201.019,
  description:'Under a cracked ceiling the crystal drops go still as two halves of a walnut piano draw together.',
  setting:{
    light:[[0x283644,0xffbd72,0x937561,0xffb869,.361,.153],[0x213b58,0x819eb3,0x638594,0x9ac2eb,.771,.23],
      [0x3e3347,0xe69068,0x865e5d,0xffb857,.439,.13]],ground:['paving',0x58463e,0x93796a],horizon:['city',0x302f36,0x73595b],
    sky:'sun',air:'snow',lamps:'copper',wet:.779,bearing:-.91,haze:3.91,changes:[.491,.617,.783,.973],
  },
  *build(w){
    w.play(w=>{w.brush.sparks.value=.03+.91*winter(w)})
    const room=w.row(p=>p.feature()&&p.at(24.31,p.sign*13.07,1,-.207,p.outer?.139:-.139))
    piano(w,room)
    chandelier(w,room)
    yield
    const stalls=w.row(p=>!p.feature()&&p.at(19.31,0,1,-.19))
    w.piece('Shop counters',stalls,(b,l)=>{
      b.box(21.37,7.141,8.71,green,[0,3.137,0])
      for(let i=0;i<5;i++){
        const x=i*4.131-8.17
        pane(b,l,x,3.11,4.47,3.47,4.17,cedar,ember,true,1.171)
        for(let j=0;j<3;j++)b.box(1.417,.31,3.91,j%2?ivory:rose,[x+1.39*j-1.391,5.51,5.97], [.37,0,0])
      }
      b.box(21.41,.47,2.071,walnut,[0,1.171,5.437])
    },{far:167,emission:w.lens(heat)})
    apartments(w,w.row((p,r)=>p.at(47.411,r.range(-6,7),[1.51,r.range(.69,1.11),1],-.11)),{
      wall:0xa67658,band:cedar,pane:ember,power:heat,floors:5,bays:9,balconies:true})
    yield
    const trails=w.row(p=>p.at(11.71,-p.sign*7.114,1,.113))
    leaves(w,trails,[0xaa483a,0xdc7121,0xbd952f])
    w.piece('First snow and footsteps',trails,b=>{
      for(let i=0;i<11;i++)boulder(b,snow,[i*1.71-8.73,-.131,.47*Math.sin(i*1.7)],[1.913,.601,1.71],517+i)
      for(let j=0;j<14;j++)b.ball(.197,green,[j*1.13-7.91,.371,.411*(j%2?1:-1)],[1.93,.53,1.071],7)
    },{far:116,margin:2,cast:false,motion:(w,o)=>{o.scale.y=winter(w)}})
    mist(w,crystal,.137,winter)
  }
}
