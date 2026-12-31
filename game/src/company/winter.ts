import type {Arm} from '../passengers/figure'
import {sides,tau,type Sculpt} from '../passengers/sculpt'
import {band,gold,glint,parchment,type Coat} from '../passengers/tailor'
import type {Style} from './styles'

const {cos,sin,PI}=Math

export function gloves(s:Style){
  switch(s.outfit){
    case 'vera':return '#893955'
    case 'leon':return '#542939'
    case 'june':return '#56476a'
    case 'kit':return '#df9a46'
    case 'inez':return '#983335'
    case 'frank':return '#5b4135'
    case 'quilt':case 'varsity':return s.trim
    case 'pea':case 'blazer':return s.leather
    default:return s.wool
  }
}

// Stitches run down the back of each glove, leaving the fingertips
// and the contact surface inside the palm free for the fare and props.
export function seams(b:Sculpt,a:Arm,s:Style,cane:boolean){
  const d=a.side
  b.on(a.wrist,()=>b.place([0,0,0],[0,0,0],()=>{
    const base=gloves(s)
    band(b,base,-.013,.037,.041,.027,0,.004,14)
    band(b,s.cloth,-.02,.038,.042,.003,0,.001,14)
    if(cane)return
    for(const i of [-1,0,1]){
      const f=Math.abs(i)
      b.stroke(s.trim,[
        [d*(.035-f*.002),-.027,i*.012,.0007],
        [d*(.037-f*.002),-.04,i*.014,.0013],
        [d*(.037-f*.003),-.052,i*.016,.0014],
        [d*(.034-f*.003),-.064,i*.018,.0006],
      ],6,5)
    }
  },[s.breadth,s.breadth,s.breadth]))
}

