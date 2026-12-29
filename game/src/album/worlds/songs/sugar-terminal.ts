import * as T from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {hoop,ring,rod,stem,Strokes,surface,triangle,twig} from '../forms'
import {interludes} from '../interludes'
import {brilliant,enamel} from '../jewels'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const cream=0xffefbd,ink=0x181e39,blue=0x699cff,glass=0xa1eeff,rose=0xfe7eaa
const breakage=(w:World)=>w.cue(103.71,108.19)*(1-w.cue(113.73,126.19))+
  w.cue(167.81,171.73)*(1-.61*w.cue(200.27,224.31))
const dance=(w:World)=>w.arc(.121,.137,.191,.241)+w.arc(.289,.329,.447,.49)+w.arc(.627,.677,.844,.92)

function shoe(w:World,at:Pin[]){
  const glaze=enamel(w,w=>1.61+.53*dance(w))
  w.piece('Carved glass dancing heel',at,(b,l)=>{
    const shape=(t:number):V=>{
      const f=Math.max(0,Math.min(1,(t-.17)/.61))
      const h=3.37*(1-f*f*(3-2*f))
      return [9.41*(t-.51),.439+h+.31*Math.cos(t*7.12),0]
    }
    const radius=(t:number)=>.46+.431*Math.sin(t*3.14)+.461*Math.cos(t*9.41)**2
    surface(l,glass,27,7,(u,v)=>{
      const [x,y]=shape(u)
      return [x,y+.273*Math.sin(v*Math.PI),radius(u)*(v-.5)*1.91]
    })
    for(const q of [-1,1]){
      surface(l,blue,27,2,(u,v)=>{
        const [x,y]=shape(u)
        return [x,y-.31*(1-v),q*.951*radius(u)]
      })
      stem(b,cream,t=>{
        const [x,y]=shape(t)
        return [x,y-.331,q*.927*radius(t)]
      },.097,23)
    }
    surface(l,rose,11,9,(u,v)=>{
      const [x,y]=shape(.67+.33*u)
      return [x+.17*Math.sin(v*Math.PI),y+.151+(1.81-.93*u)*Math.sin(v*Math.PI),radius(.67+.33*u)*Math.cos(v*Math.PI)]
    })
    surface(l,glass,11,6,(u,v)=>[-4.313-.71*Math.sin(Math.PI*u),4.13+2.13*v,.94*Math.cos(Math.PI*u)])
    twig(l,blue,[-3.91,.036,0],[-3.351,3.81,0],.13,.619,9)
    b.cyl(.239,.291,.16,ink,[-3.921,.047,0],undefined,9)
    brilliant(l,cream,[2.03,1.813,1.071],[.69,.561,.411],7)
    for(const s of [-1,1])hoop(b,cream,-3.941,5.76,0,1.941,.911,.117,-.9+s*.13,3.31)
  },{far:158,pigment:pigment(w,'foil'),emission:glaze,motion:(w,o)=>{
    const pulse=.19+.81*dance(w)
    o.rotation.set(.139*Math.sin(w.t),.43*Math.cos(w.t*.31),pulse*.137*Math.sin(w.t*1.73))
    o.position.y=1.211+.39*pulse*(1+Math.sin(1.73*w.t))+.879*breakage(w)
  }})
}

