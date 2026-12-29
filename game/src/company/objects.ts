import type {Figure} from '../passengers/figure'
import {smooth} from '../core/math'
import {sides,tau,type Sculpt,type Side,type Point,type Knot} from '../passengers/sculpt'
import {band,gold} from '../passengers/tailor'
import {margin} from './sketch'
import type {Activity,Identity} from './casting'

const {PI,sin,cos}=Math
const paper='#f4dfb3',black='#1a2231',red='#b63137',blue='#276687',steel='#aebabc',cream='#fff3cc'
const colors=['#246a74','#6e2447','#b6482b','#2d4273','#3a564c','#73372d']

// These are the actual edges the hand holds, in the object's own frame.
// The page faces +Z, toward the reader. Negative Z is visible to a person
// standing in front. All dimensions are local metres, as in the coat rig.
export interface Edge {
  half:number
  y:number
  z?:number
  hand?:Side
  round?:boolean
}
export const edges:Partial<Record<Activity,Edge>>={
  swatch:{half:.071,y:-.021,hand:-1},
  diagram:{half:.081,y:-.019,hand:-1},
  sketch:{half:.086,y:-.019,hand:-1},
  recorder:{half:.035,y:-.023,hand:1,round:true},
  rolls:{half:.08,y:-.019,hand:-1,round:true},
  seeds:{half:.052,y:-.021,hand:1},
  reader:{half:.118,y:-.021,z:.018,hand:-1},
  cup:{half:.041,y:-.004,round:true},
  transfer:{half:.061,y:-.006},
  phone:{half:.04,y:-.013},
  photo:{half:.067,y:-.016},
}
export function caneSide(part:Identity):Side|undefined{
  if(!part.cane)return
  const edge=edges[part.activity]
  return edge&&(edge.hand??(part.look%2?1:-1))>0?-1:1
}
export const penTip:Point=[-.058,-.108,-.01]

