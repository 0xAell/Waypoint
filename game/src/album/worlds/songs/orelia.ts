import {Rng} from '../../../core/math'
import {halos} from '../air'
import {banks,scree} from '../flora'
import {hoop,rod,Strokes,twig,wire} from '../forms'
import {collectors,globe,parabolic} from '../orbit'
import {pigment} from '../pigment'
import {escarpment} from '../stone'
import {across,tau,up,type Pin,type Place,type World} from '../world'

const copper=0xce7936,ivory=0xe1dbcc,foil=0x93b1bf,navy=0x142045,indigo=0x314593
const beacon=0xffad36,sky=0x83eaff,basalt=0x612c2e
const relay=(w:World)=>w.cue(154.817,158.53)*(1-w.cue(171.39,175.11))+w.cue(232.914,238.19)*(1-w.cue(250.39,254.79))
const travel=(w:World)=>w.arc(.127,.197,.267,.372)+w.arc(.419,.501,.527,.597)+w.arc(.641,.704,.829,.901)
const burn=(w:World)=>.137+1.173*travel(w)+.317*w.strength

function spacecraft(w:World,orbit:Pin[]){
  w.piece('Orbital relay Orelia',orbit,(b,l)=>{
    b.cyl(1.91,1.91,3.34,ivory,[0,0,0],across,13)
    b.cyl(1.631,1.631,3.97,navy,[0,0,0],across,13)
    b.cyl(1.01,.917,5.97,foil,[0,0,0],across,9)
    for(const s of [-1,1]){
      b.cyl(1.917,1.917,.171,copper,[s*1.41,0,0],across,13)
      b.cyl(1.113,1.113,.741,copper,[s*2.41,0,0],across,11)
      rod(b,[0,0,0],[s*11.51,0,0],.173,navy)
      rod(b,[s*2.731,0,-.07],[s*1.931,1.79,0],.139,copper)
      for(const y of [-1.91,1.91])rod(b,[s*2.93,0,0],[s*5.41,y,0],.094,foil)
      collectors(b,l,8.49*s,0,0,foil,indigo,sky,5)
      b.ball(.71,foil,[s*1.69,1.93,0],[.93,1.17,.89],10)
      l.ball(.159,beacon,[s*1.67,2.737,0],1,6,3.21)
      twig(b,copper,[s*.81,-.61,-1.841],[s*1.27,-1.69,-2.931],.277,.53,9)
      l.ball(.29,sky,[s*1.27,-1.69,-2.91],1,8,2.31)
    }
    b.box(2.31,.731,.51,navy,[0,1.17,1.58])
    for(let j=0;j<5;j++)l.box(.37,.51,.117,sky,[j*.439-.881,1.19,1.811],undefined,1.773)
    b.cyl(1.391,1.371,.73,navy,[0,-.611,1.611],up,14)
    // Bowls and collectors share the spacecraft's rigid local frame.
    parabolic(b,l,1.61,copper,beacon,-.769,1.991)
    hoop(b,ivory,0,0,1.84,1.197,1.197,.147)
    for(let i=0;i<3;i++)rod(b,[0,0,0],[i*1.17-1.041,3.78,.31],.051,foil)
  },{far:183,margin:17,pigment:pigment(w,'foil'),emission:w.lens(w=>.519+1.171*relay(w)),motion:(w,o,f)=>{
    const a=w.t*.064+f
    o.position.set(4.87*Math.sin(a),2.11*Math.cos(a)+3.17*travel(w),.631*Math.cos(a))
    o.rotation.set(-.099+.231*Math.cos(.719*a),-.231+.33*Math.sin(.67*a),-.287+.137*Math.cos(.77*a))
  }})
}