function chandelier(w:World,pins:Pin[]){
  const drops:Pin[]=[],phases:number[]=[]
  for(const p of pins)for(let k=0;k<64;k++){
    drops.push(p)
    phases.push(k*tau/64)
  }
  const stone=enamel(w,w=>1.17+.61*breakage(w)+.189*w.strength)
  w.piece('Sixty-four drops of spun sugar',drops,(b,l)=>{
    brilliant(l,glass,[0,0,0],[.397,1.69,.491],5,.31)
    brilliant(l,rose,[0,1.891,0],[.31,.619,.31],6)
    b.cyl(.031,.029,1.213,cream,[0,1.661,0],undefined,4)
  },{far:141,cast:false,emission:stone,motion:(w,o,f,i)=>{
    const phi=phases[i]
    const h=breakage(w),r=7.391+h*3.13*Math.cos(phi*7.37)
    const angle=phi+.173*w.t
    const y=11.317+1.814*Math.cos(6*phi)+.89*Math.sin(phi*7+w.t*.937)
    const falling=h*(5.61+4.32*Math.cos(phi*7.43))
    o.position.set(r*Math.sin(angle),y-falling,r*Math.cos(angle))
    o.rotation.set(h*Math.sin(phi*5.31),angle+f,h*1.71*Math.cos(phi*3.719))
    o.scale.y=.791+.31*dance(w)+.193*w.strength
  }})
  w.piece('The sugar pedestal',pins,(b,l)=>{
    b.cyl(6.17,7.661,.94,ink,[0,.11,0],undefined,27)
    l.cyl(5.67,6.37,.317,blue,[0,.71,0],undefined,27,1.41)
    b.cyl(5.71,5.71,.219,ink,[0,.979,0],undefined,27)
    for(let k=0;k<12;k++){
      const a=tau*k/12
      const x=7.31*Math.sin(a),z=7.31*Math.cos(a)
      rod(b,[x,14.97,z],[0,17,0],.121,cream)
      if(k%3===0)rod(b,[x,-.61,z],[x,15.19,z],.149,ink)
    }
    ring(l,cream,0,14.97,0,7.41,7.41,.171,1.93,47)
    ring(l,rose,0,14.43,0,7.51,7.51,.071,1.431,47)
    b.cyl(.151,.839,1.981,ink,[0,17.41,0],undefined,7)
    const daggers=new Strokes()
    for(let j=0;j<67;j++){
      const x=9.67*Math.cos(j*2.4),z=9.76*Math.sin(j*2.4)
      daggers.face([x-.591,-.31,z],[x+.83,.073,z+.34],[x+.831,1.107+.97*Math.cos(j*7.14),z-.61])
    }
    daggers.merge(l,glass)
  },{far:231,emission:w.lens(w=>.571+.713*dance(w))})
  w.glow(w.offset(pins,0,1.77,0),blue,12.91,w=>1.39+.773*breakage(w))
  halos(w,w.offset(pins,0,12.41,0),0x85dfff,27,13,.31,dance)
}

function baggage(w:World){
  const pins=interludes(w,p=>[12.45+.57*Math.cos(p.phase),p.sign*(1.3+.93*Math.cos(p.phase)),.087*Math.sin(p.phase)])
  // Use travelled distance for both the two half circles and the
  // straight runs. The luggage turns without changing its belt speed.
  const end=2.44,r=1.072,lap=4*end+tau*r,deck=.981
  function belt(o:T.Object3D,distance:number,radius=r){
    const side=distance%lap<lap*.5?1:-1
    const d=distance%(lap*.5)
    const a=Math.max(0,d-2*end)/r
    const x=Math.min(end,d-end)+radius*Math.sin(a)
    o.position.set(side*x,deck,side*radius*Math.cos(a))
    o.rotation.y=side===1?a:a+Math.PI
  }
  w.piece('Baggage claim',pins,(b,l)=>{
    const scratch=new T.Object3D()
    function rim(u:number,y:number,radius:number):V{
      belt(scratch,u*lap,radius)
      return [scratch.position.x,y,scratch.position.z]
    }
    surface(b,0x28396d,52,1,(u,v)=>rim(u,.921*v-.025,1.698+.067*v))
    surface(b,ink,52,1,(u,v)=>rim(u,.887+v*.094,1.795))
    surface(b,0x334366,52,1,(u,v)=>rim(u,deck,1.795*v))
    surface(b,0x8db4cb,52,1,(u,v)=>rim(u,.896-.009*v,1.765+.03*v))
    surface(l,blue,52,1,(u,v)=>rim(u,.219+.083*v,1.74))
    surface(l,glass,52,1,(u,v)=>rim(u,.795+.079*v,1.775))
    // Short lamps, a polished strip and a pair of enamel chevrons
    // live on the cabinet below the continuous dark rubber belt.
    for(const s of [-1,1]){
      b.box(4.87,.333,.061,ink,[0,.533,1.741*s])
      for(let j=0;j<11;j++){
        const x=(j-5)*.393
        b.box(.091,.213,.069,0x6c819c,[x,.534,1.751*s])
      }
      for(const x of [-1.61,1.61])for(const dx of [-.111,.111]){
        const y=.53,z=s*1.791
        triangle(l,s===1?rose:cream,[x+dx-.072*s,y-.111,z],[x+dx+.09*s,y,z],[x+dx-.072*s,y+.111,z])
      }
    }
  },{cast:false,pigment:pigment(w,'foil'),emission:w.lens(w=>.39+.27*dance(w))})

  const colours=[rose,glass,cream].map(c=>new T.Color(c))
  const sizes:V[]=[[.95,1.16,.93],[1.1,.83,1.05],[.75,1.19,.93]]
  const gaps=[0,.263,.617]
  const cases=pins.flatMap(p=>colours.map(tint=>({...p,tint})))
  w.piece('Spun sugar cases',cases,(b,l)=>{
    const leather=new T.Shape()
    leather.moveTo(-.537,.167).lineTo(.537,.167).quadraticCurveTo(.693,.167,.693,.323)
      .lineTo(.693,.952).quadraticCurveTo(.693,1.108,.537,1.108)
      .lineTo(-.537,1.108).quadraticCurveTo(-.693,1.108,-.693,.952)
      .lineTo(-.693,.323).quadraticCurveTo(-.693,.167,-.537,.167)
    b.extrude(leather,.539,0xffffff,[0,0,-.2695],undefined,.051,3)
    for(const s of [-1,1]){
      b.box(.218,.153,.413,ink,[.443*s,.0765,0])
      b.box(.123,1.072,.675,0x4f507b,[.443*s,.638,0])
      b.box(.116,.091,.24,0x675e61,[.219*s,1.172,0])
      for(const z of [-1,1])l.box(.153,.129,.049,cream,[.443*s,.751,.347*z])
      l.box(.131,.049,.672,glass,[.653*s,.317,0])
      brilliant(l,0xffffff,[0,.625,s*.321],[.221,.271,s*.079],8)
    }
    hoop(l,cream,0,1.173,0,.221,.193,.049,0,Math.PI,1.17,9)
  },{cast:false,pigment:pigment(w,'foil'),emission:enamel(w,w=>.89+.31*dance(w)),motion:(w,o,f,i)=>{
    const j=i%gaps.length
    const travel=1.12*w.t+.21*Math.sin(1.73*w.t)*dance(w)
    belt(o,travel+lap*(f/tau+gaps[j]))
    o.scale.set(...sizes[j])
  }})
}

