import {Color} from 'three'
import {Figure,type Arm} from '../passengers/figure'
import {smooth} from '../core/math'
import {face} from '../passengers/portrait'
import {joint,sides,tau,type Sculpt,type Side} from '../passengers/sculpt'
import {band,boots,coat,glint,gold,ink,lapels,parchment,sleeve,type Coat} from '../passengers/tailor'
import {fare} from './pass'
import type {Identity} from './casting'
import {hair} from './hair'
import {Performance} from './performance'
import {caneGrip,stick} from './cane'
import {belongings,caneSide} from './objects'
import {style,type Style} from './styles'
import {gloves,headwear,neckwear,seams} from './winter'

const {sin,cos,PI}=Math

function slashPocket(m:Coat,d:Side,c:string){
  m.seam(c,[[d*.07,.119],[d*.11,.154],[d*.154,.204]],.009,.012)
  m.seam(c,[[d*.071,.132],[d*.11,.167],[d*.15,.216]],.003,.016)
}
function neckline(b:Sculpt,c:string,width=.109){
  b.loft(c,[
    [.49,.072,.079],[.516,width*.83,.111,.003,0,.76],
    [.548,width,.115,-.004],[.599,width*.89,.107,-.005],[.605,width*.81,.098,-.005],
    [.599,.066,.084,-.006,0,.72],[.554,.064,.074,-.005,0,.53],
  ],24,(p,a,i)=>{
    if(i>2)p[1]+=.014*cos(a+PI)+.005*cos(2*a)
  })
}
function collar(b:Sculpt,m:Coat,c:string,trim:string){
  neckline(b,c)
  for(const d of sides){
    m.panel(c,[[.439,d*.071,d*.074],[.492,d*.022,d*.102],[.535,d*.026,d*.118],[.564,d*.055,d*.078]],.019)
    m.seam(trim,[[d*.029,.53],[d*.042,.492],[d*.072,.443],[d*.101,.49],[d*.115,.536]],.002,.029)
  }
}
function badge(b:Sculpt,m:Coat,x:number,c:string,picture:boolean){
  b.place([x,.361,m.front(x,.361,.022)],[0,-.46*Math.sign(x),.022],()=>{
    b.box(c,[0,0,0],[.086,.107,.009])
    b.box(parchment,[0,-.007,-.005],[.073,.075,.004])
    if(picture){
      b.bead('#c68f68',[.014,.007,-.009],[.011,.014,.003],8)
      b.bead('#243142',[.014,.016,-.009],[.012,.008,.004],8)
      b.bead('#395778',[.014,-.012,-.009],[.016,.009,.004],7)
    }
    for(let i=0;i<3;i++)b.box(ink,[-.016,.016-.012*i,-.009],[i===1?.016:.023,.003,.003])
    b.box(c,[0,-.03,-.009],[.062,.004,.003])
    b.metal(()=>b.box(glint,[0,.048,-.005],[.023,.036,.009]))
  })
}
function tailorJacket(b:Sculpt,m:Coat,s:Style){
  lapels(m,s.trim,s.wool,'#eac5ac',true)
  for(const d of sides){
    slashPocket(m,d,s.trim)
    for(let n=0;n<3;n++)m.stud(d*.058,.147+.073*n,.011,'#d5996c')
  }
  // A brass pair of scissors worn as a brooch, down to the two unequal
  // loops and the rivet at the crossing of the blades.
  b.place([.105,.412,m.front(.105,.412,.034)],[0,-.48,.71],()=>b.metal(()=>{
    for(const d of sides){
      b.rim(gold,[d*.016,-.025,-.006],d===1?.012:.016,.014,.003,12)
      b.stroke(glint,[[d*.016,-.012,-.006,.003],[0,0,-.006,.004],[-d*.017,.042,-.006,.0007]],6,5)
    }
    b.bead(gold,[0,0,-.01],.006,8)
  }))
  // Printed silk gathered on one side.
  neckline(b,s.cloth)
  b.place([0,.557,-.023],[.084,0,.104],()=>{
    b.grid(s.cloth,44,12,(u,v,i,j)=>{
      const a=u*tau,w=.11+.024*sin(PI*v),r=.087+.033*sin(PI*v)+.007*cos(3*tau*v+a)
      return [w*sin(a),v*.109-.056+.022*sin(a+.21*v),-r*cos(a),.69+.29*v+.14*cos(3*tau*v+a),(i+Math.floor(j/2))%7===0?s.trim:s.cloth]
    },true)
    for(const d of sides)b.bead(s.cloth,[-.081+d*.027,-.037,-.119],[.029,.073,.029],9,d*.44)
  })
  b.bead(s.trim,[-.083,.541,-.166],.034,10)
}
function porter(b:Sculpt,m:Coat,s:Style){
  lapels(m,s.trim,'#9d844e',parchment)
  collar(b,m,parchment,'#d6b996')
  m.panel(s.cloth,[[.239,0,0],[.281,-.03,.03],[.465,-.018,.018],[.49,-.033,.033],[.531,-.019,.019]],.026)
  for(const d of sides){
    slashPocket(m,d,s.trim)
    m.seam('#93784e',[[d*.069,.126],[d*.112,.164],[d*.154,.207]],.003,.023)
  }
  m.seam('#142c31',[[0,.01],[0,.113],[0,.213]],.004,.011)
  m.stud(0,.192,.014)
  m.stud(0,.094,.014)
  m.panel(s.trim,[[.334,.071,.149],[.359,.065,.156],[.37,.07,.15]],.013)
  b.place([.117,.394,m.front(.117,.394,.026)],[0,-.56,0],()=>b.metal(()=>{
    b.box(gold,[0,0,0],[.073,.03,.012])
    b.box('#284539',[0,0,-.007],[.053,.019,.004])
    for(let i=0;i<4;i++)b.box(glint,[i*.01-.015,0,-.011],[.005,.011,.003])
  }))
  // Two keys on the watch chain, lying against the pocket.
  m.seam(gold,[[-.121,.356],[-.092,.307],[-.041,.292],[0,.321]],.003,.021)
  b.place([-.121,.338,m.front(-.121,.338,.032)],[0,.512,.14],()=>b.metal(()=>{
    b.rim(gold,[0,0,0],.018,.018,.003,15)
    for(const d of sides)b.place([d*.008,-.019,d*.002],[0,0,d*.32],()=>{
      b.box(glint,[0,-.023,0],[.008,.056,.005])
      b.box(gold,[d*.006,-.044,0],[.014,.014,.007])
    })
  }))
}
function guard(b:Sculpt,m:Coat,s:Style){
  m.panel(s.cloth,[[.391,0,0],[.456,-.053,.053],[.568,-.062,.062]],.016)
  collar(b,m,s.trim,s.wool)
  m.seam(ink,[[0,.032],[0,.197],[0,.375],[0,.45]],.006,.012)
  for(let n=0;n<5;n++)m.stud(-.012,.077+.08*n,.008,'#acacac')
  for(const d of sides){
    m.panel(s.trim,[[.247,d*.098,d*.107],[.272,d*.059,d*.139],[.354,d*.053,d*.143],[.372,d*.061,d*.14]],.011)
    m.seam(s.wool,[[d*.057,.343],[d*.101,.327],[d*.141,.343]],.004,.018)
    m.stud(d*.101,.344,.007,'#bdb992')
    m.seam('#922f43',[[d*.065,.558],[d*.063,.52],[d*.041,.423],[.021,.356],[.074,.333]],.008,.038)
  }
  badge(b,m,.082,'#385d74',true)
}
function anorak(b:Sculpt,m:Coat,s:Style){
  b.bead(s.trim,[0,.489,.104],[.167,.14,.072],15)
  m.panel(s.trim,[[.03,-.148,.148],[.146,-.159,.159],[.162,-.138,.138]],.008)
  for(const d of sides){
    m.panel(s.cloth,[[.245,0,0],[.293,0,d*.089],[.336,d*.074,d*.151],[.371,d*.149,d*.169]],.017)
    m.seam(parchment,[[0,.237],[d*.083,.286],[d*.156,.328]],.006,.021)
    m.seam(s.trim,[[d*.063,.519],[d*.071,.457],[d*.072,.397]],.008,.033)
    m.stud(d*.072,.396,.01,s.cloth)
  }
  neckline(b,s.trim,.129)
  band(b,s.trim,.537,.138,.13,.056)
  m.seam(ink,[[0,.014],[0,.111],[0,.26],[0,.381],[0,.479],[0,.531]],.009,.022)
  b.metal(()=>b.box(glint,[0,.441,m.front(0,.441,.037)],[.018,.042,.009]))
}
function bakery(b:Sculpt,m:Coat,s:Style){
  collar(b,m,s.trim,'#c86342')
  m.panel(s.cloth,[[.326,-.093,.093],[.396,-.094,.094],[.457,-.074,.074],[.526,-.032,.032]],.008)
  for(let k=0;k<5;k++){
    const y=.385+k*.024,x=.083-k*.009
    m.seam('#8f4032',[[-x,y],[0,y],[x,y]],.003,.016)
  }
  m.panel('#324e5b',[[-.071,-.151,.151],[.085,-.173,.173],[.173,-.16,.16],[.392,-.102,.102]],.017)
  for(const d of sides){
    m.seam('#2c4051',[[d*.089,.371],[d*.101,.438],[d*.117,.501],[d*.091,.55]],.017,.021)
    m.seam('#bc7652',[[d*.079,.367],[d*.09,.438],[d*.106,.5],[d*.083,.55]],.002,.038)
    m.stud(d*.088,.377,.009)
  }
  m.seam(s.cloth,[[-.152,.162],[0,.143],[.152,.163]],.013,.027)
  // A sprig of wheat stitched into the bib.
  b.place([0,.302,m.front(0,.302,.024)],[0,0,-.12],()=>{
    b.stroke('#dfb375',[[0,-.059,0,.002],[0,-.019,0,.002],[0,.049,0,.002]],6,5)
    for(const d of sides)for(let j=0;j<4;j++)b.bead(s.cloth,[d*.011,-.023+j*.018,-.001],[.006,.015,.003],6,-d*.63)
  })
  for(let j=0;j<15;j++){
    const x=.09*sin(j*1.652),y=.198+.038*cos(j*3.87)
    b.bead('#afa596',[x,y,m.front(x,y,.023)],[.002+.003*sin(j)**2,.003,.001],5)
  }
}
function worker(b:Sculpt,m:Coat,s:Style){
  m.panel(s.cloth,[[.012,-.042,.042],[.161,-.053,.053],[.337,-.061,.061],[.474,-.074,.074],[.554,-.064,.064]],.016)
  // Woven check inside a faded chore coat.
  for(let i=0;i<11;i++){
    const y=.05+.043*i,x=.041+y*.042
    m.seam(i%2?'#633639':'#d9995c',[[-x,y],[0,y],[x,y]],i%2?.007:.002,.021)
  }
  for(const d of sides){
    m.seam('#873633',[[d*.018,.027],[d*.023,.208],[d*.033,.368],[d*.038,.49]],.009,.024)
    m.seam(s.trim,[[d*.047,.024],[d*.055,.16],[d*.062,.337],[d*.076,.471]],.006,.019)
    m.panel(s.trim,[[.23,d*.071,d*.14],[.252,d*.065,d*.157],[.36,d*.062,d*.16]],.014)
    m.seam(s.wool,[[d*.065,.347],[d*.12,.348],[d*.158,.346]],.004,.021)
    slashPocket(m,d,s.trim)
    m.stud(d*.141,.331,.009,'#c0a474')
  }
  for(let i=0;i<2;i++){
    const x=-.092-i*.02
    b.stroke(i?'#913838':'#efa531',[[x,.358,m.front(x,.358,.014),.007],[x-.007,.431-i*.029,m.front(x,.434,.015),.008]],4,7)
  }
  collar(b,m,s.trim,s.wool)
  for(let j=0;j<4;j++)m.stud(.061,.056+j*.105,.009,'#c9b18e')
}
// Separate folds of the same knitted scarf. Leave room under a turned
// jaw for speech. The top layer gives a little as the chin settles on it.
function muffler(b:Sculpt,f:Figure,s:Style){
  const fold=f.extras.muffler=joint(f.torso)
  const direction=sin(3*s.seed)>0?1:-1
  const contrast=new Color(s.cloth).lerp(new Color(s.trim),.223)
  const body=new Color(s.trim),line=contrast.clone().lerp(new Color(parchment),.416)
  const thread=new Color()
  const round=[
    [.071,-.042,.64],[.121,-.046,.65],[.147,-.042,.76],[.16,-.036,.87],
    [.166,-.027,.91],[.17,-.015,.95],[.169,.001,1],[.166,.012,.88],
    [.163,.024,.95],[.156,.034,1],[.14,.043,.94],[.104,.048,.84],
    [.076,.046,.64],[.062,.039,.48],[.061,.008,.43],
  ]
  for(const d of sides){
    const upper=d>0
    const build=()=>b.surface(.018,.94,()=>b.grid(s.trim,64,round.length-1,(u,v,i,j)=>{
      const [r,h,k]=round[j],a=u*tau,side=sin(a),front=cos(a)
      const roll=.0029*cos(2.1*tau*v+.97*side)+.0024*cos(5*a+v*1.96)
      const radius=r+roll+(upper?-.008:.003)*smooth(.07,.14,r)
      const sweep=(upper?.009:.024)*side*d*direction+.004*sin(3*a+v*2.13)
      const fall=(upper?.027:.037)*front+.003*cos(2*a) - (upper?.009*smooth(.152,.074,r):0)
      const y=(upper?.575:.517)+h+sweep-fall
      const clean=upper?body:contrast
      const pin=i%16===0||i%16===3
      thread.copy(clean)
      if(j===(upper?4:8))thread.lerp(line,.581)
      else if(pin)thread.lerp(upper?contrast:body,.39)
      const dye=k*(.919+.038*cos(32*a+v*.7)+.044*sin(4*a+v*8))
      return [side*radius,y,-.009-front*radius*1.092,dye,thread]
    },true))
    if(upper)b.flex(fold,.441,.572,build)
    else build()
  }
}

