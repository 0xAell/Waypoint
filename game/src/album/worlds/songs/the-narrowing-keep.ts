import type {Builder} from '../../../core/builder'
import {halos} from '../air'
import {banks,belt,conifers,scree} from '../flora'
import {bars,hoop,loft,ring,rod,stem,surface,twig} from '../forms'
import {fireGlass} from '../glaze'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,turn,up,type Pin,type Place,type V,type World} from '../world'

const ebony=0x191424,basalt=0x363047,grape=0x55364d,velvet=0x89143c,wine=0x590e31
const silk=0xec784a,pearl=0xfae6d2,cold=0x72eaff,amber=0xff9b41,brass=0xb7874f
const freeze=(w:World)=>w.cue(74.371,76.971)
const close=(w:World)=>w.cue(24.931,28.11)-w.cue(35.73,42.131)+w.cue(87.731,92.791)
  -.691*w.cue(98.17,101.971)+.691*w.cue(113.31,122.17)
const wick=(w:World,j=4)=>{
  const d=j*.213
  return 1-w.cue(38.917+d,39.613+d)+w.cue(45.713+d,47.091+d)
    -w.cue(103.391+d,104.31+d)+w.cue(112.013+d,112.731+d)-w.cue(121.119+d,122.113+d)
}
const heat=(w:World)=>.21+wick(w)*(.931+.173*w.strength)*(1-.591*freeze(w))
const show=(w:World)=>w.cue(41.71,49.317)*(1-w.cue(78.131,81.91))

function spire(b:Builder,l:Builder,x:number,z:number,h:number,r:number){
  const n=12
  b.cyl(r,r+.317,h+1,basalt,[x,.5*h-.5,z],undefined,n)
  for(let i=0;i<n;i++){
    const a=i*tau/n,c=Math.cos(a),s=Math.sin(a)
    const at=(d:number,y:number):V=>[x+d*s,y,z+d*c]
    const buttress=(r+.173)*.951
    b.box(r*.19,h-.731,.591,ebony,at(buttress,.493*h),turn(a))
    b.box(r*.271,.917,.937,grape,at(buttress,h-.391),turn(a))
    for(const y of [.391*h,.813*h]){
      const k=a+Math.PI/n,u=Math.sin(k),v=Math.cos(k)
      const d=(r+.319)*.951
      b.box(.791,2.73,.317,ebony,[x+d*u,y,z+d*v],turn(k))
      l.box(.317,2.113,.31,amber,[x+(d+.093)*u,y,z+(d+.093)*v],turn(k))
    }
    twig(b,grape,at(r+.53,h),at(0,h+2.137*r),.179,.031)
  }
  for(const y of [.19*h,.617*h,.97*h,h]){
    b.cyl(r+.671,r+.471,.791,grape,[x,y,z],undefined,n)
    b.cyl(r+.671,r+.693,.217,ebony,[x,y+.491,z],undefined,n)
  }
  b.cyl(.131,r+.617,2.137*r,wine,[x,h+1.0685*r,z],undefined,n)
  twig(b,brass,[x,h+1.917*r,z],[x,h+2.731*r,z],.19,.037)
  l.ball(.319,silk,[x,h+2.591*r,z],1,9)
}

