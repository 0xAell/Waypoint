import type {Object3D} from 'three'
import {banks} from '../flora'
import {hoop,rod,Strokes,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const coal=0x1f2430,steel=0x485264,oxide=0x882d2d,brass=0xc28e41,amber=0xffb762,white=0xe3dfcd
const descents=[[19.731,31.31,.171],[39.19,60.93,.253],[80.57,98.91,.177],[124.31,144.71,.399]]
const drop=(w:World)=>{
  let distance=0
  for(const [a,b,span] of descents)distance+=span*w.cue(a,b)
  return distance
}
const light=(w:World)=>.81+.291*w.strength+.31*w.cue(110.73,116.91)
const black=(w:World)=>1-.83*w.cue(148.73,157.19)
// Lift the lower stop by the same amount we lower the upper one.
// Both travelling masses must clear the lower rim without losing cable.
const drum=4.53,high=26.8,low=8.629,axle=31.917
const travel=high-low
const cage=(w:World)=>high-travel*drop(w)

function boards(w:World,pins:Pin[]){
  w.piece('Shaft and landings',pins,(b,l)=>{
    b.box(28.37,2.13,9.137,coal,[0,.319,0])
    // A pair of bearings carries the drum between two cross beams.
    for(const z of [-3.29,3.29]){
      b.box(21.713,1.117,.719,coal,[0,axle,z])
      b.cyl(1.071,1.071,.817,brass,[0,axle,z],up,17)
    }
    for(const s of [-1,1]){
      const x=s*8.317
      b.box(.691,32.71,7.973,steel,[x,15.637,-.637])
      b.box(4.471,31.179,4.31,coal,[s*10.97,15.137,-.519])
      for(const z of [-3.917,3.371])b.box(.571,34.13,.531,oxide,[x,16.139,z])
      for(let k=0;k<12;k++){
        const y=1.313+2.47*k
        b.box(5.119,.179,5.91,steel,[s*10.93,y,0])
        rod(b,[x,y,2.813],[s*13.319,y+2.47,2.813],.093,steel,5)
        b.box(.173,33.117,.173,brass,[s*13.37,15.713,2.971])
      }
      twig(b,steel,[x,30.17,3.29],[0,axle,3.29],.47,.39,9)
      // Two buffers sit directly under the base of each load.
      const stop=low-(s<0?5.4785:5.2645)
      for(const j of [-1,1]){
        const u=s*drum+j*1.217
        b.cyl(.691,.871,1.13,steel,[u,1.913,0],undefined,11)
        b.cyl(.371,.371,stop-2.131,brass,[u,(stop+2.131)*.5,0],undefined,11)
        b.cyl(.753,.631,.273,coal,[u,stop-.1365,0],undefined,13)
      }
      l.ball(.219,amber,[x,33.179,3.37],1,7)
    }
    for(let j=0;j<14;j++){
      b.box(15.93,.239,.317,steel,[0,1.13+j*2.317,-3.77])
      const x=j%2?7.93:-7.93,y=1.131+j*2.317
      if(j<13)rod(b,[x,y,-3.77],[-x,y+2.317,-3.77],.163,steel)
    }
  },{far:237,pigment:pigment(w,'stone'),emission:w.lens(black)})
  // 25 banks of 20 lights. Each bank loses power when the cage passes.
  w.piece('Five hundred lights',pins.flatMap(p=>Array(25).fill(p)),(_,l)=>{
    for(const s of [-1,1])for(let n=0;n<10;n++)l.box(.231,.517,.311,amber,[s*(9.209+n*.391),0,3.171])
  },{far:191,emission:w.lens(light),motion:(w,o,_f,i)=>{
    const j=i%25
    o.position.y=30.19-1.157*j
    o.scale.y=Math.max(0,Math.min(1,1+j-25*drop(w)))
  }})
}

function workings(w:World,pins:Pin[]){
  w.piece('Traction sheave',pins,(b,l)=>{
    for(const s of [-1,1]){
      const z=s*1.73
      hoop(b,steel,0,0,z,drum,drum,.291,0,tau,1,61)
      hoop(l,amber,0,0,z+.31,drum-.113,drum-.113,.069,0,tau,1,61)
      for(let j=0;j<9;j++){
        const a=tau*j/9
        rod(b,[0,0,z],[drum*Math.cos(a),drum*Math.sin(a),z],.191,oxide)
      }
    }
    b.cyl(.731,.731,7.31,oxide,[0,0,0],up,13)
    b.cyl(.317,.317,7.91,brass,[0,0,0],up,9)
  },{far:199,pigment:pigment(w,'foil'),emission:w.lens(black),motion:(w,o)=>{
    o.position.y=axle
    o.rotation.z=travel*drop(w)/drum
  }})
  for(const s of [-1,1]){
    const height=(w:World)=>s<0?cage(w):low+travel*drop(w)
    w.piece('Suspension rope '+s,pins,b=>{
      for(const z of [-1.73,1.73])twig(b,white,[0,0,z],[0,1,z],.091,.091,7)
    },{far:199,motion:(w,o)=>{
      o.position.set(s*drum,height(w),0)
      o.scale.y=axle-height(w)
    }})
    w.piece(s<0?'Descending car':'Counterweight',pins,(b,l)=>{
      for(const z of [-1.73,1.73])b.cyl(.31,.417,.417,brass,[0,-.13,z],undefined,9)
      if(s>0){
        for(let j=0;j<9;j++)b.box(3.731,.511,3.971,j%2?steel:coal,[0,-.441-j*.571,0])
        for(const x of [-1.719,1.719])b.box(.219,5.391,4.13,oxide,[x,-2.519,0])
        return
      }
      for(const y of [-.391,-5.17]){
        b.box(6.13,.617,5.311,steel,[0,y,0])
        l.box(6.171,.117,5.391,amber,[0,y,0])
      }
      l.box(5.917,4.37,.173,amber,[0,-2.73,-2.531])
      for(const side of [-1,1]){
        for(const z of [-2.417,2.417])b.box(.271,4.711,.291,coal,[side*2.817,-2.63,z])
        for(let j=0;j<6;j++)b.box(.217,4.717,.267,coal,[side*2.817,-2.63,-2.019+j*.917])
      }
      // A captive paper bird, with a low folded wing and a thread
      // stretched from the foot to the floor of the lift.
      b.ball(.93,white,[0,-3.231,0],[1.431,.911,.931],11)
      for(const side of [-1,1]){
        triangle(b,white,[-.37,-3.117,0],[-2.271,-3.137,.419*side],[-.87,-3.717,.113*side])
        twig(b,brass,[.217,-3.319,side*.319],[.217,-4.871,side*.319],.071,.071)
      }
      for(let j=0;j<9;j++)b.box(.139,4.571,.131,coal,[(j-4)*.631,-2.731,2.391])
    },{far:199,emission:w.lens(w=>.93+1.19*drop(w)),motion:(w,o)=>{
      o.position.set(s*drum,height(w),0)
    }})
  }
}

function bird(w:World,pins:Pin[]){
  // The paper flexes against the pull on the foot, then folds back
  // as the car slows. The pivot points travel with the cage itself.
  let lift=0
  w.play(w=>{
    lift=0
    if(w.reduced)return
    for(const [a,b] of descents){
      const u=w.cue(a,b)
      lift+=4*u*(1-u)
    }
  })
  w.piece('Folded flight feathers',pins.flatMap(p=>[p,p]),(b,l)=>{
    const shoulder:V=[0,0,0]
    const fold=(i:number):V=>[-1.141+.049*i,.413-.107*i,.217-.081*(i%2)]
    const tip=(i:number):V=>[-2.371+.117*i,.717-.191*i,.173+.057*(i%2)]
    for(let j=0;j<7;j++){
      const a=fold(j),q=fold(j+1),t=tip(j),u=tip(j+1)
      const shade=j%2?white:0x96a9cb
      triangle(b,shade,shoulder,a,q)
      triangle(b,shade,a,t,u)
      triangle(b,shade,a,u,q)
      if(j%2===0)rod(l,a,t,.031,0xffebc7,4)
    }
  },{far:199,pigment:pigment(w,'cloth'),emission:w.lens(w=>.57+.49*drop(w)),motion:(w,o,_f,i)=>{
    const s=i%2?1:-1
    o.position.set(-drum+.391,cage(w)-3.237,s*.63)
    o.rotation.z=-lift*(.461+.059*Math.sin(2.31*w.t))
    o.rotation.y=s*(.031+lift*.243)
  }})
  w.piece('Paper bird watching the wheel',pins,(b,l)=>{
    b.ball(.617,white,[.347,.413,0],1,11)
    twig(b,brass,[.731,.513,0],[1.471,.331,0],.291,.037,5)
    for(const side of [-1,1]){
      b.ball(.139,coal,[.611,.551,.497*side],1,7)
      l.ball(.051,white,[.651,.591,.607*side],1,5)
    }
  },{far:199,motion:(w,o)=>{
    o.position.set(-drum+.791,cage(w)-2.957,0)
    o.rotation.z=.349*lift
    o.rotation.y=-.273*lift
  }})
}

/** The skyline still climbs the same twenty-four brass lips. Open up
 * the spandrel beneath them to show the ironwork against the eclipse. */
function yardStairs(w:World){
  const carriers:Pin[]=[]
  const stairs=w.row((p,r)=>{
    if(p.feature())return
    const pin=p.at(27.319,p.sign*8.917,r.range(.79,1.17),-.075)
    // Alternate east and west. The Madison load opposite the main
    // Fifth Avenue cage stays on the far side of the block.
    if((p.sign>0)===p.feature(3,-1))carriers.push(pin)
    return pin
  })
  w.assembly(w.grade(stairs),143)
  const pitch=.917,rise=.517,incline=Math.atan2(rise,pitch)
  const x0=10.17,start=-9.08,stroke=13.04,axleDepth=2.691
  const ledge=(x:number)=>1.317+(x0-x)*rise/pitch
  const track=(x:number)=>ledge(x)-1.247
  const cos=Math.cos(incline),sin=Math.sin(incline)
  w.piece('Stairs to the yard',stairs,(b,l)=>{
    const frame=new Strokes()
    for(let j=-2;j<24;j++){
      const x=x0-j*pitch,y=ledge(x)
      surface(b,steel,1,2,(u,v)=>[x+(v===1?-.5:.5)*pitch,y+(v?.061:-.459),4.117*(u-.5)])
      for(const s of [-1,1])frame.band([x-.46,y,2.079*s],[x+.46,y,2.079*s],[0,.073,0])
      if(j>=0)surface(l,amber,1,1,(u,v)=>[x+.819*(u-.5),y+.079*(v-.5),2.131])
    }
    for(const s of [-1,1]){
      const z=1.847*s
      b.box(26.69,.283,.357,oxide,[.541,ledge(.541)-.349,z],tilt(-incline))
      for(let j=3;j<=23;j+=5){
        const x=x0-j*pitch,h=ledge(x)-.28
        b.box(.311,h,.379,steel,[x,h*.5,z])
        b.box(.91,.473,.893,coal,[x,.119,z])
        if(j>3)frame.line([x,.331,z],[x+5*pitch,h-2.741,z],.119)
        if(j>8)frame.line([x,h-.773,z],[x+5*pitch,.331,z],.089)
        if(s>0){
          frame.line([x,h-1.713,z],[x,h-.957,axleDepth],.103)
          frame.line([x,h-.957,z],[x,h-.957,axleDepth],.103)
        }
      }
    }
    frame.merge(b,coal)
    const railX=-1.69,length=21.351
    b.box(length,.152,.231,steel,[railX,track(railX),axleDepth],tilt(-incline))
    b.box(length,.069,.057,brass,[railX,track(railX)-.011,axleDepth+.127],tilt(-incline))
    for(const x of [-10.63,7.39])b.box(.19,.487,.411,oxide,[x,track(x)+.113,axleDepth],tilt(-incline))
  },{pigment:pigment(w,'foil'),emission:w.lens(black)})

  // The wheels run along the upper face of the sloping rail. Both
  // bearings are fixed to an inclined yoke above a level tray of paper.
  const place=(w:World,o:Object3D,offset=0)=>{
    const x=start+stroke*drop(w)
    o.position.set(x+.467*sin+cos*offset,track(x)+.467*cos-sin*offset,axleDepth)
  }
  w.piece('Haulage wheels',carriers.flatMap(p=>[p,p]),b=>{
    hoop(b,brass,0,0,0,.339,.339,.052,0,tau,1,15)
    b.cyl(.107,.107,.557,steel,[0,0,.131],up,8)
    for(let j=0;j<5;j++){
      const a=j*tau/5
      twig(b,j?oxide:white,[0,0,0],[.347*Math.sin(a),.347*Math.cos(a),0],.041,.063,4)
    }
  },{cast:false,motion:(w,o,_f,i)=>{
    place(w,o,i%2?.831:-.831)
    o.rotation.z=-stroke*drop(w)/(.391*cos)
  }})
  w.piece('Paper hamper',carriers,(b,l)=>{
    b.box(1.93,.181,.097,steel,[0,0,.251],tilt(-incline))
    b.cyl(.149,.149,1.113,brass,[0,0,.657],up,9)
    b.box(2.761,.2,.839,oxide,[0,-2.173,.657])
    b.box(2.557,.697,.793,coal,[0,-1.751,.659])
    for(const s of [-1,1]){
      for(const face of [-1,1]){
        const z=.657+.473*face
        rod(b,[0,0,z],[s*1.237,-1.473,z],.063,face>0?brass:steel,5)
      }
      b.cyl(.109,.109,1.057,brass,[s*1.237,-1.473,.657],up,7)
      b.box(.137,.889,.901,brass,[s*1.237,-1.819,.657])
    }
    for(let i=0;i<4;i++)b.box(1.937,.127,.67,i%2?white:0xb7a18d,[.053*Math.sin(i*2.397),-1.357+.127*i,.647])
    for(let i=0;i<3;i++)l.box(1.89,.071,.051,white,[.051*Math.sin(i),-1.371+.147*i,.987],undefined,.617)
    for(const s of [-1,1])b.box(.117,1.119,.079,oxide,[s*.617,-1.483,1.077])
    b.box(2.433,.137,.093,brass,[0,-1.877,1.071])
  },{cast:false,pigment:pigment(w,'wood'),emission:w.lens(black),motion:(w,o)=>place(w,o)})
}

export const fifthHundred:Place={
  number:87,id:'joker-james-500',name:'The Fifth Hundred',accent:'#ffab61',duration:167.977,
  description:'Five hundred lamps go dark in rows as a cage carrying a folded bird descends through the ironwork.',
  setting:{
    light:[[0x171525,0x755044,0x382c36,0xf08c45,.917,.167],[0x121426,0x6f3233,0x402939,0xde4b2f,.969,.13],
      [0x313747,0x9b9e9a,0x605b63,0xebe8d9,.793,.31]],ground:['yard',0x282831,0x41373f],horizon:['works',0x232137,0x683637],
    sky:'eclipse',air:'ash',lamps:'relay',haze:4.317,wet:.619,bearing:1.197,overcast:.519,changes:[.311,.477,.651,.741],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(49.71,p.sign*9.31,1,-.17,p.outer?.093:-.093))
    w.assembly(sites,199)
    boards(w,sites)
    workings(w,sites)
    bird(w,sites)
    yield
    yardStairs(w)
    w.piece('Discarded grilles',banks(w,2),b=>{
      for(let j=0;j<7;j++)b.box(.137,1.317,.131,oxide,[(j-3)*.417,.43,.073*Math.sin(j)])
      b.box(2.671,.131,.191,steel,[0,.839,0])
    },{far:117})
    mist(w,0x6d574a,.37,w=>.37+.31*drop(w))
  },
}
