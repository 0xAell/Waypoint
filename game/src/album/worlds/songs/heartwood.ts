import {Rng} from '../../../core/math'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {leaf,loft,ring,rod,stem,Strokes,surface,twig} from '../forms'
import {clusters} from '../garden'
import {bench} from '../keepsakes'
import {pigment} from '../pigment'
import {tau,type Motion,type Pin,type Place,type V,type World} from '../world'

const patina=0x428c75,gold=0xe7ac3d,bronze=0x905537,dark=0x493036,cream=0xffeaaf,heart=0xff584f,blue=0x49ccf1
const grow=(w:World)=>.137+.213*w.cue(18.57,29.319)+.197*w.cue(42.97,52.97)+.19*w.cue(62.11,74.391)+.263*w.cue(159.19,174.711)
const fall=(w:World)=>w.cue(118.93,128.39)*(1-w.cue(131.63,138.71))
const flower=(w:World)=>w.cue(131.49,139.319)
const warmth=(w:World)=>.237+.747*grow(w)+.53*flower(w)
const growWith=(s:number):Motion=>(w,o)=>{
  o.scale.setScalar(grow(w))
  o.rotation.z=.031*Math.sin(w.t*.791+s*.43)
}

function hands(w:World,plots:Pin[]){
  w.piece('The patinated palms',plots,(b,l)=>{
    loft(b,dark,[[-1.373,5.931],[.719,5.39],[.971,4.83],[1.219,4.71]],19)
    ring(b,gold,0,.713,0,5.47,5.47,.14)
    loft(b,patina,[[.91,1.891],[1.34,1.743],[2.439,.731],[2.791,1.139],[3.213,2.139]],13)
    for(const h of [1.11,3.143])ring(b,gold,0,h,0,1.947,1.947,.117)
    for(const s of [-1,1]){
      // Oval sections through wrist, thenar and knuckles. Each fingertip
      // is turned toward the round bed cradled between the two hands.
      const path=[[1.071,.573,1.31,1.39],[1.73,1.713,1.11,1.341],[2.611,2.731,1.311,1.919],
        [3.517,3.531,1.317,2.313],[4.919,3.811,.819,2.371],[5.791,4.173,.571,1.929]]
      surface(b,bronze,17,path.length-1,(u,v)=>{
        const [x,h,d,z]=path[Math.round(v*(path.length-1))]
        return [s*(x+.337*Math.sin(u*tau)),h+d*Math.sin(u*tau),z*Math.cos(u*tau)]
      })
      for(let j=0;j<4;j++){
        const z=(j-1.5)*1.093,length=[1.86,2.31,2.691,2.31][j]
        const x=s*5.217
        const a:V=[x,4.093,z],p:V=[x+s*length*.74,4.361+.111*j,z*1.13],
          d:V=[x+s*length,4.19+.619*length,z*1.19],c:V=[x+s*length*.931,4.21+1.079*length,z*1.14]
        twig(b,bronze,a,p,.61,.491,8)
        b.ball(.497,bronze,p,1,8)
        twig(b,bronze,p,d,.497,.423,8)
        b.ball(.421,bronze,d,1,8)
        twig(b,bronze,d,c,.431,.373,8)
        b.ball(.371,bronze,c,1,9)
        l.ball(.271,s<0?heart:blue,[c[0]+s*.229,c[1]-.117,c[2]],[.47,1.279,1],7,1.733)
      }
      b.ball(.91,bronze,[s*3.41,3.93,1.79],[1.23,1.17,1],11)
      twig(b,bronze,[s*3.417,3.981,1.91],[s*4.113,5.971,2.719],.673,.53,10)
      twig(b,bronze,[s*4.113,5.971,2.719],[s*3.971,7.239,2.41],.571,.457,10)
      b.ball(.461,bronze,[s*3.971,7.239,2.411],1,9)
      l.ball(.349,gold,[s*3.997,7.031,2.821],[.931,1.431,.461],8,1.743)
      stem(b,patina,t=>[s*(1.43+t*3.41),1.31+2.471*t,1.37+t*1.147],.073,9)
    }
    loft(b,patina,[[3.113,1.971],[4.41,3.419],[5.17,3.791],[5.31,3.417]],21)
    ring(b,gold,0,5.181,0,3.717,3.717,.153)
    b.cyl(3.531,3.417,.113,dark,[0,5.311,0],undefined,21)
  },{far:179,pigment:pigment(w,'foil'),emission:w.lens(w=>.121+1.71*grow(w))})
}

