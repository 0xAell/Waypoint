import * as T from 'three'
import type {Builder} from '../core/builder'
import {halls,type Entry} from './addresses'
import {rotunda} from './rotunda'
import {carlyle,plaza} from './hotels'
import {greatHall} from './beauxArts'
import {breuer,carnegie,frick,warburg} from './salons'
import {finishes,type Finishes} from './finishes'
import {PI,brass,cream,gold,honey,ink,iron,linen,rod,shade,sides,steel,walnut} from './joinery'

export function lamps(e:Entry){
  const {width:w,depth:d,height:h}=e
  const {lamp}=finishes(e)
  const count=d>6?3:2
  const line=lamp==='strip'||lamp==='track'
  const drop=e.id===728?.491:line?.156:lamp==='chandelier'?.743:lamp==='dome'||lamp==='drum'?.602:.473
  const y=Math.max(2.123,Math.min(h-drop,e.id===421?5.36:4.057))
  const points:T.Vector3[]=[]
  for(let i=0;i<count;i++)for(const k of w>5.73?[-1,1]:[0]){
    const depth=halls[e.id]?.well&&i===count-1?d-.827:d*(.683+i)/(count+.312)
    points.push(new T.Vector3(w*k*(line?.287:.231),y,-depth))
  }
  return points
}

function fixture(e:Entry,style:Finishes,b:Builder,g:Builder,p:T.Vector3){
  const {x,y,z}=p,h=e.height,kind=style.lamp
  const bulb=style.warmth>.67?'#ffe4ad':'#fff4dd',can=shade(e)
  const copper='#a15939'
  const stem=kind==='chandelier'||kind==='lantern'
  b.cyl(stem?.017:.009,stem?.017:.009,h-y,stem?brass:iron,[x,(y+h)*.5,z],undefined,7)
  b.cyl(.114,.091,.073,stem?gold:iron,[x,h-.039,z],undefined,12)
  if(kind==='strip'){
    const length=Math.min(1.789,.204*e.depth)
    b.box(.206,.083,length+.074,iron,[x,y+.052,z])
    for(const s of sides){
      g.box(.046,.036,length,bulb,[x+s*.042,y,z],undefined,1.62)
      b.box(.018,.046,length,steel,[x+s*.093,y+.011,z])
    }
  }else if(kind==='track'){
    b.box(.058,.062,e.depth*.287,ink,[x,y+.074,z])
    for(const s of sides){
      const angle=s*.517,back=s*Math.min(.366,e.depth*.041)
      b.cyl(.066,.081,.143,ink,[x,y-.048,z+back],[angle,0,0],10)
      g.cyl(.052,.052,.013,bulb,[x,y-.119,z+back-angle*.071],[angle,0,0],10,2.27)
      b.box(.03,.131,.042,iron,[x,y+.023,z+back])
    }
  }else if(kind==='dome'){
    b.lathe([[.234,-.014],[.251,.013],[.226,.114],[.169,.178],[.069,.218],[.035,.273],[.011,.273]],
      copper,[x,y,z],undefined,14)
    b.cyl(.254,.254,.026,brass,[x,y,z],undefined,16)
    g.cyl(.239,.239,.012,bulb,[x,y-.016,z],undefined,16,1.226)
    g.ball(.074,bulb,[x,y-.027,z],[1,1.104,1],8,1.84)
  }else if(kind==='drum'){
    b.cyl(.205,.205,.223,can,[x,y+.104,z],undefined,16)
    for(const h of [-.004,.168,.213])b.cyl(.209,.209,.014,brass,[x,y+h,z],undefined,16)
    g.cyl(.207,.207,.029,bulb,[x,y+.191,z],undefined,16,.674)
    g.cyl(.194,.194,.012,bulb,[x,y-.017,z],undefined,14,1.82)
    b.cyl(.038,.043,.114,iron,[x,y+.265,z],undefined,9)
  }else if(kind==='globe'){
    b.cyl(.061,.087,.108,brass,[x,y+.165,z],undefined,13)
    g.ball(.146,bulb,[x,y,z],[1,1.15,1],12,1.46)
    b.torus(.146,.006,brass,[x,y-.016,z],[PI*.5,0,0])
  }else if(kind==='opal'){
    b.cyl(.121,.137,.128,brass,[x,y+.102,z],undefined,13)
    b.cyl(.181,.189,.041,gold,[x,y+.066,z],undefined,14)
    g.ball(.181,bulb,[x,y+.028,z],[1,.712,1],12,1.55)
    b.cyl(.093,.056,.027,brass,[x,y-.093,z],undefined,10)
  }else if(kind==='ring'){
    const radius=Math.min(.379,e.width*.123)
    b.torus(radius,.024,brass,[x,y+.027,z],[PI*.5,0,0])
    g.torus(radius,.016,bulb,[x,y-.003,z],[PI*.5,0,0],PI*2,1.504)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3
      rod(b,[x,Math.min(y+.39,h),z],[x+Math.sin(a)*radius,y+.028,z+Math.cos(a)*radius],.006,iron)
    }
  }else if(kind==='lantern'){
    const scale=e.height>6?2.38:1
    b.cyl(.061*scale,.18*scale,.096*scale,brass,[x,y+.178*scale,z],undefined,8)
    g.cyl(.122*scale,.122*scale,.259*scale,bulb,[x,y,z],undefined,8,1.37)
    for(let k=0;k<8;k++){
      const a=k*PI*.25
      b.box(.014,.293*scale,.014,brass,[x+.123*scale*Math.cos(a),y,z+.123*scale*Math.sin(a)])
    }
    b.cyl(.153*scale,.109*scale,.071*scale,brass,[x,y-.167*scale,z],undefined,8)
  }else{
    const radius=e.height>4?.414:.279
    b.cyl(.028,.071,.297,brass,[x,y+.106,z],undefined,10)
    b.ball(.071,gold,[x,y-.083,z],1,10)
    for(let j=0;j<6;j++){
      const s=Math.sin(j*PI/3),c=Math.cos(j*PI/3),u=x+s*radius,v=z+c*radius
      rod(b,[x,y+.036,z],[u,y-.038,v],.014,brass)
      rod(b,[u,y-.038,v],[u,y+.077,v],.014,gold)
      b.cyl(.056,.033,.034,brass,[u,y+.051,v],undefined,8)
      g.ball(.041,bulb,[u,y+.107,v],[1,1.66,1],8,2.264)
      b.cone(.035,.092,cream,[u,y-.116,v],[PI,0,0],5)
    }
  }
}

