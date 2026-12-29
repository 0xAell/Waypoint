import * as T from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {bars,ring,rod,stem,Strokes} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,cleats} from '../shore'
import {saloon} from '../wheels'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const black=0x111b2a,scarlet=0xe22727,bone=0xefc898,taxi=0xffb818,cyan=0x41ece6
const dive=(w:World)=>{
  const t=w.seconds
  return t-(t<46?.93:t<60.9?46:t<107.8?60.9:t<122.8?107.8:122.8)
}
const plunge=(w:World)=>Math.min(1,Math.max(0,(dive(w)-.41)/6.13))
const pickUp=(w:World)=>1-Math.max(0,Math.min(1,(dive(w)-8.19)*1.46))

function tower(w:World,boards:Pin[]){
  const beam=(w:World)=>1.14+.37*pickUp(w)+.41*w.strength
  w.piece('Municipal high dive',boards,(b,l)=>{
    b.box(10.41,.769,8.61,0x41485b,[-5.471,-.519,0])
    for(const z of [-2.31,2.31]){
      b.box(1.27,9.71,1.03,bone,[-5.411,4.247,z],tilt(.166))
      b.box(.59,10.14,.71,scarlet,[-8.71,4.263,z],tilt(-.154))
      b.box(14.86,.51,.49,scarlet,[-2.917,9.016,z])
      bars(b,bone,[-5.33,5.07,z],[1.77,9,z],.371)
      for(let k=0;k<6;k++)b.box(.097,1.53,.089,black,[-10.26+k*1.431,10.13,z])
      b.box(7.38,.127,.111,black,[-6.571,10.831,z])
      l.box(14.71,.083,.13,0xff3b18,[-2.917,9.094,z*1.091],undefined,2.19)
    }
    b.box(14.911,.433,4.811,bone,[-2.917,9.232,0])
    b.box(10.139,.486,4.17,bone,[-4.731,4.73,0])
    b.box(10.177,.149,4.21,scarlet,[-4.731,4.911,0])
    for(const z of [-.69,.69]){
      stem(b,black,t=>[-10.57+.49*Math.sin(t*Math.PI*1.891),9.71+t*.99,z],.083,11)
      rod(b,[-10.57,9.74,z],[-8.93,-.32,z],.086,black)
    }
    for(let i=0;i<21;i++)b.box(.121,.097,1.47,0xb8d7d4,[-9.01-i*.077,.13+i*.469,0])
    for(const z of [-1.71,1.71]){
      b.cyl(.93,.93,.31,black,[-2.931,6.74,z],up,18)
      l.cyl(.721,.721,.349,cyan,[-2.931,6.74,z],up,18,1.46)
    }
  },{pigment:pigment(w,'stone'),emission:w.lens(beam),far:279})
  const cab=w.offset(boards,-1.971,9.471,0,1.51)
  w.piece('The last taxi',cab,(b,l)=>saloon(b,l,taxi,true),{
    far:217,emission:w.lens(w=>.13+1.21*pickUp(w)),pigment:pigment(w,'foil'),
    motion:(w,o)=>{o.position.x=.31*plunge(w)*pickUp(w)},
  })
  w.glow(w.offset(cab,.57,3.97,1.74),0xffbd64,6.29,w=>1.21+pickUp(w))
  halos(w,w.offset(cab,2.58,.831,.21),0xffb432,5.17,4.66,.41,pickUp)
  w.piece('The falling key',boards,(b,l)=>{
    b.torus(.934,.153,bone,[0,0,0])
    l.torus(.931,.074,cyan,[0,0,.134],undefined,tau,2.031)
    b.box(.394,2.831,.31,bone,[0,-2.141,0])
    for(const y of [-2.71,-3.39])b.box(.87,.293,.33,bone,[.371,y,0])
    l.box(.131,2.361,.097,cyan,[0,-2.221,.14],undefined,1.891)
  },{far:181,pigment:pigment(w,'foil'),motion:(w,o)=>{
    const p=plunge(w)
    o.position.set(4.7+p*5.13,12.04+3.17*p-17.36*p*p,.491+.87*p)
    o.rotation.z=1.17-p*7.67
    o.rotation.y=.281+3.61*p
    o.scale.setScalar(Math.min(1,Math.max(0,dive(w)*1.63)))
  }})
  const spot=w.offset(boards,9.116,-.449,1.31)
  w.piece('Rings from the dive',spot,(_,l)=>{
    for(let i=0;i<6;i++)ring(l,cyan,0,0,0,1+i*.94,1+i*.94,.054,.86,29)
    const spray=new Strokes()
    for(let k=0;k<54;k++){
      const a=k*2.39996,r=2.41+.89*Math.sin(k*1.93)
      spray.line([r*Math.sin(a),0,r*Math.cos(a)],[r*1.27*Math.sin(a),1.64+.961*Math.cos(k*3.91),r*1.27*Math.cos(a)],.076,.113)
    }
    spray.merge(l,0xffdace,1.34)
  },{far:141,emission:w.lens(w=>Math.max(0,1-(dive(w)-6.23)*.267)),motion:(w,o)=>{
    const v=Math.min(1,Math.max(0,(dive(w)-5.827)*.224))
    o.scale.set(v*1.371,Math.sin(v*Math.PI),v*1.371)
  }})
}

export const lastCab:Place={
  number:3,id:'otmenyai',name:'Last Cab Lido',accent:'#ff4a35',duration:130.453,
  description:'A yellow taxi waits on a diving tower as the key falls into a flooded swimming pool.',
  setting:{
    light:[[0x071323,0xbd263a,0x471f34,0xff4436,.85,.211],[0x042138,0x086487,0x0a344c,0x43d6fa,.981,.071],
      [0x30091e,0xf63a31,0x762537,0xff7037,.74,.119]],
    sky:'eclipse',air:'rain',ground:['river',0x082035,0x1b6577],horizon:['works',0x141931,0x304b61],
    lamps:'mast',wet:.94,haze:4.1,overcast:.66,bearing:-.38,changes:[.119,.394,.589,.951],
  },
  *build(w){
    const red=new T.Color(0xe7261f)
    w.play(w=>{
      const alarm=1-pickUp(w)
      w.site.light.fog.lerp(red,.21*alarm)
      w.brush.sparks.value=.51+.73*alarm
    })
    const boards=w.row(p=>p.feature()&&p.at(25.81,p.sign*12.61,1,-.18,p.outer?.26:-.26))
    w.assembly(boards,213)
    tower(w,boards)
    yield
    buoys(w,w.row(p=>[-1,1].map(s=>p.at(11.31,s*16.1,.73,-.39))),scarlet,cyan,.27)
    cleats(w,w.row(p=>p.at(5.83,p.sign*-7.44)),scarlet)
    w.piece('Floating lane ropes',w.row(p=>p.at(13.91,0,1,-.473)),b=>{
      for(let i=0;i<31;i++){
        const x=(i-15)*1.37
        b.cyl(.179,.176,1.23,i%3?bone:scarlet,[x,.04,0],tilt(Math.PI/2),7)
      }
    },{far:121,cast:false,motion:(w,o,f)=>{o.position.y=.076*Math.cos(w.t*1.33+f)}})
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?73:49,r.range(-11,10),[1.13,r.range(.43,1.21),1.11],-.51)),{
      wall:0x41404b,band:0x1d2438,pane:0xff5936,bays:6,bright:.33,floors:8,
      power:w=>.33+1.02*pickUp(w),
    })
    mist(w,0x87e5ee,.341,w=>.57+.44*plunge(w),6.471)
  },
}
