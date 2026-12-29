import type {Builder} from '../core/builder'
import type {Entry} from './addresses'
import {bent,canopy,door,left,masonry} from './journal'
import {panes,type Leaf} from './rooms'
import {PI,brass,cream,gold,ink,iron,linen,rod,shade,sides,steel,trim,walnut} from './joinery'
import {elevationOf} from './awning'

export function sconce(e:Entry,bits:number){
  if(bits&(canopy|masonry)||e.width<=3.241||e.height<=2.679)return
  if(!e.landmark&&e.kind!=='apartment'&&e.kind!=='hotel'&&e.kind!=='books')return
  return {x:panes(e)[0].w*.5+.168,y:2.115,z:.213}
}

function lightBox(e:Entry,b:Builder,light:Builder|undefined,x:number,y:number,z:number){
  const modern=e.kind==='post'||e.kind==='gallery'
  const metal=modern?steel:brass
  b.box(.154,.462,.071,metal,[x,y,.078])
  b.box(.081,.064,.138,ink,[x,y,.16])
  if(e.kind==='hotel'||e.kind==='books'||e.id%3===0){
    b.cyl(.071,.125,.071,metal,[x,y+.189,z],undefined,8)
    b.cyl(.118,.066,.053,metal,[x,y-.199,z],undefined,8)
    for(const a of sides)for(const c of sides)b.box(.014,.373,.014,ink,[x+a*.071,y,z+c*.071])
    light?.cyl(.094,.094,.337,'#ffe7bd',[x,y,z],undefined,8,1.35)
  }else if(modern||e.id%3===1){
    b.box(.152,.329,.173,iron,[x,y,z-.064])
    for(const a of sides)b.box(.157,.023,.152,metal,[x,y+a*.178,z-.043])
    light?.box(.131,.318,.051,'#fff2d3',[x,y,z+.031],undefined,1.417)
  }else{
    b.cyl(.078,.051,.097,metal,[x,y-.149,z],undefined,10)
    light?.ball(.121,'#ffe5af',[x,y,z+.027],[1,1.26,1],10,1.204)
  }
}

function doorStation(b:Builder,x:number){
  b.box(.164,.431,.064,ink,[x,1.39,.131])
  b.box(.152,.414,.027,brass,[x,1.39,.166])
  for(let j=0;j<7;j++)b.box(.118,.009,.009,iron,[x,1.527-j*.016,.179])
  for(let j=0;j<3;j++)for(const s of sides){
    const u=x+s*.031,y=1.236+j*.061
    b.cyl(.019,.019,.013,walnut,[u,y,.184],[PI*.5,0,0],8)
    b.cyl(.013,.013,.017,steel,[u,y,.188],[PI*.5,0,0],8)
  }
}

export function windowSill(e:Entry){
  switch(e.kind){
    case 'apartment':case 'hotel':return .478
    case 'gallery':case 'post':return .287
    case 'cafe':return .391
    default:return .199
  }
}

export function windowTrim(e:Entry){
  const home=e.kind==='apartment',hotel=e.kind==='hotel'
  const rail=home?.912:e.kind==='music'?.63:hotel?.825:0
  const band=e.kind==='gallery'||e.kind==='music'||elevationOf(e).y<2.379?0:
    home||hotel?.481:e.kind==='books'?.431:.298
  const pitch=e.kind==='workshop'?.447:home?.694:.826
  return {rail,band,pitch}
}

