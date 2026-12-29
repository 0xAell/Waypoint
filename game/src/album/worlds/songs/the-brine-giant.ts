import * as T from 'three'
import {Builder} from '../../../core/builder'
import {halos} from '../air'
import {flock} from '../flight'
import {banks} from '../flora'
import {boulder,hoop,loft,stem,Strokes,surface,twig} from '../forms'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {pilgrim,type Pilgrim} from '../pilgrim'
import {granite} from '../stone'
import {tau,tilt,up,type Pin,type Place,type World} from '../world'

const dark=0x1d293e,stone=0x364755,dusk=0x4f7181,white=0xdaebef,frost=0x96cbdf,ruby=0xae3139,fire=0xffa053
const edge=3.319,front=8.937
const wake=(w:World)=>.17+.31*w.cue(31.617,47.391)*(1-w.cue(53.39,69.71))+
  .57*w.cue(73.19,80.21)*(1-w.cue(97.17,125.317))+ .83*w.cue(136.731,141.719)*(1-w.cue(216.719,260.91))
const breath=(w:World)=>.319+.417*wake(w)+.731*w.cue(131.817,135.171)*(1-w.cue(147.13,152.113))
const star=(w:World)=>.091+.37*w.cue(44.531,47.391)*(1-w.cue(51.17,57.13))+
  .57*w.cue(116.431,119.31)*(1-w.cue(120.73,125.31))+.71*w.cue(187.71,190.61)*(1-w.cue(194.71,199.13))+
  .617*w.cue(244.97,247.91)*(1-w.cue(251.31,254.17))+.91*w.cue(260.91,263.81)
const storm=(w:World)=>.391+.57*w.cue(31.61,41.21)*(1-w.cue(44.41,48.91))+
  .39*w.cue(107.17,113.13)*(1-w.cue(115.73,120.31))+.61*w.cue(136.73,148.13)*(1-w.cue(186.37,191.73))-
  .31*w.cue(242.917,262.119)

/** The pilgrim and giant wear the same sun. Solve the face towards
 * the actual eyes, with a slight downward nod at close quarters. */
