import * as T from 'three'
import {banks,belt,conifers,fir,forestEdge} from '../flora'
import {boulder,hoop,leaf,rod,Strokes,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const slate=0x315562,edge=0x18313c,wood=0x553931,ochre=0xc16a38,amber=0xffbc6b
const white=0xd0edf7,pink=0xff9b9f,green=0x81a45d,summer=0xffc73d
const tilt0=-.773,needle=3.417
const season=(w:World)=>w.cue(18.31,27.11)+w.cue(43.47,51.61)+w.cue(67.61,86.13)+
  w.cue(123.17,138.93)+w.cue(181.21,198.71)
const sap=(w:World)=>w.cue(17.71,34.19)*(1-w.cue(89.31,126.71))+w.cue(181.11,199.91)
const light=(w:World)=>.491+.691*w.cue(123.17,143.91)+.213*w.strength

function dial(w:World,pins:Pin[]){
  const face=w.offset(pins,0,11.317,0)
  const lean=new T.Matrix4().makeRotationX(tilt0)
  for(const p of face)p.matrix.multiply(lean)
  w.piece('Slate and brass',face,(b,l)=>{
    b.cyl(11.371,11.917,2.619,slate,[0,0,-1.3095],up,53)
    for(const r of [5.93,7.31,8.731,10.97])hoop(b,edge,0,0,.071,r,r,.137,0,tau,1,71)
    for(let j=0;j<24;j++){
      const a=j*tau/24,x=Math.sin(a),y=Math.cos(a)
      b.box(j%3?.137:.231,j%3?.731:1.113,.147,ochre,[x*6.631,y*6.631,.091],tilt(-a))
      l.ball(j%3?.079:.131,amber,[x*6.631,y*6.631,.213],1,7)
    }
    const days=new Strokes()
    let marker=0,month=0
    const length=[31,28,31,30,31,30,31,31,30,31,30,31]
    for(let j=0;j<365;j++){
      const a=j*tau/365,x=Math.cos(a),y=Math.sin(a)
      const first=j===marker
      if(first)marker+=length[month++]
      const r=first?7.391:j%7?8.319:7.931
      days.line([r*x,r*y,.137],[8.591*x,8.591*y,.137],first?.073:.027)
    }
    days.merge(l,amber)
    b.cyl(.731,.917,.217,edge,[0,0,.113],up,13)
    twig(b,ochre,[0,0,.139],[0,0,needle],.291,.117,11)
    l.ball(.179,amber,[0,0,needle],1,9,1.913)
  },{far:199,pigment:pigment(w,'stone'),emission:w.lens(light)})
  // Project the true tip onto the slate along the current solar vector.
  // Origin, plane and clock share a transform even on the return route.
  const shade=w.site.material(new T.MeshBasicMaterial({vertexColors:true}))
  w.piece('Gnomon shadow',face,b=>b.box(1,.53,.071,0x041322,[.5,0,0]),{
    far:167,cast:false,pigment:shade,motion:(w,o,_f,_i,p)=>{
      const d=w.site.light.direction,e=p.matrix.elements
      const x=e[0]*d.x+e[1]*d.y+e[2]*d.z
      const y=e[4]*d.x+e[5]*d.y+e[6]*d.z
      const z=e[8]*d.x+e[9]*d.y+e[10]*d.z
      o.position.z=.057
      o.scale.x=(needle-.057)*Math.hypot(x,y)/Math.max(.01,z)
      o.rotation.z=Math.atan2(-y,-x)
    }})
  w.piece('Four seasons',face,(b,l)=>{
    hoop(b,ochre,0,0,.139,9.931,9.931,.891,0,tau,1,67)
    for(let j=0;j<4;j++){
      const a=j*tau/4,x=9.917*Math.sin(a),y=9.917*Math.cos(a)
      b.cyl(2.619,2.819,.917,edge,[x,y,1.093],up,21)
      hoop(l,[white,pink,summer,ochre][j],x,y,1.571,2.471,2.471,.087)
      for(let k=0;k<6;k++){
        const d=k*tau/6,dx=Math.cos(d),dy=Math.sin(d)
        const at=(r:number,s=0):V=>[x+r*dx+s*dy,y+r*dy-s*dx,1.671]
        if(j===0){
          rod(b,at(.13),at(2.071),.093,white)
          for(const v of [-1,1])rod(b,at(.931),at(1.79,v*.591),.093,white)
        }else if(j===1){
          surface(l,pink,7,9,(u,t)=>{
            const q=at(.17+1.913*t,(u-.5)*1.43*Math.sin(t*Math.PI))
            return [q[0],q[1],1.71+.37*Math.sin(Math.PI*t)]
          })
        }else if(j===2){
          l.ball(.213,summer,at(1.93),1,7)
          twig(l,summer,at(1.513),at(1.017),.171,.071)
        }else{
          surface(l,k%2?ochre:amber,9,3,(u,t)=>{
            const q=at(.19+1.921*u,(t-.5)*.913*Math.sin(Math.PI*u))
            return [q[0],q[1],1.719+.13*Math.sin(Math.PI*t)]
          })
        }
      }
      l.ball(j===2?.817:.391,j===0?white:amber,[x,y,1.917],1,11)
    }
  },{far:177,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{o.rotation.z=season(w)*tau/4}})
}

function grove(w:World,sites:Pin[]){
  w.piece('Roots under the dial',sites,b=>{
    for(let j=0;j<21;j++){
      const a=j*tau/21
      boulder(b,j%2?slate:edge,[10.91*Math.cos(a),.71,6.73*Math.sin(a)],
        [2.917,2.917+.731*Math.sin(5*a),3.319],7193+j,7)
    }
    b.cyl(6.13,9.131,10.39,edge,[0,4.717,-3.79],undefined,11)
  },{far:193,pigment:pigment(w,'stone')})
  const grove=w.row((p,r)=>!p.feature()&&p.at(23.71,p.sign*9.73,r.range(.71,1.419),-.73))
  const bark=pigment(w,'wood'),summer0=new T.Color(0x76a65f),autumn=new T.Color(0xe08d47)
  const bare=new T.Color(0xb9dddd)
  w.play(w=>bark.color.copy(bare).lerp(summer0,sap(w)).lerp(autumn,w.arc(.31,.41,.513,.617)))
  w.piece('Seasonal grove',grove,b=>fir(b,719,15.917,3.919,wood,[0x54716f,0x8cb6a9,0xbbc3ae]),{far:193,pigment:bark})
  w.piece('Fallen leaves',banks(w,3),b=>{
    for(let j=0;j<11;j++){
      const a=j*2.39996
      leaf(b,j%2?green:ochre,[0,0,0],[1.731*Math.cos(a),.13+.17*Math.sin(7*a),1.73*Math.sin(a)],.391,.173,.13)
    }
  },{far:93,motion:(w,o)=>{o.scale.setScalar(.31+.691*sap(w))}})
}

export const slateYear:Place={
  number:93,id:'smenitsya-krug',name:'The Slate Year',accent:'#ed9759',duration:209.577,
  description:'A bronze point casts its shadow across a slate sundial while blossom, sunlight, leaves and frost trade places.',
  setting:{
    light:[[0x203855,0xb77f69,0x78565f,0xffc27d,.621,.339],[0x4091ad,0xf4c275,0xc48c58,0xffcf87,.23,.71],
      [0x1a3753,0xe47d43,0x86574f,0xff9851,.673,.217]],ground:['moor',0x343832,0x9c6933],horizon:['forest',0x123248,0x5c473d],
    sky:'sun',air:'leaves',lamps:'copper',wet:.37,haze:3.671,bearing:.31,overcast:.319,changes:[.091,.247,.413,.673],
  },
  *build(w){
    w.play(w=>{
      const a=Math.PI*w.p
      w.site.light.direction.set(.39*Math.sin(a),.81+.917*Math.sin(a),-Math.cos(a)).normalize()
      w.brush.sparks.value=.17+.71*w.arc(.297,.371,.577,.619)
    })
    const sites=w.row(p=>p.feature()&&p.at(34.319,p.sign*11.131,1,-.17,p.outer?.113:-.113))
    w.assembly(sites,187)
    dial(w,sites)
    grove(w,sites)
    yield
    const pine=[0x19383e,0x235055,0x446049]
    conifers(w,belt(w,3,54.17,9.13),pine,undefined,21.13)
    forestEdge(w,pine,23.713)
    mist(w,0xbb7a53,.271,w=>.831-.47*sap(w))
  },
}