function mark(b:Sculpt,c:string,x:number,y:number,z:number,w:number,h:number){
  b.grid(c,1,1,(u,v)=>[x+w*(u-.5),y+h*(v-.5),z],false,z>0)
}
function type(b:Sculpt,x:number,y:number,z:number,w:number,n:number,gap:number,c='#846958'){
  for(let i=0;i<n;i++){
    const row=w*(i%6===5?.43:.92+.06*cos(i*3.8))
    const left=x-w*.5+(i%6===0?.09:0)*w
    const split=.26+.16*sin(i*4.45)
    mark(b,c,left+row*split*.5,y-gap*i,z,row*split,gap*.28)
    mark(b,c,left+row*(1+split)*.5,y-gap*i,z,row*(.92-split),gap*.28)
  }
}
function trace(b:Sculpt,c:string,z:number,path:[number,number][],r=.0015){
  const ink=path.map(([x,y])=>[x,y,z,r] as Knot)
  b.stroke(c,ink,(ink.length-1)*2,4)
}
function wool(b:Sculpt,f:Figure){
  const holder=f.extras.item
  b.box('#763b32',[0,0,-.01],[.145,.171,.014])
  b.box(paper,[0,0,.003],[.138,.166,.013])
  // Samples in a fabric fan. Each card keeps its own bias and selvedge.
  for(const [j,c] of ['#184339','#d06035','#713557','#6aaea7'].entries())b.place(
    [0,.012+j*.013,.012+.003*j],[0,0,(j-1)*.078],()=>{
      b.box(c,[0,-.032,0],[.136,.111,.004])
      mark(b,cream,0,-.079,.0025,.116,.002)
    })
  f.extra(b,'sample',holder,[-.054,.062,.025],()=>{
    b.place([.054,-.034,0],[0,0,0],()=>{
      b.box('#bf535c',[0,0,0],[.135,.116,.003])
      for(const d of sides)for(let i=-3;i<=3;i++){
        b.place([0,0,0],[0,0,d*.67],()=>mark(b,'#f4a07d',i*.013,0,.0023+(d+1)*.0002,.004,.079))
      }
      mark(b,'#e7a448',0,-.051,.003,.116,.003)
    })
  })
  b.metal(()=>b.bead(gold,[-.054,.062,.027],[.008,.008,.007],9))
  // The tape drapes over the top of the fan. A second fold gives a
  // glimpse of the marks when looking down the aisle.
  b.place([0,0,0],[0,0,-.204],()=>{
    b.grid('#e8af33',1,9,(u,v)=>[.012+.026*(u-.5),.093+.016*sin(PI*v),.0075+.0285*cos(PI*v)])
  })
  for(const side of sides)b.place([0,0,0],[0,0,-.204],()=>{
    const z=side>0?.036:-.021
    b.box('#e8af33',[.012,-.013,z],[.026,.212,.002])
    for(let j=0;j<28;j++){
      const w=j%4?.006:.013
      mark(b,'#5a311c',w*.5,.082-.007*j,z+side*.0016,w,.00135)
    }
    b.metal(()=>b.box(gold,[.012,-.114,z],[.028,.01,.004]))
  })
}
function steps(b:Sculpt){
  b.box('#e5c99a',[0,0,0],[.164,.218,.002])
  mark(b,paper,0,.003,.0016,.155,.197)
  mark(b,red,0,.091,.0022,.124,.006)
  mark(b,'#d0af87',0,-.004,.0023,.156,.0033)
  for(let i=0;i<5;i++){
    const x=[-.039,.034,.042,-.019,-.052][i],y=[-.067,-.046,.013,.045,.071][i]
    b.place([x,y,.003],[0,0,(i>2?1.42:.16)+(i%2?-.27:.05)],()=>{
      const c=i%2?blue:red
      b.bead(c,[0,.006,.001],[.008,.014,.001],8)
      b.bead(c,[0,-.012,.001],[.006,.005,.001],7)
    })
  }
  for(const [x,y,angle] of [[-.004,-.053,-1.34],[.037,-.017,-.034],[.006,.032,1.15]]){
    b.place([x,y,.004],[0,0,angle],()=>{
      trace(b,'#967656',.001,[[0,-.013],[.001,0],[0,.014]])
      trace(b,'#967656',.001,[[-.006,.007],[0,.015],[.006,.007]])
    })
  }
  mark(b,red,0,.087,-.0016,.123,.013)
  mark(b,blue,0,-.002,-.0016,.157,.002)
  type(b,0,.064,-.0016,.117,8,.007)
  type(b,0,-.024,-.0016,.117,6,.008)
  for(const d of sides)b.rim(blue,[d*.024,-.081,-.002],.019,.013,.0016,11)
}
function drawing(b:Sculpt,f:Figure){
  b.box('#8e2f33',[0,0,-.009],[.178,.217,.018])
  b.box(paper,[0,0,.0035],[.17,.212,.008])
  mark(b,cream,0,0,.0081,.166,.205)
  mark(b,'#4d222d',-.068,0,-.0187,.012,.213)
  mark(b,'#edca94',.017,.031,-.0187,.082,.058)
  b.rim(red,[.017,.031,-.019],.021,.021,.002,12)
  mark(b,red,.017,.031,-.0196,.039,.003)
  b.metal(()=>{
    for(let k=-5;k<=5;k++)b.place([.014*k,.106,-.005],[0,PI/2,0],()=>b.rim('#574236',[0,0,0],.017,.013,.0025,9))
  })
  // June's mother, perched on the folding table beneath two dryers.
  const z=.009,pencil='#664b41'
  for(const x of [-.052,.049]){
    b.rim('#99816a',[x,.041,z],.021,.02,.0017,12)
    b.rim('#ad9979',[x,.041,z],.015,.014,.001,10)
    mark(b,'#c1af90',x,.074,z,.042,.003)
  }
  trace(b,pencil,z,[[-.074,-.028],[-.037,-.029],[.014,-.031],[.036,-.031]])
  trace(b,pencil,z,[[-.063,-.037],[-.064,-.053],[-.063,-.084]])
  b.bead('#725245',[-.006,.058,.009],[.019,.021,.002],11)
  b.bead(cream,[-.001,.052,.01],[.014,.017,.0018],9)
  b.bead(pencil,[-.019,.071,.01],[.011,.011,.002],8)
  trace(b,pencil,.012,[[-.012,.059],[.004,.064],[.012,.054],[.017,.048],[.012,.047],[.01,.038],[.001,.036]],.0011)
  trace(b,pencil,.012,[[-.013,.045],[-.01,.032],[-.024,.019],[-.027,-.021],[-.011,-.03],[.013,-.029],[.027,-.022],[.008,.026],[-.001,.032]],.0017)
  trace(b,pencil,.012,[[-.019,.018],[-.021,-.001],[.023,-.014],[.032,-.002]])
  trace(b,pencil,.012,[[.021,-.024],[.041,-.034],[.027,-.078],[.04,-.084]])
  trace(b,pencil,.012,[[-.013,-.029],[.025,-.041],[.008,-.066],[.014,-.077]])
  for(let i=0;i<8;i++)trace(b,pencil,.012,[[-.019,.012-i*.004],[-.012,.019-i*.004]],.00084)
  for(const d of sides){
    mark(b,pencil,d*.006,.054,.013,.004,.002)
    trace(b,'#997644',.013,[[d*.014,.052],[d*.021,.079]],.00135)
  }
  margin(b,f)
  f.extra(b,'pencil',f.sleeves[1].wrist,penTip,()=>{
    b.place([0,0,0],[-.526,0,-.605],()=>{
      b.loft('#e29b2a',[[0,0,0],[.019,.005,.005],[.134,.005,.005]],7,(p,_a,j)=>{
        p[4]=j===0?'#423129':j===1?'#ffd193':'#f3a12a'
      })
      b.bead(black,[0,.001,0],[.0017,.004,.0017],5)
      b.metal(()=>band(b,steel,.132,.006,.006,.014,0,.001,8))
      b.bead('#c55246',[0,.141,0],[.005,.009,.005],7)
    })
  })
}
function recorder(b:Sculpt,f:Figure){
  b.surface(.11,.07,()=>{
    b.box('#242835',[0,-.004,0],[.072,.132,.041],.009)
    b.box('#343944',[0,-.003,.021],[.067,.121,.008])
    b.box('#141923',[0,.028,.027],[.055,.042,.004])
    b.light(.23,()=>mark(b,'#81b8a4',0,.028,.0294,.048,.034))
    for(const y of [.022,.03])mark(b,'#193747',-.019,y,.0298,.005,.004)
    f.extra(b,'meter',f.extras.item,[-.014,.028,.03],()=>{
      for(const d of sides)mark(b,'#164038',.015,d*.004,.0008,.029+d*.004,.0048)
    })
    b.metal(()=>{
      b.rim(steel,[0,-.025,.026],.019,.019,.004,12)
      for(const d of sides)b.box(steel,[d*.036,.02,0],[.006,.033,.012])
    })
    b.bead(red,[0,-.025,.028],[.013,.013,.004],9)
    for(let i=0;i<8;i++)mark(b,'#0a111d',0,-.011+.006*i,-.021,.041,.0027)
    for(const d of sides)b.place([d*.012,.06,0],[0,0,-d*.45],()=>{
      b.metal(()=>b.loft(steel,[[0,.013,.014],[.016,.014,.014],[.019,.017,.017],[.046,.016,.016],[.054,.01,.01],[.055,0,0]],12))
      for(let i=0;i<4;i++)band(b,'#4c5a63',.024+i*.006,.0176,.0176,.0038,0,.0004,12)
      for(const j of sides)b.box('#767e82',[0,.033,j*.018],[.008,.03,.002])
    })
    b.light(.64,()=>b.bead('#ff4142',[.021,.042,-.021],.004,7))
    b.stroke('#343340',[[.025,-.058,0,.003],[.034,-.103,.013,.004],[.014,-.116,.014,.004],[.019,-.068,0,.003]],10,5)
  })
}
function packageRolls(b:Sculpt){
  // A kraft bag with gussets in the sides. The mouth is irregular but
  // shares a seam with a darker inside face so the fold reads from above.
  const edge:[number,number][]=[
    [-.088,-.061],[-.05,-.06],[-.018,-.063],[.029,-.058],[.073,-.06],[.088,-.056],
    [.076,-.006],[.089,.059],[.03,.06],[-.025,.062],[-.082,.058],[-.076,.005],
  ]
  for(const d of sides)b.grid(d<0?'#865032':'#d39758',edge.length,4,(_u,v,i,j)=>{
    const [x,z]=edge[i]
    const k=(.92+.079*v)*(d<0?.976:1)
    return [x*k,-.115+.212*v+(j===4?.009*sin(i*19.41):.002*cos(i*2.37)),z*k,.93+.07*cos(i*2.34+j)]
  },true,d<0)
  b.box('#b67444',[0,-.106,0],[.159,.023,.105])
  b.box('#74402e',[0,.024,0],[.153,.022,.102])
  // Folded paper lining and two crusted split rolls.
  for(const d of sides){
    b.place([d*.039,.069,.001],[.125,d*.36,-d*.119],()=>{
      b.loft('#cd7135',[[0,.038,.04],[.028,.042,.045],[.063,.039,.041],[.085,.032,.033],[.094,.018,.023],[.1,0,0]],14,(p,a,j)=>{
        p[3]=.949+.073*cos(a*4+j*1.699)
      })
      for(let i=0;i<3;i++){
        const y=.04+i*.017
        b.stroke('#efb461',[[-.031,y-.007,-.021,.001],[-.007,y-.002,-.04,.007],[.022,y+.006,-.03,.006],[.036,y+.011,-.009,.001]],8,5)
      }
      for(let j=0;j<9;j++){
        const a=j*2.4,r=Math.sqrt(j+1)*.0087
        b.bead('#ffd890',[sin(a)*r,.099-r*.46,cos(a)*r],[.0018,.0016,.0037],5,j*2.27)
      }
    })
    for(const reverse of [false,true])b.grid(paper,8,3,(u,v,i)=>[
      d*(.069+.011*sin(PI*v)+.004*cos(i*2.13)),.039+v*(.067+.009*cos(i*1.33)),
      .049*(u*2-1)-.002*sin(v*2.8),.89+.086*cos(i*2.09),
    ],false,reverse)
  }
  b.bead('#f4da9b',[0,-.006,-.062],[.053,.059,.008],14)
  b.rim('#8d3d26',[0,-.006,-.068],.046,.051,.0024,18)
  trace(b,'#a54926',-.071,[[0,-.043],[0,.024]],.0028)
  for(const d of sides)for(let i=0;i<4;i++)b.bead('#b65a2d',[d*.012,-.019+i*.012,-.071],[.012,.004,.0015],7,d*.5)
  for(let i=0;i<2;i++)b.place([0,-.068,.001],[PI/2,0,0],()=>b.rim('#9b4826',[0,0,i*.006],.1,.083,.002,17))
}
function packet(b:Sculpt){
  b.box('#e7ca8e',[0,0,0],[.106,.142,.009])
  for(const d of sides){
    const z=d*.005
    mark(b,'#f2daa5',0,.002,z,.099,.127)
    mark(b,'#244936',0,.035,z*1.12,.098,.018)
    mark(b,'#b14226',0,-.054,z*1.12,.099,.01)
    b.bead('#74502c',[0,.055,z],[.007,.007,.002],9)
    for(const a of sides)mark(b,paper,a*.019,.035,z*1.26,.021,.003)
    if(d<0){
      trace(b,'#295437',-.007,[[-.015,-.048],[-.004,-.013],[.004,.006],[.001,.019]])
      for(let i=0;i<3;i++)for(const k of sides){
        const y=-.033+.019*i
        b.bead(i%2?'#4c753a':'#709239',[k*.017,y,-.007],[.009,.019,.002],8,-k*.98)
        trace(b,'#bad16b',-.009,[[0,y-.009],[k*.026,y+.006]],.00092)
      }
    }else type(b,0,.01,.007,.074,7,.007)
  }
}
function novel(b:Sculpt,f:Figure,c:string){
  b.box(c,[0,0,-.005],[.029,.193,.031])
  for(const d of sides)b.place([0,0,0],[0,-d*.171,0],()=>{
    b.box(c,[d*.06,0,-.011],[.122,.189,.007])
    b.box('#efd6ab',[d*.062,0,-.002],[.114,.182,.02])
    mark(b,cream,d*.062,0,.0085,.113,.18)
    type(b,d*.06,.065,.009,.084,18,.007)
    mark(b,c,d*.062,-.077,.009,.015,.0035)
    mark(b,gold,d*.061,.022,-.0149,.075,.024)
    b.rim(gold,[d*.061,-.029,-.016],.019,.019,.0018,14)
  })
  f.extra(b,'leaf',f.extras.item,[0,0,.003],(b,leaf)=>{
    const corner=f.extra(b,'corner',leaf,[.032,0,0],()=>{})
    b.accent(corner,x=>smooth(.022,.085,x),()=>{
      for(const d of sides){
        b.grid(paper,11,8,(u,v)=>[.002+.114*u,.181*(v-.5),.0005*d],false,d>0)
        for(let i=0;i<18;i++){
          const start=.017+.008*Number(i%7===0),width=(i%7===6?.052:.082)+.002*sin(d*i*.918)
          b.grid('#836753',7,1,(u,v)=>[start+u*width,.068-.0074*i+v*.0019,.0014*d],false,d>0)
        }
        mark(b,c,.06,-.078,.0012*d,.012,.003)
      }
    })
  })
  b.box('#ad3a32',[.004,-.078,.009],[.017,.081,.002])
}
function coffee(b:Sculpt,c:string){
  b.loft(cream,[[-.072,0,0],[-.072,.033,.033],[-.071,.034,.034],[.061,.045,.045],[.063,.045,.045]],20)
  b.loft(c,[[-.041,.038,.038],[.029,.045,.045]],22)
  band(b,'#efe0b8',-.037,.039,.039,.006)
  b.bead('#f4d49c',[0,-.004,-.041],[.018,.018,.002],11)
  b.bead(c,[.007,.001,-.043],[.015,.015,.002],10)
  b.loft('#e4ddd3',[[.058,.043,.043],[.06,.05,.05],[.067,.049,.049],[.069,.043,.043],[.08,.042,.042],[.083,.04,.04],[.083,.032,.032],[.076,.03,.03],[.076,0,0]],20)
  b.bead(black,[0,.083,.035],[.009,.001,.0035],8)
}
function mobile(b:Sculpt,c:string,f:Figure){
  b.surface(.22,.04,()=>{
    b.box(c,[0,0,0],[.08,.149,.015])
    b.box(black,[0,0,.008],[.076,.142,.003])
    b.light(.15,()=>{
      mark(b,'#609a99',0,.001,.01,.069,.122)
      for(let i=0;i<5;i++)mark(b,'#98c2af',0,-.043+.021*i,.0104,.069,.0034)
      for(let i=0;i<3;i++)mark(b,'#c3d1ad',-.021+.021*i,0,.0106,.0039,.117)
      trace(b,'#fbe4aa',.011,[[-.021,-.053],[-.02,-.024],[0,-.017],[.001,.012],[.021,.027],[.021,.046]],.0017)
      f.extra(b,'pin',f.extras.item,[0,0,.012],()=>b.bead('#a03242',[0,0,0],[.005,.005,.001],7))
      mark(b,steel,0,-.066,.0105,.021,.002)
    })
    b.box('#4d4548',[-.016,.048,-.009],[.036,.035,.006])
    for(const d of sides){
      b.bead('#111325',[-.016+d*.008,.048+d*.008,-.011],[.008,.008,.004],9)
      b.bead('#6f7388',[-.018+d*.008,.049+d*.008,-.015],[.002,.002,.001],6)
    }
    b.bead(cream,[-.008,.039,-.013],.003,7)
    b.metal(()=>b.box(steel,[-.04,.01,0],[.003,.039,.006]))
  })
}
function snapshot(b:Sculpt){
  b.box('#fff2d4',[0,0,0],[.134,.106,.003])
  mark(b,'#76a7bb',0,.008,.002,.119,.076)
  b.bead('#fadb99',[.036,.023,.002],[.013,.013,.001],10)
  for(let i=0;i<7;i++){
    const h=.017+.016*cos(i*4.38)
    mark(b,'#445972',-.049+i*.016,-.01+h*.5,.003,.016,h)
  }
  mark(b,'#39547d',0,-.02,.0032,.119,.021)
  for(const d of sides){
    const x=d*.023,y=d*.006
    b.bead('#623b39',[x,y+.014,.003],[.012,.015,.001],8)
    b.bead('#dd966a',[x,y+.01,.004],[.01,.012,.001],8)
    b.bead(d>0?red:paper,[x,-.014,.004],[.017,.017,.001],8)
  }
  trace(b,'#7f6e73',-.002,[[-.049,-.021],[-.033,-.012],[-.034,-.018],[-.009,-.01],[.004,-.018],[.026,-.011]],.0008)
}
function transfer(b:Sculpt){
  b.box('#e0c889',[0,0,0],[.125,.067,.002])
  for(const d of sides){
    mark(b,red,.045,0,d*.0015,.018,.064)
    mark(b,blue,-.018,.02,d*.0015,.076,.009)
    for(let i=0;i<9;i++)mark(b,'#73513f',.028,-.026+i*.0066,d*.0016,.002,.0037)
    type(b,-.017,.009,d*.0016,.073,5,.007)
    b.bead(black,[.045,-.015,d*.001],[.005,.005,.0015],8)
  }
}
function watch(b:Sculpt,f:Figure,part:Identity){
  const a=f.sleeves[0]
  const dress=part.name==='Maris'||part.name==='Sid'
  const strap=part.name==='Rose'?'#8f3139':part.name==='Cal'?black:dress?'#60472e':'#3e4d5a'
  const bezel=dress?gold:steel,radius=.069*(a.palmScale??1)
  const field=part.name==='Cal'
  const ink=field?cream:black
  b.on(a.elbow,()=>{
    band(b,strap,-.196,radius,radius,.027)
    for(const d of sides)band(b,dress?'#b68d61':'#455466',-.196+.012*d,radius+.001,radius+.001,.0025)
  })
  const dial=f.extra(b,'dial',a.elbow,[0,-.196,-radius],(b,dial)=>{
    b.metal(()=>{
      b.bead(dress?'#a88346':'#768598',[0,0,0],[.026,.026,.012],14)
      b.rim(bezel,[0,0,-.008],.022,.022,.0033,18)
      b.bead(bezel,[-.026,0,-.004],[.003,.004,.004],7)
    })
    b.bead(field?'#24364b':cream,[0,0,-.009],[.022,.022,.003],14)
    for(let i=0;i<12;i++){
      const x=.017*cos(tau*i/12),y=.017*sin(tau*i/12)
      mark(b,ink,x,y,-.012,i%3?.0016:.003,i%3?.0016:.003)
    }
    f.extra(b,'hour',dial,[0,0,-.013],()=>trace(b,ink,0,[[0,-.002],[0,.01]],.0014))
    f.extra(b,'minute',dial,[0,0,-.014],()=>trace(b,ink,0,[[0,-.003],[0,.016]],.001))
    f.extra(b,'second',dial,[0,0,-.015],()=>trace(b,field?'#ff9462':red,0,[[0,-.005],[0,.018]],.00056))
    b.bead(bezel,[0,0,-.016],.00167,7)
  })
  // A driver-style offset dial is upright when the arm comes across
  // the chest, even if the wearer only turns the wrist part-way.
  dial.rotation.z=PI*2/3
}

export function watchTime(f:Figure,clock:number){
  const e=f.extras
  if(!e.dial)return
  e.hour.rotation.z=tau*(clock%43200)/43200
  e.minute.rotation.z=tau*(clock%3600)/3600
  e.second.rotation.z=tau*Math.floor(clock%60)/60
}

export function belongings(b:Sculpt,f:Figure,part:Identity){
  const {activity,look}=part
  if(activity==='watch')return watch(b,f,part)
  if(!edges[activity])return
  const c=colors[look%colors.length]
  f.extra(b,'item',f.torso,[0,.31,-.318],()=>{
    switch(activity){
      case 'swatch':return wool(b,f)
      case 'diagram':return steps(b)
      case 'sketch':return drawing(b,f)
      case 'recorder':return recorder(b,f)
      case 'rolls':return packageRolls(b)
      case 'seeds':return packet(b)
      case 'reader':return novel(b,f,c)
      case 'cup':return coffee(b,c)
      case 'phone':return mobile(b,c,f)
      case 'photo':return snapshot(b)
      case 'transfer':return transfer(b)
    }
  })
}
