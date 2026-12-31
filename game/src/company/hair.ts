import {Color} from 'three'
import {lerp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'
import {lock,spectacles} from '../passengers/portrait'
import {sides,tau,type Sculpt,type Side,type Knot} from '../passengers/sculpt'
import {band,button,glint,gold,ink,parchment} from '../passengers/tailor'
import type {Style} from './styles'

const {cos,sin,PI,abs,pow}=Math

/** One cut edge around the pinna. The sideburn and silver taper are
 * woven into the cap so loose pieces cannot protrude through the ear. */
function crew(b:Sculpt,s:Style){
  const pepper=s.cut==='cropped'
  const shadow=new Color(s.skin.crease)
  const dye=new Color(s.skin.hair),gloss=new Color(s.shine),tint=new Color()
  const part=sin(s.seed*1.13)>0?1:-1
  const rows=pepper?22:17
  b.surface(.047,.58,()=>b.grid(s.skin.hair,pepper?92:76,rows,(u,_v,i,j)=>{
    const a=tau*u+.143*sin(2*tau*u),side=sin(a),front=cos(a)
    const at=Math.min(a,tau-a)
    const fringe=(pepper?.443:.36)+.085*sin(at*3.37)+.021*sin(a*6+s.seed)+.021*part*side+.008*sin(s.seed+a*17)
    const corner=lerp(fringe,.198,smooth(.726,1.08,at))
    const burn=lerp(corner,-.188,smooth(1.049,1.219,at))
    const over=lerp(burn,.166,smooth(1.233,1.426,at))
    const nape=lerp(over,-.574-.092*smooth(2.12,3.11,at),smooth(1.587,2.073,at))
    const t=Math.max(0,(j-1)/(rows-1))
    const pitch=lerp(nape,PI*.5,t)
    const top=sin(pitch),round=cos(pitch)
    const flow=a+part*.281*sin(1.48*pitch+.33*side)+.053*sin(2*a+s.seed)
    const comb=sin(11*flow+s.seed)+.68*cos(17*flow-.81)+.33*cos(27*flow)
    const curl=sin(31*a+pitch*5.9)*cos(23*pitch+sin(8*a))
    const crest=smooth(-.43,.591,pitch)*smooth(1.55,1,pitch)
    const nap=(.00124*comb+.00166*curl)*(.31+.69*crest)
    const low=smooth(.08,-.19,pitch)
    const back=smooth(.06,-.45,pitch)*smooth(-.15,-.74,front)
    const rim=(j===0?.745:j===1?.993:1)*round*(1-.061*low-.069*back)
    const body=smooth(.026,.41,t)
    const x=.192+.006*body+nap
    const z=.198+.014*body+nap
    const temple=pow(Math.abs(side),4)*smooth(.932,.205,pitch)
    const variation=.63+.22*sin(i*43.256+j*9.162+sin(a*21))+.15*curl
    const salt=pepper?(.364*temple+.017)*variation:0
    const sheen=(.048+.023*comb)*(.5+.5*crest)
    tint.copy(dye).lerp(gloss,salt+sheen).lerp(shadow,.36*smooth(.179,0,t))
    const tone=(.692+.203*t+.054*comb+.067*curl)*(j===0?.52:1)
    return [rim*x*side,.017+(.221+(pepper?.003:0))*top+nap*crest,.016-rim*z*front+.004*top*round,tone,tint]
  },true))
}

function hairline(b:Sculpt,s:Style){
  const {cut,skin:{hair}}=s
  if(cut==='cropped'||cut==='fade'||cut==='knit'||cut==='workcap')return crew(b,s)
  const dark=new Color(hair),gloss=new Color(s.shine),mixed=new Color()
  const part=sin(s.seed*1.13)>0?1:-1
  b.surface(.038,.51,()=>b.grid(hair,40,13,(u,v,_i,j)=>{
    const a=tau*u
    const side=sin(a),front=cos(a)
    const temples=pow(abs(side),4)
    const frontLine=smooth(.083,.911,front)
    const start=-.886+.549*temples+frontLine*1.34-.291*frontLine*temples
    const pitch=lerp(start,PI/2,Math.max(0,(v-.042)/.958))
    const cleft=sin(17*a+pitch*2.31)+.45*cos(a*10+pitch*.79)
    const grain=.0023*cleft
    const rim=j===0?.76:1
    // The nape is often the part of a passenger seen longest. Comb
    // the existing rings round the ears and across the crown.
    const back=smooth(.2,-.69,front)
    const flow=a+part*.245*sin(pitch+.33*side)+.048*sin(3*a+s.seed)
    const ridge=.5+.31*sin(9*flow+s.seed)+.19*cos(5*flow-.81)
    const sweep=smooth(-.85,-.25,pitch)*smooth(1.43,.31,pitch)
    const sheen=sweep*(.41+.59*back)*(.047+.225*ridge*ridge)
    const tint=mixed.copy(dark).lerp(gloss,sheen)
    const x=.198+grain-.009*temples*smooth(.41,.073,v)
    const z=.22+grain
    const tone=.757+.185*v+sweep*(.049*cleft+.17*(ridge-.5))
    return [rim*x*side*cos(pitch),.023+.218*sin(pitch),.014-rim*z*front*cos(pitch),tone,tint]
  },true))
}

function sideburns(b:Sculpt,s:Style,long:boolean){
  const {skin:{hair},shine}=s
  for(const d of sides){
    lock(b,hair,shine,[
      [d*.127,.15,-.082,.011],[d*.162,.099,-.09,.031],[d*.173,.05,-.063,.024],
      [d*.17,long?-.078:-.024,-.045,long?.034:.003],...(long?[[d*.133,-.189,-.005,.001] as Knot]:[]),
    ])
  }
}

function silver(b:Sculpt,s:Style){
  const {skin:{hair},shine}=s
  sideburns(b,s,false)
  for(let k=0;k<5;k++){
    const t=k/4
    lock(b,hair,shine,[
      [.127-.026*t,.172+.032*t,-.077+.026*t,.014],
      [.041,.144+.089*t,-.157+.08*t,.052],
      [-.079,.128+.083*t,-.165+.094*t,.044],
      [-.153,.118+.04*t,-.091+.12*t,.035],
      [-.16,.056+.079*t,.054+.063*t,.014],
      [-.105,.023+.063*t,.168,.002],
    ])
  }
  for(let j=0;j<3;j++)lock(b,hair,shine,[
    [.07,.166+j*.017,-.133+j*.037,.012],[.141,.119+j*.029,-.103+j*.05,.035],
    [.171,.072+j*.029,-.009+j*.056,.029],[.137,.046+j*.016,.12+j*.018,.019],[.093,.023,.179,.001],
  ])
  b.bead(hair,[.011,.052,.189],[.117,.099,.068],13)
  for(let i=-1;i<=1;i++){
    lock(b,hair,shine,[[-.093,.047+i*.024,.184,.007],[-.036,.051+i*.035,.244,.024],[.047,.044+i*.032,.242,.023],[.111,.059+i*.022,.177,.002]])
  }
  b.metal(()=>b.stroke(gold,[[-.114,.022,.192,.005],[.104,.107,.221,.006],[.149,.127,.21,.004]],4,6))
  b.bead(s.trim,[.144,.126,.21],.017,9)
}

function barber(b:Sculpt,s:Style){
  const dye=new Color(s.skin.hair),tip=new Color(s.shine),mixed=new Color()
  // The two sweeps share a centre. A softer dark root under the
  // nostrils keeps the lip line clear while the passenger speaks.
  const salt=s.outfit==='leon'?.35:.131
  b.surface(.044,.52,()=>b.grid(s.skin.hair,14,56,(u,v)=>{
    const a=u*tau,t=v*2-1,w=abs(t)
    const split=smooth(.155,0,w)
    const sweep=.91+.26*sin(PI*w)-.256*split
    const taper=sweep*smooth(1,.614,w)
    const side=sin(a),rim=cos(a)
    const grain=.53*sin(74*w+2.17*side)+.47*sin(46*w+1.87*side)
    const x=.086*t+t*.014*side*taper
    const y=-.069-.022*w*w-.001*split-(.0106+.0013*grain)*side*taper
    const z=-.182-.007*split+.036*w*w+.009*w*w*w-(.011+.001*grain)*rim*taper
    const tint=mixed.copy(dye).lerp(tip,.05+salt*(.62+.32*grain+.06*rim))
    return [x,y,z,(.789+.112*grain-.134*side-.193*split),tint]
  },true))
}

function bob(b:Sculpt,s:Style){
  const {skin:{hair},shine}=s
  // A continuous heavy hem curves inward under the ear, with a sliver of
  // negative space between its lower edge and the shoulder seam.
  b.grid(hair,33,9,(u,v,_i,j)=>{
    const a=lerp(1.139,5.145,u)
    const twist=sin(23*a+v*2.37)
    const radius=.2+.008*sin(PI*v)+.002*twist-.049*smooth(.86,1,v)-.027*smooth(.23,0,v)
    const x=radius*sin(a),z=.019-(radius+.006)*cos(a)
    const y=lerp(-.199+.021*cos(3*a),.173,v)
    return [x,y,z,.69+.053*twist+.25*v+(j===1?.08:0)]
  })
  for(const d of sides){
    for(let j=0;j<3;j++)lock(b,hair,shine,[
      [d*.043,.222,-.011+j*.039,.019],[d*.162,.12,-.088+j*.051,.041],
      [d*.187,-.014,-.083+j*.047,.035],[d*.175,-.138,-.063+j*.046,.032],[d*.14,-.194,-.04+j*.054,.001],
    ])
  }
  for(let k=0;k<3;k++)lock(b,hair,shine,[
    [.087,.18+k*.011,-.104+k*.036,.016],[.014,.147+k*.036,-.169+.038*k,.034],
    [-.104,.102+k*.038,-.159+k*.034,.032],[-.165,.066+k*.038,-.081+k*.034,.019],[-.175,-.022+k*.039,-.049+k*.037,.001],
  ])
  b.metal(()=>{
    for(let j=0;j<2;j++)b.stroke(j?glint:gold,[[.123,.107-j*.016,-.165,.002],[.158,.102-j*.016,-.137,.006],[.192,.091-j*.016,-.093,.003]],7,6)
    b.bead(glint,[.126,.098,-.164],[.008,.016,.006],8)
  })
}

function curls(b:Sculpt,s:Style,short:boolean){
  const {skin:{hair},shine}=s
  const count=short?18:24
  for(let i=0;i<count;i++){
    const a=tau*i/count+.024*sin(i*7.11)
    const x=sin(a),z=-cos(a)
    const effect=.5+.5*sin(7.829*i+1.3)
    const r=(short?.172:.187)+.016*effect
    const y=.083+.043*cos(a)+.053*effect+.012*cos(8.03*i)
    const width=(short?.039:.053)+effect*.013
    b.bead(hair,[x*r,y,z*r+.016],[width,.05+.016*effect,width*.9],9,a)
    if(i%2===0||s.skin.detail){
      const rim=r+width*.735
      const twist=.98*sin(3.628*i)
      const strand=(u:number,v:number,t:number,w:number):Knot=>{
        const a=u*cos(twist)-v*sin(twist)
        return [x*t-z*a,y+u*sin(twist)+v*cos(twist),z*t+x*a+.016,w]
      }
      b.stroke(hair,[
        strand(-.028,.021,r-.011,.005),strand(-.039,.021,rim-.006,.019),
        strand(.007,-.018-.019*effect,rim,.016),strand(.033,.009,rim-.005,.012),
        strand(.009,.027,rim+.006,.007),strand(.001,.015,rim+.013,.0005),
      ],13,10,.81,short?'#ae6436':shine)
    }
  }
  for(let j=0;j<13;j++){
    const a=2.399*j,r=.146*Math.sqrt(j/13)
    b.bead(hair,[r*sin(a),.223-.054*(j/13)+.023*sin(j),.016-r*cos(a)],[.072,.069,.076],10)
  }
}

function headphones(b:Sculpt,s:Style){
  const c=s.outfit==='kit'?parchment:s.cloth
  b.stroke(ink,[[-.227,-.002,.013,.023],[-.217,.16,.043,.022],[-.131,.259,.071,.023],[.007,.299,.086,.024],
    [.138,.261,.075,.023],[.22,.153,.043,.023],[.23,-.009,.013,.023]],21,9,.64)
  for(const d of sides){
    b.bead(ink,[d*.205,.011,.014],[.045,.093,.085],13)
    b.bead(c,[d*.232,.013,.016],[.04,.076,.072],13)
    b.place([d*.257,.017,.019],[0,-d*PI/2,0],()=>{
      b.bead(s.trim,[0,0,0],[.054,.056,.017],10)
      b.rim(gold,[0,0,-.01],.043,.043,.004,16)
      for(let j=-1;j<=1;j++)b.box(c,[.011*j,0,-.017],[.004,.043-.016*abs(j),.003])
    })
  }
}

function headscarf(b:Sculpt,s:Style){
  const {skin:{hair},trim,cloth}=s
  for(let i=0;i<12;i++){
    const a=tau*i/12
    b.bead(hair,[.14*sin(a),.213+.032*cos(3*a),.033-.108*cos(a)],[.076,.082,.071],9)
  }
  b.bead(hair,[.036,.254,.049],[.127,.103,.119],11)
  b.place([0,.129,.017],[.211,0,-.048],()=>{
    b.grid(trim,42,6,(u,v,i,j)=>{
      const a=u*tau,r=.22+.009*sin(9*v+.49*a)-.013*cos(v*tau)
      return [r*sin(a),.084*(v-.5)+.006*cos(5*a),-(r-.006)*cos(a),.78+.24*v,
        (j===1||j===5)&&i%3===0||i%3===1&&j===3?cloth:trim]
    },true)
    for(const d of sides){
      b.bead(trim,[d*.054,.048,-.206],[.073,.036,.028],10,d*.55)
      b.stroke(cloth,[[d*.021,.046,-.232,.001],[d*.063,.066,-.234,.004],[d*.095,.086,-.221,.001]],5,5)
    }
    b.bead(trim,[0,.036,-.227],[.043,.037,.034],11)
    b.bead(cloth,[.017,.045,-.259],.006,6)
  })
  for(const d of sides){
    lock(b,hair,s.shine,[[d*.133,.109,-.096,.013],[d*.164,.047,-.086,.027],[d*.159,-.013,-.082,.016],[d*.18,-.031,-.059,.001]])
  }
}

function ballcap(b:Sculpt,s:Style){
  const cap=s.outfit==='frank'?'#294559':s.trim
  const line=s.outfit==='frank'?'#9cb0ab':s.cloth
  b.place([0,.009,.012],[.013,-.102,.047],()=>{
    b.loft(cap,[[.091,.184,.197],[.104,.207,.219],[.145,.207,.221],[.208,.185,.195],[.262,.124,.134],[.276,.033,.047],[.277,0,0]],26)
    band(b,cap,.114,.209,.223,.038)
    b.bead(line,[0,.278,.001],[.023,.009,.022],9)
    for(const d of sides){
      b.stroke(s.wool,[[d*.127,.136,-.178,.002],[d*.103,.217,-.162,.004],[d*.055,.262,-.116,.004],[0,.279,-.008,.001]],8,5)
    }
    for(const flip of [true,false])b.grid(cap,18,5,(u,v)=>{
      const a=(u-.5)*2.55
      const edge=.103+.022*cos(a*2)-.034*v
      return [.197*sin(a)*(1+.059*v),edge,-.013-(.193+.106*v)*cos(a),flip?.67:.96]
    },false,flip)
    b.stroke(line,[[-.178,.058,-.144,.002],[-.116,.074,-.254,.003],[0,.093,-.314,.003],[.116,.074,-.254,.003],[.178,.058,-.144,.002]],19,6)
    b.bead(s.wool,[0,.172,-.208],[.059,.041,.016],11)
    b.stroke(line,[[-.036,.15,-.221,.004],[-.012,.174,-.232,.008],[.011,.19,-.228,.008],[.023,.197,-.225,.017],[.038,.194,-.221,.006]],8,6)
  })
}

function woolCap(b:Sculpt,s:Style){
  b.loft(s.trim,[[.106,.192,.204],[.149,.222,.222],[.211,.199,.191,.01],[.247,.166,.144,.019],
    [.289,.085,.092,.05],[.305,.027,.041,.056],[.307,0,0,.06]],24)
  band(b,s.cloth,.123,.23,.234,.069,0,.01)
  for(let i=0;i<32;i++){
    const a=i*tau/32
    b.stroke(s.cloth,[[.224*sin(a),.097,-.231*cos(a),.004],[.23*sin(a),.13,-.234*cos(a),.006],[.226*sin(a),.16,-.229*cos(a),.002]],4,5)
  }
}

function plait(b:Sculpt,s:Style,d:Side){
  for(let i=0;i<8;i++){
    const t=i/7,r=.034-.012*t
    b.bead(s.skin.hair,[d*(.179-.028*t),.058-.261*t,.073+.012*sin(i*3.76)],[r,.04,r*1.17],8,d*.39*(i%2?1:-1))
  }
  b.bead(s.cloth,[d*.149,-.212,.063],[.032,.018,.028],7)
}

function rims(b:Sculpt){
  for(const d of sides){
    // An upswept tortoiseshell upper rim with a very thin brass lower rim.
    b.rim('#632938',[d*.073,0,-.201],.062,.043,.006,25,d*.14)
    b.rim(gold,[d*.073,0,-.206],.062,.043,.002,25,d*.14)
    const edge:Knot[]=[[d*.016,.012,-.207,.003],[d*.037,.034,-.21,.008],[d*.098,.042,-.206,.009],[d*.148,.049,-.185,.008],[d*.134,.013,-.193,.003]]
    b.stroke('#561f31',edge,12,7)
    b.stroke('#7c3441',[[d*.137,.037,-.197,.006],[d*.163,.032,-.138,.005],[d*.178,.026,-.067,.005],[d*.177,.012,.021,.003]],9,7)
    button(b,d*.135,.039,-.201,.005,glint)
  }
  b.stroke(gold,[[-.018,.007,-.208,.004],[0,.018,-.221,.004],[.018,.007,-.208,.004]],8,6)
}

export function hair(b:Sculpt,f:Figure,s:Style){
  hairline(b,s)
  const {cut}=s
  if(cut==='wave')silver(b,s)
  else if(cut==='cropped')barber(b,s)
  else if(cut==='bob')bob(b,s)
  else if(cut==='headphones'){curls(b,s,true);headphones(b,s)}
  else if(cut==='coils')curls(b,s,false)
  else if(cut==='kerchief')headscarf(b,s)
  else if(cut==='braids')for(const d of sides)plait(b,s,d)
  else if(cut==='workcap')ballcap(b,s)
  else if(cut==='knit')woolCap(b,s)
  else if(cut!=='fade'){
    sideburns(b,s,cut==='sweep')
    for(let i=0;i<3;i++)lock(b,s.skin.hair,s.shine,[
      [.127,.148+i*.018,-.076,.014],[.057,.119+i*.031,-.16+i*.027,.031],
      [-.039,.104+i*.038,-.19+i*.032,.027],[-.141,.072+i*.045,-.124+i*.048,.024],[-.173,.01,.01,.001],
    ])
    if(cut==='bun'){
      b.bead(s.skin.hair,[0,.185,.148],[.126,.113,.108],13)
      b.bead(s.cloth,[0,.169,.143],[.133,.032,.095],11)
    }
  }
  if(s.outfit==='vera')f.extra(b,'rims',f.head,[0,0,0],()=>rims(b))
  else if(s.glasses)for(const d of sides)spectacles(b,d,.071,.008,.051)
  if(s.earring)for(const d of sides)b.metal(()=>{
    b.bead(s.outfit==='vera'?parchment:glint,[d*.18,-.055,-.02],s.outfit==='vera'?.016:.009,9)
    if(s.outfit==='inez')b.rim(gold,[d*.18,-.086,-.018],.024,.033,.005,16)
  })
}
