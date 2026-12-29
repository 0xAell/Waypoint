import type {Builder} from '../core/builder'
import type {Entry} from './addresses'
import type {Fixture} from './rooms'
import {PI,brass,chestnut,cream,gold,honey,ink,iron,linen,paper,rod,sides,steel,trim,walnut,wood,type V3} from './joinery'

const stone='#d9c6ae',cobalt='#304563',fire='#a95f37',tarnish='#50695a'
const captions={
  urn:['blue urn','The glaze pools in the thumbprints below each handle.'],
  amphora:['amphora','Dark slip forms two bands around the baked clay.'],
  ribs:['wooden study','The layers turn a little further with every cut.'],
  helix:['spiral model','Each ring projects further than the one below.'],
  blocks:['angular relief','A tilted edge cuts a wedge of shadow across the clay.'],
  armillary:['brass sphere','A tiny sun sits at the intersection of three rings.'],
  hand:['stone hand','Fine marks from the chisel cross the heel of the palm.'],
  flask:['blue flask','The narrow neck kept the good oil from spilling.'],
  bowl:['painted bowl','Gold tiles run in a band around the bowl.'],
  lyre:['small lyre','Seven strings run up to little bronze pegs.'],
  clock:['mantel clock','The tiny hands are set just past three.'],
  chair:['chair model','One piece of steamed timber forms the entire back.'],
  book:['bound diary','A scrap of red ribbon still marks the first page.'],
  lamp:['desk lamp','A ball joint tips the red hood toward the page.'],
  weave:['woven panel','Lengths of brass pass in front of the blue enamel.'],
  mobile:['balance study','A blue weight balances two long arms.'],
  portico:['portico model','Four columns carry a triangular pediment.']
} as const
type Model=keyof typeof captions
const collection=Object.keys(captions) as Model[]
const sets:Record<number,Model[]>={
  165:['urn','book','lyre'],
  248:['weave','lamp','ribs','chair','mobile','clock'],
  283:['blocks','mobile','weave','helix','ribs','chair'],
  421:['amphora','bowl','flask','hand','armillary','lyre','portico'],
  728:['blocks','ribs','mobile'],
  879:['clock','book','flask','lyre','portico','armillary']
}
export function showcase(p:Fixture){
  return p.part==='case'?Math.max(1,Math.round((p.l-.26)/1.421)):1
}
export function exhibit(e:Entry,p:Fixture,index:number){
  const slot=p.part==='case'?index:p.part==='stand'?3:p.part==='display'?4:p.part==='cart'?5:6
  const model=sets[e.id]?.[slot]??collection[(e.id+slot)%collection.length]
  const [name,detail]=captions[model]
  return {model,name,detail}
}
export function study(e:Entry,p:Fixture,d:number){
  if(e.kind!=='gallery'||!['case','display','stand','cart','bureau'].includes(p.part))return
  const n=showcase(p)
  const position=.5+(p.d-d)*Math.sign(p.u)/p.l
  return exhibit(e,p,Math.max(0,Math.min(n-1,Math.floor(n*position))))
}

function vase(b:Builder,blue:boolean){
  const c=blue?'#608594':'#bc8055'
  b.lathe([[0,0],[.207,0],[.207,.039],[.122,.096],[.132,.183],[.285,.39],[.29,.632],
    [.239,.701],[.117,.772],[.128,.915],[.183,.964],[.164,1],[.123,.996],[.079,.866]],c,undefined,undefined,22)
  for(const t of [.321,.579,.662])b.cyl(t===.321?.247:.294,t===.321?.247:.294,.027,ink,[0,t,0],undefined,22)
  for(const s of sides)b.torus(.14,.023,c,[s*.218,.759,0],[0,s>0?0:PI,-PI*.5],PI)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    b.box(.061,.077,.014,gold,[.291*Math.sin(a),.489,.291*Math.cos(a)],[0,a,0])
  }
}

function gesture(b:Builder){
  b.box(.479,.11,.297,iron,[0,.056,0])
  b.box(.443,.029,.259,brass,[0,.119,0])
  b.cyl(.13,.161,.288,stone,[.013,.27,0],[0,0,.081],12)
  b.ball(.196,stone,[0,.509,0],[1,1.214,.567],13)
  b.ball(.079,cream,[-.08,.456,.054],[.965,1.397,.719],10)
  const fingers=[
    [-.129,.608,.332,-.196],[-.041,.627,.388,-.029],[.048,.612,.337,.117],[.131,.576,.264,.235]
  ]
  for(const [x,y,l,a] of fingers){
    const point=(u:number):V3=>[x+l*u*Math.sin(a),y+l*u*Math.cos(a),.019+.076*u*u]
    for(const t of [0,.42,.793]){
      const next=t===0?.42:t===.42?.793:1
      const r=.047-.013*t
      rod(b,point(t),point(next),r,stone)
      b.ball(r,stone,point(next),1,7)
    }
  }
  const joint:V3=[-.233,.512,.097],tip:V3=[-.301,.651,.139]
  rod(b,[-.11,.396,.026],joint,.067,stone)
  b.ball(.068,stone,joint,1,9)
  rod(b,joint,tip,.054,stone)
  b.ball(.054,stone,tip,1,9)
}

