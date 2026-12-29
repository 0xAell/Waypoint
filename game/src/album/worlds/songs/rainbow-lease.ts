import {halos} from '../air'
import {bars,ring,rod,stem,wire} from '../forms'
import {cup,shade} from '../hearth'
import {towers} from '../metro'
import {pigment} from '../pigment'
import {table} from '../rooms'
import {tau,tilt,turn,type Pin,type Place,type World} from '../world'

const magenta=0xfe2888,marine=0x132144,cyan=0x3bfceb,lilac=0x8b72fe,milk=0xffded3
const rainbow=[magenta,0xff6842,0xffdb59,0x67fb8c,cyan,lilac]
const away=(w:World)=>w.arc(.033,.169,.471,.596)+w.arc(.659,.737,.931,.999)
const party=(w:World)=>w.arc(.231,.276,.473,.579)+w.arc(.71,.759,.897,.971)
const neon=(w:World)=>.69+.41*party(w)+.289*w.strength

function room(w:World,rooms:Pin[]){
  w.piece('Loft above the dance floor',rooms,(b,l)=>{
    b.box(20.17,3.17,10.171,marine,[0,1.319,0])
    b.box(20.711,.459,10.714,0x313958,[0,2.939,0])
    b.box(19.341,8.76,1.19,marine,[0,7.44,-4.319])
    for(const s of [-1,1]){
      b.box(.781,9.11,9.09,0x27314d,[s*9.47,7.49,0])
      l.box(.841,9.11,.33,magenta,[s*9.47,7.531,4.27],undefined,1.39)
      b.box(.81,11.11,1.14,marine,[s*8.31,8.81,-.637])
      b.box(3.73,.493,4.41,marine,[s*8.31,13.471,-.74])
      for(let k=0;k<4;k++){
        const y=4.61+1.717*k
        b.box(3.71,1.57,3.47,marine,[s*6.61,y,-1.91])
        l.box(3.57,1.39,.13,s>0?cyan:magenta,[s*6.61,y,-.113],undefined,.51)
      }
    }
    table(b,0,3.17,.211,9.171,2.113,3.47,0x7e5274)
    shade(b,l,-3.31,5.291,-.27,1.19,0xff7891)
    cup(b,-1.79,5.31,.731,1.04)
    b.box(1.871,.141,1.121,0x232337,[1.47,5.36,.743])
    l.box(1.61,.153,.971,cyan,[1.47,5.391,.743],undefined,1.43)
    b.box(7.31,4.47,2.19,0x8c5971,[0,8.34,-2.659])
    l.box(7.03,4.19,.177,lilac,[0,8.31,-1.561],undefined,.57)
    for(const y of [6.33,8.371,10.43])b.box(7.49,.119,2.41,marine,[0,y,-1.891])
    for(let k=0;k<15;k++){
      const x=-9.271+1.327*k
      const h=.539+1.391*Math.abs(Math.sin(.371*k))
      l.box(.731,h,.171,rainbow[k%6],[x,h*.5+.21,5.161],undefined,1.41)
    }
  },{far:198,pigment:pigment(w,'foil'),emission:w.lens(neon)})
  for(const s of [-1,1]){
    const hinges=w.offset(rooms,s*3.691,8.38,-.571)
    w.piece('Cupboard wings',hinges,(b,l)=>{
      b.box(3.591,4.361,.217,0xad5574,[-s*1.79,0,0])
      b.box(3.29,4.019,.131,marine,[-s*1.79,0,.119])
      l.box(2.89,.093,.213,cyan,[-s*1.79,1.873,.187],undefined,1.71)
      b.box(.16,1.131,.341,0xffab96,[-s*3.131,0,.19])
    },{far:153,motion:(w,o)=>{o.rotation.y=s*away(w)*1.813}})
  }
  w.glow(w.offset(rooms,0,7.471,.39),magenta,9.41,w=>1.817*neon(w))
  halos(w,w.offset(rooms,0,8.31,0),magenta,20.91,14.81,.431,party)
}

