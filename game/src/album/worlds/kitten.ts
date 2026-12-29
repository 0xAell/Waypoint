import * as T from 'three'
import {clamp01,smooth} from '../../core/math'
import {hoop,stem,Strokes,triangle,twig} from './forms'
import {pigment} from './pigment'
import {type Motion,type Pin,type V,type World} from './world'

const furrier=0xf9e4c9,night=0x301829,ivory=0xfffcdf,blush=0xe4848f,cocoa=0x702e47
const milk=0xfff9ef,lilac=0xaf8cda,periwinkle=0x67508f,peach=0xe4ac7b

/** Land on the quay, then on the cushion in front of the television.
 * All paws stay in place between leaps. Head and paws have different
 * pivots so a landing can be absorbed without sinking into the planks. */
export class Kitten {
  readonly jumps:number[]
  readonly position=new T.Vector3()
  readonly neck=new T.Vector3()
  readonly ears=new T.Vector3()
  readonly look=new T.Quaternion()
  readonly tail=new T.Quaternion()
  private readonly rot=new T.Euler()
  readonly flight=1.31
  seat=0
  reach=0
  blink=1
  constructor(readonly side:-1|1){
    this.jumps=side<0?[33.31,40.51,62.317,98.29]:[57.371,73.31,97.41]
    this.read(0,0)
  }
  read(time:number,wind:number){
    const s=this.side
    let n=0,y=0,q=0
    this.reach=0
    for(const start of this.jumps){
      const t=time-start,f=clamp01(t/this.flight)
      n+=f
      if(t<0)q+=smooth(-.47,-.23,t)-smooth(-.23,0,t)
      if(t>=0&&t<=this.flight){
        y=4.905*t*(this.flight-t)
        this.reach=Math.sin(Math.PI*f)
      }
      if(t>this.flight){
        const z=t-this.flight
        q+=smooth(0,.131,z)-smooth(.131,.61,z)
      }
    }
    const rest=smooth(99.6,101.71,time),close=smooth(111.317,113.73,time)
    const shift=1-n/this.jumps.length
    this.position.set(s*(4.431+8.137*shift),y,-.713-1.917*shift)
    this.seat=1-.071*q-.063*rest
    const lean=.397*close+.297*rest-.271*q
    const study=1-smooth(27.317,36.13,time)+smooth(82.13,91.731,time)-smooth(98.13,101.317,time)
    const tilt=.097*Math.sin(1.31*wind+.71*s)+s*.073*close
    const pitch=.091+.271*rest-.371*close-.213*study+.061*Math.cos(.73*wind+s)
    const yaw=s*(-.139-.277*rest+.137*close)+.157*Math.sin(.417*wind+s)
    this.neck.set(-s*lean,8.531*this.seat+.719*this.reach+.073*Math.cos(wind*1.317+s),.319+.419*rest)
    this.look.setFromEuler(this.rot.set(pitch,yaw,tilt,'YXZ'))
    this.ears.set(s*2.517,2.613,1.617).applyQuaternion(this.look).add(this.neck).add(this.position)
    const f=(wind+2.617*s+31.713)%5.17
    const blink=1-smooth(.041,.153,f)+smooth(.166,.319,f)
    this.blink=.097+.903*blink
    this.tail.setFromEuler(this.rot.set(.137*Math.sin(.917*wind),s*.27*Math.cos(.791*wind+s),
      s*(.13+.071*Math.sin(1.137*wind)+.173*this.reach)))
  }
  readonly move:Motion=(_w,o)=>{
    o.position.copy(this.position)
    o.scale.y=this.seat
  }
  readonly head:Motion=(_w,o)=>{
    o.position.copy(this.position).add(this.neck)
    o.quaternion.copy(this.look)
  }
  readonly eyes:Motion=(_w,o)=>{
    o.position.copy(this.position).add(this.neck)
    o.quaternion.copy(this.look)
    o.scale.y=this.blink
  }
}

