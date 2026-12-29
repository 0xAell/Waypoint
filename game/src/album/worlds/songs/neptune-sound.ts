import {elevation} from '../../../manhattan/line'
import {halos} from '../air'
import {brilliant,enamel} from '../jewels'
import {hoop,ring,rod,stem,surface,twig,wire} from '../forms'
import {drop} from '../ground'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {buoys,cleats,skiffs} from '../shore'
import {across,tau,up,type Motion,type Pin,type Place,type World} from '../world'

const moon=0xe5eeff,hull=0x314966,steel=0x93a4ac,brass=0xc68a42,sapphire=0x37bedf
const sail=(w:World)=>w.cue(83.1,93.391)
const surfaceAgain=(w:World)=>w.cue(99.171,111.19)
const gaze=(w:World)=>.385+.61*w.cue(39.17,53.83)+.41*surfaceAgain(w)
const submerge=(w:World)=>1.37+.17*Math.sin(w.t*.671)-4.41*sail(w)+5.31*surfaceAgain(w)-1.619*w.cue(167,193)
const buoyancy:Motion=(w,o,f)=>{
  o.position.set(5.17*(surfaceAgain(w)-.51),submerge(w),.539*Math.sin(f+w.t*.347))
  o.rotation.z=.063*Math.sin(f+w.t*.641)-.141*sail(w)+.249*surfaceAgain(w)
  o.rotation.y=.19*Math.sin(f+w.t*.217)
}

function craft(w:World,ships:Pin[]){
  w.piece('Pressure sphere and diving planes',ships,(b,l)=>{
    b.ball(4.791,hull,[0,0,0],[1.61,1,.94],22)
    for(let i=-3;i<=3;i++){
      const rho=Math.sqrt(1-(i*.259)**2)
      const x=i*1.93
      stem(b,i%2?brass:steel,t=>[x,rho*4.86*Math.cos(t*tau),rho*4.57*Math.sin(t*tau)],.103,29,6)
    }
    b.cyl(1.713,2.139,1.19,brass,[0,4.633,0],undefined,14)
    b.cyl(1.719,1.721,.361,hull,[0,5.34,0],undefined,16)
    rod(b,[-.83,4.91,0],[-.83,7.871,0],.183,brass,7)
    rod(b,[-.83,7.79,0],[.621,7.79,0],.221,brass,7)
    l.ball(.169,sapphire,[.637,7.786,0],1,8,1.83)
    for(const q of [-1,1]){
      b.cyl(2.441,2.513,.491,brass,[1.61,.34,q*4.13],up,23)
      b.cyl(2.169,2.231,.369,hull,[1.61,.34,q*4.37],up,21)
      l.ball(1.894,sapphire,[1.61,.34,q*4.461],[1,1,.23],14,1.613)
      for(let i=0;i<13;i++){
        const a=i*tau/13
        b.ball(.111,steel,[1.61+2.331*Math.cos(a),.34+2.331*Math.sin(a),4.417*q],1,6)
      }
      hoop(b,steel,1.61,.34,4.71*q,1.81,1.81,.083)
      for(let i=0;i<3;i++){
        b.cyl(.46,.51,.461,brass,[-2.317-i*1.39,.11,(4.19-i*.521)*q],up,13)
        l.cyl(.34,.39,.496,moon,[-2.317-i*1.39,.11,(4.21-i*.521)*q],up,11,1.61)
      }
      surface(b,steel,8,3,(u,v)=>[-6.71-u*3.714+v*1.471,v*2.31,.713*q+q*Math.sin(u*2.617)*2.94])
    }
    b.cyl(.31,.51,3.671,brass,[-8.171,0,0],across,9)
    b.ball(.361,hull,[-10.01,0,0],1,7)
    for(let i=0;i<4;i++){
      const a=i*tau/4
      surface(b,brass,6,3,(u,v)=>[-9.619+u*.44-.341*v,3.117*u*Math.cos(a+v*.641),3.117*u*Math.sin(a+v*.641)])
    }
  },{far:216,margin:6,motion:buoyancy,pigment:pigment(w,'foil'),emission:w.lens(gaze)})
  const stars=enamel(w,w=>.391+gaze(w))
  w.piece('Star compass',ships,(_,l)=>{
    for(let i=0;i<8;i++){
      const a=i*tau/8
      brilliant(l,moon,[1.61+1.17*Math.cos(a),.34+1.17*Math.sin(a),4.941],[.147,.18,.271],5,a)
    }
    brilliant(l,moon,[1.61,.34,4.991],[.541,.541,.441],7)
  },{far:143,motion:buoyancy,emission:stars})
  halos(w,w.offset(ships,1.36,0,5.21),0x27cfff,14.37,13.17,.41,gaze,163,submerge)
  w.piece('Departure wake',ships,(_,l)=>{
    for(let k=0;k<4;k++)ring(l,sapphire,0,-.521,0,8.71+k*1.17,5.61+k*1.17,.067,1,37)
  },{far:137,emission:w.lens(w=>.27+.54*w.arc(.417,.451,.59,.64)),motion:(w,o)=>{
    o.scale.setScalar(.917+.079*Math.sin(w.t*.91))
    o.position.y=-.081
  }})
}

