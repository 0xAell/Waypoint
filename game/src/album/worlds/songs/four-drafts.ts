import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {rod,triangle} from '../forms'
import {cup,shade} from '../hearth'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,tilt,up,type Motion,type Pin,type Place,type World} from '../world'

const amber=0xffb241,ivory=0xfff1c4,mint=0x76ffd1,lagoon=0x358271,berry=0x9b3549
const ink=0x111726,blue=0x193047,brass=0xbd7547,wood=0x763a34
const starts=[22.13,54.61,87.19,119.731],ends=[32.13,64.61,97.17,129.731]
const on=(w:World)=>w.cue(.13,1.13)*(1-w.cue(154.903,155.617))
const ghost=(w:World)=>w.cue(48.519,50.317)
const heat=(w:World)=>on(w)*(.917+.39*w.strength)
const dawn=(w:World)=>w.cue(130.931,151.113)
const clock=(w:World)=>19*60+20+5*Math.min(114,Math.floor(w.seconds/(4*60/177)))
const active=(w:World,i:number)=>w.cue(starts[i]-.617,starts[i]+.319)*(1-w.cue(ends[i]+1.91,ends[i]+2.713))
const activity=(w:World)=>active(w,0)+active(w,1)+active(w,2)+active(w,3)
const floor=5.191

function desk(w:World,pins:Pin[]){
  w.piece('Desk in the evening',pins,(b,l)=>{
    table(b,0,-.213,0,36.113,floor+.213,12.371,wood)
    b.box(34.917,.197,11.93,lagoon,[0,floor,0])
    for(let j=0;j<5;j++){
      const x=-14.171-j*.197,y=floor+.391+j*.531
      b.box(5.431,.491,3.713,j%2?berry:blue,[x,y,-1.719])
      b.box(5.113,.317,3.713,ivory,[x,y,-1.631])
    }
    shade(b,l,-14.713,floor+2.91,-1.731,4.319,amber)
    b.box(8.317,.571,4.931,ink,[0,floor+.391,-1.717])
    b.box(5.617,4.371,2.131,blue,[0,floor+2.391,-1.717])
    b.box(21.391,14.371,3.13,ink,[0,15.231,-1.217])
    b.box(20.731,13.717,.417,lagoon,[0,15.231,.431])
    b.box(20.137,13.173,.331,ink,[0,15.231,.571])
    b.box(20.913,1.317,.713,blue,[0,8.317,.391])
    for(let j=0;j<43;j++)b.box(.117,.631,.117,ink,[(j-21)*.413,8.371,.791])
    b.box(13.917,.731,3.113,ink,[0,floor+.517,4.371],[-.113,0,0])
    for(let j=0;j<9;j++)b.box(.717,.513,.471,brass,[(j-4)*1.317,floor+.917,3.317])
    cup(b,9.13,floor+.097,3.13,3.713,mint)
    b.cyl(2.417,2.417,.51,blue,[13.371,floor+3.131,-2.717],up,31)
    b.cyl(2.19,2.19,.713,ivory,[13.371,floor+3.131,-2.617],up,31)
    b.box(3.317,.391,2.317,brass,[13.371,floor+.291,-2.717])
    b.box(.917,1.931,.917,blue,[13.371,floor+1.317,-2.717])
    for(let j=0;j<12;j++){
      const a=j*tau/12
      b.box(.113,.317,.231,ink,[13.371+1.891*Math.sin(a),floor+3.131+1.891*Math.cos(a),-2.231],tilt(-a))
    }
  },{far:177,pigment:pigment(w,'wood'),emission:w.lens(w=>1.13-.731*dawn(w))})
  for(const [j,ratio] of [720,60].entries())w.piece('Desk clock '+j,pins,b=>{
    const h=j?1.719:1.139
    b.box(.171,h,.131,ink,[0,h*.5,0])
    b.ball(.191,berry,[0,0,.137],1,9)
  },{far:177,motion:(w,o)=>{
    o.position.set(13.371,floor+3.131,-2.019+.139*j)
    o.rotation.z=-tau*clock(w)/ratio
  }})
  w.piece('The other mug',pins,b=>cup(b,0,0,0,3.713,berry),{far:171,motion:(w,o)=>{
    o.position.set(-9.317,floor+.097,3.131)
    o.scale.setScalar(1-ghost(w))
  }})
  w.piece('Only the outline',pins,(_,l)=>{
    for(const s of [-1,1])for(let j=0;j<9;j++)l.ball(.073,mint,[s*(1.131+.047*j),.117+j*.31,1.13],1,7)
    for(let j=0;j<11;j++){
      const a=1.371-j*.271
      l.ball(.117,mint,[1.191+1.091*Math.cos(a),1.517+1.091*Math.sin(a),1.13],1,7)
    }
    for(let j=0;j<10;j++)l.ball(.073,mint,[-1.131+.251*j,.131,1.13],1,7)
    for(let j=0;j<12;j++)l.ball(.073,mint,[-1.419+.261*j,2.637,1.13],1,7)
  },{far:171,emission:w.lens(heat),motion:(w,o)=>{
    o.position.set(-9.317,floor+.097,3.131)
    o.scale.setScalar(ghost(w))
  }})
  vapour(w,'Still hot',w.offset(pins,9.317,floor+2.731,3.131),ivory,2.391,6.317,.31,w=>1-dawn(w))
}

