import {halos} from '../air'
import {apartments,pane} from '../buildings'
import {leaves,banks,orchard} from '../flora'
import {hoop,rod,stem,wire} from '../forms'
import {bench} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {saloon} from '../wheels'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const tile=0x356c62,wine=0x8d2730,cream=0xffdaa1,steel=0x7b8581,red=0xe72e26,ink=0x231f29
const open=(w:World)=>1-w.cue(116.91,123.73)
const call=(w:World)=>w.arc(.169,.211,.366,.423)+w.arc(.681,.741,.894,.974)
const street=(w:World)=>.211+.931*open(w)+.23*w.strength

function bar(w:World,plots:Pin[]){
  w.piece('Corner bar',plots,(b,l)=>{
    b.box(19.371,7.189,9.171,tile,[0,3.19,-1.13])
    b.box(19.78,.71,9.641,wine,[0,6.67,-1.13])
    b.box(19.319,.19,9.931,steel,[0,7.137,-1.13])
    b.box(18.71,.431,.479,cream,[0,.731,3.39])
    for(let i=0;i<5;i++){
      const x=-7.031+i*2.849
      pane(b,l,x,3.379,3.57,2.47,3.71,ink,cream,true,1.47)
      l.box(2.29,.273,.21,red,[x,5.139,3.791],undefined,1.43)
    }
    b.box(2.61,4.817,.719,wine,[7.47,2.22,3.61])
    l.box(2.11,3.61,.181,cream,[7.47,2.63,4])
    b.box(.137,4.13,.211,wine,[7.47,2.51,4.071])
    b.box(19.43,.291,2.79,wine,[0,5.81,4.561],[.113,0,0])
    for(let i=0;i<39;i++){
      const x=-9.27+i*.493
      b.box(.471,.573,.16,i%2?wine:cream,[x,5.471,5.91])
      l.ball(.081,cream,[x,5.219,5.891],1,6,1.91)
    }
    for(const j of [-1,1])b.box(.14,2.911,.137,ink,[j*3.061,7.36,2.41])
    hoop(l,red,0,8.317,2.491,4.69,1.441,.131,0,tau,2.41)
    hoop(l,cream,0,8.317,2.491,3.97,1.091,.071,0,tau,1.941)
    // A pair of tilted glasses in the sign above the door.
    for(const s of [-1,1]){
      b.box(.113,1.61,.111,cream,[.981*s,8.317,2.63],tilt(.41*s))
      l.box(.611,.131,.121,red,[s*.711,8.881,2.731],tilt(.41*s))
      l.box(.611,.131,.121,red,[s*1.27,7.71,2.731],tilt(.41*s))
    }
    bench(b,4.17,0,5.671,3.48,0x693f2d,ink)
  },{far:183,emission:w.lens(street)})
  w.piece('Rolling metal grille',w.offset(plots,-1.217,5.211,4.231),b=>{
    for(let j=0;j<21;j++)b.box(14.441,.156,.131,steel,[0,-.191*j,0],[.23,0,0])
    b.box(14.61,.211,.161,ink,[0,-3.917,0])
  },{far:131,motion:(w,o)=>{o.scale.y=.057+.943*(1-open(w))}})
  w.glow(w.offset(plots,0,3.461,5.91),0xff984b,11.76,w=>1.681*open(w))
  halos(w,w.offset(plots,0,8.316,2.91),0xff2b28,17.31,7.14,.39,street)
}

