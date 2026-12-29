import * as T from 'three'
import {smooth} from '../../core/math'
import {silk} from './fabric'
import {hoop,loft,stem,surface,triangle,twig} from './forms'
import {pigment} from './pigment'
import {tau,tilt,up,type Pin,type World} from './world'

const craft=0x773729,red=0xc8222f,gold=0xffa64a,white=0xd9e5ec,slate=0x305272,iron=0x182539
const steps=[25.13,28.31,31.61,34.53,56.73,96.91,100.19,103.51,106.39,125.31,168.19,171.43,174.83,177.71]
const stride=1.317,start=-16.137,ankle=.339,thigh=1.517,shin=1.519
const up3=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1)

class Frame {
  readonly p=new T.Vector3()
  readonly q=new T.Quaternion()
  length=1
  segment(a:T.Vector3,b:T.Vector3){
    this.p.copy(a)
    end.subVectors(b,a)
    this.length=end.length()
    this.q.setFromUnitVectors(up3,end.multiplyScalar(1/this.length))
  }
  apply(o:T.Object3D){
    o.position.copy(this.p)
    o.quaternion.copy(this.q)
    o.scale.y=this.length
  }
}

const end=new T.Vector3()
class Leg {
  readonly hip=new T.Vector3()
  readonly knee=new T.Vector3()
  readonly shoe=new Frame()
  readonly upper=new Frame()
  readonly lower=new Frame()
  planted=true
  solve(x:number,y:number,z:number){
    const p=this.shoe.p,dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
    const a=(thigh*thigh+d*d-shin*shin)/(2*d)
    const b=Math.sqrt(Math.max(0,thigh*thigh-a*a))
    this.hip.set(x,y,z)
    this.knee.set(x+(a*dx-b*dy)/d,y+(a*dy+b*dx)/d,z)
    this.upper.segment(this.hip,this.knee)
    this.lower.segment(this.knee,p)
  }
}

class Arm {
  readonly shoulder=new T.Vector3()
  readonly elbow=new T.Vector3()
  readonly upper=new Frame()
  readonly lower=new Frame()
  readonly hand=new Frame()
  solve(side:number,trunk:Frame,swing:number,defence:number,weariness:number){
    this.shoulder.set(0,1.871,side*.777).applyQuaternion(trunk.q).add(trunk.p)
    const hold=side>0?1:-1
    const a=hold*.317+.513*hold*swing+.971*defence-.113*weariness
    this.elbow.set(.971*Math.sin(a),-.971*Math.cos(a),0).add(this.shoulder)
    const b=a+.493+.719*defence+.27*hold
    this.hand.p.set(.917*Math.sin(b),-.917*Math.cos(b),0).add(this.elbow)
    this.hand.q.setFromAxisAngle(front,side>0?.73-.93*defence+.131*weariness:.113*swing)
    this.upper.segment(this.shoulder,this.elbow)
    this.lower.segment(this.elbow,this.hand.p)
  }
}

/** Fourteen deliberate steps with both feet down between them. Each
 * free boot travels exactly two standing widths. No pose depends on
 * the previous one, including the kneel after the last long climb. */
export class Pilgrim {
  readonly legs=[new Leg(),new Leg()]
  readonly arms=[new Arm(),new Arm()]
  readonly trunk=new Frame()
  readonly head=new Frame()
  readonly eyes=new T.Vector3()
  update(seconds:number,t:number){
    const turn=(a:number,b:number)=>smooth(a,b,seconds)
    const stumble=turn(213.37,215.71)*(1-turn(218.71,226.17))
    const burden=.417*turn(54.71,61.39)*(1-turn(67.17,79.71))+
      .317*turn(136.71,140.17)*(1-turn(142.71,149.39))+stumble
    const defence=.791*turn(73.13,77.719)*(1-turn(83.71,91.317))+
      turn(135.317,141.71)*(1-turn(149.73,165.39))+.93*turn(209.317,213.519)*(1-turn(214.719,215.73))
    let advance=0,swing=0,lift=0
    for(let j=0;j<2;j++){
      const leg=this.legs[j],s=j?1:-1
      let x=start+s*.5*stride,h=0
      for(let i=j;i<steps.length;i+=2){
        const u=turn(steps[i],steps[i]+1.939)
        x+=2*stride*u
        const arc=4*u*(1-u)
        h+=.53*arc
        lift+=arc
        advance+=u
        swing+=s*arc*(1-2*u)
      }
      leg.shoe.p.set(x,ankle+h,s*.39)
      leg.shoe.q.setFromAxisAngle(front,s*h*swing*.391)
      leg.planted=h<.0000001
    }
    const hip=this.trunk.p.set(start+stride*advance,3.071-.917*burden+.117*lift+.031*Math.cos(t*2.31),0)
    const lean=.097+.31*burden+.13*defence
    this.trunk.q.setFromAxisAngle(front,-lean)
    this.head.p.set(0,2.611,0).applyQuaternion(this.trunk.q).add(hip)
    this.head.q.setFromAxisAngle(front,.219-.61*burden+.17*defence+.073*Math.cos(.79*t))
    this.eyes.set(.731,.191,0).applyQuaternion(this.head.q).add(this.head.p)
    for(let j=0;j<2;j++){
      const s=j?1:-1
      this.legs[j].solve(hip.x,hip.y,s*.39)
      this.arms[j].solve(s,this.trunk,swing,defence,burden)
    }
    return this
  }
}