// One curl carries the dotted rim upwards. When a draft folds, the
// thicker part of the curl follows it up to the row of saved letters.
function afterimage(w:World,pins:Pin[]){
  const dots=29
  let pulse=0,weight=0
  w.play(w=>{
    pulse=-1
    if(!w.reduced)for(const end of ends)if(w.seconds>=end)pulse=(w.seconds-end)/2.017
    weight=ghost(w)*(1-w.cue(142.71,151.113))
  })
  w.piece('Steam in dots',pins.flatMap(p=>Array(dots).fill(p)),(_,l)=>{
    l.ball(.063,mint,[0,0,0],[1,1.39,1],5)
  },{cast:false,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const v=(w.t*.127+(i%dots)/dots)%1
    const swell=Math.max(0,1-Math.abs(v-pulse)*7)
    const curl=Math.sin(v*Math.PI)
    const wander=curl*Math.sin(13.17*v-1.317*w.t)
    o.position.set(-9.317+.411*wander+1.93*v**5,
      floor+2.734+10.931*v,4.261-2.951*v*v+.139*wander)
    o.scale.setScalar(weight*(.071+.931*curl**.471)*(1+1.331*swell))
  }})
}

function monitor(w:World,pins:Pin[]){
  w.piece('Twenty-one green lamps',pins.flatMap(p=>Array(21).fill(p)),(_,l)=>{
    l.box(.661,1,.137,mint,[0,.5,0])
  },{far:177,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const k=i%21
    o.position.set((k-10)*.843,9.317,.919)
    const pulse=.29+.71*Math.cos(k*1.391+w.t*.871+.47*Math.sin(k*.931-w.t*1.317))**2
    o.scale.y=(.437+pulse*(.417+.79*w.strength))*(1+(1-activity(w))*1.53)*on(w)
  }})
  const enter=29
  let press=0
  w.play(w=>{
    press=0
    if(!w.reduced)for(const end of ends)press+=w.cue(end-.431,end-.03)*(1-w.cue(end+.127,end+.49))
  })
  const strike:Motion=(w,o,_f,i)=>{
    const j=i%45,row=Math.floor(j/15)
    const travel=(w.t*3.17+7.13*j)%45
    const depth=j===enter?.349*press:.371*Math.max(0,1-3.17*Math.abs(travel-.31))*activity(w)
    o.position.set((j%15-7)*.919,floor+1.117-.113*row-depth,3.39+row*.873)
  }
  w.piece('Pressed keys',pins.flatMap(p=>Array(45).fill(p)),(b,l)=>{
    b.box(.771,.513,.791,blue,[0,0,0])
    l.box(.517,.071,.13,mint,[0,.273,.113])
  },{far:177,emission:w.lens(heat),motion:strike})
  w.piece('Brass return',pins,(b,l)=>{
    b.box(.811,.211,.813,brass,[0,.351,0])
    l.box(.713,.137,.047,amber,[0,.351,.407])
    l.box(.431,.031,.081,ivory,[0,.461,.093])
    l.box(.081,.031,.271,ivory,[.171,.461,-.01])
    triangle(l,ivory,[-.317,.479,.093],[-.137,.479,-.073],[-.137,.479,.257])
  },{far:177,emission:w.lens(w=>heat(w)*(.951+1.37*press)),motion:(w,o,f,_i,p)=>strike(w,o,f,enter,p)})
  w.piece('New draft',pins.flatMap(p=>Array(4).fill(p)),(b,l)=>{
    l.box(10.917,6.131,.137,mint,[0,0,0])
    l.box(10.471,5.731,.137,blue,[0,0,.131])
    for(const s of [-1,1]){
      rod(b,[s*5.317,2.917,.291],[0,-.719,.291],.131,lagoon)
      rod(b,[s*5.317,-2.917,.291],[0,.113,.291],.117,lagoon)
      triangle(l,ivory,[s*5.317,2.917,.317],[0,-.719,.317],[0,2.917,.317])
    }
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.613
      l.box(.417,.217,.137,mint,[x,-1.837,.319])
    }
  },{far:177,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const j=i%4,archived=w.cue(ends[j],ends[j]+2.017),begin=w.cue(starts[j]-.617,starts[j]+.319)
    o.position.set((j-1.5)*4.531*archived,15.037+4.919*archived,1.071+2.731*(1-archived))
    o.scale.setScalar(begin*(.91-.577*archived)*on(w))
  }})
  w.piece('Unwritten lines',pins.flatMap(p=>Array(4).fill(p)),(_,l)=>{
    l.box(8.113,4.131,.139,ivory,[0,0,0])
    for(let j=0;j<6;j++){
      const y=1.57-.571*j
      l.box(5.917,.137,.113,j%2?lagoon:ink,[-.317,y,.131])
      l.box(.731,.131,.131,j%2?mint:berry,[3.171,y,.131])
    }
  },{far:177,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    const j=i%4
    const k=w.cue(starts[j],starts[j]+1.731)*(1-w.cue(ends[j]-2.171,ends[j]))
    o.position.set(0,14.371+2.871*k,4.731)
    o.scale.set(.917*k,.791*k,1)
  }})
  halos(w,w.offset(pins,0,14.17,4.917),mint,31.371,21.713,.371,heat,177)
  w.glow(w.offset(pins,0,9.319,4.137),mint,23.917,w=>1.937*heat(w))
}

