import {lerp,smooth} from '../../../core/math'
import {apartments,pane} from '../buildings'
import {banks} from '../flora'
import {hoop,ring,rod,Strokes,twig} from '../forms'
import {fireGlass} from '../glaze'
import {pigment} from '../pigment'
import {buoys,shingle} from '../shore'
import {up,type Pin,type Place,type World} from '../world'

const steel=0x343749,brass=0xc98451,zinc=0x8e96aa,ink=0x171936,water=0x59dfff,red=0xf93b7e,frost=0xc0f7ff
const lifts=[
  [25.43,30.41,41.79,54.71],[89.13,94.17,100.71,109.31],
  [110.41,115.17,122.57,130.39],[131.79,136.59,146.73,163.79],
]
function opening(t:number){
  for(const [a,b,c,d] of lifts)if(t>=a&&t<d)return smooth(a,b,t)*(1-smooth(c,d,t))
  return 0
}
const gap=(w:World)=>opening(w.seconds)
const heat=(w:World)=>w.cue(39.61,42.79)*(1-w.cue(57.11,64.71))+w.cue(85.21,97.31)*(1-w.cue(143.97,159.73))
const light=(w:World)=>.37+.913*heat(w)+.537*gap(w)+.17*w.strength
const axle=11.311,span=11.267,reach=9.27,top=6.79
const pivot=3.813,duration=165.333
const angle=(t:number)=>1.129*opening(t)

// Integrate one damped pendulum along the actual bearing path, once.
// The opposite span mirrors it. Both can seek to any instant without
// needing the previous video frame, even between two close lifts.
function suspension(){
  const hz=60,length=3.32
  const trace=new Float32Array(Math.ceil(duration*hz)+2)
  let x0=-reach,y0=0,x=x0,y=0,theta=0,speed=0
  for(let i=1;i<trace.length;i++){
    const a=angle(i/hz),x1=-reach*Math.cos(a),y1=reach*Math.sin(a)
    const ax=(x1-2*x+x0)*hz*hz,ay=(y1-2*y+y0)*hz*hz
    const force=-(9.81+ay)*Math.sin(theta)-ax*Math.cos(theta)
    speed+=(force/length-.84*speed)/hz
    theta+=speed/hz
    trace[i]=theta
    x0=x;y0=y;x=x1;y=y1
  }
  return (t:number)=>{
    const sample=Math.min(duration,Math.max(0,t))*hz,i=Math.floor(sample)
    return lerp(trace[i],trace[i+1],sample-i)
  }
}

