import {halos} from '../air'
import {silk} from '../fabric'
import {banks,belt,conifers,scree} from '../flora'
import {boulder,hoop,rod,stem,surface,twig} from '../forms'
import {brilliant} from '../jewels'
import {pack} from '../keepsakes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {escarpment} from '../stone'
import {cog} from '../works'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const ochre=0xffb149,garnet=0xe03e2f,copper=0xba6846,river=0x20a6a5,wood=0x885744,iron=0x292841
const height=(x:number)=>14.61+.0137*x*x
const walk=(w:World)=>w.cue(11.171,42.71)+w.cue(52.71,64.7)+w.cue(67.09,83.31)+w.cue(95.41,117.31)
const wind=(w:World)=>.23+.891*w.cue(24.31,32.6)*(1-w.cue(48.73,56.61))+.937*w.cue(78.31,85.91)*(1-w.cue(101.91,110.11))
const fire=(w:World)=>.591+.63*wind(w)+.39*w.strength
function staffs(w:World,sites:Pin[]){
  w.piece('Aspen pylons',sites,(b,l)=>{
    for(const s of [-1,1]){
      const p=s*15.17
      boulder(b,iron,[p,0,0],[2.43,2.39,2.197],117+s,11)
      twig(b,wood,[p,.11,0],[p,18.471,0],.791,.393,11)
      for(let i=0;i<6;i++){
        const y=2.69+i*2.211,r=.81-.049*i
        b.cyl(r,r+.081,.491,copper,[p,y,0],undefined,9)
        b.cyl(r+.031,r+.071,.077,iron,[p,y+.21,0],undefined,9)
        for(const d of [-1,1])l.box(.781,.083,.083,ochre,[p+d*.271,y+.97,r-.031],tilt(.871*d))
      }
      for(const d of [-1,1]){
        stem(b,wood,t=>[p+d*(1.311*Math.sin(t*3.63)+t),17.471+t*4.671,0],t=>.417-.369*t,15,7)
        twig(b,wood,[p+d*1.81,20.141,0],[p+d*2.73,21.991,0],.219,.031,6)
      }
      brilliant(l,ochre,[p,20.473,.131],[.719,1.317,.79])
    }
    for(const z of [-.517,.517])stem(b,iron,t=>[(t-.5)*30.34,height((t-.5)*30.34),z],.113,47,6)
  },{far:219,pigment:pigment(w,'wood'),emission:w.lens(fire)})
  for(const s of [-1,1]){
    w.piece('Rope drum '+s,w.offset(sites,s*15.17,height(15.17)-.819,.93),b=>cog(b,.839,13,5,iron,copper),
      {far:144,motion:(w,o)=>{o.rotation.z=walk(w)*11.264}})
    const tips=w.offset(sites,s*15.17,20.473,.131)
    halos(w,tips,ochre,7.39,7.39,.43,fire)
    w.glow(tips,ochre,7.31,fire)
  }
}
function cloak(w:World,sites:Pin[],side:number){
  const paint=side<0?garnet:river
  w.piece(side<0?'First cloak':'Second cloak',sites,(b,l)=>{
    for(const d of [-1,1]){
      b.cyl(.611,.611,.39,copper,[0,.627,d*.71],up,17)
      b.cyl(.39,.39,.47,iron,[0,.627,d*.71],up,11)
      rod(b,[0,.627,d*.97],[0,-1.31,d*.97],.137,copper)
      rod(b,[0,-1.31,d*.97],[d*2.29,-1.619,0],.179,wood)
    }
    l.ball(.221,ochre,[0,.627,1.051],1,7,1.279)
    b.ball(1.117,paint,[0,-1.711,0],[1.513,.873,.991],13)
    hoop(b,ochre,0,-1.73,.951,.41,.41,.081)
    function cut(u:number,v:number):V{
      const flare=2.231+2.391*v
      const x=(u-.5)*flare*2
      const y=-1.513-v*(9.17-.611*Math.cos(21*u)-.167*Math.sin(37*u)-.179*Math.sin(71*u))
      const z=.547*Math.cos(u*tau*3.67+v*.891)+.61*Math.sin(6.731*v)+.173*Math.sin(41*u-2.671*v)
      return [x,y,z]
    }
    surface(b,paint,61,29,cut,1.927)
    for(const v of [.079,.151,.843,.921])stem(b,ochre,t=>cut(t,v),.09,59,5,1.41)
    for(const u of [.03,.97])stem(b,copper,t=>cut(u,t),.097,21,6)
    for(let j=0;j<9;j++){
      const a=j*tau/9
      const root=cut(.5+.109*Math.cos(a),.491+.07*Math.sin(a))
      const end=cut(.5+.271*Math.cos(a),.491+.179*Math.sin(a))
      stem(b,ochre,t=>cut(.5+(.109+.162*t)*Math.cos(a),.491+(.07+.109*t)*Math.sin(a)),.071,9,5,1.53)
      b.ball(.139,ochre,end,1,6)
      b.ball(.127,ochre,root,1,6)
    }
  },{far:179,pigment:silk(w,10.913,wind,true),margin:24,motion:(w,o,f)=>{
    const x=side*(7.67+3.471*Math.cos(Math.PI*walk(w)))
    o.position.set(x,height(x),0)
    o.rotation.z=.059*wind(w)*Math.sin(w.t*1.17+f+side)
    o.rotation.x=.109*wind(w)*Math.sin(w.t*1.379+f)
  }})
}

export const pass:Place={
  number:41,id:'poveliteli-vetra',name:'Travellers’ Pass',accent:'#ffd299',duration:135.334,
  description:'Two embroidered cloaks ride a sagging wire between carved aspen staffs on the pass.',
  setting:{
    light:[[0x383951,0xe5876f,0x8d635f,0xffab53,.69,.133],[0x122841,0x55999d,0x52787f,0x87efff,.71,.231],
      [0x241333,0xb54e49,0x71475c,0xffac31,.817,.171]],ground:['basalt',0x333239,0x8e614c],horizon:['ridge',0x262e43,0x6f6771],
    sky:'storm',air:'leaves',lamps:'bough',bearing:1.19,wet:.73,haze:3.711,changes:[.141,.321,.61,.843],
  },
  *build(w){
    const pins=w.row(p=>p.feature()&&p.at(27.371,p.sign*9.631,1,-.23,p.outer?.093:-.093))
    w.assembly(pins,183)
    staffs(w,pins)
    w.glow(w.offset(pins,0,9.37,5.73),0xffe7ab,16.71,w=>.817*fire(w))
    for(const s of [-1,1])cloak(w,pins,s)
    yield
    w.piece('Dusty packs',banks(w,1),b=>{
      pack(b,-.471,0,0,1.737,garnet)
      pack(b,.47,0,.19,1.433,river)
      twig(b,wood,[.37,-.311,.17],[.93,1.41,0],.047,.037)
    },{far:103})
    scree(w,banks(w,3,1.47,2.13),[iron,wood,0x63404a])
    conifers(w,belt(w,2,39.73,5.41,.83,1.63),[0x22463b,0x4f6a48,0x527c5b])
    escarpment(w,w.row((p,r)=>p.at(p.outer?61:49,p.sign*-13.171,r.range(.79,1.21),-.71)),[0x37303c,0x70454a,0x515370],0x914e49,391)
    mist(w,0x6bbdc1,.39,wind)
    w.play(w=>{w.brush.breeze.value=.71+wind(w)})
  },
}
