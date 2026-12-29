import {halos} from '../air'
import {guardian} from '../animals'
import {cottages,pane} from '../buildings'
import {banks,conifers,forestEdge,reeds} from '../flora'
import {hoop,loft,ring,rod,triangle,wire} from '../forms'
import {flame} from '../hearth'
import {vapour} from '../mist'
import {archivolt} from '../observatory'
import {pigment} from '../pigment'
import {cog} from '../works'
import {across,tau,tilt,turn,up,type Pin,type Place,type World} from '../world'

const slate=0x545871,night=0x352c44,quartz=0xb99982,copper=0xa86136,ocean=0x29635f
const lamp=0xffb53c,oak=0x633c33,steel=0x4a4144,mint=0x71e6ba
const lamps=(w:World)=>.096+1.31*w.cue(49.29,57.61)+.337*w.cue(178.11,186.84)
const fire=(w:World)=>w.cue(125.73,130.17)*(1-.43*w.cue(245.03,269.47))
const threshold=(w:World)=>w.cue(219.14,225.17)
const core=(w:World)=>.071+w.cue(100.39,119.16)
const heat=(w:World)=>fire(w)*(.917+.13*w.strength)

function watch(w:World,plots:Pin[]){
  w.piece('Two keepers · foundation and towers',plots,(b,l)=>{
    b.box(23.71,2.913,15.71,night,[0,.073,0])
    b.box(24.13,.437,15.97,quartz,[0,1.417,0])
    b.box(12.91,10.93,8.87,slate,[0,6.97,-2.711])
    b.box(12.97,.361,8.97,quartz,[0,5.11,-2.71])
    for(const s of [-1,1]){
      const x=s*7.73,h=s<0?15.91:10.37
      loft(b,slate,[[1,4.61,4.61,x,.51],[3.17,4.19,4.19,x,.51],[3.73,3.81,3.81,x,.51],
        [h-1.73,3.73,3.73,x,.51],[h-.93,4.17,4.17,x,.51],[h,4.13,4.13,x,.51]],12,Math.PI/12)
      for(const y of [3.39,6.61,h-.97,h-.091])ring(b,quartz,x,y,.51,y>7?4.031:3.921,y>7?4.031:3.921,.197,1,12)
      for(let i=0;i<12;i++){
        const a=i*tau/12
        const c=Math.sin(a),d=Math.cos(a)
        b.box(1.17,1.23,.84,slate,[x+3.707*c,h+.38,.51+3.707*d],turn(a))
        b.box(1.183,.139,.881,quartz,[x+3.707*c,h+.931,.51+3.707*d],turn(a))
        for(let y=4.931;y<h-1.671;y+=3.91)if(i%2===0){
          b.box(.839,1.97,.51,night,[x+3.51*c,y,.51+3.51*d],turn(a))
          l.box(.53,1.41,.53,lamp,[x+3.54*c,y,.51+3.54*d],turn(a),1.361)
        }
      }
      b.box(8.07,.479,10.17,ocean,[s*3.391,14.041,-2.59],tilt(-s*.437))
      b.box(8.07,.339,10.67,copper,[s*3.391,13.783,-2.59],tilt(-s*.437))
    }
    triangle(b,slate,[-6.47,12.36,1.731],[6.47,12.36,1.731],[0,15.47,1.731])
    for(const x of [-3.1,-1.061,1.061,3.1])pane(b,l,x,10.711,1.811,1.383,2.27,quartz,lamp,true,1.51)
    hoop(b,copper,0,13.171,1.821,.979,.979,.174)
    l.cyl(.839,.839,.317,lamp,[0,13.171,1.871],up,19,2.173)
    for(let i=0;i<4;i++)b.box(1.79,.079,.091,oak,[0,13.171,2.051],tilt(i*Math.PI/4))
    loft(b,ocean,[[15.99,4.83,4.83,-7.73,.51],[17.271,3.541,3.541,-7.73,.51],
      [18.07,3.37,3.37,-7.73,.51],[23.391,.151,.151,-7.73,.51]],12)
    for(const [h,r] of [[16.11,4.81],[17.73,3.49],[19.81,2.34]])ring(b,copper,-7.73,h,.51,r,r,.137,1,12)
    rod(b,[-7.73,23,.51],[-7.73,25.69,.51],.097,copper)
    l.ball(.34,lamp,[-7.73,23.59,.51],1,9,2.13)
    triangle(b,0xae3935,[-7.71,25.59,.51],[-7.71,24.079,.51],[-4.391,25.061,.53])
  },{far:226,pigment:pigment(w,'stone'),emission:w.lens(lamps)})
  guardian(w,w.offset(plots,7.73,10.53,.51,2.547),night,copper,lamp,lamps)
  halos(w,w.offset(plots,0,12.091,2.391),lamp,12.73,9.61,.394,lamps)
  w.glow(w.offset(plots,0,11.711,3.061),0xff9249,8.861,w=>1.43*lamps(w))
}

