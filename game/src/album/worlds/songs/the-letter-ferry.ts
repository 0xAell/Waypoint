import {smooth} from '../../../core/math'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,orchard} from '../flora'
import {hoop,loft,ring,rod,stem,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {pillarBoxes} from '../post'
import {plots,tau,tilt,up,type Pin,type Place,type World} from '../world'

const cream=0xeed5b3,plum=0x842449,denim=0x518ba3,red=0xa93356,wax=0xf65c48
const gold=0xffbd59,ink=0x20324b,skin=0xc57558,light=0xfcbb8b
const passes=[46.2,60.9,93.7,104,114.3,145.3,153.8,164.1,179.6]
const release=227.768,land=229.4,level=-.179,atRest=level+4.905*(land-release)**2
const glow=(w:World)=>.37+.419*w.cue(33.91,39.39)+.43*w.cue(222.71,226.71)+.19*w.strength

function hands(w:World){
  const state={left:1,right:0,x:0,y:0}
  w.play(w=>{
    let left=1,right=0
    for(let i=0;i<passes.length;i++){
      const t=passes[i]
      if(w.seconds<=t-3.017)break
      const take=w.cue(t-3.017,t-.117)
      const give=1-w.cue(t+.117,t+3.017)
      left=i%2?take:give
      right=i%2?give:take
    }
    left+=w.cue(222.917,226.7)
    state.x=(right-left)*6.917
    state.y=atRest-.871*(1-Math.min(left,right))
    state.left=left*(1-w.cue(release,land))
    state.right=right*(1-w.cue(release,land))
  })
  return state
}

/** Rows of displaced yarn follow the cylindrical arm. Relief on the
 * stitches fades once an entire loop fits inside a screen pixel. */
function jersey(w:World){
  const wool=pigment(w,'cloth')
  wool.emissive.set(0x311913)
  wool.customProgramCacheKey=()=>'album-jersey'
  const base=wool.onBeforeCompile
  wool.onBeforeCompile=(s,r)=>{
    base.call(wool,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      float a=atan(swatch.x,swatch.z);
      vec2 grid=vec2(a*5.092958,swatch.y*2.317);
      float falloff=1.-smoothstep(.31,1.07,length(fwidth(grid)));
      vec2 local=fract(grid)-.5;
      float knit=abs(abs(local.x)-(.23+.271*local.y));
      float thread=1.-smoothstep(.019,.181,knit);
      float line=sin(19.71*local.y-7.971*abs(local.x));
      outgoingLight*=mix(1.,.771+.51*thread+.073*line,falloff);
      #include <opaque_fragment>
    `)
  }
  return wool
}

function pair(w:World,pins:Pin[],pose:ReturnType<typeof hands>){
  const wool=jersey(w),warm=pigment(w,'paint')
  warm.emissive.set(0x341715)
  for(const s of [-1,1]){
    const motion=(_w:World,o:import('three').Object3D)=>{
      const k=s<0?pose.left:pose.right
      o.position.set((1-k)*s*8.73+pose.x*k,6.719+(pose.y-6.719)*k,0)
    }
    w.piece('Woollen sleeves '+s,pins,(b,l)=>{
      const x=s*5.319
      const point=(a:number,y:number,r:number):[number,number,number]=>[x+r*Math.sin(a),y,r*Math.cos(a)]
      surface(b,cream,61,51,(u,t)=>{
        const a=u*tau,y=-17.13+t*12.917
        return point(a,y,2.391+.117*Math.cos(13*a)+.117*Math.sin(6.931*y+2.17*Math.cos(a)))
      })
      for(let j=0;j<8;j++){
        const y=-5.917-j*.937
        ring(b,j%4?denim:plum,x,y,0,2.53,2.53,.13)
      }
      for(let j=0;j<17;j++)for(const y of [-6.37,-10.13]){
        const a=j*tau/17
        const bend=(t:number)=>point(a+.141*(t-.5),y-.313*Math.cos(tau*t),2.61)
        stem(b,y< -8?plum:denim,bend,.131,11,5)
      }
      b.cyl(2.291,2.711,2.171,plum,[x,-4.371,0],undefined,21)
      for(let j=0;j<31;j++){
        const a=j*tau/31
        twig(b,j%4?cream:denim,point(a,-5.317,2.71),point(a,-3.311,2.31),.187,.147)
      }
      for(const y of [-5.373,-3.293]){
        const r=y< -5?2.717:2.339
        ring(b,plum,x,y,0,r,r,.21)
        ring(l,gold,x,y+.117,0,r+.103,r+.103,.061)
      }
    },{far:179,pigment:wool,motion,emission:w.lens(glow)})
    w.piece('Warm fingers '+s,pins,b=>{
      const x=s*5.319
      loft(b,skin,[[-4.717,1.071,.881,x],[-2.719,1.413,.917,x],[-1.819,1.613,1.191,x],
        [-.719,1.49,1.17,x],[-.17,1.13,.713,x],[-.091,.31,.131,x]],19)
      for(let j=0;j<4;j++){
        const x=s*(4.113+.627*j),y=.817+1.139*Math.sin(.671+j*.93)
        stem(b,skin,t=>[x-s*t*.731,-1.7+t*(y+1.7),-.591-.419*Math.sin(t*Math.PI)],t=>.371-.061*t,11,7)
        b.ball(.319,skin,[x-s*.731,y,-.591],1,9)
      }
      stem(b,skin,t=>[s*(5.171-2.291*t),-1.91+1.619*t,.77+.417*Math.sin(Math.PI*t)],t=>.67-.217*t,11,9)
      b.ball(.477,skin,[s*2.88,-.291,.77],1,11)
      b.ball(.317,light,[s*2.987,-.419,1.181],[1,1.191,.37],9)
      ring(b,plum,x,-2.937,0,1.43,1.093,.113)
    },{far:179,pigment:warm,motion})
  }
}

function post(w:World,pins:Pin[],pose:ReturnType<typeof hands>){
  w.piece('The plum envelope',pins,(b,l)=>{
    b.box(9.131,6.317,.613,red,[0,0,0])
    triangle(b,plum,[-4.55,3.13,.319],[4.55,3.13,.319],[0,-1.19,.319])
    triangle(b,0xd25864,[-4.55,3.13,.347],[4.55,3.13,.347],[0,-.91,.347])
    for(const s of [-1,1]){
      rod(b,[s*4.519,-3.13,.339],[s*1.117,-.337,.339],.067,plum)
      rod(l,[s*4.519,3.13,.37],[0,-.917,.37],.057,cream)
      for(let j=0;j<13;j++){
        const x=(j-6)*.693
        b.box(.31,.19,.071,j%2?cream:denim,[x,s*2.913,-.319],tilt(.471))
      }
    }
    b.cyl(1.119,1.131,.239,wax,[0,-.713,.471],up,19)
    hoop(l,gold,0,-.713,.619,.913,.913,.091)
    for(const s of [-1,1]){
      l.ball(.331,cream,[s*.247,-.519,.619],[1,1,.239],11)
      triangle(l,cream,[0,-1.31,.637],[0,-.391,.637],[s*.571,-.591,.637])
    }
  },{far:179,pigment:pigment(w,'cloth'),emission:w.lens(glow),motion:(w,o)=>{
    const t=Math.max(0,Math.min(land-release,w.seconds-release))
    o.position.set(pose.x,pose.y-4.905*t*t,0)
    o.rotation.x=-Math.PI*.5*w.cue(release,land)
    if(w.seconds>land){
      const f=w.cue(land,land+2.317)
      o.position.y+=.093*f*Math.cos(w.t*2.171)
      o.rotation.z=.173*f*Math.sin(w.t*.471)
    }
  }})
  w.piece('Five rings after impact',pins.flatMap(p=>Array(5).fill(p)),(_,l)=>{
    ring(l,cream,0,0,0,1,.831,.011,1,73)
  },{far:179,emission:w.lens(glow),motion:(w,o,_f,i)=>{
    const t=(w.seconds-land-.673*(i%5))/17.719
    if(t<0||t>=1){o.scale.setScalar(0);return}
    const r=2.719+18.31*t
    o.position.y=-.239
    o.scale.set(r,.171+17*Math.sin(Math.PI*t),r)
  }})
  halos(w,w.offset(pins,0,11.97,-.17),wax,17.319,13.31,.39,w=>glow(w)*(1-w.cue(release,land)))
  w.glow(w.offset(pins,0,13.391,8.73),light,23.719,w=>1.739*glow(w))
}

// A second, smaller journey at window height. A gap in the top accepts
// the upright letter. The returning paper must turn flat to pass under
// the brass flap. Keep the inside of the cabinet clear for both paths.
function cabinet(w:World,posts:Pin[]){
  const enamel=pigment(w,'foil')
  enamel.emissive.set(0x210c14)
  w.piece('Postal cabinet',posts,b=>{
    b.box(2.043,1.836,1.462,plum,[0,.688,0])
    b.box(2.043,1.239,.13,ink,[0,2.225,-.682])
    b.box(1.61,.797,.127,red,[0,2.403,.676])
    for(const s of [-1,1]){
      b.box(.313,1.207,1.462,red,[s*.865,2.207,0])
      b.box(.093,2.569,.121,0xde8c43,[s*.921,1.381,.747])
      b.box(.19,.121,1.671,gold,[s*.941,2.844,0])
      b.box(2.173,.093,.673,ink,[0,2.839,s*.499])
      b.box(1.63,.041,.063,gold,[0,2.891,s*.219])
      b.box(1.619,.061,.103,gold,[0,s<0?1.567:2.039,.783])
      b.cyl(.047,.052,.097,cream,[s*.793,1.975,.791],up,7)
      rod(b,[s*.793,1.975,.842],[s*.591,1.975,.842],.023,gold,7)
    }
    for(const y of [.137,.269])b.box(2.131,.071,1.576,0xd88d47,[0,y,0])
    for(const s of [-1,1]){
      b.box(2.131,.071,.081,0xd88d47,[0,2.637,s*.747])
      b.box(.081,.071,1.413,0xd88d47,[s*1.023,2.637,0])
    }
    // A worn, enamelled chevron and the same alternating selvage that
    // crosses the knitted sleeves.
    b.box(1.367,.813,.083,ink,[0,.957,.743])
    b.box(1.273,.713,.079,cream,[0,.957,.767])
    for(const s of [-1,1])rod(b,[s*.617,1.311,.817],[0,.857,.817],.041,plum,6)
    b.cyl(.169,.171,.103,wax,[0,.857,.847],up,13)
    for(let j=0;j<11;j++)b.box(.089,.191,.047,j%2?denim:cream,[(j-5)*.15,2.36,.751],tilt(-.471))
  },{pigment:enamel,cast:false})
}

// The last cycle falls on the existing impact. Let the wind run along
// the other blocks independently, then bring them together over the coda.
const circuit=(land-passes[4])/16
function dispatch(w:World,f:number){
  if(w.reduced)return 4.41
  if(w.seconds>=land+2.07)return circuit
  const t=w.seconds-land+5.04+2.47*Math.sin(f)*(1-w.cue(203,222))
  return t-circuit*Math.floor(t/circuit)
}

function returnPost(w:World,pins:Pin[]){
  // Leave the full walkway clear through the widest arc of the stamp.
  const posts=w.assembly(w.offset(pins,0,0,-.81),107)
  cabinet(w,posts)
  w.piece('Posting flap',posts,b=>{
    b.box(1.371,.347,.037,0xc17638,[0,-.174,0])
    b.box(1.227,.181,.041,0xffbd5a,[0,-.171,0])
    for(const x of [-.593,0,.593])b.cyl(.034,.034,.05,ink,[x,-.171,0],up,8)
  },{cast:false,motion:(w,o,f)=>{
    const t=dispatch(w,f)
    const open=smooth(3.42,4.03,t)*(1-smooth(5.04,5.51,t))
    const rebound=smooth(5.51,5.61,t)*(1-smooth(5.61,5.79,t))
    o.position.set(0,1.975,.842)
    o.rotation.x=1.49*open+.117*rebound
  }})

  w.piece('Ivory letter',posts,(_,l)=>{
    l.box(1.21,.741,.053,cream,[0,0,0])
    triangle(l,plum,[-.599,.367,.029],[.599,.367,.029],[0,-.143,.029])
    triangle(l,0xf5e1bc,[-.541,.367,.033],[.541,.367,.033],[0,-.079,.033])
    for(let i=0;i<11;i++){
      const x=(i-5)*.103
      l.box(.067,.081,.073,i%2?denim:red,[x,-.301,0],tilt(-.41))
    }
    l.cyl(.153,.141,.061,red,[0,-.064,.061],up,13)
    for(const s of [-1,1]){
      l.ball(.042,light,[s*.034,-.039,.093],[1,1,.19],6,1.47)
      triangle(l,light,[0,-.137,.097],[0,-.031,.097],[s*.072,-.061,.097],1.47)
    }
  },{emission:w.lens(w=>.74+.29*glow(w)),motion:(w,o,f)=>{
    const t=dispatch(w,f)
    const rise=smooth(0,.79,t),out=smooth(.79,2.93,t),down=smooth(2.93,4.07,t)
    const gust=Math.sin(Math.PI*out),lean=Math.sin(Math.PI*down)
    const slide=smooth(4.07,5.04,t)
    const pocket=smooth(5.81,6.39,t),turn=smooth(6.39,7.11,t)
    const x=gust*1.07*Math.cos(f+3.21*out)+.27*lean*Math.sin(f)
    const y=2.409+1.121*rise+.53*gust-1.75*down+.629*pocket
    const z=-.03+2.09*out-.59*down-1.5*slide
    o.position.set(x,y,z)
    o.rotation.set(.283*gust*Math.cos(f+6.47*out)-(down-turn)*Math.PI*.5,
      .447*gust*Math.sin(f+4.71*out)+.13*lean*Math.cos(f),
      .573*gust*Math.cos(f+8.31*out)+.17*lean,'YXZ')
  }})
}

export const letterFerry:Place={
  number:98,id:'life-letters',name:'The Letter Ferry',accent:'#e9817e',duration:261.526,
  description:'Two knitted sleeves pass a plum envelope back and forth until it falls and sends five rings across the water.',
  setting:{
    light:[[0x152338,0x567083,0x354557,0x8fb6d3,.897,.179],[0x162044,0xb65e72,0x66435c,0xffaf91,.843,.179],
      [0x1a2547,0xde9361,0x755166,0xffbb97,.679,.137]],ground:['river',0x161d35,0x35415b],horizon:['city',0x181a32,0x523b56],
    sky:'storm',air:'rain',lamps:'boulevard',haze:5.137,wet:.917,bearing:1.171,overcast:.713,changes:[.119,.217,.669,.879],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(31.917,p.sign*11.13,1,-.17,p.outer?.093:-.093)))
    const pose=hands(w)
    pair(w,sites,pose)
    post(w,sites,pose)
    yield
    const quays=w.row((p,r)=>p.at(p.feature()?63.39:33.91,p.sign*(p.feature()?-9.17:9.17),r.range(.831,1.073),1.137))
    w.piece('Brick quays',quays,b=>{
      b.box(28.71,2.731,19.391,plum,[0,-1.517,.913])
      b.box(28.93,.317,19.73,cream,[0,-.137,.917])
      for(const x of [-13.319,-7.917,7.917,13.319]){
        b.box(.61,1.31,.617,ink,[x,.493,10.531])
        b.cyl(.219,.41,.791,cream,[x,1.391,10.531],undefined,9)
      }
      for(const s of [-1,1])for(const y of [.319,.71,1.121]){
        rod(b,[s*7.917,y,10.531],[s*13.319,y,10.531],.073,ink)
        b.box(2.731,.417,.531,ink,[s*3.919,-1.31*y,11.91-y])
      }
      for(let j=0;j<19;j++)b.box(1.419,.071,.071,cream,[(j-9)*1.493,-.917,10.617])
    },{far:219,pigment:pigment(w,'stone')})
    apartments(w,quays,{wall:0x875853,band:plum,trim:cream,pane:gold,floors:5,bays:7,balconies:true,bright:.19,power:glow})
    orchard(w,w.row((p,r)=>p.at(23.731,-p.sign*16.319,r.range(.917,1.317),-.31)),ink,[0x50476d,0x77517b,0xa76783])
    const mail=banks(w,1)
    pillarBoxes(w,mail.filter((_,i)=>plots[i].feature()),red)
    returnPost(w,mail.filter((_,i)=>!plots[i].feature()))
    mist(w,0xc76b72,.371,w=>.67-.419*w.cue(211.37,228.71))
    w.play(w=>{w.brush.sparks.value=.93-.817*w.cue(210.93,227.31)})
  },
}
