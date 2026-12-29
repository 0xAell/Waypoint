import {halos} from '../air'
import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,hoop,ring,rod,stem,surface,triangle,twig} from '../forms'
import {candles} from '../hearth'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,type Pin,type Place,type V,type World} from '../world'

const ebony=0x261b2f,beech=0xbd7249,oak=0x67392b,ivory=0xffedc1,brass=0xb08b4d
const steel=0x425567,honey=0xffab45,wine=0x9a1c39,pine=0x1c4347
const close=(w:World)=>w.cue(98.31,103.917)*(1-w.cue(104.31,110.137))
const split=(w:World)=>w.cue(103.917,104.71)
const ruin=(w:World)=>w.cue(199.91,203.91)
const witness=(w:World)=>w.cue(31.71,36.93)*(1-w.cue(45.13,51.17))
const lamp=(w:World)=>.79+.317*w.strength-.417*witness(w)-.71*ruin(w)
const rise=3.719,pitch=2.231,base=3.719
const turn=(w:World,j:number)=>w.cue(37.01+j*.617,37.919+j*.617)

function leaves(w:World,pins:Pin[]){
  w.piece('The binding rod',pins,(b,l)=>{
    rod(b,[-13.91,19.731,-5.317],[13.91,19.731,-5.317],.173,brass)
    for(const s of [-1,1]){
      const x=s*13.319
      b.box(.617,21.319,.617,ebony,[x,11.31,-5.317])
      twig(b,brass,[x,21.73,-5.317],[x,24.71,-5.317],.391,.073)
      l.ball(.317,honey,[x,24.71,-5.317],1,11)
      for(const y of [17.31,19.73,22.317])b.cyl(.617,.613,.617,brass,[x,y,-5.317],undefined,13)
      rod(b,[x,7.731,-5.317],[x,12.371,.71],.137,oak)
    }
  },{far:199,pigment:pigment(w,'wood'),emission:w.lens(lamp)})
  w.piece('Ten erased pages',pins.flatMap(p=>Array(10).fill(p)),(b,l)=>{
    b.box(2.419,5.717,.19,ivory,[0,3.019,0])
    for(const s of [-1,1]){
      b.box(.071,5.319,.271,brass,[s*1.017,3.017,0])
      b.cyl(.391,.391,.291,oak,[s*.891,.139,0],[0,0,Math.PI/2],11)
      b.box(1.917,.071,.279,brass,[0,3.017+s*2.57,0])
    }
    for(let j=0;j<5;j++){
      const y=3.171+j*.317,width=.917-j*.11
      triangle(b,pine,[-width,y,.113],[width,y,.113],[0,y+.717,.113])
    }
    b.box(.19,.49,.093,oak,[0,3.017,.119])
    for(let j=0;j<7;j++){
      const width=1.317+.371*Math.sin(7.13*j)
      b.box(width,.093,.091,ebony,[-.817+width*.5,2.417-.237*j,.119])
    }
    l.ball(.171,honey,[0,5.173,.17],1,9)
  },{far:191,pigment:pigment(w,'cloth'),emission:w.lens(lamp),motion:(w,o,_f,i)=>{
    const j=i%10
    o.position.set((j-4.5)*2.571,19.731,-5.317)
    o.rotation.x=-Math.PI*turn(w,j)
  }})
}

function walnut(w:World,pins:Pin[]){
  const wood=pigment(w,'wood')
  for(const s of [-1,1])w.piece('Wrinkled shell '+s,pins,(b,l)=>{
    const face=(u:number,v:number):V=>{
      const a=Math.PI*(u-.5),h=v*Math.PI,k=Math.sin(h)
      const fold=.173*Math.sin(a*13+.817*Math.sin(h*5))+.091*Math.cos(a*21.17+h*7.13)
      const width=(2.917+fold)*k
      return [s*width*Math.cos(a),-3.017*Math.cos(h),width*Math.sin(a)]
    }
    surface(b,beech,51,31,face,1.417)
    for(let j=0;j<9;j++){
      const a=(j+.5)/9
      stem(b,j%3?oak:brass,t=>face(a+.017*Math.sin(t*9.19),t),.073,23,5)
    }
    for(const u of [0,1]){
      stem(b,oak,t=>face(u,t),.113,37)
      stem(l,honey,t=>face(u,t),.119,37,5,.417)
    }
  },{far:183,pigment:wood,emission:w.lens(w=>.137+.61*split(w)),motion:(w,o)=>{
    // The halves roll away on the shelf. Keep the lower edge of the
    // open shell in contact as the cut plane turns towards the viewer.
    const k=split(w),a=.891*k
    const roll=Math.hypot(3.017*Math.cos(a),2.917*Math.sin(a))
    o.position.set(s*(.039+4.119*k),base+roll,1.117+.919*k)
    o.rotation.set(.113*k,.739*s*k,-s*a,'YXZ')
  }})
  w.piece('The golden kernel',pins,(b,l)=>{
    for(const s of [-1,1]){
      for(let j=0;j<7;j++){
        const a=j*2.39996
        boulder(b,j%3?honey:ivory,[.713*s+.319*Math.sin(a),.917+.273*Math.cos(a),.917*Math.cos(.791*a)],
          [.79,.813,.793],149+j*s)
      }
      l.ball(.237,honey,[.71*s,1.419,.913],1,11)
    }
  },{far:179,pigment:wood,emission:w.lens(lamp),motion:(w,o)=>{
    o.position.set(0,base+1.791*(1-split(w)),1.117)
  }})
}

