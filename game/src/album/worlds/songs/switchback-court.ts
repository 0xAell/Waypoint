import {halos} from '../air'
import {apartments,fence} from '../buildings'
import {hoop,ring,rod,surface,triangle,wire} from '../forms'
import {flame} from '../hearth'
import {pigment} from '../pigment'
import {scooter} from '../wheels'
import {tau,type Pin,type Place,type World} from '../world'

const coral=0xee331e,teal=0x008184,mint=0x74efcf,cream=0xffebac,ink=0x23243a,brass=0xc78346
const speed=(w:World)=>w.arc(.067,.114,.208,.27)+w.arc(.363,.416,.511,.617)+w.arc(.681,.74,.849,.968)
const on=(w:World)=>.73+.71*speed(w)-.57*w.arc(.621,.644,.668,.687)
const spin=(w:World)=>w.reduced?0:w.t*.371+.477*Math.sin(w.t*.113)+2.51*w.rise(.08,.236)+
  2.71*w.rise(.397,.531)+3.42*w.rise(.702,.861)

function carousel(w:World,axis:Pin[]){
  w.piece('Teal bandstand',axis,(b,l)=>{
    b.cyl(8.74,9.36,.771,teal,[0,.213,0],undefined,37)
    b.cyl(8.432,8.76,.296,cream,[0,.741,0],undefined,37)
    b.cyl(7.97,8.17,.121,ink,[0,.911,0],undefined,37)
    b.cyl(.861,1.71,7.97,teal,[0,4.83,0],undefined,16)
    b.cyl(2.41,1.81,1.71,brass,[0,2.13,0],undefined,12)
    for(let k=0;k<12;k++){
      const a=tau*k/12
      b.cyl(.27,.271,5.67,coral,[1.56*Math.sin(a),5.1,1.56*Math.cos(a)],undefined,7)
      l.cyl(.11,.11,4.37,mint,[1.79*Math.sin(a),5.31,1.79*Math.cos(a)],undefined,6,1.66)
    }
    ring(l,coral,0,.471,0,9.09,9.09,.091,1.69,51)
    ring(l,cream,0,.721,0,8.729,8.729,.063,1.671,51)
  },{emission:w.lens(on),far:231})
  w.piece('Striped roof with scalloped trim',axis,(b,l)=>{
    const number=24
    for(let i=0;i<number;i++){
      const a=(i+.5)*tau/number
      const x=Math.sin(a),z=Math.cos(a)
      const paint=i%2?coral:cream
      surface(b,paint,4,4,(u,v)=>{
        const t=(i+u)*tau/number,r=.51+v*8.37
        return [r*Math.sin(t),11.41-2.81*v-.63*Math.sin(v*Math.PI)+.37*v*Math.sin(u*Math.PI),r*Math.cos(t)]
      })
      surface(b,paint,6,1,(u,v)=>{
        const t=(i+u)*tau/number,r=8.891
        return [r*Math.sin(t),8.616+.371*Math.sin(u*Math.PI)-v*(.53+.71*Math.sin(u*Math.PI)),r*Math.cos(t)]
      })
      rod(b,[0,9.31,0],[x*8.86,8.43,z*8.86],.092,brass,5)
      l.ball(.173,cream,[8.836*x,8.14,8.836*z],1,7,2.61)
    }
    b.cyl(.07,.94,1.51,teal,[0,11.971,0],undefined,11)
    b.cyl(.067,.067,1.91,brass,[0,13.43,0],undefined,7)
    triangle(b,coral,[0,14.39,0],[2.43,13.96,.36],[0,13.23,0])
    ring(b,brass,0,8.67,0,8.91,8.91,.141,1,53)
  },{cast:false,pigment:pigment(w,'cloth'),far:266,emission:w.lens(on),motion:(w,o)=>{o.rotation.y=spin(w)}})

  // A common angle keeps each vehicle under its hanging rod.
  const bikes=axis.flatMap(p=>Array.from({length:8},()=>p))
  w.piece('Eight flying motors',bikes,(b,l)=>{
    scooter(b,l,coral)
    b.cyl(.057,.061,4.33,brass,[-.51,2.279,0],undefined,7)
    b.box(.691,.119,.449,teal,[-.751,.169,0])
    hoop(b,cream,-.53,.637,.416,.41,.211,.039)
  },{far:147,cast:false,pigment:pigment(w,'foil'),emission:w.lens(on),motion:(w,o,_f,i)=>{
    const n=(i%8)*tau/8,a=n+spin(w)
    const lift=.69+.54*Math.cos(2*a+n)
    o.position.set(5.891*Math.sin(a),1+lift,5.891*Math.cos(a))
    o.rotation.y=a
    o.scale.setScalar(1.691)
  }})
  w.glow(w.offset(axis,0,5.451,0),mint,12.171,w=>on(w)*1.19)
  halos(w,w.offset(axis,0,3.77,0),mint,17,10,.43,on)
}

export const switchbackCourt:Place={
  number:6,id:'joyride',name:'Switchback Court',accent:'#ff6346',duration:148.853,
  description:'Eight red scooters sweep through a tiled courtyard under a scalloped fairground canopy.',
  setting:{
    light:[[0x014b61,0x99e5c9,0x44837a,0xffc884,.273,.41],[0x13345a,0xd5564e,0x7c4353,0xff7751,.713,.188],
      [0x03263b,0x19a6a0,0x176376,0x7effde,.911,.263]],
    sky:'sun',air:'petals',ground:['paving',0x164848,0x669588],horizon:['city',0x09586a,0x255069],
    lamps:'hoop',bearing:.43,overcast:.19,wet:.39,haze:3.191,
  },
  *build(w){
    const axes=w.row(p=>p.feature()&&p.at(22.86,p.sign*14.64,1,-.19))
    w.assembly(axes,197)
    carousel(w,axes)
    yield
    const start=w.row(p=>p.at(11.27,-p.sign*13.63,1,-.19,p.outer?-.19:.19))
    w.piece('Painted scooter stands',start,(b,l)=>{
      scooter(b,l,teal,0xec5b39)
      for(const s of [-1,1]){
        const x=4.691*s
        b.cyl(.143,.161,4.41,coral,[x,1.91,0],undefined,7)
        b.cyl(.481,.281,.391,ink,[x,4.133,0],undefined,9)
      }
      wire(b,[-4.71,3.971,0],[4.71,3.971,0],.041,ink,.51)
      for(let j=0;j<13;j++){
        const x=(j-6)*.69,y=3.419+.51*(x/4.69)**2
        triangle(b,j%2?coral:cream,[x-.336,y,0],[x+.336,y,0],[x+.181,y-.713,.171])
      }
    },{far:129,emission:w.lens(on)})
    flame(w,[...w.offset(start,4.69,4.31,0),...w.offset(start,-4.69,4.31,0)],w=>.13+speed(w)*.53)
    fence(w,w.row(p=>p.at(7.41,p.sign*17.7)),teal,false,19.41)
    yield
    apartments(w,w.row((p,r)=>p.at(p.outer?42:43.871,r.range(-6,6),[1.734,r.range(.741,1.137),1.31],-.26)),{
      wall:0x168074,band:0xf5a065,pane:0xffb866,trim:0xddcf9d,bays:8,floors:4,
      balconies:true,bright:.53,power:on,
    })
    w.play(w=>{w.brush.sparks.value=.43+.71*speed(w)})
  },
}