// A second layer under Vera's silk and the trailing end of a parka scarf.
// For the others a ribbed fold lies over the lapels but above the
// breast pocket. Keep the front low enough for the chin to turn.
export function neckwear(b:Sculpt,m:Coat,s:Style){
  const {outfit}=s
  if(outfit==='parka'){
    // One end of the scarf slips out from the lower fold. A second
    // collar in the same place would cut through it on a head turn.
    const d=sin(s.seed*3)>0?1:-1
    m.panel(s.cloth,[[.303,d*.044,d*.119],[.355,d*.053,d*.127],[.434,d*.048,d*.123],[.482,d*.036,d*.108]],.014)
    for(const y of [.317,.328,.352])m.seam(s.trim,[[d*.05,y],[d*.091,y+.001],[d*.122,y]],y>.34?.004:.002,.023)
    for(let k=0;k<9;k++){
      const x=(.047+k*.0084)*d
      m.seam(k%4?s.cloth:s.trim,[[x,.31],[x,.292],[x+.004*d,.284+.003*sin(k*3.51)]],.003,.016)
    }
    return
  }
  const lined=outfit==='vera'
  const bib=outfit==='inez'||outfit==='cardigan'
  const rib=outfit==='frank'||outfit==='quilt'
  const wide=outfit==='kit'||outfit==='varsity'
  const check=outfit==='leon'||outfit==='blazer'
  const [body,edge]=outfit==='leon'?['#77293c','#b57054']:
    outfit==='june'?['#718eab','#bccedd']:
    outfit==='kit'?['#cc6733','#efb443']:
    outfit==='inez'?['#fae1b5','#a63531']:
    outfit==='frank'?['#983f32','#702b25']:
    outfit==='vera'?['#822b46','#e09662']:
    [s.cloth,s.trim]
  const width=(lined||bib?.163:rib?.132:wide?.158:.148)+.039*(s.breadth-.872)
  const height=lined?.078:rib?.141:wide?.136:.116
  const sideDrop=check?.011:bib?.007:rib?0:wide?.028:.014
  // A short fringed end pulled out of the folds, following the coat
  // over the ribs. Keep it clear of the lap, lanyard and watch chain.
  if(wide||outfit==='pea'){
    const d=outfit==='pea'?1:-1
    const face=outfit==='kit'?.047:.034
    m.panel(body,[[.289,d*.027,d*.104],[.35,d*.031,d*.108],
      [.459,d*.032,d*.095],[.492,d*.019,d*.088],[.53,d*.013,d*.08]],face)
    for(const y of [.303,.323,.347])m.seam(edge,[[d*.031,y],[d*.063,y+.002],[d*.103,y]],y===.323?.006:.002,face+.007)
    for(let j=0;j<9;j++){
      const x=d*(.031+.0086*j)
      m.seam(j%3?body:edge,[[x,.293],[x,.279],[x+.002,.268+.004*cos(j*1.8)]],.0036,face+.002)
    }
  }
  b.surface(.04,.79,()=>b.grid(body,72,18,(u,_v,i,j)=>{
    const v=Math.min(1,j/16),hem=Math.max(0,j-16)*.5
    const a=tau*u,front=cos(a),side=sin(a)
    const fold=Math.pow(Math.max(0,sin(PI*v)),rib?.27:.5)
    const tuck=cos((rib?3:4)*PI*v+.71*side-.2)
    const knit=cos(36*a+.69*v)
    const bulge=.006*tuck+.0015*knit+.004*sin(2*a+3*v)
    const rx=width-.064*(1-fold)+bulge
    const point=bib?Math.pow(Math.max(0,front),6)*(1-v):0
    const rz=(lined||wide||bib?.179:rib?.142:check?.17:.161)-.066*(1-fold)+bulge+.035*point
    const sweep=(rib?.011:.022)*front+.009*cos(2*a+.29)-sideDrop*side+.078*point
    const y=(lined?.508:rib?.566:.55)+(v-.5)*height-sweep
    let c=body
    if(check){
      const band=j===5||j===6||j===12
      const bar=i%18===5||i%18===6||i%18===10
      if(band||bar)c=band&&bar?parchment:edge
    }else if(rib){
      if(i%2===0)c=edge
    }else if(wide){
      if(j<5||j>=9&&j<13)c=edge
      if(j===6)c=parchment
    }else if(bib?j===4||j===7:j===5||j===6)c=edge
    // Turn the top hem back under the chin. A view down from the
    // windshield should see the dark inside of the fold.
    const tint=.74+.13*fold+.077*tuck+.034*knit+.049*cos(3*a+7*v)-hem*.264
    return [side*(rx*(1-hem)+.061*hem),y-.028*hem*hem,-.008-front*(rz*(1-hem)+.066*hem),tint,c]
  },true))
}

// A small felt beret with a brass pin, cocked over the silver wave.
function beret(b:Sculpt,s:Style){
  const colour=s.outfit==='vera'?'#922948':s.trim
  b.loft(colour,[
    [.137,.169,.16,.025,0,.63],[.144,.199,.212,.025,0,.74],
    [.168,.204,.211,.023],[.177,.223,.225,.021,-.009],
    [.199,.25,.239,.016,-.019],[.238,.243,.226,.018,-.024],
    [.274,.207,.202,.021,-.032],[.313,.116,.131,.022,-.034],
    [.322,.026,.033,.023,-.034],[.322,0,0,.023,-.034],
  ],40,(p,a,i)=>{
    p[1]+=.036*sin(a)*Math.min(1,(9-i)*.34)+.014*cos(a)*(1-i/9)
    if(i>2&&i<7)p[3]=.962+.042*cos(6*a+.24*i)
  })
  b.stroke(colour,[[-.035,.315,.019,.011],[-.041,.329,.013,.01],[-.04,.341,.014,.004]],6,7)
  b.place([.142,.243,-.165],[0,-.756,.45],()=>b.metal(()=>{
    b.rim(gold,[0,0,0],.026,.019,.004,14)
    b.stroke(glint,[[-.032,0,-.004,.002],[.004,0,-.011,.003],[.027,0,-.006,.001]],6,5)
    b.bead(parchment,[0,0,-.014],.009,7)
  }))
}

