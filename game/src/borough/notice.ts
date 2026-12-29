import type {Entry,Kind} from './addresses'
import {cream,gold,ink,linen,paper,shade,PI} from './joinery'
import {type Brush,artwork,box,line,oval,poly,type,navy,teal,green,vermillion} from './prints'

const serif='Georgia, serif'
const block='"Barlow Condensed", Impact, sans-serif'
const food={
  bakery:[['Seeded rye','7'],['Apple turnover','4'],['Ginger snap','2'],['Poppy seed roll','3']],
  cafe:[['Espresso','3'],['Coffee & toast','7'],['Avocado omelette','14'],['House iced tea','4']],
  market:[['Orchard apples · lb','2'],['Fresh eggs · doz','6'],['Milk · qt','3'],['Maple syrup · jar','11']],
}
const lists={
  florist:['Garden roses','Wild tulips','Jasmine','Cut stems'],
  workshop:['Tire repair','Tune-ups','Wheel truing','Oil & parts'],
  tailor:['Silk linings','Clean & press','Alterations','Hand finish'],
  music:['City sounds','Soul & jazz','Classical','Used records'],
  books:['New titles','Poetry','Essays','City maps'],
}
const titles:Record<Kind,string>={
  bakery:'BAKER',cafe:'BARISTA',market:'GROCER',florist:'FLORIST',
  workshop:'MECHANIC',tailor:'TAILOR',books:'BOOKSELLER',music:'RECORDS',
  apartment:'FRONT DESK',hotel:'CONCIERGE',gallery:'VISITOR GUIDE',post:'POSTAL CLERK'
}

function edging(g:Brush,c:string,thick=3){
  g.strokeStyle=c;g.lineWidth=thick
  g.strokeRect(10,10,748,364)
  g.lineWidth=thick*.5;g.strokeRect(21,21,726,342)
  for(const x of [21,747])for(const y of [21,363]){
    poly(g,c,x,y-10,x+10,y,x,y+10,x-10,y)
  }
}
function seal(g:Brush,name:string,x:number,y:number,c:string){
  g.save();g.translate(x,y)
  for(let i=0;i<24;i++){
    g.rotate(PI/12)
    line(g,c,i%3?1.43:3.22,0,-43,0,i%3?-47:-53)
  }
  g.strokeStyle=c;g.lineWidth=2
  g.beginPath();g.arc(0,0,39,0,PI*2);g.stroke()
  type(g,(name.replace(/^the /i,'')[0]??'N').toUpperCase(),0,18,'italic 51px '+serif,c,55)
  g.restore()
}

function menu(g:Brush,e:Entry,shop:keyof typeof food){
  const c=shop==='bakery'?'#512e27':shop==='market'?green:'#202f2f'
  const chalk=shop==='market'?paper:'#ffda96'
  box(g,0,0,768,384,c)
  edging(g,chalk)
  type(g,e.name,384,92,'italic bold 68px '+serif,chalk,628)
  line(g,chalk,2,78,120,690,120)
  for(const [i,[label,price]] of food[shop].entries()){
    const y=174+i*53.9
    g.font='italic 41px '+serif;g.fillStyle=paper;g.textAlign='left'
    g.fillText(label,92,y,431)
    g.save();g.setLineDash([3,10])
    line(g,linen,2.2,113+Math.min(431,g.measureText(label).width),y-7,590,y-7);g.restore()
    g.textAlign='right';g.fillText('$'+price,672,y)
  }
}
const works:Record<number,string>={
  165:'Objects of Memory',248:'Pattern & Process',283:'Around a Line',421:'A Hand in Stone',
  728:'Forms in Relief',879:'Golden Frames'
}