export function kitten(w:World,pins:Pin[],side:-1|1){
  const kit=new Kitten(side)
  const fur=side<0?milk:lilac,mark=side<0?peach:periwinkle
  const eye=side<0?0x36b0a7:0xfbb141
  const trim=side<0?0xf39365:0x36b9b9
  const name=side<0?'Cloud':'Violet'
  const cloth=pigment(w,'cloth')
  cloth.emissive.set(side<0?0x473b33:0x30213c)
  const metal=pigment(w,'foil')
  const glow=w.lens(w=>.913+.19*w.strength)
  w.play(w=>kit.read(w.seconds,w.t))
  w.piece(name+' · coat',pins,b=>{
    b.ball(2.491,fur,[0,3.317,-.137],[1.119,1.179,1.193],21)
    b.ball(2.317,fur,[0,5.719,.237],[.919,1.39,.937],19)
    b.ball(1.731,furrier,[0,4.719,1.417],[.813,1.317,.713],17)
    b.ball(.791,trim,[0,6.517,2.171],[1,.791,.61],13)
    for(const s of [-1,1]){
      b.ball(1.371,fur,[s*1.891,2.071,0],[.931,1.319,1.517],17)
      b.ball(.979,mark,[s*2.113,2.731,-.931],[.91,1.19,1.31],13)
      twig(b,fur,[s*1.137,4.717,1.671],[s*.971,.717,2.317],.791,.617,11)
      b.ball(.791,fur,[s*.971,1.13,2.273],[.871,1.171,.917],13)
      b.ball(.837,furrier,[s*2.173,.519,1.419],[1.071,.617,1.317],15)
      b.ball(.791,milk,[s*.971,.419,2.717],[.991,.517,1.131],15)
      for(let j=0;j<3;j++){
        const x=s*.971+(j-1)*.391
        b.ball(.237,furrier,[x,.291,3.419-.083*Math.abs(j-1)],[1.31,.831,1.319],9)
      }
      twig(b,trim,[0,6.417,2.137],[1.617*s,6.919,2.019],.317,.671,9)
    }
  },{far:157,pigment:cloth,motion:kit.move})
  w.piece(name+' · face',pins,b=>{
    b.ball(3.173,fur,[0,0,0],[1.171,1,1.017],31)
    b.ball(1.091,furrier,[0,-1.617,2.131],[1.719,.917,.813],19)
    for(const s of [-1,1]){
      b.ball(1.391,fur,[s*2.131,-.957,.791],[1.173,1.137,1.419],19)
      const x=s*2.437
      twig(b,fur,[s*2.013,1.571,0],[s*3.371,4.713,.319],1.617,.173,15)
      triangle(b,blush,[s*1.417,2.131,1.317],[s*3.319,1.391,1.191],[s*3.219,4.291,.717])
      twig(b,mark,[s*2.619,3.273,.171],[s*3.371,4.719,.319],.741,.171,11)
      twig(b,mark,[s*1.917,1.13,2.471],[s*1.131,1.437,2.671],.131,.179)
      b.ball(.791,milk,[s*.617,-1.013,2.771],[1.073,.831,.731],17)
      b.ball(.319,blush,[s*2.171,-.891,2.391],[1.471,.617,.519],13)
      for(let j=0;j<3;j++){
        const from:V=[s*1.317,-.717-j*.223,2.731]
        const reach=s===-side?.713:2.173
        const to:V=[x+s*(reach-.117*j),-.53-j*.719,2.613-.113*j]
        twig(b,night,from,to,.073,.027,5)
      }
      stem(b,night,t=>[s*.691*t,-.817-.537*Math.sin(t*Math.PI*.731),3.331],.047,9,5)
    }
    for(let j=0;j<3;j++){
      const x=(j-1)*.719
      twig(b,mark,[x,2.39,1.819],[.71*x,1.219+.319*Math.abs(x),3.031],.317,.071,7)
    }
    b.ball(.371,cocoa,[0,-.719,3.339],[1,.713,.519],13)
    b.ball(.109,blush,[-.113,-.637,3.517],[1,.571,.531],7)
    const fluff=new Strokes()
    for(let j=0;j<131;j++){
      const a=j*2.39996,x=3.317*Math.cos(a),y=2.917*Math.sin(a)
      const k=1.073+.071*Math.abs(Math.sin(j*13.91))
      fluff.line([x,y,.371],[k*x,k*y+.191,.19],.091,.061)
    }
    fluff.merge(b,fur)
  },{far:157,pigment:cloth,motion:kit.head})
  w.piece(name+' · eyes',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*1.391
      b.ball(.891,night,[x,0,2.733],[.931,1.137,.631],19)
      l.ball(.739,eye,[x,-.091,3.013],[.917,1.13,.517],19)
      b.ball(.613,night,[x-.017*s,.113,3.137],[.791,1.131,.731],17)
      l.ball(.183,ivory,[x-.191,.371,3.617],1,9,1.317)
      l.ball(.093,milk,[x+.31,-.317,3.479],1,7)
      hoop(b,night,x,0,2.913,.813,.971,.091,.073,Math.PI*.93,1,19)
    }
  },{far:157,pigment:metal,emission:glow,motion:kit.eyes})
  w.piece(name+' · tail',pins,b=>{
    const path=(t:number):V=>[side*(5.317*Math.sin(t*1.831)-.717*t),.27+4.731*t*t+.131*Math.cos(11*t),-1.731*t]
    for(let j=0;j<11;j++){
      const start=j/11
      stem(b,j>8?furrier:j%3===1?mark:fur,t=>path(start+t/11),t=>.791-.23*(start+t/11),5,11)
    }
    b.ball(.591,furrier,path(1),1,11)
  },{far:157,pigment:cloth,motion:(_w,o)=>{
    o.position.copy(kit.position)
    o.position.x+=1.717*side
    o.position.y+=1.791
    o.position.z-=1.117
    o.quaternion.copy(kit.tail)
  }})
  return kit
}