function rack(w:World,pins:Pin[]){
  const metal=pigment(w,'foil')
  w.piece('The walnut press',pins,(b,l)=>{
    b.box(29.719,4.19,13.917,oak,[0,1.137,0])
    b.box(30.171,.731,14.73,ebony,[0,base-.3655,0])
    b.box(19.719,.731,6.13,steel,[0,base-.371,1.119])
    for(const s of [-1,1]){
      const x=s*8.173
      b.cyl(.817,1.131,12.139,ebony,[x,9.717,1.117],undefined,13)
      for(const y of [4.571,6.13,13.917,15.71]){
        b.cyl(1.231,1.217,.591,brass,[x,y,1.117],undefined,13)
        ring(b,oak,x,y+.173,1.117,1.219,1.219,.139)
      }
      twig(b,steel,[x,11.139,1.117],[s*5.719,14.731,1.117],.379,.317)
      b.ball(1.117,wine,[x,16.591,1.117],1,13)
      twig(b,brass,[x,17.391,1.117],[x,18.717,1.117],.437,.031)
      candles(b,l,11.719*s,base,2.139,2.139,5)
      for(let j=0;j<7;j++){
        const x0=s*(1.03+j*2.117)
        b.box(1.917,2.317,.391,ebony,[x0,1.717,6.917])
        b.box(1.573,1.93,.273,wine,[x0,1.717,7.117])
        b.ball(.179,brass,[x0,1.717,7.391],1,7)
      }
    }
    b.box(18.917,1.613,4.137,ebony,[0,15.31,1.117])
    b.cyl(2.417,2.31,1.93,brass,[0,15.31,1.117],undefined,13)
    for(const s of [-1,1]){
      b.box(19.131,.137,4.17,brass,[0,15.31+s*.691,1.117])
      for(let j=0;j<5;j++)l.ball(.113,honey,[s*(2.117+j*1.391),15.317,3.217],1,7)
    }
  },{far:191,pigment:pigment(w,'wood'),emission:w.lens(lamp)})
  const down=base+6.034+rise
  w.piece('Threaded shaft',pins,(b,l)=>{
    b.cyl(2.613,3.317,.813,steel,[0,.4065,0],undefined,23)
    b.cyl(1.131,1.13,8.113,steel,[0,4.717,0],undefined,17)
    stem(b,brass,t=>[1.171*Math.cos(3.39*t*tau),.931+3.39*pitch*t,1.171*Math.sin(3.39*t*tau)],.173,139)
    for(const y of [.817,8.731])ring(b,brass,0,y,0,1.373,1.373,.239)
    hoop(b,wine,0,9.073,0,3.31,.47,.19)
    for(const s of [-1,1]){
      b.box(4.13,.431,.531,oak,[s*2.017,9.03,0])
      b.ball(.79,brass,[s*4.137,9.03,0],1,11)
      l.ball(.239,honey,[s*4.137,9.419,.571],1,7)
    }
  },{far:183,pigment:metal,emission:w.lens(lamp),motion:(w,o)=>{
    const d=rise*close(w)
    o.position.set(0,down-d,1.117)
    o.rotation.y=d*tau/pitch
  }})
  for(const s of [-1,1])w.piece('Loose finial '+s,pins,b=>{
    b.ball(.717,wine,[0,0,0],1,13)
    for(let j=0;j<7;j++){
      const a=tau*j/7
      twig(b,brass,[.391*Math.sin(a),.491,.391*Math.cos(a)],[.731*Math.sin(a),1.371,.731*Math.cos(a)],.137,.017)
    }
  },{far:177,pigment:metal,motion:(w,o)=>{
    const start=s<0?200.21:201.17
    const t=Math.max(0,Math.min(Math.sqrt(2*(18.917-base-.71)/9.81),w.seconds-start))
    o.position.set(s*(8.173+1.73*t),18.917-4.905*t*t,1.117+1.931*t)
    o.rotation.z=t*s*3.39
  }})
  halos(w,w.offset(pins,0,7.317,4.719),honey,19.73,17.31,.277,lamp)
  w.glow(w.offset(pins,0,7.31,7.717),honey,21.93,w=>1.791*lamp(w))
}

export const lastWalnut:Place={
  number:104,id:'strashnaya-skazka',name:'The Last Walnut',accent:'#fec96a',duration:266.124,
  description:'Ten pages turn blank above a walnut press before the shell splits and the mantel loses its two crowns.',
  setting:{
    light:[[0x161735,0x5a5579,0x36334d,0xb49ad7,.937,.237],[0x151f2f,0x385165,0x24303f,0x86b3cb,.937,.149],
      [0x180e23,0x703349,0x452034,0xcd6679,.961,.091]],ground:['snow',0x344259,0x8b91ae],horizon:['forest',0x101d31,0x273345],
    sky:'moon',disc:.071,air:'snow',lamps:'bough',haze:4.731,wet:.617,bearing:1.391,overcast:.437,changes:[.139,.217,.637,.773],
  },
  *build(w){
    const press=w.row(p=>p.feature()&&p.at(37.319,p.sign*9.719,1,-.171,p.outer?.093:-.093))
    w.assembly(press,183)
    leaves(w,press)
    rack(w,press)
    walnut(w,press)
    yield
    const greens=[0x11273a,pine,0x36585a]
    conifers(w,w.row(p=>p.at(37.31,-p.sign*16.73,1.13,-.13)),greens,ivory,22.71,5.31)
    conifers(w,belt(w,2,57.3,9.319),greens,ivory,21.31)
    forestEdge(w,greens,24.137,ivory)
    w.piece('Walnut drifts',banks(w,2),b=>{
      for(let j=0;j<7;j++){
        const a=j*2.39996
        b.ball(.297,oak,[1.317*Math.cos(a),.031,.731*Math.sin(a)],[1,.97,1.137],7)
      }
    },{far:91})
    mist(w,0x714663,.271,w=>.231+.671*ruin(w))
  },
}