function tower(w:World,pins:Pin[]){
  w.piece('Two signal rooms',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=axle*s,c=s<0?water:red
      b.cyl(2.791,3.37,4.93,steel,[x,1.319,0],undefined,8)
      b.box(4.319,4.53,5.631,ink,[x,4.19,0])
      for(const v of [-1,1]){
        b.box(1.119,6.871,.791,steel,[x,3.61,3.19*v])
        b.cyl(1.17,1.17,.871,brass,[x,top,3.19*v],up,17)
        b.cyl(1.073,1.073,1.11,steel,[x,top,3.19*v],up,17)
        hoop(l,c,x,top,3.809*v,.71,.71,.11)
      }
      const u=16.891*s
      for(const r of [-1,1])for(const v of [-1,1]){
        const y=u+r*2.741
        twig(b,steel,[y,-.917,3.131*v],[y,11.31,2.13*v],.479,.271,7)
        twig(b,steel,[y,.71,3.119*v],[y-r*5.49,8.931,2.39*v],.23,.19,7)
      }
      b.box(6.117,4.71,5.331,steel,[u,12.721,0])
      b.box(6.691,.417,5.973,ink,[u,15.071,0])
      for(let i=0;i<4;i++)pane(b,l,u+(i-1.5)*1.381,12.79,2.69,1.19,2.713,ink,c,true,.71)
      b.box(6.831,.31,5.91,brass,[u,10.411,0])
      for(let k=0;k<3;k++)l.box(.171,1.919,.19,c,[u+(k-1)*1.11,9.39,2.811],undefined,.771)
      b.cyl(.097,.169,3.91,zinc,[u,17.037,0],undefined,7)
      l.ball(.261,c,[u,19.073,0],1,7,2.71)
    }
  },{far:211,pigment:pigment(w,'foil'),emission:w.lens(light)})
}
function bascule(w:World,pins:Pin[],s:number,swing:(t:number)=>number){
  const colour=s<0?water:red
  const hinge=w.offset(pins,s*axle,top,0)
  w.piece('Counterweight and deck '+s,hinge,(b,l)=>{
    b.box(span+.131,.473,4.571,steel,[-s*(span-.131)*.5,0,0])
    b.box(3.097,2.31,4.391,ink,[s*2.619,0,0])
    for(let j=0;j<7;j++)b.box(.169,2.391,4.431,zinc,[s*(1.319+j*.419),0,0])
    b.cyl(.71,.71,6.61,zinc,[0,0,0],up,13)
    const braces=new Strokes()
    for(const v of [-1,1]){
      const z=2.131*v
      rod(b,[s*2.39,.197,z],[-s*span,.197,z],.113,brass)
      l.box(span,.143,.17,colour,[-s*span/2,.319,z],undefined,1.791)
      for(let j=0;j<8;j++){
        const x=-s*j*span/8,q=-s*(j+1)*span/8
        braces.line([x,.219,z],[x,1.391,z],.089)
        braces.line([x,.219,z],[q,1.391,z],.089)
        if(j%2===0)l.ball(.139,colour,[x,1.473,z],1,7,2.91)
      }
      b.box(span,.119,.13,steel,[-s*span/2,1.41,z])
    }
    braces.merge(b,zinc)
    // A through shaft carries the swinging load clear of the front rail.
    b.cyl(.177,.177,pivot+.37,zinc,[-s*reach,0,pivot*.5],up,11)
    b.cyl(.359,.359,.351,brass,[-s*reach,0,2.327],up,17)
    b.cyl(.267,.267,.127,brass,[-s*reach,0,pivot+.193],up,13)
    rod(b,[0,0,0],[s*3.69,0,0],.637,brass)
    l.box(span,.073,.15,frost,[-s*span/2,.249,0])
  },{far:183,margin:13,pigment:pigment(w,'foil'),emission:w.lens(light),
    motion:(w,o)=>{o.rotation.z=-s*angle(w.seconds)}})
  w.piece('Elixir '+s,hinge,(b,l)=>{
    b.cyl(.311,.311,.247,steel,[0,0,pivot],up,15)
    rod(b,[0,0,pivot],[0,-1.397,pivot],.101,steel)
    b.cyl(.691,.491,.591,brass,[0,-1.531,pivot],undefined,13)
    b.cyl(.411,.41,.71,zinc,[0,-2.031,pivot],undefined,13)
    l.ball(1.291,0xffffff,[0,-3.391,pivot],[1,1.131,1],17)
    for(const v of [-1,1]){
      ring(b,brass,0,-3.391+v*.973,pivot,.971,.971,.079)
      twig(b,brass,[v*.47,-1.83,pivot],[v*1.13,-2.691,pivot],.103,.059,7)
    }
    hoop(b,brass,0,-3.19,pivot+.03,1.473,1.631,.061)
    for(let j=0;j<11;j++){
      const a=j*2.399
      l.ball(.129,0xffffff,[.891*Math.cos(a),-3.67+.73*Math.cos(a*.51),pivot+.831*Math.sin(a)],1,5,2.37)
    }
  },{far:181,margin:14,emission:fireGlass(w,s<0?0x249cbf:colour,s<0?frost:0xffb267,w=>.43+.56*light(w)),
    motion:(w,o)=>{
      const a=angle(w.seconds)
      o.position.set(-s*reach*Math.cos(a),reach*Math.sin(a),0)
      o.rotation.z=w.reduced?0:s*swing(w.seconds)
    }})
}

export const crosswindQuay:Place={
  number:63,id:'ne-tvoya-vina',name:'Crosswind Quay',accent:'#66ddff',duration:165.333,
  description:'A pair of counterweighted spans lifts blue and crimson elixirs apart four times in the rain.',
  setting:{
    light:[[0x121632,0x47779a,0x395375,0x8acde2,.891,.137],[0x171329,0x584772,0x4b3257,0xfb9abe,.933,.293],
      [0x221c46,0x9a6883,0x645676,0xffb976,.749,.119]],ground:['river',0x142348,0x276487],horizon:['city',0x222342,0x373a6a],
    sky:'storm',air:'rain',lamps:'mast',haze:3.719,wet:1,overcast:.713,bearing:.731,changes:[.157,.311,.793,.937],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(34.17,p.sign*9.91,1,-.231,p.outer?.103:-.103))
    w.assembly(pins,183)
    tower(w,pins)
    const swing=suspension()
    bascule(w,pins,-1,swing)
    bascule(w,pins,1,swing)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(31.79,p.sign*6.39,r.range(.731,1.173),-.33)),
      {wall:0x545061,band:ink,pane:water,bright:.33,bays:7,floors:8,balconies:true,power:light})
    buoys(w,w.row(p=>p.at(13.91,-p.sign*13.91,1,-.37)),red,water)
    shingle(w,banks(w,2),[ink,steel,0x444862])
    w.play(w=>{w.brush.breeze.value=.69+1.41*gap(w);w.brush.sparks.value=.47+.731*gap(w)})
  },
}
