import {halos} from '../air'
import {grassShoulder} from '../camp'
import {silk} from '../fabric'
import {banks,belt,leaves,orchard} from '../flora'
import {boulder,ring,stem,surface,twig} from '../forms'
import {flame} from '../hearth'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type V,type World} from '../world'

const cotton=0xfff3dd,ember=0xff8343,frost=0x67cfff,char=0x41212c,twigPaint=0x633827
const oak=[0x8a4522,0xa85524,0xc66b28,0x664223]
const hem=(w:World)=>w.arc(.407,.453,.501,.539)+w.arc(.607,.667,.693,.747)+w.arc(.733,.796,.889,.973)
const fire=(w:World)=>w.cue(116.89,120.51)*(1-w.cue(138.91,145.91))
const wind=(w:World)=>.46+1.41*hem(w)+.371*fire(w)

function frock(w:World,places:Pin[]){
  const fabric=silk(w,7.137,wind,true)
  w.piece('Branches tied with flax',places,(b,l)=>{
    for(const s of [-1,1]){
      twig(b,twigPaint,[s*7.39,-.91,0],[s*6.341,13.21,-.731],.671,.244,9)
      twig(b,twigPaint,[s*6.87,6.41,-.371],[s*9.671,9.931,-1.19],.381,.07,7)
      twig(b,twigPaint,[s*8.21,7.63,-.731],[s*11.71,8.41,0],.19,.037)
      for(let i=0;i<4;i++)ring(b,cotton,s*6.68,10.79+i*.21,-.49,.49,.53,.061,1,11)
      boulder(b,0x514345,[s*7.39,.17,0],[1.61,.841,1.51],311+s)
      l.ball(.431,s>0?frost:ember,[s*6.37,12.97,-.61],1,9,1.71)
    }
    stem(b,0xead8a9,t=>[(t-.5)*13.83,11.27-1.213*Math.sin(t*Math.PI),-.511],.076,21,6)
    for(const s of [-1,1])b.box(.191,.793,.19,0xca9863,[s*1.29,10.081,-.34],tilt(.19*s))
  },{far:191,pigment:pigment(w,'wood')})
  w.piece('The empty linen dress',w.offset(places,0,10.09,-.429),(b,l)=>{
    const cut=(u:number,v:number):V=>{
      const a=u*tau,t=(1-v)**2.43
      const fold=1+.091*Math.cos(a*14)+.047*Math.sin(a*23)
      const radius=(1.213+.473*v+2.49*t-.693*Math.sin(v*3.14159))*fold
      return [radius*Math.sin(a),-(1-v)*(7.851+.361*Math.sin(a*7)),.71*radius*Math.cos(a)]
    }
    surface(b,cotton,73,12,cut,1.57)
    for(const side of [-1,1]){
      surface(b,cotton,13,9,(u,v)=>{
        const r=.49+.521*v
        return [side*(1.59+3.17*v),-.37-1.87*v-.379*Math.sin(v*3.17)+r*Math.cos(u*tau),r*Math.sin(u*tau)]
      },1.47)
      stem(b,0xb93633,t=>[side*(1.341+.479*Math.sin(4.61*t)),-2.54-3.19*t,.697+.541*t],.117,17)
    }
    for(const h of [.063,.091,.611,.637,.991])
      stem(l,h<.11?cotton:ember,t=>cut(t,h),h<.11?.036:.043,67,4,1.13)
  },{pigment:fabric,cast:false,emission:w.lens(w=>.61+.71*hem(w)),far:171,motion:(w,o)=>{
    o.rotation.z=.031*Math.sin(w.t)+.119*hem(w)
    o.scale.set(1+.131*hem(w),1-.097*hem(w),1)
  }})
}

function pages(w:World,book:Pin[]){
  w.piece('Open book on the stones',book,b=>{
    boulder(b,0x6e5053,[0,.241,0],[2.13,1.19,1.42],771,11)
    for(const q of [-1,1]){
      b.box(1.741,.139,2.411,char,[q*.871,1.239,0],tilt(.171*q))
      b.box(1.631,.261,2.271,0xd8bc8e,[q*.813,1.449,0],tilt(.171*q))
      b.box(1.579,.029,2.27,cotton,[q*.791,1.61,0],tilt(.171*q))
    }
  },{far:134})
  flame(w,w.offset(book,0,1.56,0,1.41),fire)
  vapour(w,'Ash in the pages',w.offset(book,0,1.56,0),0xa78c7d,5.13,8.71,.671,fire)
  const sheets=book.flatMap(p=>Array.from({length:13},()=>p))
  w.piece('Last pages in flight',sheets,b=>{
    surface(b,cotton,5,3,(u,v)=>[u-.5,v*.739,.19*Math.sin(u*5.39+.31*v)],1.41)
  },{far:139,cast:false,motion:(w,o,f,i)=>{
    const u=Math.min(1,Math.max(0,(w.seconds-117.91-(i%13)*.419)/15.39))
    const angle=f+3.73*u+i*1.781
    const r=7.131*u
    o.position.set(r*Math.sin(angle),1.71+14.13*u,r*Math.cos(angle))
    o.rotation.set(1.737*angle,angle,u*7.39)
    o.scale.setScalar(Math.sin(u*Math.PI))
  }})
}

export const cottonFord:Place={
  number:14,id:'vedmy',name:'Cotton Ford',accent:'#ff9356',duration:201.134,
  description:'An empty white dress fills with wind between two fires as the last pages lift out of a book.',
  setting:{
    light:[[0x372238,0xff984e,0x994435,0xffb55f,.71,.14],[0x0f1634,0x613652,0x44213d,0xce8b63,.976,.318],
      [0x281f40,0xe66c38,0x76303e,0xffb46c,.787,.17]],
    sky:'crescent',air:'leaves',ground:['moor',0x353520,0x8c6037],horizon:['forest',0x362737,0x604032],
    lamps:'bough',wet:.43,haze:4.271,bearing:-.731,overcast:.431,
  },
  *build(w){
    const forks=w.row(p=>p.feature()&&p.at(21.81,p.sign*14.391,1,-.19,p.outer?.179:-.179))
    w.assembly(forks,171)
    frock(w,forks)
    pages(w,w.offset(forks,0,0,6.31,1.19))
    yield
    for(const s of [-1,1]){
      const at=w.offset(forks,s*7.37,.561,2.34,1.517)
      const tone=s<0?ember:frost
      const burn=(w:World)=>.291+.491*w.cue(27.47,35.39)+.49*hem(w)
      flame(w,at,burn,s>0)
      halos(w,at,tone,7.39,6.71,.29,burn)
      w.glow(w.offset(at,0,1.31,0),tone,6.63,w=>2.19*burn(w))
    }
    yield
    orchard(w,w.row((p,r)=>p.at(31.17,-p.sign*r.range(9,21),r.range(1.43,2.47),-.37)),twigPaint,oak)
    orchard(w,belt(w,3,49.71,4.631,1.61,2.43),twigPaint,oak)
    leaves(w,banks(w,3),oak)
    grassShoulder(w,belt(w,4,11.91,1.41),[0x75512c,0xcb923c,0x536235],1.37)
    mist(w,0xf1b768,.281,w=>.41+hem(w),4.17)
    w.play(w=>{w.brush.sparks.value=.731+.47*hem(w)})
  },
}