function schedule(g:Brush,e:Entry){
  const shop=e.kind==='post',c=shop?navy:'#323734'
  box(g,0,0,768,384,c)
  if(shop){
    for(let i=0;i<14;i++){
      const x=i*57
      poly(g,i%2?vermillion:cream,x,0,x+41,0,x+22,24,x-19,24)
    }
  }else edging(g,gold)
  type(g,e.name.toUpperCase(),384,88,'bold 61px '+block,paper,654)
  const times=shop?[['LOCAL COLLECTION','9 AM'],['PARCEL PICKUP','2 PM'],['LAST COLLECTION','5 PM']]:
    [['FRONT OFFICE','1'],['MAIL ROOM','1'],['RESIDENCES','2 – 6']]
  for(const [i,[service,when]] of times.entries()){
    const y=165+i*81
    box(g,59,y-56,650,2,shop?paper:gold)
    g.fillStyle=shop?paper:'#f9d896';g.font='500 38px '+block
    g.textAlign='left';g.fillText(service,74,y,469)
    g.textAlign='right';g.fillText(when,685,y,132)
  }
}

function exhibition(g:Brush,e:Entry){
  const dark=e.id===165||e.id===879||e.id===421,c=dark?cream:ink,accent=dark?gold:vermillion
  box(g,0,0,768,384,dark?shade(e):'#ede7db')
  if(dark)edging(g,gold)
  g.save()
  g.beginPath();g.rect(36,34,211,316);g.clip()
  g.translate(33,31);g.scale(.91,1.27)
  artwork(g,e,7)
  g.restore()
  const what=works[e.id]??['New Work','Paper Cities','Natural Light','Still in Motion'][e.id%4]
  type(g,e.name,500,96,'500 41px '+block,c,427)
  type(g,what,500,196,(dark?'italic ':'bold ')+'66px '+(dark?serif:block),c,427)
  line(g,accent,3,309,241,690,241)
  type(g,'E X H I B I T I O N',500,305,'500 32px '+block,accent,411)
}

function trade(g:Brush,e:Entry,shop:keyof typeof lists){
  const dark=shop==='workshop'||shop==='music'
  const c=dark?paper:shade(e),label=dark?paper:ink
  box(g,0,0,768,384,dark?shade(e):'#f0e4c9')
  if(shop==='music'){
    for(const x of [91,677]){
      oval(g,x,96,58,58,ink);oval(g,x,96,24,24,vermillion);oval(g,x,96,4,4,paper)
    }
  }else if(shop==='workshop'){
    for(let x=31;x<704;x+=44)poly(g,gold,x,18,x+23,18,x+12,40,x-11,40)
  }else edging(g,c)
  const script=shop==='florist'||shop==='books'
  type(g,e.name,384,119,(script?'italic ':'bold ')+'81px '+(dark?block:serif),c,shop==='music'?424:643)
  line(g,c,3,96,168,672,168);line(g,c,1.5,384,197,384,324)
  for(const [i,word] of lists[shop].entries())
    type(g,word,i%2?546:222,i<2?233:316,'600 44px '+(dark?block:serif),label,284)
}

export function notice(g:Brush,e:Entry){
  switch(e.kind){
    case 'bakery':case 'cafe':case 'market':menu(g,e,e.kind);break
    case 'apartment':case 'post':schedule(g,e);break
    case 'gallery':exhibition(g,e);break
    case 'hotel':{
      box(g,0,0,768,384,e.id===660?navy:e.id===1308?'#664638':shade(e))
      edging(g,gold)
      seal(g,e.name,384,99,'#fee1a6')
      type(g,e.name,384,239,'italic 93px '+serif,paper,632)
      type(g,'C O N C I E R G E',384,320,'500 36px '+block,'#fee1a6',540)
      break
    }
    default:trade(g,e,e.kind)
  }
}

export function badge(g:Brush,e:Entry,name:string,order:string){
  box(g,0,0,256,128,'#dcbd80')
  g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(7,7,242,114)
  type(g,name,128,63,name.length>6?'bold 48px '+block:'bold 56px '+serif,ink,212)
  type(g,titles[e.kind],128,103,'bold 31px '+block,ink,206)
  box(g,0,128,256,128,'#ffedbe')
  box(g,0,128,37,128,vermillion)
  oval(g,18,192,8,8,'#492e28')
  for(let i=0;i<7;i++)line(g,teal,2,46,134+i*18,52,134+i*18)
  type(g,'ORDER  '+String(e.id+1001),151,167,'bold 29px '+block,navy,186)
  line(g,navy,1.29,61,178,235,178)
  type(g,order,151,234,'italic bold 46px '+serif,vermillion,181)
}
