import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,belt,orchard} from '../flora'
import {hoop,loft,ring,rod,stem,surface,triangle,twig} from '../forms'
import {clusters} from '../garden'
import {candles} from '../hearth'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,up,type Motion,type Pin,type Place,type V,type World} from '../world'

const wine=0x891834,red=0xe82637,purple=0x5b2468,ink=0x231428,wood=0x633034,ivory=0xffdfac,brass=0xd69757,pink=0xff83bf
const wax=(w:World)=>w.cue(71.71,73.11)
const flight=(w:World)=>w.cue(84.31,90.19)*(1-w.cue(149.31,162.719))
const call=(w:World)=>w.cue(36.97,43.31)*(1-w.cue(55.71,64.73))+w.cue(103.73,109.31)*(1-w.cue(151.31,162.719))
const light=(w:World)=>.437+.57*call(w)+.371*flight(w)+.179*w.strength
const carry:Motion=(w,o)=>{
  const k=flight(w)
  o.position.set(.79*k*Math.sin(w.t*.37),k*(8.319+.719*Math.cos(.83*w.t)),1.19*k)
  o.rotation.set(.113*k,.143*k*Math.sin(w.t*.337),.091*k*Math.cos(.617*w.t))
}

function nightstand(w:World,pins:Pin[]){
  w.piece('Wine and wax',pins,(b,l)=>{
    table(b,0,0,0,23.73,4.31,9.731,wood)
    b.box(24.11,.371,10.31,purple,[0,4.171,0])
    for(const s of [-1,1]){
      b.box(1.491,.471,10.373,red,[s*7.31,4.191,0])
      for(let j=0;j<9;j++)b.box(.109,1.391,.091,brass,[s*7.31+(j-4)*.163,3.731,5.167])
      ring(b,brass,s*9.19,4.491,1.13,1.61,1.61,.153)
    }
    const x=-9.273
    loft(b,brass,[[4.39,1.43,1.43,x,1.13],[4.73,.47,.47,x,1.13],[5.19,.183,.183,x,1.13],
      [7.311,.183,.183,x,1.13],[7.731,.971,.971,x,1.13],[8.311,1.131,1.131,x,1.13]],19)
    loft(b,wine,[[7.731,1.091,1.091,x,1.13],[8.571,1.79,1.79,x,1.13],
      [9.39,2.317,2.317,x,1.13],[11.83,2.013,2.013,x,1.13]],23)
    for(const [y,r] of [[9.11,2.139],[10.93,2.137],[11.83,2.079]])ring(b,brass,x,y,1.13,r,r,.137)
    l.cyl(1.931,1.931,.169,red,[x,11.719,1.131],undefined,23,.713)
    for(let j=0;j<9;j++){
      const a=tau*j/9
      stem(l,pink,t=>[x+(2.193+.117*Math.sin(t*3.17))*Math.sin(a),9.371+1.371*t,
        1.13+(2.193+.117*Math.sin(t*3.17))*Math.cos(a)],.061,7,5)
    }
    candles(b,l,8.591,4.517,1.17,3.271,5)
  },{far:187,pigment:pigment(w,'foil'),emission:w.lens(light)})
  halos(w,w.offset(pins,8.79,8.39,1.19),ivory,11.31,8.37,.47,light)
}

function letter(w:World,pins:Pin[]){
  w.piece('Letter from the night',pins,(b,l)=>{
    b.box(12.139,7.171,.413,ivory,[0,0,0])
    for(const s of [-1,1]){
      triangle(b,0xdb976d,[s*6.07,3.591,.231],[s*6.07,-3.591,.231],[0,-.391,.231])
      rod(b,[s*6.071,-3.591,.293],[0,.367,.293],.071,wine)
      rod(b,[s*6.071,3.591,.311],[0,-1.317,.311],.113,wine)
      for(let j=0;j<7;j++)l.box(.271,.173,.171,red,[s*(1.19+j*.671),-3.211,.213])
    }
    triangle(b,0xffd4a3,[-6.071,3.591,.339],[6.071,3.591,.339],[0,-1.317,.339])
    b.torus(1.491,.149,brass,[0,-.71,.419])
  },{far:179,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:carry})
  w.piece('Red wax impression',pins,(b,l)=>{
    b.cyl(1.357,1.379,.317,wine,[0,-.71,.491],up,23)
    hoop(b,red,0,-.71,.657,1.297,1.297,.181)
    for(let j=0;j<11;j++){
      const a=tau*j/11
      b.ball(.339,red,[1.193*Math.cos(a),-.71+1.191*Math.sin(a),.53],[1.07,1.11,.47],9)
    }
    for(const s of [-1,1])stem(l,ivory,t=>[s*.831*Math.sin(t*Math.PI),-.131-1.439*t+.417*Math.sin(t*5.13),.731],.077,17,5)
    l.ball(.173,ivory,[0,-.917,.751],1,7)
  },{far:179,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o,f,i,p)=>{
    carry(w,o,f,i,p)
    o.scale.setScalar(wax(w))
  }})
  w.piece('Signet press',pins,(b,l)=>{
    b.cyl(1.61,1.61,.617,brass,[0,0,.33],up,17)
    b.cyl(.671,1.41,1.31,brass,[0,0,1.131],up,17)
    b.cyl(.717,.731,2.19,wood,[0,0,2.791],up,13)
    b.ball(1.31,wood,[0,0,4.639],[1,1,1.19],13)
    hoop(l,pink,0,0,1.39,1.237,1.237,.071)
  },{far:171,margin:13,pigment:pigment(w,'foil'),motion:(w,o)=>{
    const stroke=w.cue(67.71,72.87)*(1-w.cue(74.31,79.731))
    o.position.set(7.391*(1-stroke),6.317-7.027*stroke,7.37-6.67*stroke)
    o.rotation.x=-.913*(1-stroke)
    o.scale.setScalar(w.cue(65.17,69.713)*(1-w.cue(77.11,81.13)))
  }})
}