function coatFront(b:Sculpt,f:Figure,m:Coat,s:Style){
  const {outfit,wool,trim,cloth}=s
  if(outfit==='vera')return tailorJacket(b,m,s)
  if(outfit==='leon')return porter(b,m,s)
  if(outfit==='june')return guard(b,m,s)
  if(outfit==='kit')return anorak(b,m,s)
  if(outfit==='inez')return bakery(b,m,s)
  if(outfit==='frank')return worker(b,m,s)
  for(const d of sides)slashPocket(m,d,trim)
  if(outfit==='blazer'||outfit==='pea'){
    lapels(m,trim,wool,outfit==='pea'?cloth:parchment)
    neckline(b,outfit==='pea'?cloth:parchment,.12)
    for(let j=0;j<2;j++)m.stud(0,.088+j*.103,.011)
    if(outfit==='pea'){
      for(const d of sides)for(let j=0;j<3;j++)m.stud(d*.064,.084+j*.104,.012,'#bfa879')
    }else m.panel(cloth,[[.236,0,0],[.266,-.026,.026],[.474,-.016,.016],[.511,-.032,.032]],.021)
  }else if(outfit==='parka'){
    muffler(b,f,s)
    m.seam(ink,[[0,.014],[0,.151],[0,.294],[0,.449]],.006,.009)
    for(let j=0;j<3;j++){
      const y=.229+j*.091
      m.seam('#593939',[[-.043,y],[0,y-.006],[.043,y]],.009,.014)
      b.bead('#cca671',[0,y-.005,m.front(0,y,.021)],[.011,.037,.01],8,-.14)
    }
  }else{
    neckline(b,trim,.115)
    if(outfit==='cardigan'){
      m.panel(cloth,[[.23,0,0],[.401,-.066,.066],[.49,-.08,.08],[.54,-.067,.067]])
      for(const d of sides)m.seam(trim,[[0,.213],[d*.043,.326],[d*.08,.471],[d*.071,.54]],.012,.014)
    }
    for(let i=0;i<6;i++){
      const y=.046+.076*i
      if(outfit==='quilt')m.seam(trim,[[-.149,y+.01],[-.088,y],[0,y-.008],[.088,y],[.149,y+.01]],.004,.009)
      if(outfit!=='cardigan'||i<3)m.stud(0,y,.009,'#cca773')
    }
    if(outfit==='varsity')for(const d of sides){
      m.seam(cloth,[[d*.008,.383],[d*.079,.42],[d*.148,.471]],.014,.012)
      m.seam(trim,[[d*.008,.352],[d*.083,.391],[d*.154,.444]],.012,.012)
    }
  }
}
function sleeves(b:Sculpt,a:Arm,s:Style,cane:boolean,winter:boolean){
  const {outfit,trim,cloth,wool,skin:{base},breadth}=s
  if(!cane){
    a.index=joint(a.wrist)
    a.palmScale=breadth
  }
  sleeve(b,a,{grip:cane?caneGrip:undefined,cloth:outfit==='varsity'?trim:wool,bareHands:!winter,glove:winter?gloves(s):base,cuff:trim,broad:breadth,braid:outfit==='leon'||outfit==='vera'?gold:undefined})
  if(winter)seams(b,a,s,cane)
  const d=a.side
  if(outfit==='varsity'||outfit==='kit')b.on(a.upper,()=>{
    for(let i=0;i<2;i++)band(b,i?parchment:cloth,-.107-i*.034,.079*breadth,.079*breadth,.023)
  })
  if(outfit==='june'||outfit==='frank')b.on(a.upper,()=>b.place([d*.066*breadth,-.123,.002],[0,-d*PI/2,0],()=>{
    if(outfit==='june'){
      b.bead(trim,[0,0,-.001],[.045,.058,.009],10)
      b.rim('#cab48a',[0,0,-.009],.038,.051,.003,16)
      for(const k of [-1,0,1])b.box(parchment,[k*.015,-.003,-.011],[.007,.039,.003])
      b.stroke(parchment,[[-.024,.02,-.012,.003],[0,.032,-.012,.004],[.024,.02,-.012,.003]],4,5)
    }else{
      b.bead(trim,[0,-.109,0],[.051,.057,.011],10)
      b.rim(wool,[0,-.109,-.008],.046,.054,.003,14)
    }
  }))
  if(outfit==='inez')b.on(a.elbow,()=>band(b,cloth,-.18,.069,.068,.063))
}