function tree(w:World,site:Pin[],s:number){
  const r=new Rng(2797+s)
  const growTree=growWith(s)
  const ends:V[]=[]
  const centre=(t:number):V=>[s*1.337*Math.sin(t*7.17),t*18.371,s*1.17*Math.cos(t*7.17)]
  const accent=s<0?heart:blue
  w.piece('Braided trunk '+s,site,(b,l)=>{
    stem(b,s<0?dark:bronze,centre,t=>1.091-.931*t,31,9)
    stem(l,accent,t=>{
      const q=centre(t)
      q[0]+=.139*Math.sin(t*13)
      q[2]+=.971-.813*t
      return q
    },.057,21,4,1.117)
    for(let i=0;i<11;i++){
      const t=.26+i*.061
      const a=i*2.399+s,r=8.317*Math.sin(t*3.341)+1.91
      const base=centre(t),fork:V=[base[0]+.419*r*Math.sin(a),base[1]+2.711,base[2]+.419*r*Math.cos(a)]
      twig(b,dark,base,fork,.419-.211*t,.191,7)
      for(const u of [-.37,.19,.53]){
        const p:V=[base[0]+r*Math.sin(a+u),base[1]+4.311+2.73*u,base[2]+r*Math.cos(a+u)]
        twig(b,bronze,fork,p,.217,.039,6)
        ends.push(p)
        for(let j=0;j<3;j++){
          const q:V=[p[0]+1.43*Math.sin(j*2.391+a),p[1]+1.171,p[2]+1.437*Math.cos(j*2.391+a)]
          leaf(b,j%2?patina:0x85a74d,p,q,.691,.31,.369,4)
        }
      }
    }
  },{far:189,pigment:pigment(w,'wood'),emission:w.lens(warmth),margin:27,motion:growTree})
  const stars=ends.map(p=>[p[0],p[1],p[2],r.range(.41,1.113),r.range(0,tau)])
  const tips=site.flatMap(p=>ends.map(()=>p))
  w.piece('Falling fruit '+s,tips,(_b,l)=>{
    const rays=new Strokes()
    for(let j=0;j<10;j++){
      const a=tau*j/10
      rays.line([0,0,0],[(j%2?.931:.541)*Math.sin(a),(j%2?.931:.541)*Math.cos(a),0],.159,.031)
    }
    rays.merge(l,accent,1.739)
    l.ball(.261,cream,[0,0,0],1,7,2.919)
  },{far:161,margin:28,cast:false,emission:w.lens(w=>.73+warmth(w)),motion:(w,o,f,i,p)=>{
    const j=stars[i%stars.length],size=grow(w),drop=fall(w)
    growTree(w,o,f,i,p)
    o.position.set(j[0]*size,j[1]*size,j[2]*size).applyQuaternion(o.quaternion)
    o.position.y-=drop*(j[1]*size-.19)
    o.rotation.z=j[4]+.391*Math.sin(w.t*.651+f)
    o.scale.setScalar(j[3]*size*(.591+.531*flower(w)))
  }})
}

export const heartwood:Place={
  number:34,id:'nemereno',name:'Heartwood Court',accent:'#fcc06d',duration:204.903,
  description:'A pair of bronze palms nurtures two braided trees whose falling stars bloom again in blue and coral.',
  setting:{
    light:[[0x517e8e,0xffc389,0xaa917f,0xffc367,.237,.479],[0x0a223e,0x365280,0x314c66,0x52c4ff,.877,.311],
      [0x251d4b,0xce6064,0x743e5c,0xfbba56,.73,.171]],ground:['garden',0x255541,0x837443],
    horizon:['folds',0x273d4b,0x564e58],sky:'nebula',air:'fireflies',lamps:'lantern',overcast:.113,haze:3.61,wet:.347,
    bearing:.741,changes:[.131,.531,.649,.899],
  },
  *build(w){
    const court=w.row(p=>p.feature()&&p.at(27.73,p.sign*14.171,1,-.19,p.outer?.183:-.183))
    w.assembly(court,181)
    hands(w,court)
    for(const s of [-1,1]){tree(w,w.offset(court,0,5.317,0),s);yield}
    halos(w,w.offset(court,0,16.411,0),gold,26.93,19.31,.207,warmth)
    w.glow(w.offset(court,0,7.11,1.47),gold,11.371,w=>2.11*warmth(w))
    const blocks=w.row((p,r)=>p.at(p.feature()?51:28,r.range(-4,4),[1.491,r.range(.67,1.091),1.171],-.61))
    apartments(w,blocks,{wall:0x7c574b,band:0x474441,trim:bronze,pane:cream,power:warmth,floors:6,bays:8,balconies:true})
    const path=w.row(p=>p.at(13.71,-p.sign*11.37,1,-.19))
    w.piece('Garden benches',path,b=>{
      bench(b,0,0,0,5.171,bronze,dark)
      for(const d of [-1,1])rod(b,[d*2.93,0,-.371],[d*2.93,2.37,-.37],.081,patina)
    },{far:121})
    clusters(w,banks(w,3),[heart,blue,cream])
  }
}