function lowerWindow(e:Entry,p:Leaf,b:Builder,detail:boolean){
  if(p.w<.151)return
  const {u,w}=p
  const home=e.kind==='apartment',palace=e.kind==='hotel',tall=home||palace
  const office=e.kind==='gallery'||e.kind==='post'
  const kick=windowSill(e)
  const metal=e.kind==='workshop'?steel:office?linen:brass
  const c=shade(e)
  b.box(w,kick,.158,c,[u,kick*.5,-.005])
  if(!detail)return
  b.box(w,.033,.197,metal,[u,kick-.006,-.004])
  b.box(w,.081,.181,tall?walnut:ink,[u,.048,-.003])
  if(kick>.28){
    const n=Math.ceil(w/(tall?1.018:1.38))
    for(let i=0;i<n;i++){
      const x=u+w*((i+.5)/n-.5)
      if(w/n>.213)trim(b,w/n-.073,kick-.151,x,.5*kick+.026,.079,metal,.014)
    }
  }
  const {y}=elevationOf(e)
  const {rail,band,pitch}=windowTrim(e)
  if(rail){
    b.box(w,.044,.057,metal,[u,rail,.116])
    if(tall){
      const n=Math.max(1,Math.floor(w/.176))
      for(let i=0;i<n;i++){
        const x=u+w*((i+.5)/n-.5)
        b.box(.017,rail-kick,.026,iron,[x,(rail+kick)*.5,.118])
        b.box(.028,.029,.029,metal,[x,rail-.056,.118])
      }
    }
  }
  const n=Math.ceil(w/2.18)
  for(let j=1;j<n;j++){
    const x=u+w*(j/n-.5)
    b.box(.072,y,.091,iron,[x,y*.5,0])
    b.box(.014,y-.061,.019,metal,[x,y*.5,.049])
  }
  if(!band)return
  b.box(w,.054,.073,iron,[u,y-band,.011])
  b.box(w,.013,.024,metal,[u,y-band+.026,.041])
  const count=Math.ceil(w/pitch)
  for(let i=1;i<count;i++){
    const x=u+w*(i/count-.5)
    b.box(.026,band,.038,metal,[x,y-band*.5,.014])
  }
  if(palace||e.kind==='tailor'||home&&e.id%4===2){
    for(let i=0;i<count;i++){
      const x=u+w*((i+.5)/count-.5)
      const a=w*.423/count
      for(const s of sides)rod(b,[x+s*a,y-band+.029,.045],[x,y-.033,.045],.012,metal,true)
    }
  }
}

export function hanging(e:Entry,bits:number){
  if(e.width<3.347||e.landmark||bits&left)return
  return {u:-1.261,y:1.719,z:.073,w:.411,h:.211}
}

export function portico(e:Entry,b:Builder,bits:number,detail:boolean,light?:Builder){
  const leaves=panes(e)
  for(const p of leaves)if(p.bit!==door&&!(p.bit&bits))lowerWindow(e,p,b,detail)
  if(!detail||bits&masonry)return
  const lamp=sconce(e,bits),placard=hanging(e,bits)
  if(placard){
    const {u,y,z,w,h}=placard
    b.box(w+.019,h+.021,.022,walnut,[u,y,z])
    for(const s of sides)rod(b,[u+s*w*.407,y+h*.5,z],[u,y+.231,z],.004,iron)
    b.cyl(.024,.021,.071,brass,[u,y+.232,.049],[PI*.5,0,0],7)
  }
  const {width:w,height:h}=e,kind=e.kind,r=w*.5
  const elaborate=kind==='apartment'||kind==='hotel'||kind==='books'||e.landmark
  const industrial=kind==='workshop'||kind==='post'||kind==='gallery'
  const depth=elaborate?.199:.123
  const cap=elaborate?brass:industrial?steel:shade(e)
  const span=Math.min(.216,(w-leaves[0].w)*.326)
  for(const side of sides){
    const x=side*(r-span*.5+.043)
    b.box(span,h-.11,depth,cap,[x,h*.5,.026])
    b.box(span*.7,h-.421,.036,elaborate?walnut:ink,[x,h*.5+.061,.026+depth*.5])
    for(const s of sides){
      b.box(.014,h-.417,.018,elaborate?gold:steel,[x+s*span*.329,h*.5+.06,.044+depth*.5])
    }
    for(const y of [.284,h-.178])b.box(span+.033,.057,depth+.087,cap,[x,y,.032])
    if(!(bits&bent)&&w>3.06){
      const post=side*(leaves[0].w*.5+.089)
      b.box(.137,2.148,.102,cap,[post,1.22,.051])
      b.box(.069,2.091,.024,industrial?ink:walnut,[post,1.22,.114])
      if(side===1&&(elaborate||kind==='post'))doorStation(b,post)
    }
    if(bits&canopy)continue
    if(lamp)lightBox(e,b,light,side*lamp.x,lamp.y,lamp.z)
    if(w>4.312&&side===1&&kind==='workshop'){
      for(let k=0;k<9;k++)b.box(.149,.036,.015,k%2?ink:'#cf9b36',[x,.481+k*.053,.12],[0,0,.227])
    }
    if(w>4.271&&side===-1&&kind==='post'){
      b.box(.146,.289,.047,cream,[x,1.591,.115])
      b.box(.146,.105,.054,'#a23827',[x,1.516,.118])
    }
  }
}