export function pilgrim(w:World,pins:Pin[]){
  const model=new Pilgrim()
  w.play(w=>model.update(w.seconds,w.t))
  const metal=pigment(w,'foil'),far=191
  const double=pins.flatMap(p=>[p,p])
  function pose(frame:(i:number)=>Frame){
    return (_w:World,o:T.Object3D,_f:number,i:number)=>frame(i%2).apply(o)
  }
  w.piece('Boots on ice',double,b=>{
    b.ball(.391,craft,[.119,.017,0],[1.531,.79,.93],11)
    b.box(1.117,.139,.691,iron,[.151,-.267,0])
    b.box(.237,.181,.717,slate,[.517,-.171,0])
    b.cyl(.391,.337,.591,craft,[0,.217,0],undefined,11)
  },{far,motion:pose(j=>model.legs[j].shoe)})
  w.piece('Quilted trousers',double,b=>{
    b.cyl(.317,.391,1,iron,[0,.5,0],undefined,11)
    b.ball(.357,slate,[0,.973,0],1,9)
  },{far,motion:pose(j=>model.legs[j].upper)})
  w.piece('Shin guards',double,b=>{
    b.cyl(.279,.331,.913,slate,[0,.491,0],undefined,11)
    for(const y of [.117,.391,.773])b.cyl(.337,.337,.053,craft,[0,y,0],undefined,11)
  },{far,motion:pose(j=>model.legs[j].lower),pigment:metal})
  w.piece('Mail and belt',pins,(b,l)=>{
    loft(b,slate,[[-.57,.691,.837],[.19,.631,.791],[.771,.47,.671],[1.713,.591,.831],[1.93,.439,.819],[2.131,.331,.417]],21)
    b.cyl(.791,.79,.231,craft,[0,.317,0],undefined,13)
    b.box(.317,.273,.473,gold,[.73,.317,0])
    for(let j=0;j<5;j++)b.cyl(.693,.619,.071,iron,[0,.89+j*.21,0],undefined,17)
    b.cyl(.779,.691,.53,red,[0,2.217,0],undefined,19)
    l.ball(.19,gold,[.613,2.217,.53],1,9)
    b.box(.731,1.817,1.331,craft,[-.871,1.119,0],tilt(.119))
    for(const z of [-.37,.37])b.box(.917,1.973,.137,iron,[-.871,1.119,z],tilt(.119))
  },{far,motion:pose(()=>model.trunk),pigment:metal})
  w.piece('Ice scarf',pins,b=>{
    surface(b,red,39,9,(t,v)=>[-3.931*t,2.317-.719*(1-Math.cos(t*5.73))-.73*t+.71*(v-.5),-.19+.219*Math.sin(7.13*t)])
    stem(b,white,t=>[-3.93,1.479+.71*(t-.5),-.017],.093,11)
  },{far,motion:pose(()=>model.trunk),pigment:silk(w,4.13,w=>.39+.531*w.strength)})
  w.piece('Hood of the traveller',pins,(b,l)=>{
    b.ball(.873,red,[-.117,.137,0],[1,1.171,1],19)
    b.ball(.773,iron,[.213,.131,0],1,17)
    stem(b,slate,t=>[.419,.139+.77*Math.sin(tau*t),.817*Math.cos(tau*t)],.139,23)
    for(const s of [-1,1]){
      l.ball(.113,gold,[.907,.191,.297*s],1,7)
      b.ball(.211,craft,[.117,.171,.857*s],1,9)
    }
  },{far,motion:pose(()=>model.head)})
  w.piece('Armed shoulders',double,b=>{
    b.ball(.437,slate,[0,.13,0],[1,.93,1],11)
    b.cyl(.273,.317,.839,iron,[0,.51,0],undefined,9)
    b.ball(.293,iron,[0,.991,0],1,9)
  },{far,motion:pose(j=>model.arms[j].upper),pigment:metal})
  w.piece('Armoured forearms',double,b=>{
    b.cyl(.23,.291,.891,slate,[0,.471,0],undefined,11)
    b.cyl(.311,.317,.091,craft,[0,.731,0],undefined,11)
    b.ball(.317,craft,[0,1,0],1,11)
  },{far,motion:pose(j=>model.arms[j].lower),pigment:metal})
  w.piece('Traveller’s sword',pins,(b,l)=>{
    b.cyl(.093,.113,1.139,craft,[0,-.117,0],[0,0,Math.PI*.5],9)
    b.box(.131,1.117,.219,gold,[.491,-.117,0],tilt(-.139))
    for(const s of [-1,1]){
      triangle(b,white,[.531,-.117,0],[.53,-.117+.271*s,0],[3.719,-.117,0])
      twig(l,s>0?white:gold,[.53,-.117+.271*s,0],[3.719,-.117,0],.039,.017)
    }
    l.ball(.139,gold,[-.59,-.117,0],1,7)
  },{far,motion:pose(()=>model.arms[1].hand),pigment:metal})
  w.piece('Shield with a sun',pins,(b,l)=>{
    b.cyl(1.317,1.317,.217,iron,[0,0,-.319],up,21)
    hoop(b,craft,0,0,-.171,1.273,1.273,.113)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      twig(l,gold,[.23*Math.sin(a),.23*Math.cos(a),-.171],[1.13*Math.sin(a),1.13*Math.cos(a),-.171],.091,.031)
    }
    l.ball(.313,gold,[0,0,-.19],1,11)
  },{far,motion:pose(()=>model.arms[0].hand),pigment:metal})
  return model
}
