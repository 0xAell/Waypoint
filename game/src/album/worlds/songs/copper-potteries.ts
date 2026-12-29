import {halos} from '../air'
import {fence} from '../buildings'
import {belt,leaves,orchard} from '../flora'
import {boulder,hoop,leaf,loft,ring,rod,stem,Strokes} from '../forms'
import {fireGlass} from '../glaze'
import {flame} from '../hearth'
import {vapour} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,type Pin,type Place,type World} from '../world'

const moss=0x607743,brick=0x85513d,copper=0xcb6842,flue=0x382832,hot=0xff9927
const heat=(w:World)=>.21+.81*(1-w.cue(13.1,24.19))+.91*w.cue(55.31,63.4)*(1-w.cue(113.11,138.26))
const striking=(w:World)=>w.cue(86.7,91.19)*(1-w.cue(102.41,116.93))
const newlyMade=(w:World)=>w.cue(58.19,67.43)

function kiln(w:World,kilns:Pin[]){
  w.piece('Bottle kiln in moss and copper',kilns,(b,l)=>{
    b.box(18.81,1.31,12.67,0x535a47,[0,-.281,0])
    loft(b,brick,[[-.23,5.81],[1.76,5.71],[4.83,5.11],[7.13,4.13],[9.43,2.27],[13.77,1.41],[14.31,1.63]],22)
    b.cyl(1.97,1.981,.41,flue,[0,14.17,0],undefined,21)
    for(const y of [1.071,3.679,6.71,8.63,11.37,13.61]){
      const r=y<=4?5.91-y*.143:y<9?5.66-(y-4)*.57:2.41-(y-9)*.19
      ring(b,copper,0,y,0,r,r,.197)
    }
    for(const side of [-1,1]){
      const x=side*7.1
      b.cyl(1.17,1.43,5.19,moss,[x,2.83,0],undefined,11)
      b.cyl(.94,.94,1.87,copper,[x,6.21,0],undefined,9)
      b.cyl(.791,.911,8.61,flue,[x,10.181,0],undefined,9)
      for(const y of [7.29,9.86,12.73,14.34])b.cyl(.996,.991,.331,copper,[x,y,0],undefined,11)
      stem(b,copper,t=>[x*(1-.77*t),10.34+1.53*Math.sin(t*Math.PI),.821],.341,13,8)
      for(let j=0;j<8;j++){
        boulder(b,moss,[x+.49*Math.sin(j),.471,1.213+j*.54],[1.66,.83,1.316],j*371+21,7)
      }
    }
    const seams=new Strokes()
    for(let j=0;j<13;j++){
      const h=4.47+.649*j,r=5.29-(h-4.47)*.474
      for(let i=0;i<19;i++){
        const a=(i+j*.5)*tau/19
        seams.line([r*Math.sin(a),h,r*Math.cos(a)],[(r-.37)*Math.sin(a),h+.697,(r-.37)*Math.cos(a)],.036)
      }
    }
    seams.merge(b,flue)
    b.box(4.321,3.741,.891,flue,[0,2.066,5.291])
    l.box(3.26,2.71,.609,hot,[0,2.091,5.67],undefined,1.93)
    for(const x of [-1.21,-.621,0,.621,1.21])rod(b,[x,.61,6.14],[x,3.44,6.14],.091,flue)
    hoop(b,copper,0,3.071,5.86,1.927,1.171,.217,0,Math.PI)
  },{far:267,pigment:pigment(w,'stone'),emission:w.lens(heat)})
  w.glow(w.offset(kilns,0,2.91,7.71),0xff8d38,9.37,w=>1.94*heat(w))
  halos(w,w.offset(kilns,0,2.71,6.78),hot,13.19,11.47,.71,heat)
  const vents=[...w.offset(kilns,-7.1,14.391,0,1.39),...w.offset(kilns,7.1,14.391,0,1.32)]
  flame(w,vents,w=>.71*heat(w)+.69*striking(w),false,201)
  vapour(w,'Woodsmoke columns',vents,0xc4ad9e,6.93,14.71,.47,w=>.53+heat(w))
}