export const fourDrafts:Place={
  number:115,id:'privychka',name:'Four Drafts',accent:'#7bffda',duration:157.288,
  description:'Four unsent letters collect on a mint-green screen while one of two mugs fades to a dotted outline.',
  setting:{
    light:[[0x6f3b65,0xff8857,0xbb6453,0xff8845,.691,.157],[0x111234,0x4e4268,0x34264b,0x7d9acd,.963,.291],
      [0x38466d,0xffb77a,0xba7b71,0xffac61,.559,.113]],ground:['paving',0x222338,0x44354d],horizon:['city',0x171830,0x343254],
    sky:'moon',air:'motes',lamps:'arc',wet:.79,haze:4.13,bearing:1.13,overcast:.237,changes:[.037,.423,.831,.957],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(43.719,p.sign*12.917,1,-.217,p.outer?.139:-.139))
    w.assembly(sites,177)
    desk(w,sites)
    afterimage(w,sites)
    monitor(w,sites)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(34.719,p.sign*7.391,r.range(.91,1.39),-.171)),
      {wall:0x365750,band:ink,trim:brass,pane:mint,bays:6,floors:8,power:heat,bright:.47})
    w.piece('Paper in the gutter',banks(w,3),b=>{
      for(let j=0;j<7;j++){
        const x=(j-3)*.43,y=.017+.137*Math.sin(j*2.371)
        b.box(.319,.019,.491,j%3?ivory:mint,[x,y,.319*Math.sin(j)],tilt(j*.613))
      }
    },{far:89,motion:(w,o,f)=>{
      o.position.y=.291+.17*Math.sin(f+.73*w.t)
      o.rotation.y=f+.731*w.t
    }})
    w.play(w=>{w.brush.sparks.value=.137+.531*activity(w)})
  },
}
