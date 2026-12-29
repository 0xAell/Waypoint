import * as T from 'three'
import {Builder} from '../core/builder'
import {enamel} from './enamel'
import {panels,plaque,type,type Pen} from './lettering'
import {publish,transitBatch} from './lifts'
import {link,stroke,supply,throwLength} from './manifold'
import {pin,rod,scatter,wire,type Pin,type V} from './props'
import type {Site} from './site'

const steel=0x475061,white=0xf1e6cf,brass=0xed9d3c,oxide=0xce4228,
  silver=0xb8cad6,seal=0x1b2b3b,teal=0x327991
const along:V=[Math.PI*.5,0,0]
const across:V=[0,0,Math.PI*.5]
const face=Math.PI*.5
const crank=-.579,height=1.362,dial=-1.384

function sleeves(site:Site,line:Pin[],cables:Pin[],mat:T.Material){
  const b=new Builder('indexed'),ring=new Builder('indexed')
  b.cyl(.187,.187,10,0xffffff,[0,.68,5],along,10)
  b.cyl(.093,.093,10,0xfb562d,[.206,.41,5],along,8)
  b.box(.334,.567,.287,steel,[0,.418,0])
  b.box(.769,.127,.531,seal,[.057,.209,0])
  b.box(.612,.106,.163,steel,[.074,.314,0])
  b.cyl(.242,.242,.37,seal,[0,.68,0],along,10)
  b.cyl(.26,.26,.109,steel,[0,.68,0],along,10)
  for(const z of [-.171,.171]){
    ring.cyl(.255,.255,.073,silver,[0,.68,z],along,12)
    ring.cyl(.126,.126,.077,steel,[.206,.41,z],along,8)
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    ring.cyl(.021,.021,.49,brass,[.222*Math.sin(a),.68+.222*Math.cos(a),0],along,6)
  }
  for(const z of [2.53,7.47]){
    ring.cyl(.194,.194,.184,white,[0,.68,z],along,11)
    ring.cyl(.201,.201,.059,teal,[0,.68,z],along,11)
  }
  scatter(site,'Water line to the plateau',b,mat,line,{far:288,cast:true})
  scatter(site,'Coupling rings',ring,mat,line,{far:67,cast:true})

  const pole=new Builder('indexed')
  pole.box(.139,1.54,.14,steel,[-.309,.93,0])
  pole.box(.283,.594,.242,white,[-.309,.461,0])
  pole.box(.198,.273,.255,brass,[-.309,1.78,0])
  for(const h of [1.893,1.971,2.051]){
    pole.cyl(.094,.094,.057,seal,[-.309,h,0],undefined,7)
  }
  pole.cyl(.055,.055,.274,silver,[-.309,2.011,0],undefined,7)
  wire(pole,[-.309,2.14,0],[-.309,2.14,40],.025,seal,.617,9)
  scatter(site,'Signal cable',pole,mat,cables,{far:212})
}