function giant(w:World,pins:Pin[],hero:Pilgrim){
  const head=new T.Object3D()
  w.play(w=>{
    head.position.set(5.731,-.91+16.913*wake(w)+.139*Math.sin(w.t*1.931),-8.717)
    const dx=hero.eyes.x-head.position.x,dy=edge+hero.eyes.y-head.position.y
    const dz=front-head.position.z
    head.rotation.set(-Math.atan2(dy,Math.hypot(dx,dz))*.837,Math.atan2(dx,dz)*.79,.071*Math.sin(w.t*.613),'YXZ')
  })
  const face=(_w:World,o:T.Object3D)=>{
    o.position.copy(head.position)
    o.quaternion.copy(head.quaternion)
  }
  const paint=pigment(w,'stone')
  const snow=pigment(w,'snow')
  const lamp=w.lens(breath)
  w.piece('The brine giant',pins,(b,l)=>{
    loft(b,stone,[[-6.413,3.719,3.131],[-4.317,6.731,4.73],[-1.317,8.317,5.317],[2.71,8.131,6.13],
      [6.13,7.719,5.93],[8.31,5.317,4.37],[9.17,.01,.01]],13)
    for(const s of [-1,1]){
      const x=s*3.491
      const angle=tilt(.173*s)
      b.box(4.939,2.971,1.317,dark,[x,1.717,5.191],angle)
      b.box(5.917,1.771,2.917,dusk,[x,3.717,5.71],angle)
      b.box(4.719,1.417,1.913,stone,[x,.371,5.419],angle)
      b.box(4.913,1.113,1.771,dusk,[x,-.771,5.517],angle)
      b.box(2.317,6.73,3.173,dark,[s*7.47,1.071,2.319],angle)
      boulder(b,stone,[s*7.93,1.717,3.731],[1.931,4.317,2.173],48+s,8)
      for(let j=0;j<4;j++){
        const y=3.139-j*1.219
        b.box(1.319,.291,2.71,dusk,[s*8.717,y,3.731],angle)
      }
      for(let j=0;j<5;j++){
        const q=s*(j+.73)*1.419,h=-2.89+Math.abs(q)*.173
        boulder(b,j%2?stone:dark,[q,h,3.317],[1.917,2.719,2.119],419+j+s)
      }
      const line=new Strokes()
      for(let j=0;j<8;j++){
        const u=j*.731
        const a=x+s*.57*Math.sin(3.71*u)
        line.line([a,4.79+u*.67,5.691],[a+s*.419,5.17+u*.67,5.717],.039)
      }
      line.merge(l,fire,.419)
    }
    loft(b,dusk,[[-1.71,1.73,1.31,0,6.631],[-1.137,1.937,1.731,0,6.937],[.43,1.317,1.173,0,6.471],
      [2.73,.917,.79,0,5.719],[3.391,.917,.71,0,5.317]],7)
    b.box(7.17,.931,2.37,dark,[0,-3.117,4.917])
    const fault=[.31,.19,.13,-.113,-.071,.017,-.117,-.173,-.073,.031,.19,.13,.391]
    stem(l,ruby,t=>[(t-.5)*6.19,-3.13+fault[Math.round(t*12)],6.17],t=>.061+.053*Math.sin(Math.PI*t),12)
    for(let j=-3;j<=3;j++){
      const x=j*.917
      boulder(b,j%2?stone:dusk,[x,-4.713,5.137],[1.317,1.917,1.319],191+j)
      twig(b,stone,[x,-4.71,5.37],[x*.79,-8.71+.21*Math.abs(j),4.317],.719,.179)
      twig(b,frost,[x,-4.913,6.317],[x*.913,-6.917+.173*Math.cos(j),5.913],.171,.039)
    }
  },{far:191,motion:face,pigment:paint,emission:lamp})
  w.piece('Frost brows',pins,b=>{
    for(let j=-8;j<=8;j++){
      const x=.913*j,y=6.617-.037*x*x
      boulder(b,j%3?stone:dusk,[x,y,.73],[1.917,3.371+.731*Math.sin(1.73*j),4.931],311+j,8)
      twig(b,white,[x,y+1.717,.317],[x*1.17,y+3.93+1.917*Math.sin(1.371*j),-2.319],.917,.071,5)
    }
    for(const s of [-1,1]){
      for(let j=0;j<7;j++){
        const x=s*(1.131+j*.817),y=4.419+j*.139
        boulder(b,frost,[x,y,6.117],[.891,.573,.931],317+j*s,7)
        if(j>3)twig(b,white,[x,y,6.937],[x,y-.731-1.31*Math.sin(2.317*j)**2,6.917],.231,.017)
      }
    }
  },{far:191,pigment:snow,motion:face})
  for(const s of [-1,1])w.piece('Eyes under the shelf '+s,pins,(_,l)=>{
    l.ball(1,fire,[0,0,0],[1.913,.813,.391],17,1.731)
    l.ball(.719,0xffeca7,[-s*.23,0,.311],[.691,.919,.37],13,2.713)
  },{far:191,emission:lamp,motion:(w,o)=>{
    face(w,o)
    o.translateX(s*3.491)
    o.translateY(1.917)
    o.translateZ(6.171)
    o.rotateZ(.173*s)
    o.scale.y=.17+.83*wake(w)
  }})
  w.piece('Mantle of the giant',pins,(b,l)=>{
    loft(b,stone,[[-19.319,14.371,8.319],[-11.391,13.717,7.719],[-7.31,11.97,6.717],[-4.31,5.917,4.317]],17)
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const x=s*(10.17+.617*j)
        boulder(b,j%3?stone:dusk,[x,-9.931-j*.691,-.317],[4.731,3.93+j*.317,6.71],1731+j*s)
      }
      stem(b,ruby,t=>[s*t*9.71,-9.317+3.713*t*t,7.37-5.131*t*t],1.537,21,9)
    }
    b.cyl(3.417,3.417,.79,dark,[0,-9.317,8.983],up,17)
    hoop(b,dusk,0,-9.317,9.441,3.319,3.319,.291)
    for(let j=0;j<8;j++){
      const a=j*tau/8
      twig(l,fire,[.573*Math.sin(a),-9.317+.573*Math.cos(a),9.441],[2.91*Math.sin(a),-9.317+2.91*Math.cos(a),9.441],.173,.073)
    }
    l.ball(.917,fire,[0,-9.317,9.441],1,11)
  },{far:191,pigment:paint,emission:lamp,motion:(_w,o)=>{
    o.position.copy(head.position)
    o.rotation.y=head.rotation.y
  }})
}

