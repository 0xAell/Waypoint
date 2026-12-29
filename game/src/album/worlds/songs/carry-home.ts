import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,rod,stem,twig,wire} from '../forms'
import {brilliant} from '../jewels'
import {pigment} from '../pigment'
import {envelope,lines,pillarBoxes} from '../post'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const sage=0x719a92,oak=0x8b4f3d,paint=0x353146,copper=0xc17b44,alabaster=0xffdeb7,amber=0xff9e2c
const leaving=(w:World)=>w.cue(17.91,37.13)*(1-w.cue(62.491,74.13))+w.cue(91.97,113.17)*(1-w.cue(131.61,153.17))
const tuned=(w:World)=>w.cue(58.21,66.47)*(1-w.cue(84.7,97.1))+w.cue(127.39,135.79)
const signal=(w:World)=>.193+1.131*tuned(w)+.217*w.strength
const seek=(w:World)=>.97-1.17*tuned(w)-.93*Math.sin(.49*w.t)*(1-tuned(w))

function receiver(w:World,pins:Pin[],trim:number,side:number){
  w.piece('Bakelite radio '+side,pins,(b,l)=>{
    b.box(8.91,7.4,4.93,oak,[0,3.17,0])
    for(const s of [-1,1]){
      b.cyl(.923,.923,7.39,oak,[s*4.473,3.17,1.543],undefined,13)
      b.cyl(.83,.83,5.01,trim,[s*4.473,6.913,0],up,11)
      for(let j=0;j<4;j++)b.cyl(.944,.944,.097,copper,[s*4.473,1+j*.18,1.543],undefined,11)
      rod(b,[s*3.471,7.551,0],[s*3.471,8.39,0],.193,copper)
    }
    b.box(9.01,.89,4.93,trim,[0,7.291,0])
    rod(b,[-3.471,8.39,0],[3.471,8.39,0],.34,paint,11)
    b.box(8.63,5.391,.313,copper,[0,3.931,2.39])
    b.box(8.43,5.19,.319,paint,[0,3.931,2.467])
    for(let i=-7;i<=7;i++)b.box(3.781,.123,.091,trim,[-1.937,4.041+i*.291,2.671])
    for(let i=0;i<5;i++)b.box(.371,.347,.367,i?alabaster:trim,[1.171+.527*i,5.981,2.733])
    b.cyl(1.87,1.87,.227,copper,[2.041,3.531,2.71],up,29)
    l.cyl(1.677,1.677,.223,alabaster,[2.041,3.531,2.773],up,29)
    for(let i=-13;i<=13;i++){
      const a=i*.119
      b.box(.059,i%3?.14:.353,.069,paint,[2.041-1.391*Math.sin(a),3.531+1.391*Math.cos(a),2.933],tilt(a))
    }
    b.cyl(.379,.379,.439,paint,[2.041,3.531,3.071],up,12)
    twig(b,alabaster,[-3.67*side,7.67,-1.39],[-6.69*side,14.79,-1.39],.127,.093,7)
    brilliant(l,amber,[-6.69*side,14.79,-1.39],[.511,.797,.511],8)
  },{pigment:pigment(w,'wood'),emission:w.lens(signal),far:173})
  w.piece('Searching dial '+side,w.offset(pins,2.041,3.531,3.019),b=>{
    b.box(.091,1.491,.091,0xdf2925,[0,.733,0])
  },{far:107,motion:(w,o)=>{o.rotation.z=seek(w)*side}})
  const antenna=w.offset(pins,-6.69*side,14.79,-1.39)
  halos(w,antenna,amber,7.939,7.939,.57,signal)
  w.glow(w.offset(pins,2.041,3.531,3.811),amber,6.91,signal)
}
function crossing(w:World,pins:Pin[]){
  w.piece('Aerial cord',pins,b=>{
    wire(b,[-1.347,14.79,-1.39],[1.347,14.79,-1.39],.057,copper,1.31,13)
    rod(b,[0,13.481,-1.39],[0,11.981,-1.39],.073,copper)
  },{far:153})
  w.piece('Crystal knot',w.offset(pins,0,10.61,-1.39),(b,l)=>{
    brilliant(b,sage,[0,0,0],[1.361,1.78,1.36],7)
    brilliant(l,alabaster,[0,0,0],[1.41,1.921,.771],7)
    for(let j=0;j<3;j++)stem(b,copper,t=>[(1.29+.179*Math.cos(3*t*tau))*Math.cos(t*tau),
      .897*Math.sin(t*tau+j*2.33),(1.291+.179*Math.cos(3*t*tau))*Math.sin(t*tau)],.117,29)
  },{far:159,pigment:pigment(w,'foil'),emission:w.lens(signal),motion:(w,o)=>{o.rotation.y=.43*w.t}})
  const count=5
  w.piece('Transmitted laughter',w.offset(pins.flatMap(p=>Array(count).fill(p)),0,10.61,-1.39),(_,l)=>{
    hoop(l,amber,0,0,0,1,1,.021,.137,2.637)
    hoop(l,amber,0,0,0,1,1,.021,3.23,2.67)
  },{far:169,cast:false,emission:w.lens(signal),motion:(w,o,_f,i)=>{
    const a=(i%count+w.t*.491)%count
    o.scale.setScalar((2.19+1.861*a)*Math.sin(Math.PI*a/count)**.37)
    o.rotation.z=a*.71
    o.position.z=-2.917*a
  }})
  w.piece('Two-way letters',pins.flatMap(p=>Array(13).fill(p)),b=>envelope(b,0x9a2c57,alabaster),
    {far:163,margin:19,motion:(w,o,_f,i)=>{
      const j=i%13-6,t=(j+6)/12,distance=leaving(w)
      const x=j*(1.373+1.79*distance)+.341*Math.sin(j*3.71+w.t)
      const y=9.913+(1.71+3.79*distance)*Math.sin(Math.PI*t)+1.117*Math.sin(w.t*.479+j*.591)
      o.position.set(x,y+distance*3.49,2.71+1.913*Math.cos(2.871*j+w.t*.39))
      o.scale.setScalar(1.29+.59*Math.cos(j*.391))
      o.rotation.set(.37*Math.sin(3*tau*t+w.t*.717),.521*Math.sin(j*3.37+w.t*.343),-.116*j)
    }})
}