function membranes(w:World,pins:Pin[]){
  for(const s of [-1,1])w.piece('Velvet wing '+s,pins,(b,l)=>{
    const wrist:V=[s*3.361,6.301,-.58]
    twig(b,ink,[0,0,0],wrist,.391,.17,9)
    twig(b,brass,wrist,[s*3.22,7.983,-.441],.231,.013,7)
    const rib=(j:number,t:number):V=>{
      const a=1.831-j*.331,x=9.717*Math.sin(a),y=-9.29*Math.cos(a)
      return [wrist[0]+s*x*t,wrist[1]+y*t+.919*Math.sin(t*Math.PI),wrist[2]+1.37*Math.sin(t*Math.PI)]
    }
    for(let j=0;j<7;j++){
      stem(b,ink,t=>rib(j,t),t=>.19-.117*t,11,7)
      if(j===6)break
      const web=(u:number,v:number):V=>{
        const a=rib(j,u),c=rib(j+1,u),bow=u*Math.sin(v*Math.PI)
        return [a[0]+(c[0]-a[0])*v-s*.931*bow,a[1]+(c[1]-a[1])*v+.97*bow,
          a[2]-.491*bow-.139]
      }
      surface(b,j%2?wine:purple,13,7,web)
      stem(l,s<0?pink:red,t=>web(.99,t),.047,9,5,.873)
    }
  },{far:179,pigment:pigment(w,'cloth'),emission:w.lens(light),motion:(w,o,f,i,p)=>{
    carry(w,o,f,i,p)
    o.translateX(s*5.31).translateY(1.39).translateZ(-.13)
    const q=flight(w),k=.53+.17*call(w)+.29*q
    o.scale.set(k,k,1)
    o.rotateY(s*(.191+.617*(1-k)+q*.31*Math.cos(2.11*w.t)))
  }})
}

export const waxVelvet:Place={
  number:74,id:'sukkub',name:'Wax and Velvet',accent:'#ef588c',duration:162.772,
  description:'A signet stamps a letter above the wine, then two velvet wings carry it into the fading night.',
  setting:{
    light:[[0x170f2d,0x852443,0x56283e,0xf7764f,.893,.179],[0x2c1447,0x783f67,0x4d3367,0xd86caa,.911,.261],
      [0x421448,0xd6475c,0x84344f,0xff8559,.813,.131]],ground:['paving',0x302336,0x71374d],horizon:['city',0x201933,0x472744],
    sky:'eclipse',air:'petals',lamps:'gas',haze:3.391,overcast:.239,bearing:1.097,wet:.87,changes:[.221,.371,.731,.871],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(36.73,p.sign*11.17,1,-.191,p.outer?.137:-.137))
    nightstand(w,sites)
    const paper=w.offset(sites,0,8.037,0)
    letter(w,paper)
    membranes(w,paper)
    w.glow(w.offset(sites,0,9.391,6.731),red,19.17,w=>2.171*light(w))
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(29.31,p.sign*13.91,r.range(.791,1.173),-.31)),
      {wall:0x754251,band:ink,trim:brass,pane:pink,bays:7,floors:6,balconies:true})
    orchard(w,belt(w,2,49.13,7.71,1.131,2.711),wood,[wine,red,purple],ivory)
    clusters(w,banks(w,3),[wine,red,pink])
    w.play(w=>{w.brush.sparks.value=.31+.791*call(w)})
  },
}