function shelf(w:World,pins:Pin[]){
  w.piece('Last shelf',pins,b=>{
    for(let j=0;j<17;j++){
      const x=-17.31+j*1.237
      boulder(b,j%2?frost:dusk,[x,.39,front],[2.13,2.919,3.37],291+j,7)
      const y=.53+1.937*Math.sin(1.131*j)**2
      twig(b,white,[x,edge-.17,front+3.113],[x,y,front+3.317],.417,.031)
    }
    b.box(23.31,.731,6.319,white,[-6.731,edge-.3655,front])
    b.box(23.29,.173,6.391,frost,[-6.731,edge-.591,front])
  },{far:191,pigment:pigment(w,'snow')})
  const n=53
  // Keep the spray of slabs behind the ledge, leaving the traveller
  // a clear 3 m interval even at the widest point of each trajectory.
  w.piece('The breaking crust',pins.flatMap(p=>Array(n).fill(p)),b=>{
    boulder(b,frost,[0,0,0],[1.171,.617,.973],7191)
    boulder(b,white,[.07,.317,0],[1.11,.491,.931],7192)
  },{far:179,pigment:pigment(w,'snow'),motion:(w,o,_f,i)=>{
    const j=i%n,a=j*2.39996
    const rate=10.91+6.719*(.5+.5*Math.sin(j*3.71))
    const length=2*rate/9.81
    const t=Math.min(length,Math.max(0,w.seconds-138.391-j*.017))
    const r=10.713+2.317*Math.cos(j*.73)+2.13*t
    o.position.set(5.731+Math.sin(a)*r,.071+t*(rate-4.905*t),-8.717+r*.591*Math.cos(a))
    o.rotation.set(.071*Math.cos(j)+t*1.371,1.39*j+t*.73,.091*Math.sin(j)+t*1.97)
    o.scale.setScalar(.717+.391*(1+Math.cos(j*1.719)))
  }})
  w.piece('Morning star',pins,(_,l)=>{
    l.ball(1.171,0xffebbf,[0,0,0],1,19,2.79)
    for(let j=0;j<8;j++){
      const a=tau*j/8,r=j%2?2.919:5.317
      twig(l,fire,[0,0,0],[r*Math.cos(a),r*Math.sin(a),0],.417,.017,7,2.917)
    }
  },{far:171,emission:w.lens(w=>1.173+star(w)),motion:(w,o)=>{
    o.position.set(-10.137,17.931+6.917*star(w),-9.71)
    o.scale.setScalar(star(w))
    o.rotation.z=.119*Math.sin(.713*w.t)
  }})
  halos(w,w.offset(pins,-10.137,17.931,-9.71),fire,29.73,29.73,.917,star,171,w=>6.917*star(w))
}

/** The little floe rides the same disturbance as the giant's shelf.
 * The pup watches its mother first, then notices the star. */
