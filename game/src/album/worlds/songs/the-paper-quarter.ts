import * as T from 'three'
import {halos} from '../air'
import {banks,orchard} from '../flora'
import {bars,hoop,rod,stem,surface,triangle,twig} from '../forms'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {roll} from '../turns'
import {tilt,up,type Pin,type Place,type V,type World} from '../world'

const blue=0x1c3451,gunmetal=0x354c61,copper=0xae573c,gold=0xf39343,honey=0xffca54
const kraft=0xc48b61,paper=0xf3d7bc,rust=0x843835,plum=0x432b45,ruby=0xff6351
const first=[89.5,91.2,93.1,94.9,98.3,99.8,103.9,105.7,107.7,109.5]
const last=[177.9,179.7,181.4,183.3,192.6,194.4,196.3,198.1]
const step=1.13,farewell=1.17,reunion=[117.61,143.71] as const
const showers=[[58.61,63.79,78.39,84.13],[147.13,152.43,167.19,171.13]]
function rain(w:World){
  let amount=0
  for(const [a,b,c,d] of showers)amount+=w.cue(a,b)*(1-w.cue(c,d))
  return amount
}
const fold=(w:World)=>.39+.61*w.cue(25.319,43.519)-.41*w.cue(97.17,107.319)+.41*w.cue(117.61,122.61)-.591*w.cue(199.17,223.31)
const glow=(w:World)=>.47+.731*rain(w)+.17*w.strength

function cutouts(w:World,pins:Pin[]){
  const material=pigment(w,'cloth')
  w.piece('Cut paper houses',pins,(b,l)=>{
    for(let i=0;i<5;i++){
      const x=(i-2)*6.397
      const h=[10.93,8.13,6.19,7.717,11.71][i],peak=h+2.39
      const depth=.717*Math.cos(i*3.31)
      const card=i%2?kraft:paper
      b.box(5.91,h,.419,card,[x,h*.5,depth])
      for(const s of [-1,1]){
        const z=depth+s*.21
        triangle(b,card,[x-2.955,h,z],[x+2.955,h,z],[x,peak,z])
        bars(b,rust,[x-3.117,h-.23,z],[x,peak+.171,z],.317)
        bars(b,rust,[x+3.117,h-.23,z],[x,peak+.171,z],.317)
        for(let j=0;j<4;j++){
          const x0=x+s*1.371,y=1.39+j*2.473
          if(y>h-1)continue
          b.box(1.79,1.91,.071,blue,[x0,y,depth+.237])
          for(const v of [-1,1])for(const u of [-1,1])
            l.box(.639,.671,.071,i%2?honey:ruby,[x0+u*.39,y+v*.419,depth+.291],undefined,j%2?.93:.31)
        }
        for(let j=0;j<37;j++){
          b.box(.19,.071,.381,plum,[x+s*2.93,(j+.5)*h/37,depth],tilt(.217*s))
        }
      }
      b.box(.919,2.537,.471,copper,[x-1.791,h+.73,depth-.19])
      hoop(b,rust,x,h+.417,depth+.231,.67,.67,.081)
      l.cyl(.537,.537,.139,honey,[x,h+.417,depth+.231],[Math.PI/2,0,0],13)
    }
  },{far:187,pigment:material,emission:w.lens(glow),motion:(w,o)=>{
    o.position.y=.717
    o.rotation.x=-1.171*(1-fold(w))
  }})
  w.piece('Folded base',pins,b=>{
    b.box(33.137,1.719,14.93,kraft,[0,-.271,-3.917])
    for(let i=0;i<83;i++){
      const x=(i-41)*.39
      for(const s of [-1,1])b.box(.31,.053,.317,paper,[x+s*.097,.377,3.49],tilt(-.891*s))
    }
    b.box(33.31,.173,15.91,paper,[0,.627,-3.917])
  },{far:191,pigment:material})
  w.piece('Drawn clouds',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*9.931,h=19.39+s*1.317
      for(const u of [-1,1])rod(b,[x+u*3.731,0,-9.73],[x+u*3.731,h,-9.73],.073,blue)
      for(let j=0;j<5;j++){
        const x0=x+(j-2)*2.173,y=h+.917*Math.sin(j*1.731),r=j===2?3.137:2.319
        b.ball(r,gunmetal,[x0,y,-9.39+.119*j],[1.139,.717,.117],17)
        stem(l,paper,t=>[x0+r*1.119*Math.cos(Math.PI*t),y+r*.717*Math.sin(Math.PI*t)+.077*Math.sin(39.17*t),-9.31+.119*j],.073,27)
      }
      for(let j=0;j<11;j++){
        const x0=x+(j-5)*.791
        twig(b,gunmetal,[x0,h-1.319,-9.319],[x0-.519,h-3.119-.73*Math.sin(j),-9.319],.071,.173)
      }
    }
  },{far:179,pigment:material,emission:w.lens(w=>.119+.31*rain(w))})
}