export const carryHome:Place={
  number:40,id:'malenkiy-prints',name:'The Home Frequency',accent:'#ffb34c',duration:193.254,
  description:'Two enamel radios tune to one another beneath a tangle of crystal and flying envelopes.',
  setting:{
    light:[[0x1a2949,0x538787,0x315174,0xa4ecfa,.861,.137],[0x192344,0xbb7381,0x785f7b,0xffad71,.671,.191],
      [0x172137,0x6172b2,0x394481,0xffda99,.873,.271]],ground:['paving',0x262137,0x675764],horizon:['city',0x283545,0x464572],
    sky:'comet',air:'stars',lamps:'relay',bearing:-.437,wet:.739,haze:4.191,changes:[.137,.353,.613,.797],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(26.37,p.sign*14.71,1,-.19,p.outer?.11:-.11)))
    w.assembly(sites,163)
    for(const s of [-1,1])receiver(w,w.offset(sites,s*8.037,0,0),s>0?0xb23542:sage,s)
    crossing(w,sites)
    yield
    lines(w,w.row(p=>p.at(p.feature()?34.91:22.1,0)),49.17,9.91)
    pillarBoxes(w,banks(w,1),0xb73439)
    orchard(w,belt(w,1,36.16,7.01),oak,[0x27504c,0x408383],undefined,true)
    apartments(w,w.row((p,r)=>p.at(p.feature()?51:39.37,r.range(-11,11),[1.57,r.range(.69,1.241),1.1],-.39)),
      {wall:0x576379,band:paint,pane:amber,floors:5,bays:8,balconies:true})
    w.play(w=>{w.brush.sparks.value=.33+signal(w)})
  }
}