function phone(w:World,pins:Pin[]){
  w.piece('Red rotary payphone',pins,(b,l)=>{
    b.box(2.41,.471,2.091,ink,[0,.131,0])
    b.box(1.131,2.83,1.141,steel,[0,1.59,0])
    b.box(3.841,4.61,1.67,wine,[0,4.771,0])
    b.box(3.713,4.511,.431,red,[0,4.771,.911])
    b.cyl(1.317,1.317,.239,ink,[.11,4.66,1.19],up,21)
    b.cyl(.893,.873,.271,cream,[.11,4.66,1.217],up,19)
    b.box(1.57,.289,.13,ink,[.47,6.491,1.171])
    l.box(.911,.07,.191,cream,[.47,6.49,1.261],undefined,1.23)
    b.box(1.771,.391,.317,steel,[.271,3.016,1.183])
    b.box(.91,.237,.193,ink,[.271,3.021,1.307])
    for(const y of [4.73,5.17])b.box(.711,.171,.453,ink,[-2.131,y,0])
    b.box(5.731,.297,3.191,ink,[0,7.47,0])
    l.box(5.431,.137,.531,cream,[0,7.271,1.11],undefined,1.839)
    stem(b,ink,t=>[-2.091+1.181*t+.17*Math.sin(t*97.31),3.39-2.171*Math.sin(t*Math.PI),.61+.17*Math.cos(t*97.31)],.071,83,5)
  },{far:138,pigment:pigment(w,'foil')})
  w.piece('Dial with finger holes',w.offset(pins,.11,4.66,1.391),(b,l)=>{
    hoop(b,steel,0,0,0,1.061,1.061,.231)
    for(let i=0;i<10;i++){
      const a=i*tau/11
      const x=1.061*Math.sin(a),y=1.061*Math.cos(a)
      b.cyl(.167,.167,.121,ink,[x,y,.191],up,8)
      l.cyl(.087,.087,.131,cream,[x,y,.193],up,8,1.41)
    }
  },{far:113,motion:(w,o)=>{o.rotation.z=call(w)*(-1.371+.719*Math.cos(w.t*1.57))}})
  w.piece('Receiver off the hook',w.offset(pins,-2.331,4.961,.61),b=>{
    stem(b,ink,t=>[-.359*Math.sin(t*Math.PI),3.213*(t-.51),0],.261,13,8)
    for(const s of [-1,1]){
      b.ball(.511,ink,[0,1.531*s,0],[.97,1.131,.891],9)
      b.cyl(.373,.389,.261,steel,[0,1.531*s,.31],up,9)
    }
  },{far:151,motion:(w,o)=>{
    o.rotation.z=call(w)*(.371+.101*Math.sin(.73*w.t))
    o.position.y=-.431*call(w)
  }})
  w.glow(w.offset(pins,0,5.571,3.671),cream,6.27,w=>1.73+.51*call(w))
}

export const closingTime:Place={
  number:19,id:'ill-change-for-you',name:'Closing Time',accent:'#ff7952',duration:196.464,
  description:'A payphone dials again after the shutters come down and the last cars pass the bar.',
  setting:{
    light:[[0x192334,0xa45a5e,0x6c4450,0xff9956,.87,.119],[0x241329,0xed6642,0x70303b,0xf79d58,.91,.118],
      [0x061427,0x445071,0x2e3549,0x8da2d9,.976,.179]],
    sky:'moon',air:'rain',ground:['yard',0x20232d,0x4f3937],horizon:['city',0x282638,0x49364a],
    lamps:'gas',wet:.91,overcast:.691,bearing:.369,haze:4.23,changes:[.091,.481,.571,.713],
  },
  *build(w){
    const plots=w.grade(w.row(p=>p.feature()&&p.at(22.79,p.sign*12.13,1,-.229,p.outer?.226:-.226)))
    bar(w,plots)
    phone(w,w.offset(plots,7.239,0,10.931,1.217,-.129))
    yield
    w.piece('The last ride',plots,(b,l)=>saloon(b,l,0x226372),{far:113,margin:17,pigment:pigment(w,'foil'),
      motion:(w,o)=>{
        const u=w.cue(126.753,134.771)
        o.position.set(21*u-12,.111,9.711)
        o.scale.setScalar(Math.sin(Math.PI*u)*1.239)
      }})
    const curb=w.row(p=>p.at(13.36,-p.sign*15.81,1,-.131))
    w.piece('Worn courtyard awnings',curb,b=>{
      for(const s of [-1,1])rod(b,[s*5.11,-.361,0],[s*5.11,4.11,0],.123,ink)
      b.box(11.41,.317,5.169,wine,[0,4.261,0])
      wire(b,[-5.11,4.09,0],[5.11,4.09,0],.071,steel,.713)
      bench(b,0,0,0,3.97)
    },{far:141})
    orchard(w,w.row((p,r)=>p.at(19.831,-p.sign*20.711,r.range(1.14,1.671),-.37)),0x3c3233,[0x642f31,0x953c22,0x694f26])
    leaves(w,banks(w,2),[0xbe7431,0xc54522,0x7c5636])
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?51:44,0,[1.39,r.range(.77,1.37),1.13],-.379)),{
      wall:0x75504a,band:0x503137,bays:9,floors:4,pane:cream,fireEscape:true,power:w=>.393+.491*open(w),
    })
    mist(w,0x596c88,.263,w=>1.27-.89*open(w),4.631)
  },
}