function lyre(b:Builder){
  b.lathe([[0,0],[.231,0],[.253,.06],[.167,.119],[.241,.153],[.238,.247],[.149,.293],[0,.299]],chestnut,undefined,undefined,18)
  for(const s of sides){
    const a:V3=[.293*s,.486,0]
    rod(b,[s*.121,.224,0],a,.047,wood)
    rod(b,a,[.219*s,1.01,0],.039,honey)
    b.ball(.052,gold,[.221*s,1.022,0],1,8)
  }
  b.box(.561,.079,.094,walnut,[0,.912,0])
  for(let i=-3;i<=3;i++){
    rod(b,[.031*i,.231,.074],[.054*i,.944,.071],.006,paper)
    b.cyl(.017,.023,.053,brass,[.054*i,.927,.064],[PI*.5,0,0],8)
  }
}

function mantel(b:Builder){
  b.box(.692,.116,.269,iron,[0,.069,0])
  b.box(.73,.039,.294,brass,[0,.144,0])
  b.box(.547,.378,.246,tarnish,[0,.342,0])
  b.cyl(.319,.334,.251,tarnish,[0,.552,0],[PI*.5,0,0],26)
  b.cyl(.278,.287,.049,brass,[0,.552,.137],[PI*.5,0,0],26)
  b.cyl(.248,.254,.036,paper,[0,.552,.163],[PI*.5,0,0],26)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    b.box(.013,.043,.018,iron,[.207*Math.sin(a),.552+.207*Math.cos(a),.188],[0,0,-a])
  }
  rod(b,[0,.552,.201],[.133,.534,.201],.012,ink,true)
  rod(b,[0,.552,.201],[.113,.694,.201],.009,ink,true)
  b.ball(.073,brass,[0,.896,0],1,9)
  for(const s of sides){
    b.cyl(.043,.057,.346,gold,[s*.272,.332,.071],undefined,9)
    b.ball(.051,gold,[s*.276,.506,.073],1,9)
  }
}

function chair(b:Builder){
  for(const s of sides){
    for(const z of [-.189,.159])rod(b,[s*.187,0,z],[s*.151,.433,z],.024,walnut)
    rod(b,[s*.211,.394,-.179],[s*.221,.793,-.208],.022,walnut)
  }
  b.cyl(.23,.232,.053,chestnut,[0,.433,-.015],undefined,18)
  b.cyl(.186,.188,.029,linen,[0,.464,-.014],undefined,18)
  b.torus(.222,.022,walnut,[0,.79,-.205],undefined,PI)
  for(let i=-2;i<=2;i++)b.box(.025,.431,.024,honey,[i*.062,.705,-.183],[-.081,0,0])
}

function notebook(b:Builder){
  b.box(.484,.059,.271,brass,[0,.041,.014])
  b.box(.439,.272,.091,walnut,[0,.146,-.014],[.44,0,0])
  b.box(.651,.823,.13,'#5c3634',[0,.487,.053],[-.227,0,0])
  b.box(.576,.74,.097,paper,[.008,.501,.071],[-.227,0,0])
  b.box(.664,.828,.041,wineRed,[0,.479,.138],[-.227,0,0])
  b.cyl(.043,.039,.827,brass,[-.288,.471,.145],[-.227,0,0],8)
  for(const y of [.139,.713])b.box(.611,.027,.023,gold,[0,y,.169-.226*(y-.48)],[-.227,0,0])
  b.box(.283,.16,.027,walnut,[.023,.553,.164],[-.227,0,0])
  for(let j=0;j<3;j++)b.box(.197-j*.021,.016,.016,gold,[.023,.589-j*.041,.183+j*.01],[-.227,0,0])
  b.box(.05,.281,.018,'#b02e2a',[.197,.139,.222],[-.23,0,0])
}
const wineRed='#713031'