function flatCap(b:Sculpt,s:Style){
  const tweed=s.outfit==='leon'?'#484952':s.wool
  band(b,s.leather,.119,.197,.209,.036,.015,.006,28)
  // The short peak belongs under the fuller crown.
  b.bead(tweed,[0,.124,-.154],[.172,.017,.117],20)
  b.loft(tweed,[
    [.108,.167,.181,.014,0,.6],[.114,.202,.22,-.006,0,.82],
    [.142,.221,.248,-.011],[.177,.214,.234,-.009],
    [.219,.186,.201,.008],[.254,.134,.14,.029],
    [.277,.069,.074,.051],[.281,.012,.012,.055],[.281,0,0,.055],
  ],48,(p,a,i)=>{
    const drop=(8-i)/8
    p[1]-=.021*drop*cos(a)+.007*sin(a)*drop
    if(i>1)p[3]=.91+.069*cos(24*a+i*3.13)-.074*Math.pow(cos(4*a),12)
  })
  b.bead(tweed,[0,.283,.054],[.018,.007,.017],8)
  b.stroke(s.leather,[[-.132,.12,-.226,.003],[-.067,.116,-.262,.004],[0,.114,-.272,.004],[.067,.116,-.262,.004],[.132,.12,-.226,.003]],16,6)
}

function earmuffs(b:Sculpt,s:Style){
  const cloth=s.outfit==='june'?'#dae3de':s.cloth
  b.stroke(s.trim,[
    [-.226,.013,.016,.011],[-.226,.091,.013,.018],[-.161,.209,.008,.017],
    [-.063,.256,.005,.016],[.051,.259,.006,.016],[.161,.204,.009,.018],
    [.224,.087,.013,.018],[.226,.013,.016,.011],
  ],31,8,.69)
  for(const d of sides){
    b.bead(cloth,[d*.213,-.009,.006],[.049,.084,.085],15)
    b.bead(s.trim,[d*.251,-.008,.01],[.012,.048,.051],12)
    b.bead(cloth,[d*.26,-.006,.01],[.009,.039,.038],10)
  }
}

function earFlaps(b:Sculpt,s:Style){
  const cap=s.outfit==='frank'?'#294559':s.trim
  // One piece of wool rolls over a shearling edge. Keep the seam behind
  // the outer stitching as the passenger turns toward the aisle.
  const pile='#e0be8f'
  const fold=[
    [.146,0],[.156,.58],[.17,.91],[.182,.995],[.194,1.01],[.202,.986],[.206,.939],
    [.207,.913],[.21,.902],[.214,.893],[.217,.868],[.223,.729],[.23,.47],[.234,.187],[.235,0],
  ]
  for(const d of sides){
    b.surface(.067,.85,()=>b.grid(cap,32,fold.length-1,(u,_v,i,j)=>{
      const a=tau*u,[x,r]=fold[j]
      const wool=j<8
      const rim=wool?1+.013*cos(12*a)+.006*sin(7*a):1
      const light= j===7?.54:j===8?.64:j===10?.8:j===9?.94:.88+.1*sin(a+.14*j)
      const c=wool?pile:j===10&&i%2===0?s.wool:cap
      return [d*x,.024+.116*r*rim*cos(a),.021+.094*r*rim*sin(a)+.01*r*cos(a),light,c]
    },true,d>0))
    b.bead(s.leather,[d*.229,-.028,.016],[.009,.021,.021],10)
    b.metal(()=>b.bead(gold,[d*.237,-.028,.016],[.004,.012,.012],9))
  }
}

export function headwear(b:Sculpt,s:Style){
  if(s.cut==='wave')beret(b,s)
  else if(s.cut==='cropped'||s.cut==='fade')flatCap(b,s)
  else if(s.cut==='bob'||s.cut==='braids')earmuffs(b,s)
  else if(s.cut==='workcap')earFlaps(b,s)
}