/** A smaller instrument keeps the same watch as the research vessel.
 * The traveller can see both the haul and the splash from the window. */
function sounding(w:World){
  const pins=interludes(w,p=>[13.73+.37*Math.sin(p.phase),p.sign*(1.23+.31*Math.cos(p.phase)),.11*Math.sin(p.phase)])
  const coat=pigment(w,'foil'),tar=0x172938,verdigris=0x568c94,oak=0x82593f
  const axle=1.29,top=5.63,radius=.36,line=axle+radius
  const eye=(w:World,f:number)=>w.reduced?3.33:3.33-4.13*sail(w)+4.46*surfaceAgain(w)+.051*Math.sin(w.t*.73+f)
  w.piece('Sounding davit',pins,b=>{
    for(const z of [-.93,.93]){
      for(const x of [-3.39,-1.41])twig(b,oak,[x,-1.71,z],[x,1.11,z],.197,.159,7)
      b.box(2.83,.24,.23,tar,[-2.4,.65,z])
      twig(b,hull,[-2.39,3.71,0],[-2.39,.87,z],.087,.119)
    }
    for(let i=0;i<9;i++)b.box(.31,.14,2.497,i%2?oak:0x94664a,[-3.72+i*.33,.84,0])
    b.cyl(.146,.243,5.1,hull,[-2.39,3.41,0],undefined,9)
    for(const z of [-.11,.11]){
      twig(b,verdigris,[-2.39,1.91,z],[axle,top,z],.149,.093)
      twig(b,steel,[-2.39,3.13,z],[.041,4.371,z],.073,.043)
    }
    for(const h of [1.27,3.13,5.27,5.83])b.cyl(.223,.247,.1,brass,[-2.39,h,0],undefined,9)
    b.ball(.159,brass,[-2.39,5.98,0],1,7)
    b.cyl(.419,.419,.61,brass,[-1.89,1.379,0],[Math.PI/2,0,0],11)
    for(const z of [-.31,.31])b.cyl(.471,.471,.073,tar,[-1.89,1.379,z],[Math.PI/2,0,0],11)
    twig(b,steel,[-1.471,1.379,0],[-2.39,top+radius,0],.037,.037,5)
    twig(b,steel,[-2.39,top+radius,0],[axle,top+radius,0],.037,.037,5)
  },{cast:false,pigment:coat})
  w.piece('Brass sheave',pins,b=>{
    hoop(b,brass,0,0,0,radius,radius,.061,0,tau,1.69,15)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      twig(b,steel,[0,0,0],[radius*Math.cos(a),radius*Math.sin(a),0],.049,.032,5)
    }
    b.cyl(.11,.11,.441,brass,[0,0,0],up,8)
  },{cast:false,pigment:coat,motion:(w,o,f)=>{
    o.position.set(axle,top,0)
    o.rotation.z=(eye(w,f)-3.33)/radius
  }})
  w.piece('Sounding line',pins,b=>twig(b,steel,[0,0,0],[0,1,0],.037,.037,5),{
    cast:false,motion:(w,o,f)=>{
      const y=eye(w,f)
      o.position.set(line,y,0)
      o.scale.y=top-y
    },
  })
  w.piece('Glass sampler',pins,(b,l)=>{
    const centre=-1.417,r=1.061
    b.ball(1.023,0x47cfdf,[0,centre,0],1,17,2.391)
    // A sphere of blue glass in a longitude cage. All nine meridians
    // pass from the eye at its north pole to the lead weight below.
    for(let i=0;i<9;i++){
      const a=tau*(i+.5)/9
      stem(b,brass,t=>{
        const d=r*Math.sin(t*Math.PI)
        return [d*Math.sin(a),centre+r*Math.cos(t*Math.PI),d*Math.cos(a)]
      },.057,12,5,1.79)
    }
    for(const y of [-.43,.43]){
      const d=Math.sqrt(r*r-y*y)
      ring(b,brass,0,centre+y,0,d,d,.057,1.63,23)
    }
    hoop(b,brass,0,-.131,0,.131,.131,.063,0,tau,1,11)
    b.cyl(.173,.213,.157,brass,[0,-.317,0],undefined,11)
    b.cyl(.217,.183,.113,tar,[0,-2.491,0],undefined,11)
    // Light glancing off the upper shoulder of the glass.
    stem(l,moon,t=>{
      const a=.21+t*.79
      return [-.719*Math.cos(a),centre+.719*Math.sin(a),.737]
    },t=>.071-.031*t,9,5,1.291)
    l.ball(.111,sapphire,[.13,centre+.29,.973],1,6,1.71)
  },{cast:false,pigment:coat,emission:w.lens(w=>.53+.77*gaze(w)),motion:(w,o,f)=>o.position.set(line,eye(w,f),0)})

  // The lower and upper edges touch at different points on the haul.
  // Keep the ring at the surveyed surface as the weight passes through.
  const ripple=(w:World)=>{
    const rise=surfaceAgain(w)
    return Math.max(0,rise>0?(rise-.21)/.79:(sail(w)-.15)/.85)
  }
  const marks=w.offset(pins,line,0,0)
  for(const {matrix} of marks){
    const e=matrix.elements
    e[13]=elevation(e[14])+.17-drop(w.setting.ground[0])+.016
  }
  w.piece('Disturbed water',w.grade(marks),(_,l)=>ring(l,moon,0,0,0,1,1,.023,1,26),{
    cast:false,emission:w.lens(w=>(.31+.39*gaze(w))*(1-ripple(w)**2)),motion:(w,o)=>{
      const u=ripple(w)
      if(w.reduced||u===0||u>=1){o.scale.setScalar(0);return}
      const r=2.47*Math.sqrt(u)
      o.scale.set(r,Math.sin(u*Math.PI),r)
    },
  })
}