function portico(b:Builder){
  for(let j=0;j<3;j++)b.box(.784-j*.047,.056,.338-j*.024,stone,[0,.033+j*.056,0])
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.189
    b.cyl(.046,.056,.562,cream,[x,.445,0],undefined,11)
    for(const y of [.203,.677])b.cyl(.076,.071,.051,stone,[x,y,0],undefined,12)
    b.box(.153,.041,.141,linen,[x,.726,0])
  }
  b.box(.694,.127,.213,cream,[0,.796,0])
  for(const s of sides)rod(b,[s*.372,.842,0],[0,1.016,0],.019,stone,true)
}

export function carve(b:Builder,model:Model){
  switch(model){
    case 'urn':case 'amphora':vase(b,model==='urn');break
    case 'hand':gesture(b);break
    case 'lyre':lyre(b);break
    case 'clock':mantel(b);break
    case 'chair':chair(b);break
    case 'book':notebook(b);break
    case 'portico':portico(b);break
    case 'bowl':
      b.lathe([[0,0],[.177,0],[.198,.056],[.092,.144],[.085,.251],[.327,.378],[.404,.511],
        [.412,.556],[.381,.546],[.289,.394],[.094,.291],[0,.281]],fire,undefined,undefined,26)
      b.torus(.402,.019,ink,[0,.53,0],[PI*.5,0,0])
      for(let i=0;i<18;i++){
        const a=i*PI/9
        b.box(.039,.039,.013,gold,[.373*Math.sin(a),.451,.373*Math.cos(a)],[0,a,.786])
      }
      break
    case 'flask':
      b.lathe([[0,0],[.179,0],[.196,.049],[.314,.177],[.279,.437],[.079,.667],[.07,.938],
        [.109,.961],[.116,1],[.08,1.014],[.056,.912]],cobalt,undefined,undefined,23)
      for(let j=0;j<3;j++)b.cyl(.088,.087,.026,gold,[0,.738+.071*j,0],undefined,17)
      for(let j=0;j<11;j++){
        const a=j*2*PI/11
        b.ball(.041,cream,[.303*Math.sin(a),.249,.303*Math.cos(a)],[1,2.04,1],7)
      }
      break
    case 'ribs':
      for(let j=0;j<13;j++){
        const t=j/12
        b.box(.427,.047,.239,j%3===1?chestnut:honey,[.098*Math.sin(t*5),.042+t*.879,0],[0,t*PI*1.106,.087])
      }
      break
    case 'helix':
      for(let j=0;j<6;j++){
        const r=.174+.041*j
        b.cyl(r,r-.014,.087,cream,[0,.089+j*.142,0],[0,0,.091],24)
        b.cyl(r-.039,r-.039,.075,iron,[0,.029+j*.142,0],undefined,24)
      }
      break
    case 'blocks':
      for(let i=0;i<5;i++){
        const a=i%2?-1:1
        b.box(.495,.132,.23,i%3?iron:fire,[a*.096,.129+i*.158,0],[.091,i*.216,.313*a])
      }
      break
    case 'armillary':
      b.box(.241,.391,.228,'#91603b',[0,.201,0])
      for(let j=0;j<3;j++)b.torus(.235,.037,j===0?brass:'#9e774e',[0,.632,0],[.411*j,.791*j,.285])
      b.ball(.097,gold,[0,.632,0],1,12)
      break
    case 'lamp':
      b.cyl(.203,.245,.061,iron,[0,.034,0],undefined,16)
      rod(b,[0,.039,0],[.181,.475,0],.021,steel)
      b.ball(.056,brass,[.181,.475,0],1,10)
      rod(b,[.181,.475,0],[-.099,.864,0],.023,steel)
      b.cyl(.066,.196,.231,wineRed,[-.113,.768,0],[.193,.238,.295],14)
      break
    case 'weave':
      trim(b,.631,.962,0,.486,0,walnut,.047)
      for(let j=0;j<8;j++){
        b.box(.037,.897,.028,j%2?gold:brass,[(j-3.5)*.069,.48,.017])
        b.box(.576,.057,.046,j%2?cobalt:fire,[0,.136+.098*j,j%2?.027:-.013])
      }
      break
    case 'mobile':
      b.cyl(.163,.196,.067,iron,[0,.036,0],undefined,13)
      rod(b,[0,.054,0],[0,.932,0],.013,iron)
      for(let i=0;i<3;i++){
        const a=i*1.211,r=.338-i*.064,y=.873-i*.158
        const x=r*Math.cos(a),z=r*Math.sin(a)
        rod(b,[-x,y+.04,-z],[x,y-.04,z],.012,iron)
        b.ball(.019,brass,[0,y,0],1,6)
        b.ball(.087,[cobalt,fire,gold][i],[-x,y+.04,-z],[1,.377,1],8)
      }
  }
}
