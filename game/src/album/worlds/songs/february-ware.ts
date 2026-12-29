import {halos} from '../air'
import {cottages} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {boulder,hoop,loft,ring,stem,surface} from '../forms'
import {mist,vapour} from '../mist'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const cobalt=0x354f97,clay=0xc1815b,milk=0xffebc7,snow=0xdef1f3,winter=0x586c84,bronze=0xb27235
const tea=0xd26722,gold=0xffbe42,ice=0x8fd3fa,cream=0xffc882
const thaw=(w:World)=>w.cue(33.97,47.61)
const cracks=(w:World)=>w.cue(9.31,23.69)*(1-w.cue(43.37,60.89))+
  w.cue(91.37,103.731)*(1-w.cue(107.491,121.61))
const full=(w:World)=>w.cue(118.331,125.819)
const love=(w:World)=>.131+1.171*w.cue(45.719,58.39)-.691*w.cue(88.97,109.91)+1.37*w.cue(136.11,152.91)

const count=12
const radius=(v:number)=>2.49+3.791*v*(1.951-v)
const pose:Motion=(w,o,_f,i)=>{
  const k=cracks(w)
  const angle=(i%count)*tau/count
  const out=k*(2.17+.91*Math.sin(angle*7.571))
  o.position.set(out*Math.sin(angle),k*(1.71+.71*Math.cos(angle*5.31)),out*Math.cos(angle))
  o.rotation.set(.13*k*Math.cos(angle*7.13),.049*k,.17*k*Math.sin(angle*3.17))
}

function cup(w:World,plots:Pin[]){
  const pieces=plots.flatMap(p=>Array.from({length:count},()=>p))
  const pottery=pigment(w,'paint')
  const power=w.lens(love)
  w.piece('Porcelain foot and saucer',plots,b=>{
    loft(b,milk,[[.049,4.91],[.391,7.73],[.93,9.417],[1.117,9.731],[1.191,9.47],[.917,8.19],[.677,4.13],[.671,.013]],39)
    for(const r of [8.67,9.41])ring(b,cobalt,0,1.147,0,r,r,.113,1,39)
    b.cyl(2.791,2.837,.471,milk,[0,.91,0],undefined,31)
    ring(b,bronze,0,.811,0,2.71,2.71,.134,1,31)
  },{far:181,pigment:pottery})
  const at=w.offset(pieces,0,1.091,0)
  // The two sides share the same fractured edge in object space. At
  // rest the twelve gilded profiles tessellate back into a closed cup.
  w.piece('Mended porcelain',at,(b,l)=>{
    const point=(u:number,v:number,depth=0):V=>{
      const r=radius(v)-depth
      const fault=.091*Math.sin(8.471*v)+.031*Math.sin(21.741*v)
      const a=(u-.5)*tau/count+fault
      return [r*Math.sin(a),v*6.731,r*Math.cos(a)]
    }
    surface(b,milk,13,27,point)
    surface(b,milk,13,27,(u,v)=>point(u,v,.23))
    surface(b,clay,13,1,(u,v)=>point(u,1,v*.23))
    for(const h of [.13,.73,.859,.957])stem(b,cobalt,t=>point(t,h,-.023),.077,11,5)
    stem(b,cobalt,t=>point(t,.47+.161*Math.cos(t*tau),-.047),.077,11,5)
    for(const u of [0,1]){
      surface(b,bronze,1,27,(d,v)=>point(u,v,d*.23))
      stem(l,gold,t=>point(u,t,-.057),.053,27,5,1.719)
    }
  },{far:173,pigment:pottery,emission:power,margin:14,motion:(w,o,f,i,p)=>{
    pose(w,o,f,i,p)
    o.rotation.y+=(i%count)*tau/count
  }})
  w.piece('Porcelain handle',w.offset(plots,0,1.091,0),(b,l)=>{
    hoop(b,milk,6.19,4.09,0,3.461,2.433,.577,-1.891,3.69,1,31)
    hoop(l,gold,6.19,4.09,.557,3.461,2.433,.113,-1.891,3.69,1.17,31)
    b.ball(.841,milk,[4.57,1.719,0],[1.473,.971,.97],10)
  },{far:173,pigment:pottery,emission:power,margin:14,motion:(w,o,f,_i,p)=>pose(w,o,f,3,p)})
  w.piece('Amber tea',plots,(b,l)=>{
    b.cyl(1,1,.091,tea,[0,0,0],undefined,37)
    ring(l,gold,0,.051,0,.93,.93,.011,1,49)
    for(let j=0;j<5;j++){
      const x=.43*Math.cos(3.71*j),z=.61*Math.sin(3.71*j)
      ring(l,milk,x,.057,z,.049+.029*j,.049+.029*j,.006,1,13)
    }
  },{far:157,margin:14,cast:false,emission:power,motion:(w,o)=>{
    const f=full(w)
    o.position.y=1.439+5.71*f
    o.scale.set((radius(.91*f)-.219)*f,1,(radius(.91*f)-.219)*f)
    o.rotation.y=w.t*.049
  }})
  vapour(w,'Tea steam',w.offset(plots,0,7.01,0),cream,12.473,12.79,.67,full)
  halos(w,w.offset(plots,0,7.371,0),gold,16.63,13.113,.277,love)
}