export function tailor(part:Identity,winter=false,s=style(part)){
  const width=s.breadth*.211,depth=s.breadth*.162
  const fig=new Figure({
    role:'local',scale:s.scale,seed:s.seed,head:[0,.768,-.021],shoulder:width-.013,hunch:s.hunch,hipWidth:.089*s.breadth,
    habit:part.activity==='nap'?'pocket':part.activity==='rest'?
      (['hem','pocket','lapel','hands'] as const)[(part.look>>>5)%4]:'hands',
    dress(b,f){
      b.on(f.torso,()=>{
        b.skin(.036,.147,()=>b.loft(s.skin.base,[[.499,.078,.073],[.593,.063,.07,-.008],[.679,.068,.062,-.021],[.713,.064,.059,-.026]],18))
        // Only the padded outside of the coat gathers on a packed
        // bench. Do not narrow the skull, shoulders or the face.
        const padding=f.extras.padding=joint(f.torso)
        b.accent(padding,(x,y)=>smooth(.12,.198,Math.abs(x))*smooth(.166,.369,y),()=>{
          const m=coat(b,s.wool,null,width,width-(s.breadth>.96?.012:.024),depth,s.outfit==='vera'?.147:.092)
          coatFront(b,f,m,s)
          if(winter)neckwear(b,m,s)
        })
      })
      f.head.scale.set(...s.head)
      b.on(f.head,()=>{
        face(b,f.head,f.portrait,'local',s.skin)
        hair(b,f,s)
        if(winter)headwear(b,s)
      })
      for(const arm of f.sleeves)sleeves(b,arm,s,arm.side===caneSide(part),winter)
      boots(b,f,s.trousers,s.leather,s.breadth,winter)
      belongings(b,f,part)
      fare(b,f,part)
      if(part.cane)stick(b,f)
    },
  })
  const performance=new Performance(part,winter,s.skin.slant)
  performance.travel(fig,0,.3,false)
  fig.update(0,.3)
  return {fig,role:part.name,performance,cane:part.cane}
}