export const neptuneSound:Place={
  number:12,id:'la-lune',name:'Neptune Anchorage',accent:'#9adfff',duration:197.555,
  description:'A silver research vessel dives under the moon and returns with a compass full of stars.',
  setting:{
    light:[[0x0b1432,0x5d6482,0x374262,0xe4e7f2,.93,.164],[0x030817,0x17395c,0x12263f,0xe3edff,1,.229],
      [0x02040a,0x194556,0x152738,0xf2ede5,.991,.183]],
    sky:'moon',disc:.127,air:'stars',ground:['sea',0x02112a,0x0f6377],horizon:['sound',0x112039,0x234161],
    lamps:'dock',wet:.839,overcast:.061,haze:2.953,bearing:1.197,changes:[.084,.29,.59,.913],scale:.69,
  },
  *build(w){
    const ships=w.row(p=>p.feature()&&p.at(28.61,p.sign*11.71,1,0,p.outer?.21:-.21))
    w.assembly(ships,171)
    craft(w,ships)
    yield
    const moorings=w.row(p=>p.at(9.81,-p.sign*11.71,1,-.47))
    cleats(w,moorings)
    w.piece('Survey pier',moorings,b=>{
      for(let k=0;k<15;k++)b.box(13.941,.191,.733,0x51403d,[0,.31,5.391-k*.789])
      for(const q of [-1,1]){
        b.cyl(.167,.211,5.641,hull,[q*5.39,1.67,-3.391],undefined,7)
        b.ball(.211,brass,[q*5.39,4.491,-3.391],1,6)
      }
      wire(b,[-5.391,4.471,-3.391],[5.391,4.471,-3.391],.046,steel,1.361)
    },{far:117,pigment:pigment(w,'wood')})
    skiffs(w,w.row(p=>!p.feature()&&p.at(22.81,p.sign*17.61,1,-.51,.271)),steel,brass)
    buoys(w,w.row(p=>p.at(14.93,p.sign*21.731,.76,-.471)),moon,sapphire)
    sounding(w)
    mist(w,0x527fab,.31,w=>.37+.49*surfaceAgain(w),3.27)
    w.play(w=>{w.brush.sparks.value=.481+.683*gaze(w)})
  },
}