function hall(w:World,pins:Pin[]){
  const stone=pigment(w,'stone')
  w.piece('The black ballroom',pins,(b,l)=>{
    for(let j=0;j<9;j++){
      b.box(23.717-j*.937,.437,8.731-j*.619,basalt,[0,.289*j,7.317-.31*j])
      b.box(5.913,.091,.731,wine,[0,.289*j+.227,11.419-.619*j])
      for(const s of [-1,1])b.box(.179,.101,.739,brass,[s*2.81,.289*j+.23,11.419-.619*j])
    }
    b.box(31.713,3.317,14.13,basalt,[0,.891,-1.419])
    b.box(31.413,19.731,2.917,ebony,[0,10.917,-9.319])
    for(let i=0;i<16;i++)for(let j=0;j<7;j++)
      b.box(1.511,.177,1.51,(i+j)%2?pearl:ebony,[(i-7.5)*1.517,2.53,3.971-j*1.517])
    for(const s of [-1,1]){
      spire(b,l,s*10.391,-9.391,22.971,3.719)
      bars(b,grape,[s*14.71,20.713,-8.419],[0,28.317,-8.419],1.93)
      for(let j=0;j<6;j++){
        const x=s*(6.137+j*1.49)
        b.box(1.037,17.73,2.337,j%2?basalt:grape,[x,11.53,-7.617])
        b.cyl(.139,.691,4.719,wine,[x,22.51,-7.617],undefined,7)
      }
    }
    // A pierced wheel of 13 lancets above the chequered floor.
    b.cyl(7.19,7.17,.617,grape,[0,13.071,-7.371],up,37)
    l.cyl(6.391,6.39,.517,velvet,[0,13.071,-7.113],up,37)
    for(const r of [1.913,6.131,6.713])hoop(b,brass,0,13.071,-6.613,r,r,.191)
    for(let j=0;j<13;j++){
      const a=j*tau/13,c=Math.cos(a),s=Math.sin(a)
      for(const d of [-1,1])stem(l,silk,t=>{
        const r=1.917+t*4.317,f=.873*Math.sin(t*Math.PI)*d
        return [r*s+c*f,13.071+r*c-s*f,-6.731]
      },.091,13)
      rod(b,[0,13.071,-6.657],[6.131*s,13.071+6.131*c,-6.657],.113,ebony)
      l.ball(.217,pearl,[4.019*s,13.071+4.019*c,-6.517],1,7)
    }
    b.box(16.13,.917,9.131,ebony,[0,21.413,-4.417])
    for(let j=0;j<19;j++)b.box(.713,1.39,1.11,basalt,[(j-9)*.871,22.31,-.019])
    rod(b,[0,22.31,0],[0,14.13,0],.137,brass)
  },{far:183,pigment:stone,emission:w.lens(heat)})
  w.piece('Sliding ramparts',pins.flatMap(p=>[p,p]),(b,l)=>{
    spire(b,l,0,.817,17.319,5.319)
    for(const d of [-1,1]){
      const x=d*3.891
      spire(b,l,x,4.13,12.317,1.919)
      b.box(1.617,11.13,3.319,basalt,[x,5.137,3.13])
    }
  },{far:183,pigment:stone,emission:w.lens(heat),motion:(w,o,_f,i)=>{
    o.position.set((i%2?1:-1)*(15.919-8.831*close(w)),0,2.919)
  }})
}