function fireflies(w:World,pins:Pin[]){
  const shell=pigment(w,'foil'),glass=w.lens(w=>.57+.419*rain(w))
  glass.transparent=true
  glass.opacity=.419
  glass.depthWrite=false
  glass.forceSinglePass=true
  const flight=[new T.Object3D(),new T.Object3D()]
  // Each farewell carries the second light one station farther away.
  // The lights meet again just before the second shower.
  w.play(w=>{
    let d=0
    for(const t of first)d+=w.cue(t,t+step)/first.length
    d*=1-w.cue(...reunion)
    for(const t of last)d+=w.cue(t,t+farewell)/last.length
    const wind=rain(w)
    for(let i=0;i<2;i++){
      const s=i?1:-1,p=flight[i],f=w.t*.713+s*.317
      const leave=i?d:0
      p.position.set(s*(5.391+1.171*Math.cos(f)-1.13*wind)+9.73*leave,
        13.719+.713*Math.sin(f*1.931)+.731*wind+9.917*leave,6.73+.631*Math.sin(f)-4.319*leave)
      p.rotation.set(.119*Math.cos(f),-s*(.97+.117*Math.sin(f))+(i?Math.PI*.73*leave:0),s*.137*Math.sin(f*1.73),'YXZ')
      p.scale.setScalar((i?.931:1)*(1-.37*leave))
    }
  })
  for(let i=0;i<2;i++){
    const p=flight[i],tone=i?ruby:honey
    const light=(w:World)=>(i?1-.931*w.cue(195.13,211.717):1)*(.817+.59*rain(w)+.171*Math.cos(2.119*w.t))
    const lamp=w.lens(light)
    const motion=(_w:World,o:T.Object3D)=>{
      o.position.copy(p.position)
      o.rotation.copy(p.rotation)
      o.scale.copy(p.scale)
    }
    w.piece('Two fireflies '+i,pins,(b,l)=>{
      b.ball(1.317,blue,[0,.131,0],[1,.91,1.391],17)
      b.ball(1.137,gunmetal,[0,.139,1.719],[1,.937,.931],17)
      l.ball(1.891,tone,[0,-.173,-2.217],[1,.917,1.391],23,1.717)
      for(let j=0;j<4;j++){
        const z=-1.319-j*.831,k=Math.sqrt(1-((z+2.217)/2.631)**2)
        hoop(b,copper,0,-.173,z,1.917*k,1.771*k,.091)
      }
      for(const s of [-1,1]){
        b.ball(.437,blue,[s*.731,.271,2.371],1,11)
        l.ball(.119,paper,[s*.79,.391,2.731],1,7)
        stem(b,copper,t=>[s*(.517+.931*t),.817+1.271*t,2.137+1.391*t-.471*Math.sin(Math.PI*t)],.091,11,5)
        l.ball(.139,tone,[s*1.448,2.088,3.528],1,7)
        for(let j=0;j<3;j++){
          const joint:V=[s*1.619,-1.171,(j-1)*1.717]
          twig(b,copper,[s*.73,-.317,j-.931],joint,.131,.093)
          twig(b,blue,joint,[s*1.917,-2.139,(j-1)*2.39],.113,.031)
        }
      }
    },{far:171,pigment:shell,emission:lamp,motion})
    halos(w,pins,tone,16.91,16.91,.817,light,171,undefined,(w,o)=>{
      motion(w,o)
      o.translateZ(-2.219*o.scale.x)
    })
    for(const s of [-1,1])w.piece('Wing case '+i+' '+s,pins,(b,l)=>{
      const web=(u:number,v:number):V=>{
        const size=Math.sin(Math.PI*u)**.719
        const width=(v-.5)*3.719*size*(.53+u)
        return [s*5.713*u,.69*size*Math.sin(Math.PI*v),-2.717*u+width]
      }
      surface(b,i?paper:0xc3e9eb,21,9,web)
      for(const t of [0,.31,.71,1])stem(l,paper,q=>web(q,t),.043,21,4,.67)
      stem(l,gold,q=>web(.731+.037*Math.sin(5.13*q),q),.037,11)
    },{far:171,pigment:glass,emission:lamp,cast:false,motion:(w,o)=>{
      motion(w,o)
      o.translateY(.817*o.scale.x)
      o.rotateZ(s*(.59+.519*Math.cos(11.13*w.t+i)))
    }})
  }
}

/** Two little pinwheels planted in a paper boat. The showers end
 * before each farewell, and the return starts after the first departure,
 * so the time integrals can add and subtract without a simulation. */