export const sugarTerminal:Place={
  number:10,id:'sugar-glass',name:'Sugar Terminal',accent:'#ff9cc2',duration:231.34,
  description:'A glass heel dances beneath sixty-four crystal drops while a paper flight leaves the terminal.',
  setting:{
    light:[[0x12132d,0x334a96,0x29274f,0x91d1ff,.97,.197],[0x4a4f89,0xffb29d,0x784364,0xffd395,.597,.17],
      [0x161935,0x6a789e,0x2c335b,0x8dd9ee,.934,.27]],
    sky:'comet',air:'stars',ground:['ice',0x1c2656,0x4284ba],horizon:['city',0x171837,0x433b70],
    lamps:'hoop',wet:.87,overcast:.19,bearing:-.39,haze:3.67,changes:[.284,.413,.539,.791],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(24.17,p.sign*14.1,1,-.13,p.outer?.21:-.21))
    w.assembly(sites,169)
    shoe(w,sites)
    chandelier(w,sites)
    yield
    const flights=w.row(p=>p.feature(4,1)&&p.at(27.381,-7,1,13.17))
    w.piece('Paper flights',flights,(b,l)=>{
      for(const s of [-1,1]){
        triangle(b,cream,[6.91,0,0],[-4.47,.21,.3*s],[-4.31,1.41,4.17*s])
        triangle(l,blue,[6.91,0,0],[-4.47,.21,.3*s],[-4.31,-1.44,0])
        b.box(.431,.23,.28,rose,[-4.31,1.37,4.17*s],tilt(.11))
      }
    },{far:221,margin:44,motion:(w,o)=>{
      const p=w.cue(99.73,134.43)
      o.position.set(61.71*(p-.51),10.71*p+.73*Math.cos(.519*w.t),9.13*Math.sin(p*2.87))
      o.rotation.set(.276,.279-.57*p,.31*Math.sin(p*3.14159))
    }})
    yield
    baggage(w)
    apartments(w,w.row((p,r)=>p.at(p.outer?55:48,0,[1.71,r.range(.71,1.43),1.41],-.43)),{
      wall:0x1b2641,band:0x7093ad,bays:10,floors:4,bright:.593,pane:0xb3c8fc,power:w=>.69+.713*dance(w),
    })
    w.play(w=>{w.brush.sparks.value=.31+1.13*breakage(w)+.17*dance(w)})
  },
}
