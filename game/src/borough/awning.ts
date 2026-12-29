import type {Builder} from '../core/builder'
import type {Entry,Kind} from './addresses'
import {PI,brass,cream,gold,honey,iron,linen,rod,shade,sides,steel,trim,walnut} from './joinery'

export const silks=['#214643','#493738','#1d3744','#674337','#1b2a34','#674736','#742e36','#30565d']
export const colorOf=(e:Entry)=>silks[e.sign%silks.length]

type Cut='cornice'|'flat'|'hood'|'vault'|'marquee'|'rail'|'blade'
interface Design {
  cut:Cut;drop:number;depth:number
  lining:string;stripe:number;scallop:boolean
}
const bronze='#805936',buff='#e6c491',white='#e7dfcb'
function plan(cut:Cut,drop:number,depth:number,lining:string,stripe=0,scallop=false):Design{
  return {cut,drop,depth,lining,stripe,scallop}
}
const covers:Record<Kind,Design>={
  bakery:plan('hood',.352,1.194,cream,.327,true),
  cafe:plan('hood',.361,1.277,buff,0,true),
  florist:plan('vault',.291,1.037,white,.446,true),
  books:plan('flat',.375,.719,gold),
  tailor:plan('hood',.327,.976,gold,.057),
  workshop:plan('rail',.403,.408,steel),
  music:plan('blade',.341,.562,'#e68f64'),
  post:plan('rail',.317,.296,white),
  hotel:plan('marquee',.376,1.538,buff),
  apartment:plan('cornice',.288,.258,gold),
  market:plan('hood',.337,1.079,white,.509),
  gallery:plan('flat',.296,.348,linen),
}
const shallow=plan('cornice',.269,.169,gold)
const flat=plan('flat',.286,.436,brass)
const arched=plan('cornice',.374,.339,'#d3b680')

function profile(e:Entry){
  if(e.id===1308)return covers.hotel
  if(e.height<2.968||e.landmark)return shallow
  if(e.kind==='apartment')return e.id%4===1?flat:e.id%4===2?arched:covers.apartment
  return covers[e.kind]
}

export function elevationOf(e:Entry){
  const cut=profile(e)
  const y=Math.min(e.landmark?2.94:2.656,e.height-.197)
  const fabric=cut.cut==='hood'||cut.cut==='vault'
  const h=Math.min(cut.drop,e.height-y-.021)
  const nameWidth=Math.min(e.width-.331,e.name.length*.239+.664)
  const caption=fabric?y+.102:y+.039+h*.5
  return {y,h,nameWidth,overhang:cut.depth,caption,cut:cut.cut}
}

export function blade(e:Entry){
  if(e.landmark||e.width<3.22||e.height<2.968||e.kind==='apartment'&&e.width<7.16)return
  const s=e.id%2?1:-1
  const x=s*(e.width*.5-.244)
  return {x,y:2.317,z:.634,w:.741,h:.349,s}
}

function projecting(e:Entry,b:Builder,c:string,detail:boolean){
  const p=blade(e)
  if(!p)return
  const {x,y,z,w,h}=p
  b.box(.059,h+.06,w+.066,c,[x,y,z])
  if(!detail)return
  b.box(.079,.051,1.041,iron,[x,2.63,.507])
  b.box(.153,.241,.115,bronze,[x,2.568,.099])
  for(const s of sides){
    b.box(.063,.016,w+.073,gold,[x,y+s*(h+.035)*.5,z])
    b.box(.064,h+.035,.018,gold,[x,y,z+s*(w+.042)*.5])
    b.cyl(.016,.016,.123,bronze,[x,y+.261,z+s*w*.331],undefined,7)
  }
  b.ball(.043,brass,[x,2.631,1.06],1,7)
}

function scallops(b:Builder,w:number,x:number,y:number,z:number,c:string,edge:string){
  // A scallop hangs below the weighted seam. Elliptical lower edge with
  // an inset piped hem; the entire centre is covered by the fascia.
  const rise=Math.min(.078,w*.219)
  b.ball(1,edge,[x,y,z],[w*.5,rise,.019],6)
  b.ball(1,c,[x,y+.016,z+.004],[w*.481,rise,.019],6)
}

