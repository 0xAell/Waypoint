import * as T from 'three'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks,scree} from '../flora'
import {leaf,rod,stem,surface,twig} from '../forms'
import {clusters} from '../garden'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const leafGreen=0x346151,ivy=0x172f31,rose=0xfa2047,wine=0x931333,cream=0xffbb97,pink=0xff5171
const encircle=(w:World)=>w.cue(41.87,49.47)*(1-w.cue(76.731,98.61))+w.cue(128.87,137.79)
const shine=(w:World)=>w.cue(49.61,54.03)*(1-.51*w.cue(57.39,61.47))+.51*w.cue(62.739,66.63)-
  w.cue(79.11,109.91)+w.cue(137.37,141.41)*(1-.41*w.cue(146.71,149.69))+.41*w.cue(151.41,154.71)+
  .471*w.cue(185.13,194.39)
const bright=(w:World)=>.121+1.437*shine(w)+.137*w.strength

function carnation(w:World,pins:Pin[],s:number){
  // The outer ruffles turn back on themselves. Overlapping middle rows
  // are narrower with a different scallop count and gathered lip.
  const cloth=pigment(w,'cloth')
  w.piece('Ruffled carnation '+s,pins,(b,l)=>{
    const tone=s<0?rose:pink
    for(let level=0;level<5;level++){
      const count=level*2+5
      for(let i=0;i<count;i++){
        const angle=i*tau/count+level*2.417
        const spot=(u:number,v:number):V=>{
          const r=.61*level+v*(1.379+.17*level)
          const e=Math.sin(u*Math.PI)
          const a=angle+(u-.5)*2.791*tau/count+.139*Math.sin(u*4.71+v*2.71)
          const crease=Math.sin(u*31.41+i)*.17+Math.sin(a*17.411)*.21
          const spread=r*(.53+.457*v+.11*e)+v*v*v*crease
          const d=Math.sin(v*Math.PI*.79)
          const z=2.931*d+.491*v-level*.411+.13*e+.491*e*v+.261*crease*v
          return [spread*Math.cos(a),spread*Math.sin(a),z]
        }
        const colour=level===4?(i%2?tone:wine):i%4? tone:cream
        surface(b,colour,13,7,spot,.861+level*.071)
        surface(l,i%2?cream:tone,16,1,(u,v)=>{
          const p=spot(u,.946+v*.053)
          p[2]+=.039
          return p
        },1.13)
      }
    }
  },{far:149,pigment:cloth,emission:w.lens(bright),margin:17,motion:(w,o,f)=>{
    const k=encircle(w)
    o.position.set(s*(8.371-4.791*k),10.93+.771*shine(w)+.231*Math.cos(f+.719*w.t),s*.317)
    o.rotation.set(-.149,-s*(.147+.471*k),s*(.31-.419*k)+.093*Math.cos(.53*w.t+f))
    o.scale.setScalar(.771+.14*k)
  }})
  w.piece('Arched stem '+s,pins,b=>{
    const path=(t:number):V=>[s*(8.37+.971*Math.sin(t*3.71)),10.713*t-.317,-2.071*t]
    stem(b,leafGreen,path,t=>.413-.191*t,15)
    for(let i=0;i<11;i++){
      const x=.137+.073*i,d=i%2?s:-s
      const p=path(x)
      leaf(b,i%3?leafGreen:ivy,p,[p[0]+d*(2.11+.91*Math.sin(i)),p[1]+1.13,p[2]+.711],.341,.319,d*.429)
    }
  },{far:181,margin:9,motion:(w,o)=>{
    const k=encircle(w)
    o.position.x=s*8.37
    // Pivot about the root, preserving the drag of the flower head.
    const a=s*.419*k
    o.rotation.z=a
    o.position.x-=s*8.37*Math.cos(a)
    o.position.y=-8.37*s*Math.sin(a)
    o.scale.y=1+.129*k
  }})
}

function concrete(w:World,plots:Pin[]){
  w.piece('Split concrete',plots,(b,l)=>{
    for(const s of [-1,1]){
      b.box(7.431,3.71,10.381,0x5b5661,[s*9.131,1.223,-1.41])
      b.box(4.91,10.713,5.331,0x423946,[s*10.691,4.713,-7.17])
      for(const h of [9.713,10.431,12.371,14.11,11.731]){
        const x=s*(8.931+Math.sin(h)*1.117)
        rod(b,[x,7.31,-7.71],[x,h,-7.71],.091,0x874634,6)
      }
      for(let i=0;i<7;i++){
        const x=s*(7.43+i*.671)
        twig(b,ivy,[x,2.371,0],[x+.491*s,4.137+.791*Math.sin(i),0],.183,.079,5)
      }
    }
    b.box(15.861,.87,8.11,0x383640,[0,.041,0])
    l.box(16.033,.139,8.137,rose,[0,.247,0],undefined,1.129)
  },{far:157,pigment:pigment(w,'stone'),emission:w.lens(bright)})
  const centre=w.offset(plots,0,10.617,.79)
  w.piece('Sheltered light',centre,(_,l)=>{
    l.ball(1.839,cream,[0,0,0],1,17,2.471)
    for(const s of [-1,1])stem(l,0xff8027,t=>[s*2.61*Math.sin(t*Math.PI),6.731*t-3.371,.4*Math.cos(t*4.79)],.093,23)
  },{far:159,cast:false,emission:w.lens(bright),motion:(w,o)=>{o.scale.setScalar(.19+shine(w))}})
  halos(w,centre,0xffcf79,27.471,23.631,.41,bright)
  w.glow(centre,0xffb454,17.391,w=>3.41*bright(w))
}

export const carnations:Place={
  number:33,id:'obnimay',name:'Two Carnations',accent:'#ff637a',duration:200.6,
  description:'Two ruffled carnations shelter a spark until the broken concrete and apartment windows glow.',
  setting:{
    light:[[0x19172f,0x624048,0x584250,0xffb079,.83,.161],[0x090d21,0x221b42,0x272546,0x776ae3,.947,.311],
      [0x6f425c,0xf8614f,0xa54f49,0xffbc61,.37,.173]],ground:['paving',0x201e2a,0x5a494d],horizon:['city',0x2a2136,0x534351],
    sky:'sun',lamps:'relay',air:'petals',wet:.713,bearing:-.643,changes:[.037,.179,.661,.953],haze:4.171,
  },
  *build(w){
    const dawn=new T.Color(0xffaa87),saffron=new T.Color(0xffb834)
    w.play(w=>{
      const k=shine(w),a=w.site.light
      a.horizon.lerp(dawn,.61*k)
      a.fog.lerp(dawn,.373*k)
      a.sun.lerp(saffron,.637*k)
      a.intensity*=.59+1.47*k
      w.brush.sparks.value=.21+1.079*k
    })
    const plots=w.row(p=>p.feature()&&p.at(24.713,p.sign*14.231,1,-.117,p.outer?.219:-.219))
    for(const s of [-1,1]){carnation(w,plots,s);yield}
    concrete(w,plots)
    yield
    const ground=banks(w,2)
    scree(w,ground,[0x44333a,0x6c544e,0x665550])
    clusters(w,ground,[rose,wine,pink])
    apartments(w,w.row((p,r)=>p.at(p.feature()?46:26,0,[1.37,r.range(.761,1.39),1.091],-.719)),{
      wall:0x493c41,band:0x261f31,pane:cream,power:bright,floors:7,bays:9,balconies:true})
  }
}