function dishes(w:World,rooms:Pin[]){
  for(let k=0;k<6;k++){
    w.piece('Porcelain in orbit',rooms,(b,l)=>{
      b.cyl(.961,.631,.216,milk,[0,0,0],undefined,21)
      ring(l,rainbow[k],0,.091,0,.941,.941,.071,1.73)
      ring(b,marine,0,.11,0,.731,.731,.031)
      b.cyl(.391,.391,.171,lilac,[0,-.141,0],undefined,16)
    },{emission:w.lens(neon),far:151,motion:(w,o)=>{
      const v=away(w),a=k*tau/6+w.t*.391
      const shelf=6.77+2.11*Math.floor(k/3)
      o.position.set((k%3-1)*2.11*(1-v)+6.13*Math.sin(a)*v,
        shelf*(1-v)+v*(13.3+1.83*Math.cos(2*a)),v*4.47*Math.cos(a)-1.421*(1-v))
      o.rotation.set(v*1.041,v*a,v*Math.sin(a)*.39)
      o.scale.setScalar(1+.53*v)
    }})
  }
  w.piece('Refraction over the roof',rooms,(_,l)=>{
    for(let j=0;j<6;j++){
      const r=9.431-j*.33
      stem(l,rainbow[j],t=>[r*Math.cos(t*Math.PI),9.171+r*Math.sin(t*Math.PI),-3.57],.101,31,5,1.317)
    }
  },{far:201,emission:w.lens(w=>.097+away(w)*neon(w))})
}

export const rainbowLease:Place={
  number:15,id:'i-really-want-to-stay-at-your-house-hardstyle',name:'Rainbow Lease',accent:'#fa4ca5',duration:227.718,
  description:'A cupboard opens over a magenta club and the last six plates dance in orbit around the roof.',
  setting:{
    light:[[0x1c1036,0xee435a,0x77305a,0xfe5b81,.83,.143],[0x0a0826,0x194373,0x1c2851,0x48ccee,.993,.231],
      [0x250c37,0xc4236a,0x5e1951,0xfa618c,.961,.176]],
    sky:'planet',air:'motes',ground:['yard',0x181733,0x35234b],horizon:['city',0x100f2b,0x373762],
    lamps:'relay',wet:.971,overcast:.24,bearing:-.557,haze:3.87,
  },
  *build(w){
    const rooms=w.row(p=>p.feature()&&p.at(24.71,13.851*p.sign,1,-.39,p.outer?.131:-.131))
    w.assembly(rooms,171)
    room(w,rooms)
    dishes(w,rooms)
    yield
    const blocks=w.row((p,r)=>p.at(p.outer?r.range(48,61):r.range(46,53),0,[r.range(1,1.77),r.range(.39,1.47),1],-.79))
    towers(w,blocks,{shell:0x242341,line:magenta,edge:marine,light:0xffac7e,sky:cyan,power:neon})
    yield
    const bridges=w.row(p=>p.at(12.137,-p.sign*13.39,1,-.19))
    w.piece('Service pipes and courtyards',bridges,(b,l)=>{
      for(const s of [-1,1]){
        b.cyl(.19,.239,7.19,marine,[s*10.171,3.371,0],undefined,8)
        b.box(1.371,1.617,.591,0x382646,[s*10.171,4.371,0],turn(.13*s))
        l.box(.86,.87,.327,cyan,[s*10.171,4.471,.241],tilt(-.61*s),1.31)
        rod(b,[s*10.171,5.16,0],[s*8.761,6.971,0],.097,marine)
      }
      bars(b,marine,[-10.711,6.93,0],[10.711,6.93,0],.26)
      wire(b,[-10.17,6.91,0],[10.17,6.91,0],.131,magenta,1.53)
      wire(l,[-10.17,6.91,.07],[10.17,6.91,.07],.114,cyan,2.891)
    },{far:129,emission:w.lens(neon)})
    w.play(w=>{w.brush.sparks.value=.47+.73*party(w)})
  },
}