function thresholdWorks(w:World,plots:Pin[]){
  w.piece('Unfilled doorway and beams',plots,(b,l)=>{
    b.box(3.91,6.14,.471,night,[0,4.677,4.11])
    l.box(3.51,5.41,.34,lamp,[0,4.317,4.21],undefined,.861)
    archivolt(b,0,6.411,5.071,2.213,1.31,quartz)
    for(const s of [-1,1]){
      b.box(.791,5.17,1.87,quartz,[s*2.337,4.091,4.911])
      b.box(.681,6.77,1.91,oak,[s*3.231,4.961,4.417])
      b.box(.57,.391,4.341,oak,[s*3.23,8.17,3.841])
      rod(b,[s*3.211,6.69,5.13],[s*3.211,8.17,6.571],.19,oak)
    }
    for(let i=0;i<17;i++){
      const z=i*.639+8.139
      b.box(4.679,.419,.619,oak,[0,1.486-.082*i,z])
      if(i%4===0)for(const s of [-1,1]){
        b.cyl(.183,.241,3.531,oak,[s*2.33,.411-.084*i,z],undefined,7)
        if(i<16)wire(b,[s*2.33,2.13-.082*i,z],[s*2.33,1.802-.082*i,z+2.556],.047,copper,.313)
      }
    }
    for(let k=0;k<7;k++){
      const y=k<4?2.01:2.61,z=4.87+(k%4)*.797+(k<4?0:.263)
      b.cyl(.362,.36,6.67,oak,[7.37,y,z],across,9)
      for(const s of [-1,1])b.cyl(.279,.279,.079,quartz,[7.37+s*3.33,y,z],across,9)
    }
  },{far:179,pigment:pigment(w,'wood'),emission:w.lens(w=>.29+.67*lamps(w))})
  w.piece('The oak lintel',w.offset(plots,0,8.183,5.617),b=>{
    b.box(8.27,.737,.964,oak)
    for(const x of [-3.4,-2.91,2.91,3.4])b.box(.117,.79,.979,copper,[x,0,0])
  },{far:169,margin:4,motion:(w,o)=>{
    const fit=w.cue(136.411,142.79)
    o.position.set(0,2.47*(1-fit),.371*(1-fit))
    o.rotation.z=.19*(1-fit)
    o.scale.setScalar(w.cue(133.117,136.89))
  }})
  w.piece('The missing oak door',w.offset(plots,-1.891,1.651,5.491),b=>{
    for(let i=0;i<9;i++){
      const x=.21+i*.419
      const h=4.641+Math.sqrt(Math.max(0,1.919**2-(x-1.89)**2))
      b.box(.407,h,.29,i%2?0x8c4b29:0x733921,[x,h*.5,0])
    }
    for(const y of [.93,3.831]){
      b.box(3.341,.23,.157,steel,[1.614,y,.16])
      b.cyl(.17,.19,.559,copper,[.04,y,.14],undefined,8)
      for(const x of [.457,1.38,2.29,3.11])b.ball(.086,quartz,[x,y,.251],1,5)
    }
    hoop(b,copper,3.133,2.433,.337,.291,.337,.073)
    b.ball(.141,quartz,[3.133,2.719,.21],1,7)
  },{far:160,pigment:pigment(w,'wood'),margin:4,motion:(w,o)=>{
    o.rotation.y=-1.079+1.079*w.cue(224.39,231.74)-.476*w.cue(252.47,262.141)
    o.position.x=2.93*(1-threshold(w))
    o.position.z=1.97*(1-threshold(w))
    o.scale.setScalar(w.cue(216.941,219.371))
  }})
}