function aerial(w:World,pins:Pin[]){
  w.piece('Radio observatory',pins,(b,l)=>{
    b.cyl(2.47,3.13,2.61,basalt,[0,.93,0],undefined,12)
    b.cyl(2.631,2.631,.619,ivory,[0,2.111,0],undefined,12)
    b.cyl(1.079,1.97,2.37,foil,[0,3.47,0],undefined,11)
    l.cyl(1.441,1.441,.361,sky,[0,4.531,0],undefined,13,.873)
    for(const s of [-1,1]){
      b.box(.33,2.73,.847,copper,[s*1.61,5.717,0])
      rod(b,[s*1.617,6.93,0],[0,6.93,0],.139,navy)
      wire(b,[s*1.71,5.41,0],[s*4.91,0,-1.931],.063,navy,.631)
    }
  },{far:177,emission:w.lens(burn)})
  const receiver=w.offset(pins,0,6.93,0)
  w.piece('Polar dish',receiver,(b,l)=>parabolic(b,l,4.471,copper,beacon),
    {far:177,pigment:pigment(w,'foil'),emission:w.lens(w=>.413+1.793*relay(w)),motion:(w,o,f)=>{
      o.rotation.set(-.73+.191*relay(w),.439*Math.sin(f+.137*w.t),0,'YXZ')
    }})
  const signals=receiver.flatMap(p=>[p,p,p])
  w.piece('Expanding signal',signals,(_b,l)=>{
    hoop(l,sky,0,0,0,2.137,2.137,.037,0,tau,1.71)
  },{far:163,margin:21,cast:false,motion:(w,o,f,i)=>{
    const q=(w.t*.239+i%3/3)%1
    const a=.439*Math.sin(f+.137*w.t)
    o.rotation.set(-.73+.191*relay(w),a,0,'YXZ')
    o.position.set((4.71+9.61*q)*Math.sin(a),2.91+8.73*q,4.1+8.21*q)
    o.scale.setScalar(Math.sin(q*Math.PI)*(.91+2.31*q)*relay(w))
  }})
  halos(w,w.offset(receiver,0,2.79,2.71),beacon,11.91,10.17,.43,relay)
}

function meteor(w:World,pins:Pin[]){
  w.piece('Ion and dust tails',pins,(_b,l)=>{
    const r=new Rng(3061)
    l.ball(.91,0xe3faff,[0,0,0],[1.271,1,1],13,4.691)
    const dust=new Strokes(),ion=new Strokes()
    for(let i=0;i<97;i++){
      const length=r.range(4.11,29.73),y=r.range(-.73,.73),z=r.range(-.39,.39)
      const tail=i%3?dust:ion
      const curl=i%3?length*.11:0
      let x=0,h=y
      for(let j=0;j<6;j++){
        const t=(j+1)/6
        const q=-length*t
        const u=y*(1+2.93*t)-curl*t*t
        tail.line([x,h,z],[q,u,z],(.087-.009*j)*r.range(.37,1.76),.51)
        x=q;h=u
      }
    }
    dust.merge(l,beacon,1.17)
    ion.merge(l,sky,2.171)
  },{far:143,margin:39,cast:false,emission:w.lens(burn),motion:(w,o,f)=>{
    const x=23.17*Math.sin(.046*w.t+f)
    o.position.set(x,.21*x+1.131*Math.sin(.097*w.t),0)
    o.rotation.z=.14+.137*Math.sin(.047*w.t)
    o.scale.setScalar(.617+.53*travel(w))
  }})
}

export const orelia:Place={
  number:24,id:'komety',name:'Orelia Tracking Station',accent:'#8cdcff',duration:260.087,
  description:'A relay craft banks against a moving red planet as the dishes below receive two transmissions.',
  setting:{
    light:[[0x080c2f,0x932e41,0x67344e,0xff9a41,.917,.219],[0x101861,0x9f4881,0x4d4977,0x7ee7ff,.931,.411],
      [0x1c163f,0xf98153,0x934556,0xffbd71,.69,.149]],ground:['desert',0x783321,0xdf9059],
    horizon:['mesa',0x401e35,0xa34731],sky:'comet',air:'stars',lamps:'mast',wet:.113,bearing:.347,overcast:.073,haze:2.773,
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(33.19,p.sign*11.71,1,-.31,p.outer?.139:-.139))
    globe(w,w.offset(sites,5.91,16.31,-11.37,11.371),0x632023,0xff7338,0x93eeff,0xfbd7ac)
    spacecraft(w,w.offset(sites,-3.691,12.71,5.471))
    meteor(w,w.offset(sites,3.73,26.171,.337))
    yield
    aerial(w,w.row((p,r)=>p.at(18.173,p.feature()?-p.sign*2.31:r.range(-17.71,16.8),r.range(.89,1.141),-.13)))
    const rocks=w.row((p,r)=>!p.feature()&&p.at(p.outer?52:43,p.sign*1.97,r.range(.591,1.077),-.91))
    escarpment(w,rocks,[0x803428,0x9a4c3c,0xcc8051],0xff7441,7123)
    scree(w,banks(w,3),[basalt,0xc56439,0x803c31])
  }
}