export const february:Place={
  number:35,id:'razuchimsya-plakat',name:'February Ware',accent:'#f8b356',duration:227.073,
  description:'Snow melts from the potter’s table and twelve blue porcelain shards mend around a cup of tea.',
  setting:{
    light:[[0x3c546f,0xf9b673,0xaf8264,0xffca84,.389,.137],[0x0a253d,0x6989b6,0x57788d,0xaddbfa,.893,.47],
      [0x727999,0xffb347,0xc88c66,0xffd781,.193,.311]],ground:['river',0x143449,0x628791],horizon:['folds',0x344254,0x9faeb3],
    air:'rain',lamps:'frost',sky:'moon',wet:.91,bearing:-.937,haze:3.837,changes:[.301,.497,.637,.931],
  },
  *build(w){
    w.clouds(w=>.67-.439*thaw(w)+.271*w.arc(.439,.493,.571,.717))
    w.play(w=>{w.brush.sparks.value=.119+.817*w.arc(.119,.231,.563,.697)})
    const plot=w.row(p=>p.feature()&&p.at(24.71,p.sign*14.11,1,-.29,p.outer?.117:-.117))
    w.assembly(plot,169)
    w.piece('Tile table',plot,b=>{
      table(b,0,-.87,0,23.71,3.771,17.311,0x7d4631)
      for(let j=0;j<13;j++)b.box(1.791,.317,17.31,j%2?winter:cobalt,[j*1.79-10.73,2.861,0])
    },{far:157,pigment:pigment(w,'wood')})
    cup(w,w.offset(plot,0,3.019,0))
    yield
    const bankside=banks(w,2)
    w.piece('Blue drifts',bankside,b=>{
      for(let j=0;j<7;j++)boulder(b,snow,[j-3,-.139,.49*Math.sin(j)],[1.41,1.19,1.31],4171+j,7)
    },{far:113,pigment:pigment(w,'snow'),margin:3,motion:(w,o)=>{
      o.scale.y=1-.917*thaw(w)
    }})
    orchard(w,belt(w,1,43.71,3.91,1.351,1.93),0x473432,[winter,milk,cobalt],ice,true)
    cottages(w,w.row((p,r)=>!p.feature()&&p.at(27.31,r.range(-14,14),r.range(1.37,2.139),-.433)),
      {face:clay,roof:cobalt,power:love,loft:true,snow:true,smoke:true,shutters:true})
    mist(w,0x97becf,.217,w=>1.31-.71*thaw(w))
  }
}