function forge(w:World,at:Pin[]){
  w.piece('Crucible and hearth',at,(b,l)=>{
    b.box(6.671,2.717,3.77,steel,[0,1.39,0])
    l.box(6.311,2.411,.173,mint,[0,1.47,1.89],undefined,.49)
    b.box(7.131,.43,4.111,copper,[0,2.93,0])
    loft(b,steel,[[3.09,1.431],[3.93,1.91],[4.061,1.491]],11)
    ring(b,copper,0,3.79,0,1.869,1.869,.143,1,11)
    b.box(1.71,7.31,1.49,slate,[-2.411,4.211,-.931])
    b.box(1.93,.63,1.76,quartz,[-2.411,7.871,-.931])
  },{far:157,emission:w.lens(core)})
  for(const s of [-1,1])w.piece('Water wheel drive',w.offset(at,1.171*s,1.47,2.171),b=>{
    cog(b,1.171,19,6,steel,copper)
  },{far:139,pigment:pigment(w,'foil'),motion:(w,o)=>{o.rotation.z=s*w.t*.46+(s<0?.167:0)}})
  const hearth=w.offset(at,.31,4.091,0,1.53)
  flame(w,hearth,heat)
  vapour(w,'Pine smoke',w.offset(at,-2.411,8.04,-.931),0xac8986,5.31,12.77,.63,fire)
  w.glow(hearth,0xff5821,8.737,w=>3.47*heat(w))
}

export const twoKeepers:Place={
  number:21,id:'leave-it-on',name:'Two Keepers',accent:'#ffc462',duration:273.574,
  description:'A cedar automaton keeps watch as the riverside forge relights and the builders hang their oak door.',
  setting:{
    light:[[0x474568,0xdeb091,0x938999,0xffc47e,.491,.193],[0x101c3d,0x80546f,0x444d71,0x8aaeff,.941,.319],
      [0x1e4162,0xff9854,0xa87066,0xffcb77,.39,.173]],ground:['river',0x13253e,0x306562],horizon:['ridge',0x27334a,0x604454],
    sky:'aurora',air:'rain',lamps:'lantern',wet:.879,bearing:-.67,overcast:.391,haze:3.11,
    changes:[.11,.319,.69,.971],
  },
  *build(w){
    w.clouds(w=>.341+.41*w.arc(.161,.239,.347,.479))
    w.play(w=>{w.brush.sparks.value=.09+.94*w.arc(.173,.237,.39,.571)})
    const keep=w.row(p=>p.feature()&&p.at(29.13,p.sign*11.37,1,-.19,p.outer?.19:-.19))
    w.assembly(keep,207)
    watch(w,keep)
    yield
    thresholdWorks(w,keep)
    forge(w,w.offset(keep,-8.071,1.619,6.257))
    yield
    const hamlet=w.row((p,r)=>!p.feature()&&p.at(24.31,p.sign*r.range(-14,14),r.range(1.193,1.63),-.47))
    cottages(w,hamlet,{face:slate,roof:ocean,trim:oak,power:lamps,loft:true,smoke:true,shutters:true})
    conifers(w,w.row((p,r)=>p.at(41,-p.sign*17.391,r.range(.77,1.47),-.917)),[0x1d3c37,0x2f4e47,0x407153])
    reeds(w,banks(w,2),[0x21574b,0x5e7649,0x816d39],lamp)
    forestEdge(w,[0x102d32,0x173943,0x2c4a49],14)
  }
}