function pearls(w:World,pins:Pin[]){
  w.piece('Velvet swags',pins,(b,l)=>{
    for(const s of [-1,1]){
      const cloth=(u:number,t:number):V=>{
        const f=Math.sin(Math.PI*t),fold=Math.cos(17*Math.PI*u)
        return [s*(.131+8.171*u+f*6.731*(1-.83*u)),20.917-17.971*t+.731*Math.sin(Math.PI*u),fold*.47+.13*t]
      }
      surface(b,velvet,69,29,cloth,1.571)
      const string=(q:number):V=>{
        const p=cloth(q,.641+.039*Math.sin(Math.PI*q))
        p[2]=.719
        return p
      }
      stem(l,silk,string,.093,23)
      for(let j=0;j<13;j++)l.ball(.131,pearl,string(j/12),1,7)
      stem(l,brass,t=>cloth(0,t),.113,29)
      stem(l,brass,t=>cloth(t,.991),.091,69)
    }
  },{far:183,pigment:pigment(w,'cloth'),emission:w.lens(w=>.219+show(w)),motion:(w,o)=>{
    o.position.set(0,.371*show(w),.231+show(w)*.13*Math.sin(w.t*.731))
  }})
  const n=9
  const positions=pins.flatMap(p=>Array(n).fill(p))
  w.piece('Candle crown',pins,(b,l)=>{
    const y=11.719
    loft(b,brass,[[y-.831,.113],[y,.731],[y+1.391,.317],[y+2.919,.193]],13)
    for(let j=0;j<n;j++){
      const a=tau*j/n,s=Math.sin(a),c=Math.cos(a),x=3.917*s,z=3.917*c
      stem(b,brass,t=>[x*t,y-1.317*Math.sin(t*Math.PI),z*t],.143,17)
      stem(l,pearl,t=>[x*t,16.731-5.013*Math.sqrt(t),z*t],.047,17)
      b.cyl(.617,.271,.731,brass,[x,y,z],undefined,9)
      b.cyl(.313,.391,1.731,pearl,[x,y+1.113,z],undefined,11)
      rod(b,[x,y+1.731,z],[x,y+2.317,z],.071,ebony)
    }
    ring(b,brass,0,y,0,3.917,3.917,.139)
  },{far:183,pigment:pigment(w,'foil'),emission:w.lens(heat),motion:(w,o)=>{o.rotation.y=w.t*.17}})
  w.piece('Vanishing light',positions,(_,l)=>{
    surface(l,pearl,13,9,(u,v)=>{
      const r=Math.sin(Math.PI*v)**.51*(.791-.617*v)
      return [r*Math.sin(u*tau)+.291*Math.sin(v*3.13),v*2.371,r*Math.cos(u*tau)]
    })
  },{far:183,cast:false,emission:fireGlass(w,0xff4109,0xffd647,w=>2.113+.517*w.strength),motion:(w,o,_f,i)=>{
    const j=i%n,a=tau*j/n+w.t*.17
    o.position.set(3.917*Math.sin(a),13.791,3.917*Math.cos(a))
    o.scale.setScalar(wick(w,j))
    o.rotation.z=.113*Math.sin(4.71*w.t+j)
  }})
  halos(w,w.offset(pins,0,14.17,4.713),amber,17.317,13.31,.671,w=>wick(w))
  w.glow(w.offset(pins,0,12.13,1.917),amber,17.13,w=>2.731*wick(w))
  w.glow(w.offset(pins,0,3.731,9.17),cold,27.319,w=>2.717*freeze(w))
}

export const narrowingKeep:Place={
  number:108,id:'temnoe-korolevstvo',name:'The Narrowing Keep',accent:'#f06961',duration:133.538,
  description:'Two black towers close on a velvet ballroom while the nine candles above its floor go out one by one.',
  setting:{
    light:[[0x190f24,0xaf425b,0x5b203a,0xff4a55,.831,.131],[0x2c1123,0x9f432b,0x5c2444,0xff984c,.931,.193],
      [0x0f173d,0x526dbd,0x2d386a,0x71beff,.963,.117]],ground:['basalt',0x29172c,0x513653],horizon:['spires',0x160c29,0x371f40],
    sky:'eclipse',disc:.113,air:'snow',lamps:'gas',wet:.731,haze:4.137,bearing:1.371,overcast:.431,changes:[.279,.417,.549,.591],
  },
  *build(w){
    const sites=w.grade(w.row(p=>p.feature()&&p.at(49.713,p.sign*10.513,1,-.217,p.outer?.113:-.113)))
    w.assembly(sites,183)
    hall(w,sites)
    yield
    pearls(w,sites)
    scree(w,banks(w,2),[ebony,basalt,grape],true)
    conifers(w,belt(w,3,34.71,11.13,.77,1.571).filter(p=>sites.every(s=>
      Math.abs(s.matrix.elements[14]-p.matrix.elements[14])>29.917)),[ebony,basalt,grape],0x9997bd,13.717,3.173)
    mist(w,0xdf769d,.331,w=>.317+.771*freeze(w))
    w.play(w=>{w.brush.sparks.value=.137+freeze(w)*2.391})
  },
}