function pinwheels(w:World){
  const pins=interludes(w,p=>[12.13+.81*Math.cos(p.phase),p.sign*(-1.39+1.817*Math.sin(p.phase)),.091*Math.sin(p.phase)])
  const card=pigment(w,'cloth')
  card.emissive.setHex(0x4d322b)
  let rubyTurn=0,honeyTurn=0
  w.play(w=>{
    const t=w.reduced?0:w.seconds
    let away=0,gust=0
    for(const [a,b,c,d] of showers)gust+=roll(t,a,b)-roll(t,c,d)
    for(const a of first)away+=roll(t,a,a+step)/first.length
    away-=roll(t,...reunion)
    for(const a of last)away+=roll(t,a,a+farewell)/last.length
    rubyTurn=.929*(t-away)+1.173*gust
    honeyTurn=1.117*t+1.31*gust
  })
  const stalks=[[-1.287,2.473],[1.287,3.111]]
  w.piece('Paper boat',pins,b=>{
    b.box(2.737,.151,.417,blue,[0,.017,0])
    for(const side of [-1,1]){
      const z=.641*side
      triangle(b,side>0?paper:kraft,[-1.771,.453,.317*side],[0,1.321,0],[1.771,.453,.317*side])
      for(const end of [-1,1]){
        const peak:V=[end*2.719,1.137,0],heel:V=[end*1.371,.073,.179*side]
        const shoulder:V=[end*1.761,.819,z],base:V=[0,.091,.179*side],top:V=[0,.717,z]
        triangle(b,end>0?paper:kraft,peak,shoulder,heel,1.51)
        triangle(b,end>0?kraft:paper,shoulder,base,heel,1.87)
        triangle(b,paper,top,base,shoulder,2.17)
        triangle(b,kraft,top,shoulder,peak)
        twig(b,paper,peak,top,.029,.037,4,4.17)
        const stitch=(x:number,y:number):V=>{
          const h=(y-.091-.102*x/1.761)/.626
          return [end*x,y,side*(.189+.462*h)]
        }
        for(let j=0;j<5;j++){
          const x=.153+j*.243
          twig(b,rust,stitch(x,.569),stitch(x+.091,.654),.031,.033,4)
        }
      }
    }
    for(const [x,y] of stalks){
      rod(b,[x*.61,.19,0],[x,y,0],.059,copper,7)
      b.cyl(.073,.073,.901,paper,[x,y,.343],up,7)
      b.cyl(.151,.151,.119,gunmetal,[x,y,.737],up,11)
      b.cyl(.093,.093,.047,honey,[x,y,.813],up,9)
    }
  },{pigment:card,cast:false})
  // A corner of each quadrant curls through a half turn, meeting the
  // brass pin above the original sheet. The two sheets fold oppositely.
  for(const [i,[x,y]] of stalks.entries()){
    const colour=i?ruby:honey,size=i?1.119:1.041,s=i?-1:1
    w.piece(i?'Ruby pinwheel':'Honey pinwheel',pins,(b,l)=>{
      for(let j=0;j<4;j++){
        const a=j*Math.PI*.5,c=Math.cos(a),sn=Math.sin(a)
        const blade=(u:number,v:number):V=>{
          const curl=Math.PI*v*(1-u),r=size*u,d=size*s*.403*Math.sin(curl)
          return [r*c-d*sn,r*sn+d*c,.199*(1-Math.cos(curl))]
        }
        surface(b,j%2?kraft:paper,6,4,(u,v)=>blade(u,.47*v),1.21)
        surface(l,colour,6,4,(u,v)=>blade(u,.47+.461*v),j%2?.91:.691)
        surface(l,paper,6,1,(u,v)=>blade(u,.931+.069*v))
        stem(l,colour,t=>blade(t,0),.023,3,4,.83)
      }
    },{cast:false,pigment:card,emission:w.lens(w=>(.71+.193*rain(w))*(i?1-.771*w.cue(195.13,211.717):1)),
      motion:(_w,o,f)=>{
        o.position.set(x,y,.291)
        o.rotation.z=f+(i?-rubyTurn:honeyTurn)
      }})
  }
}

export const paperQuarter:Place={
  number:99,id:'uydesh',name:'The Paper Quarter',accent:'#ff9b43',duration:235.013,
  description:'Two fireflies shelter over a folding cardboard neighbourhood before one light climbs away in the warm rain.',
  setting:{
    light:[[0x142036,0x284759,0x1b3343,0x7ab1ce,.937,.179],[0x112039,0x9e5340,0x523448,0xffab63,.917,.159],
      [0x0f1531,0x453e5e,0x2d2b48,0xaf85b7,.977,.117]],ground:['yard',0x13233b,0x35263b],horizon:['city',0x17182e,0x383447],
    sky:'storm',air:'rain',lamps:'gas',wet:.913,haze:5.537,bearing:1.131,overcast:.773,changes:[.173,.257,.681,.939],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(36.91,p.sign*10.131,1,-.17,p.outer?.117:-.117))
    fireflies(w,sites)
    yield
    cutouts(w,sites)
    w.glow(w.offset(sites,0,12.719,6.917),honey,27.71,w=>1.317*glow(w))
    orchard(w,w.row((p,r)=>!p.feature()&&p.at(27.13,p.sign*7.17,r.range(1.137,1.93),-.13)),
      plum,[blue,gunmetal,0x2c4549],gold)
    w.piece('Paper scraps',banks(w,2),b=>{
      for(let j=0;j<11;j++)b.box(.471,.039,.531,j%2?kraft:plum,[1.719*Math.cos(j*3.19),.091,.63*Math.sin(4.713*j)],[.031,.39*j,.139])
    },{far:93})
    pinwheels(w)
    mist(w,0xed8649,.291,w=>.17+.73*rain(w))
    w.play(w=>{w.brush.sparks.value=.391+1.317*rain(w)})
  },
}