function seals(w:World){
  const pins=w.grade(interludes(w,p=>[16.719+.71*Math.sin(p.phase),-p.sign*5.17,.11*Math.sin(p.phase)]))
  const floor=.717,neck=.517,shoulder=1.17
  const family=[
    {name:'Grey seal',x:-1.27,z:-.137,angle:-.19,size:1.137,coat:0xa4b2c3,fin:0x4b5d75},
    {name:'Whitecoat',x:1.59,z:.319,angle:Math.PI+.177,size:.719,coat:0xffebc9,fin:0xb6b7ac},
  ]
  const drift=(w:World,o:T.Object3D,f:number)=>{
    const t=w.t,sea=w.reduced?0:storm(w)
    o.position.set(.413*sea*Math.sin(.53*t+f),.071*sea*Math.cos(1.37*t+f),.217*sea*Math.cos(.41*t+f))
    o.rotation.set(.057*sea*Math.sin(1.09*t+f),.079*sea*Math.sin(.39*t+f),.041*sea*Math.cos(t+f))
  }
  w.piece('Seal floe',pins,(b,l)=>{
    // The ragged lower edge and the hanging ice meet the snow at the
    // same fracture line. Keep the snow under the flippers level.
    const edge=[[-4.69,.211],[-3.117,1.817],[-1.617,1.61],[-.93,2.371],[.941,2.211],
      [1.431,1.691],[2.79,1.731],[3.941,1.31],[4.617,-.31],[2.31,-2.139],
      [1.119,-1.731],[-.117,-2.319],[-2.191,-2.317],[-4.31,-1.19]]
    const join=(i:number)=>.451+.137*Math.cos(2.71*i)
    surface(b,dusk,edge.length,2,(u,v)=>{
      const i=Math.round(u*edge.length)%edge.length,[x,z]=edge[i]
      const d=v===1?1:.93+.13*Math.sin(1.73*i+v)
      return [x*d,v===1?join(i):v?-.17:-1.17,z*d]
    })
    surface(b,white,edge.length,2,(u,v)=>{
      const i=Math.round(u*edge.length)%edge.length,[x,z]=edge[i],d=v===1?.001:v?.937:1
      return [x*d,v?floor:join(i),z*d]
    },1.53)
    for(const [i,u,length] of [[0,.89,.27],[1,.13,.41],[1,.29,.19],[3,.17,.61],[3,.31,.39],[6,.71,.47]]){
      const x=edge[i][0]*(1-u)+edge[i+1][0]*u,z=edge[i][1]*(1-u)+edge[i+1][1]*u
      const y=join(i)*(1-u)+join(i+1)*u
      twig(l,frost,[x,y,z],[x+.031,y-length,z+.061],.107,.013,5)
    }
    for(const {x,z,angle,size,coat,fin} of family){
      const seal=new Builder('indexed')
      loft(seal,coat,[[0,1.139,.49,-.39],[.173,1.431,.669,-.33],[.53,1.31,.619,-.197],
        [.89,.891,.571,.071],[1.13,.517,.49,.417],[1.31,.371,.371,.547]],13,0,1.87)
      seal.ball(.413,coat,[neck,shoulder,0],[.971,1,1.091],9,1.87)
      seal.ball(.317,0xffecd1,[.761,.987,0],[.719,1.219,1.17],8,1.73)
      for(const s of [-1,1]){
        surface(seal,fin,7,4,(u,v)=>{
          const width=.159+.27*Math.sin(Math.PI*u)
          return [-1.29-.691*u+v*.09,.077+.13*(1-u)**2+.17*u*u,s*(.13+.271*u+(v-.5)*width)]
        },1.43)
        surface(seal,fin,8,4,(u,v)=>{
          const width=.14+.43*Math.sin(Math.PI*u)
          return [.24+.713*u+width*(v-.5),.021+.637*(1-u)**2+.051*Math.sin(v*Math.PI),s*(.33+.739*u)]
        },1.57)
      }
      b.merge(seal,[x,floor,z],angle,size)
    }
  },{cast:false,motion:drift,emission:w.lens(w=>.177+.317*star(w))})
  for(const [j,{name,x,z,angle,size,coat}] of family.entries())w.piece(name,pins,b=>{
    b.ball(.431,coat,[.139,.341,0],[1.17,1.041,1],11,1.97)
    for(const s of [-1,1]){
      b.ball(.179,j?white:0xe6d9c1,[.547,.271,s*.117],[1.279,1,1],8,1.83)
      b.ball(.089,0x111424,[.413,.497,s*.317],1,7)
      b.ball(.029,white,[.46,.531,s*.353],1,5,2.39)
      for(let k=0;k<4;k++){
        const y=.251+.063*k
        twig(b,white,[.637,y,s*.161],[.871-.039*k,y-.13,s*(.617+.037*k)],.017,.006,4,1.63)
      }
    }
    b.ball(.113,0x172438,[.719,.393,0],[.81,.761,1.17],7)
  },{cast:false,motion:(w,o,f)=>{
    drift(w,o,f)
    o.translateX(x)
    o.translateY(floor+size*shoulder)
    o.translateZ(z)
    o.rotateY(angle)
    o.translateX(size*neck)
    const attention=w.reduced?.37:(j?.21:.46)*wake(w)+(j?.891:.659)*star(w)
    o.rotateY((j?.37:-.63)+.149*Math.cos(.91*w.t+f+j))
    o.rotateZ(-.247+.817*attention+.051*Math.sin(.791*w.t+f+2*j))
    o.scale.setScalar(size)
  }})
}