// Give the ceiling, concealed rails and the light sources separate depths.
// Each of the visible fittings below is also a source in the room shader.
export function ceiling(e:Entry,b:Builder,g:Builder,style:Finishes){
  const {height:h,width:w,depth:d}=e
  const r=w*.5
  if(halls[e.id]?.well){
    rotunda(e,b,g)
    for(const p of lamps(e))fixture(e,style,b,g,p)
    return
  }
  b.box(w,.081,d,style.ceiling,[0,h+.04,-d*.5])
  if(e.id===421)greatHall(e,b,g)
  else if(e.id===248)carnegie(e,b,g)
  else if(e.id===879)frick(e,b,g,lamps(e))
  else if(e.id===165)warburg(e,b,g)
  else if(e.id===660)carlyle(e,b,g)
  else if(e.id===1308){plaza(e,b,g,lamps(e));return}
  else if(e.id===728)breuer(e,b,g)
  else if(e.kind==='workshop'||e.kind==='market'){
    const industrial=e.kind==='workshop'
    for(let j=0;j<3;j++){
      const x=(j-1)*w*.384
      b.cyl(.037,.037,d-.058,industrial?j===1?'#993c2f':steel:linen,[x,h-.122,-d*.5],[PI*.5,0,0],8)
      for(let i=.71;i<d-.18;i+=1.873)b.cyl(.043,.043,.067,iron,[x,h-.122,-i],[PI*.5,0,0],10)
    }
    for(let i=.3;i<d-.12;i+=1.873){
      const color=industrial?iron:'#a7a78d'
      b.box(w,.096,.064,color,[0,h-.049,-i])
      b.box(w,.018,.154,color,[0,h-.088,-i])
    }
  }else if(e.kind==='music'||e.kind==='cafe'||e.kind==='books'){
    const record=e.kind==='music',library=e.kind==='books'
    for(let x=-r+.2;x<r-.161;x+=record?.178:.497){
      b.box(record?.089:.022,record?.086:.026,d-.064,record?'#583f34':walnut,[x,h-(record?.042:.014),-d*.5])
    }
    for(let j=.276;j<d-.094;j+=library?1.828:2.16){
      b.box(w,.154,.132,record?ink:walnut,[0,h-.079,-j])
      if(library)b.box(w,.017,.197,honey,[0,h-.142,-j])
    }
  }else if(e.kind==='florist'){
    const slots=Math.max(2,Math.floor((w-.26)/1.115)),length=d*.628
    for(let j=0;j<slots;j++){
      const x=(w-.28)*((j+.5)/slots-.5)
      g.box((w-.28)/slots-.042,.016,length,'#bdd5d1',[x,h-.021,-d*.439],undefined,.911)
    }
    for(let t=-d*.116;t>-d*.766;t-=1.246)b.box(w,.114,.081,'#586353',[0,h-.065,t])
    for(const side of sides)b.box(.072,.15,d,style.trim,[side*(r-.236),h-.073,-d*.5])
  }else if(e.kind==='gallery'){
    for(const side of sides)b.box(.031,.027,d,style.trim,[side*w*.291,h-.015,-d*.5])
  }else{
    const ornate=e.kind==='hotel'||e.kind==='apartment',pitch=ornate?1.427:1.041
    const c=ornate?style.trim:linen
    const nx=Math.ceil(w/pitch),nz=Math.ceil(d/pitch)
    for(let i=1;i<nx;i++){
      const x=w*(i/nx-.5)
      b.box(ornate?.089:.022,ornate?.078:.024,d,c,[x,h-.019,-d*.5])
    }
    for(let i=1;i<nz;i++)b.box(w,ornate?.082:.031,ornate?.089:.023,c,[0,h-.019,-d*i/nz])
  }
  for(const p of lamps(e))fixture(e,style,b,g,p)
}