function compressor(){
  const b=new Builder('indexed')
  b.box(3.561,.219,.962,steel,[0,.216,.052])
  b.box(3.464,.122,.96,white,[0,.331,.051])
  b.box(3.219,.467,.72,seal,[0,.607,.083])
  b.box(2.897,.297,.732,teal,[0,.626,.1])
  b.box(1.147,.441,.161,steel,[.719,.626,.456])
  b.box(1.072,.176,.68,white,[.863,.865,.143])
  for(const x of [-1.52,-.923,-.16,1.429]){
    b.box(.105,.479,.774,silver,[x,.604,.067])
    b.box(.191,.104,.081,brass,[x,.704,.427])
  }
  // Axle and flywheel journal.
  b.box(.723,.62,.438,steel,[crank,1.109,.031])
  b.box(.553,.616,.456,oxide,[crank,1.113,.033])
  b.cyl(.29,.29,.323,seal,[crank,height,.102],along,16)
  b.cyl(.18,.18,.123,silver,[crank,height,.286],along,12)
  for(const x of [crank-.31,crank+.31])rod(b,[x,.791,.187],[crank,height,.193],.049,brass,6)
  // Horizontal water jacket. The piston shaft enters from the left.
  b.cyl(.186,.186,.981,teal,[1.044,height,.493],across,14)
  for(const x of [.544,1.468]){
    b.cyl(.207,.207,.107,steel,[x,height,.493],across,12)
    b.cyl(.179,.179,.142,white,[x,height,.493],across,12)
    b.box(.104,.637,.091,silver,[x,1.061,.239])
    b.box(.117,.167,.497,steel,[x,1.233,.339])
  }
  for(let i=0;i<8;i++)b.cyl(.195,.195,.039,brass,[.657+i*.101,height,.493],across,12)
  b.box(.529,.096,.166,seal,[1.123,1.583,.481])
  b.box(.463,.058,.146,oxide,[1.103,1.655,.483])
  const a:V=[1.576,height,.491],v:V=[1.579,height,.168]
  rod(b,a,v,.088,steel,9)
  rod(b,v,[v[0],.687,v[2]],.096,silver,9)
  b.ball(.106,brass,v,1,7)
  b.cyl(.133,.133,.098,teal,[v[0],1.055,v[2]],undefined,9)
  // The meter's face is set in the near side of its cast housing.
  b.cyl(.091,.091,.694,silver,[dial,.994,.083],undefined,8)
  b.cyl(.119,.119,.112,brass,[dial,.92,.083],undefined,8)
  b.box(.617,.614,.321,steel,[dial,height,.103])
  b.box(.609,.614,.111,seal,[dial,height,.228])
  for(const x of [-1.733,1.733]){
    b.cyl(.252,.252,.141,steel,[x,.678,0],across,12)
    b.cyl(.236,.236,.093,oxide,[x,.678,0],across,12)
    b.cyl(.079,.079,.235,silver,[x,.975,0],undefined,7)
    b.torus(.148,.026,oxide,[x,1.089,0],along)
    b.box(.276,.034,.032,steel,[x,1.089,0])
  }
  return b
}

function flywheel(){
  const b=new Builder('indexed')
  b.cyl(.123,.123,.15,steel,undefined,along,12)
  b.cyl(.088,.088,.171,brass,undefined,along,10)
  b.torus(.416,.057,oxide)
  b.torus(.369,.021,steel)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
    b.box(.361,.093,.073,i===3?white:oxide,[.236*c,.236*s,0],[0,0,a])
    b.cyl(.029,.029,.12,silver,[.406*c,.406*s,0],along,7)
  }
  b.cyl(.062,.062,.29,silver,[throwLength,0,.067],along,9)
  return b
}

function slider(){
  const b=new Builder('indexed')
  b.cyl(.076,.076,1.084,silver,[.543,0,0],across,10)
  b.box(.211,.173,.127,seal)
  b.cyl(.071,.071,.174,brass,undefined,along,9)
  return b
}

function connecting(){
  const b=new Builder('indexed')
  b.box(link,.074,.064,white,[link*.5,0,0])
  b.box(link,.031,.072,oxide,[link*.5,0,0])
  for(const x of [0,link]){
    b.cyl(.089,.089,.109,steel,[x,0,0],along,10)
    b.cyl(.057,.057,.14,brass,[x,0,0],along,9)
    b.cyl(.034,.034,.158,seal,[x,0,0],along,6)
  }
  return b
}

function meterAngle(f:number){return Math.PI*(1.25-f*1.5)}