export const brineGiant:Place={
  number:103,id:'poslednyaya-bitva-ubiytsy-velikanov',name:'The Brine Giant',accent:'#ffba69',duration:271.882,
  description:'A red-hooded traveller and a giant of stone wear the same sun as a morning star climbs over broken ice.',
  setting:{
    light:[[0x101b2f,0x496785,0x283953,0x81bbec,.919,.19],[0x141933,0x663149,0x40293f,0xfc5947,.919,.119],
      [0x264468,0xf29f61,0x855d5c,0xffbc7d,.439,.217]],ground:['sea',0x111e2b,0x225069],horizon:['shelf',0x172938,0x596c78],
    sky:'storm',air:'snow',lamps:'dock',haze:4.317,wet:.819,overcast:.719,bearing:1.413,changes:[.231,.537,.737,.971],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(38.731,p.sign*8.39,1,-.17))
    const hero=pilgrim(w,w.offset(sites,0,edge,front))
    giant(w,sites,hero)
    yield
    shelf(w,sites)
    flock(w,w.offset(sites,0,17.93,-8.73),{body:white,wing:white,tip:dark,rise:w=>4.371*wake(w),
      show:w=>1.719*w.cue(65.319,69.91)*(1-w.cue(113.171,128.93)),count:7,broad:1.19})
    const ice=w.row((p,r)=>!p.feature()&&p.at(37.91,p.sign*6.317,r.range(.47,1.391),-.79))
    w.piece('Blue floes',ice,b=>{
      const edge=new Strokes()
      granite(b,edge,[0,0,0],[11.371,7.917,8.931],[frost,dusk,white],319)
      edge.merge(b,white)
    },{far:191,pigment:pigment(w,'snow')})
    w.piece('Brash ice',banks(w,2),b=>{
      for(let j=0;j<7;j++)boulder(b,j%2?white:dusk,[2.13*Math.cos(j),-.43,.91*Math.sin(j)],[.93,1.317,.71],119+j)
    },{far:113})
    w.glow(w.offset(sites,-6.31,12.917,16.719),0xffbd93,31.73,w=>1.971+.731*star(w))
    w.clouds(w=>.173+.617*storm(w))
    w.play(w=>{w.brush.sparks.value=.13+storm(w)*1.19})
    mist(w,0x738da1,.319,storm)
    seals(w)
  },
}