function wheel(w:World,at:Pin[]){
  w.assembly(at,161)
  w.piece('Throwing wheel',at,b=>{
    b.cyl(3.01,4.11,1.269,0x475544,[0,.471,0],undefined,15)
    b.cyl(2.17,2.37,1.14,flue,[0,1.37,0],undefined,14)
    b.cyl(3.19,2.63,.46,copper,[0,2.171,0],undefined,18)
    ring(b,moss,0,2.19,0,3.29,3.29,.153)
  },{far:161})
  w.piece('Fired vase on the wheel',w.offset(at,0,2.47,0),(b,l)=>{
    loft(b,0xf7dd98,[[0,.81],[.43,1.17],[1.11,1.81],[2.81,2.16],[3.69,1.891],[4.23,.71],[5.01,.61],[5.371,1.171],[5.43,.891],[4.31,.549]],24)
    for(const [y,r] of [[.37,1.14],[1.01,1.731],[4.411,.741],[5.391,1.13]])ring(b,copper,0,y,0,r,r,.098)
    for(let i=0;i<11;i++){
      const a=i*tau/11
      leaf(b,moss,[1.84*Math.cos(a),1.271,1.84*Math.sin(a)],[1.91*Math.cos(a+.33),3.53,1.91*Math.sin(a+.33)],.511,.71,.291)
      stem(l,0xffffff,t=>[(2.04+.183*Math.sin(t*3.41))*Math.sin(a+.181*t),1.81+t*1.51,
        (2.04+.183*Math.sin(t*3.41))*Math.cos(a+.181*t)],.067,7,5)
    }
  },{far:168,pigment:pigment(w,'foil'),emission:fireGlass(w,0xff5138,0xffcc6e,heat),motion:(w,o)=>{
    const p=newlyMade(w)
    o.scale.set(1.19-.19*p,.263+.737*p,1.19-.19*p)
    o.rotation.y=.791*w.t
  }})
}

export const copperPotteries:Place={
  number:4,id:'pozhary',name:'Copper Potteries',accent:'#ff8451',duration:150.013,
  description:'A new vase rises on the wheel as copper chimneys send sparks over the mossy potteries.',
  setting:{
    light:[[0x172c33,0xfe9451,0x744740,0xff9953,.71,.17],[0x123342,0x71b3a5,0x456c61,0xffcc8c,.49,.253],
      [0x2c1637,0xe6522d,0x7e3838,0xffb761,.781,.183]],
    sky:'sun',air:'embers',ground:['garden',0x274934,0x838343],horizon:['works',0x303e34,0x8b5e4a],
    lamps:'gas',wet:.39,haze:3.433,overcast:.476,bearing:-.54,
  },
  *build(w){
    const ovens=w.row(p=>p.at(34.61,p.sign*10.97,[1,.81+.21*Math.cos(p.phase*1.17),1],-.281,p.outer?.137:-.137))
    kiln(w,ovens)
    yield
    wheel(w,w.row(p=>p.feature(2)&&p.at(15.91,p.sign*19.13,1,-.091)))
    w.piece('Way home · leaf signs',w.row(p=>p.at(7.56,-p.sign*8.11,1,-.19)),(b,l)=>{
      b.box(.171,2.907,.181,flue,[0,1.193,0])
      b.box(2.11,.731,.151,moss,[0,2.12,0],tilt(.13))
      leaf(l,hot,[-.937,1.88,.33],[.81,2.38,.33],.31,.21,.89)
    },{far:106,emission:w.lens(w=>.41+1.43*w.cue(39.39,47.81))})
    fence(w,w.row(p=>p.at(6.73,p.sign*-17.71)),moss,false,15.71)
    yield
    const trees=w.row((p,r)=>p.at(r.range(16,24),-p.sign*r.range(12,23),r.range(.87,1.69),-.19))
    orchard(w,trees,flue,[0x726f27,0x728240,0xc47728,0x9f4a1c])
    leaves(w,belt(w,3,9.81,1.54),[0xff9c41,0x8aa345,0x7c4528])
    w.play(w=>{w.brush.sparks.value=.49+1.41*striking(w)+.361*heat(w)})
  },
}