function marks(g:Pen,i:number){
  const font='Arial,sans-serif',ink='#10232d'
  g.fillStyle=ink
  g.fillRect(0,0,160,160)
  if(i){
    g.fillStyle='#e7d396'
    g.fillRect(0,0,44,160)
    for(let k=-3;k<4;k++){
      g.beginPath()
      g.moveTo(0,k*61)
      g.lineTo(44,k*61+34)
      g.lineTo(44,k*61+62)
      g.lineTo(0,k*61+28)
      g.fillStyle=ink;g.fill()
    }
    type(g,'UPLAND WATER',103,39,27,97,'#8ee4ee',font)
    type(g,'P '+String(i).padStart(2,'0'),103,101,73,97,'#ffdb87',font)
    return
  }
  g.beginPath();g.arc(80,80,76,0,Math.PI*2)
  g.fillStyle='#ddd8c6';g.fill()
  for(let k=0;k<=40;k++){
    const a=meterAngle(k/40)
    g.fillStyle=k>=35?'#b93118':ink
    g.save();g.translate(80,80);g.rotate(-a)
    g.fillRect(k%5?57:51,-1.3,k%5?9:15,2.6)
    g.restore()
    if(k%10===0)type(g,''+k*10,80+40*Math.cos(a),80-40*Math.sin(a),13,26,ink,font)
  }
  type(g,'kPa',80,123,18,44,ink,font)
}

export function* pumps(site:Site){
  const {line,cables,motors}=supply()
  const mat=enamel(site,.873,false)
  sleeves(site,line,cables,mat)
  yield
  const gauges:Pin[]=[],skids:Pin[]=[],indicators:Pin[]=[]
  for(const q of motors){
    const {x,y,z}=q
    skids.push(pin(x,y,z,face))
    gauges.push(pin(x+.287,y+height,z-dial,face,[.583,.583,1],plaque(0,.36,.41)))
    gauges.push(pin(x+.538,y+.625,z-.719,face,[1.06,.351,1],plaque(q.id,.401)))
    indicators.push(pin(x+.537,y+.623,z+.549,face))
  }
  scatter(site,'Compressor skids',compressor(),mat,skids,{far:112,cast:true})
  const lamp=new Builder('indexed')
  for(let k=0;k<4;k++)lamp.box(.104,.086,.087,k===3?0xff9326:0x81ffe5,[k*.136,0,-.047],undefined,1.73)
  scatter(site,'Pump status lamps',lamp,site.lit,indicators,{far:112})
  panels(site,'Pressure gauges',gauges,160,160,5,motors.length+1,marks,85)
  yield
  const arm=new Builder('indexed')
  arm.box(.253,.024,.015,0xb62514,[.062,0,0])
  arm.cyl(.032,.032,.033,seal,undefined,along,9)
  const n=skids.length
  const wheel=transitBatch(site,'Pump flywheels',flywheel(),mat,n)
  const pistons=transitBatch(site,'Hydraulic pistons',slider(),mat,n)
  const links=transitBatch(site,'Drive links',connecting(),mat,n)
  const hands=transitBatch(site,'Pressure needles',arm,site.paint,n)
  wheel.castShadow=pistons.castShadow=links.castShadow=true
  const m=new T.Matrix4(),body=new T.Matrix4()
  site.move.push(()=>{
    let count=0
    for(let i=0;i<n;i++){
      const q=motors[i]
      if(Math.hypot(site.focus.x-q.x,site.focus.z-q.z)>(site.small?71:112))continue
      const p=stroke(q,site.time)
      const apply=(mesh:T.InstancedMesh,theta:number,x:number,y:number,z:number)=>{
        m.makeRotationZ(theta).setPosition(x,y,z)
        mesh.setMatrixAt(count,body.multiplyMatrices(skids[i].matrix,m))
      }
      apply(wheel,p.angle,crank,height,.32)
      apply(pistons,0,crank+p.piston,height,.493)
      apply(links,Math.atan2(-p.y,p.piston-p.x),crank+p.x,height+p.y,.59)
      apply(hands,meterAngle(p.dial),dial,height,.304)
      count++
    }
    for(const mesh of [wheel,pistons,links,hands])publish(mesh,count)
  })
}