function canvas(e:Entry,b:Builder,a:Design,c:string,detail:boolean){
  const {y,caption,h,overhang,nameWidth}=elevationOf(e),w=e.width
  const z=overhang-.039,drop=a.cut==='vault'?.321:.267
  const run=z-.041,length=Math.hypot(run,drop)
  const angle=Math.atan2(drop,run)
  const level=caption+h*.41+drop*.5
  const stripes=a.stripe>0
  const n=Math.max(3,Math.round(w/(a.stripe>.42?.691:.563)))
  const width=w/n
  if(a.cut==='vault'){
    // Three fixed ribs form the soft turn from canopy into face.
    let u=.034,v=caption+h*.47+.298
    for(let i=1;i<=3;i++){
      const s=i*PI/6
      const x=.034+run*Math.sin(s),q=caption+h*.47+.298*Math.cos(s)
      const depth=Math.hypot(x-u,q-v)
      b.box(w,.036,depth+.041,c,[0,(q+v)*.5,(x+u)*.5],[Math.atan2(v-q,x-u),0,0])
      if(detail&&stripes)for(let j=0;j<n;j++){
        const xpos=width*(j+.5)-w*.5
        b.box(a.stripe*width,.045,depth+.046,a.lining,[xpos,(q+v)*.5,(x+u)*.5],[Math.atan2(v-q,x-u),0,0])
      }
      u=x;v=q
    }
  }else{
    b.box(w,.038,length+.048,c,[0,level,z*.5+.016],[angle,0,0])
    if(detail&&stripes)for(let i=0;i<n;i++){
      const x=width*(i+.5)-w*.5
      b.box(a.stripe*width,.047,length+.054,a.lining,[x,level,z*.5+.016],[angle,0,0])
    }
  }
  b.box(w,h,.046,c,[0,caption,z])
  b.box(w+.011,.036,.057,a.lining,[0,caption-h*.5,z])
  // A few thin stripes in the batched stand-in remain recognisable from
  // the moving bus. The closer model also has pipework, folds and seams.
  const cap=(detail?.019:.032)
  if(stripes){
    for(let i=0;i<n;i++){
      const x=width*(i+.5)-w*.5
      if(Math.abs(x)<nameWidth*.5+a.stripe*width*.5)continue
      b.box(a.stripe*width,h-.017,.051,a.lining,[x,caption,z])
    }
  }
  if(!detail)return
  for(let i=0;i<n;i++){
    const x=width*(i+.5)-w*.5
    if(a.scallop)scallops(b,width,x,caption-h*.5-.009,z+.006,c,a.lining)
    if(i>0)b.box(.009,h-.027,.051,shade(e),[x-.5*width,caption,z])
  }
  for(const s of sides){
    const x=s*(w*.5-.158)
    rod(b,[x,2.151,.083],[x,caption-.111,z-.071],cap,iron,true)
    rod(b,[x,y-.034,.082],[x,caption-.111,z-.071],cap,brass,true)
    b.cyl(.033,.033,.123,gold,[x,caption-.103,z-.098],[0,0,PI*.5],8)
    b.box(.092,.137,.159,iron,[x,2.14,.069])
    b.box(.042,.26,.088,bronze,[x,y,.097])
  }
}

function cornice(e:Entry,b:Builder,a:Design,c:string,detail:boolean,light?:Builder){
  const {y,caption,h,overhang}=elevationOf(e),w=e.width
  const z=overhang-.021,top=caption+h*.5
  const thin=a.cut==='rail'||a.cut==='blade'
  const metal=thin?iron:shade(e)
  b.box(w,h+.014,overhang-.038,metal,[0,caption,(overhang-.039)*.5])
  b.box(w+.018,.044,overhang+.003,a.lining,[0,top+.014,(overhang-.027)*.5])
  if(a.cut!=='flat')b.box(w+.023,.034,overhang-.008,a.lining,[0,caption-h*.5,(overhang-.025)*.5])
  if(a.cut==='marquee'){
    b.box(w-.124,.042,overhang-.114,white,[0,y-.013,overhang*.5])
    if(detail){
      for(const s of sides){
        const x=s*(w*.5-.319)
        rod(b,[x,y+.543,.143],[x,y+.218,z-.162],.018,bronze)
        for(let j=0;j<3;j++)b.box(.028,.017,.889,gold,[x+j*s*.086,y-.043,.811])
      }
      for(let i=.211;i<w-.148;i+=.262){
        const x=i-w*.5
        b.cyl(.048,.043,.047,brass,[x,y-.049,z-.074],undefined,7)
        light?.ball(.047,'#ffe2a3',[x,y-.082,z-.074],[1,.904,1],6,1.82)
      }
    }
  }
  if(!detail)return
  if(a.cut==='cornice'){
    b.box(w+.052,.049,overhang+.072,c,[0,top+.061,overhang*.5-.026])
    if(e.height>2.968){
      const span=w*.174
      for(const s of sides){
        for(let i=0;i<span-.04;i+=.152){
          const x=s*(w*.5-.174-i)
          b.box(.061,h-.071,.053,brass,[x,caption,z-.038])
        }
      }
    }
  }else if(a.cut==='blade'){
    for(let i=0;i<3;i++)b.box(w,.024,.037,i%2?c:honey,[0,top+.021+i*.039,z-.008])
    light?.box(w,.018,.012,'#ffc786',[0,y+.008,z+.022],undefined,1.274)
  }else if(a.cut==='rail'){
    for(let i=.081;i<w;i+=.118)b.box(.046,h-.013,.029,c,[i-w*.5,caption,z-.021])
    b.box(w,.022,.063,e.kind==='post'?'#b34433':brass,[0,y+.027,z-.021])
  }else{
    for(let i=.24;i<w-.201;i+=.783){
      b.box(.019,.017,overhang,steel,[i-w*.5,y+.017,overhang*.5-.041])
      light?.box(.175,.012,.089,'#fbebd6',[i-w*.5,y+.021,overhang*.5],undefined,1.16)
    }
  }
  if(e.kind==='books'||e.kind==='hotel'||e.kind==='apartment'){
    for(const s of sides){
      const x=s*(w*.5-.178)
      b.box(.234,.09,overhang,metal,[x,y-.019,.5*overhang-.029])
      b.box(.168,.068,overhang*.83,gold,[x,y-.087,.415*overhang])
    }
  }
}

export function awning(e:Entry,b:Builder,detail:boolean,light?:Builder){
  const a=profile(e),c=colorOf(e)
  const {nameWidth:w,h,caption:y,overhang:z}=elevationOf(e)
  if(a.cut==='hood'||a.cut==='vault')canvas(e,b,a,c,detail)
  else cornice(e,b,a,c,detail,light)
  projecting(e,b,c,detail)
  if(detail){
    b.box(w+.042,h+.024,.037,w>3?brass:walnut,[0,y,z-.022])
    b.box(w+.015,h+.009,.019,c,[0,y,z-.012])
    trim(b,w+.035,h+.021,0,y,z-.004,gold,.008)
  }
}
