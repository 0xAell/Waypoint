import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {at,halls,lots} from './addresses'
import {streetLevel} from './streets'
import {headPrint} from './entrySigns'
import {PI,brass,cream,gold,iron,paper,rod,sides,steel,trim} from './joinery'

const slate='#243235',black='#262827',bronze='#7f5b3d',honey='#ffd29a',stone='#c8b499'
const limestone='#e4d4bb',sand='#ad987e',pine='#183331',glass='#35545b',marble='#d5c4ac'

// Bolt the enamel signs to the fence, reveal or pier. Each chevron points
// back towards the axis of the door, including both side bays of the Met.
export interface Marker {
  id:number;x:number;y:number;z:number;w:number;h:number;direction:number
}
function pointer(id:number,b:Builder,labels:Marker[],x:number,y:number,z:number,w:number){
  const direction=Math.sign(halls[id].offset-x),h=w*.196
  const width=w+h*(direction?.952:.17)
  b.box(width+.076,h+.083,.102,black,[x,y,z-.058])
  b.box(width,h,.047,'#16363b',[x,y,z-.031])
  trim(b,width+.036,h+.044,x,y,z-.016,gold,.025)
  if(direction){
    const u=x+direction*(width*.5-h*.412)
    b.box(h*.553,h*.064,.018,paper,[u,y,z-.003])
    for(const side of sides)b.box(h*.286,h*.063,.018,paper,
      [u+direction*h*.161,y+side*h*.094,z-.003],[0,0,-direction*side*.74])
  }
  labels.push({id,x:x-direction*h*.337,y,z,w,h,direction})
}

// Permanent street signs stay in place even when a door is damaged. All
// seven share the window lettering atlas and one small indexed mesh.
export function directions(labels:Marker[],material:T.Material){
  const p=headPrint('ENTRANCE'),pos:number[]=[],uv:number[]=[],indices:number[]=[],rgb:number[]=[]
  for(const {id,x,y,z,w,h} of labels){
    const e=lots[id].entry,hall=halls[id],start=pos.length/3
    for(const d of sides)for(const s of sides){
      const q=at(e,x-hall.offset+d*w*.5,hall.front-z)
      pos.push(q.x,elevation(hall.z)+y+s*h*.5,q.z)
      uv.push((p.x+(d<0?1:p.w-1))/2048,1-(p.y+(s<0?p.h-1:1))/2048)
      rgb.push(1.103,1.086,1.04)
    }
    indices.push(start,start+2,start+1,start+1,start+2,start+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const signs=new T.Mesh(geo,material)
  signs.name='Museum approaches'
  return signs
}

interface Trees { tree(x:number,z:number,r:number,garden:boolean):void }
interface Grove { shrub(x:number,z:number,r:number,ink:string):void }

// Use the same maples and sprays as the rest of Fifth so individual
// branches resolve on approach. The trunk positions match the timber posts.
export function plantCourts(trees:Trees,grove:Grove){
  const r=new Rng(892314)
  for(const id of [248,879]){
    const h=halls[id],x=h.x,z=h.z
    const leaves=id===248?['#566638','#3a5f3b','#7b8238']:['#6a7745','#4d5632','#9a6642']
    for(const s of sides){
      for(const u of [8.28,19.28])trees.tree(x-7.28,z+s*u,r.range(.92,1.157),true)
      for(let j=0;j<12;j++){
        grove.shrub(x-1.83-.911*j,z+s*2.297,r.range(.42,.679),r.pick(leaves))
        grove.shrub(x-12.356,z+s*(3.48+j*1.852),r.range(.764,1.118),r.pick(leaves))
      }
      for(let i=0;i<7;i++){
        const a=i*.893
        grove.shrub(x-7.28+Math.cos(a)*1.304,z+s*(8.28+Math.sin(a)*1.308),r.range(.421,.863),r.pick(leaves))
      }
    }
  }
}

function gaslight(b:Builder,light:Builder,x:number,y:number,z:number){
  b.cyl(.117,.198,.154,black,[x,y+.072,z],undefined,8)
  b.cyl(.221,.111,.066,brass,[x,y+.174,z],undefined,8)
  light.cyl(.175,.147,.404,honey,[x,y+.396,z],undefined,8,1.367)
  for(const a of sides)for(const d of sides)b.box(.024,.458,.019,slate,[x+a*.115,y+.396,z+d*.115])
  b.cyl(.222,.226,.063,black,[x,y+.612,z],undefined,8)
  b.cyl(.054,.209,.162,pine,[x,y+.714,z],undefined,8)
  b.cyl(.044,.036,.12,gold,[x,y+.816,z],undefined,7)
}

function manors(id:number,b:Builder,light:Builder,labels:Marker[]){
  const red=id===248
  const stonework=red?['#b8b5ad','#b5ada4','#c1bbb3']:['#ded0b9','#d0c0ab','#d4c6b2']
  const r=new Rng(725413)
  b.box(53,.12,15.8,red?'#536c3c':'#617445',[0,.31,6.46])
  b.box(3.18,.124,14.46,sand,[0,.319,7.18])
  for(let i=0;i<16;i++){
    const z=.402+i*.903
    b.box(2.68,.014,.887,r.pick(stonework),[0,.383,z])
  }
  for(const s of sides){
    b.box(.074,.019,14.41,red?slate:'#a38964',[s*1.384,.381,7.18])
    b.box(.149,.019,14.41,stonework[0],[s*1.504,.383,7.18])
    b.box(.087,.137,11.83,limestone,[s*1.635,.405,7.123])
    b.box(1.298,.031,11.77,'#544632',[s*2.289,.364,7.123])
    b.box(22.76,.03,1.638,'#3b482d',[s*14.514,.362,12.304])
    b.box(.476,.123,.531,limestone,[s*1.61,2.153,13.47])
    b.box(.442,.122,.493,sand,[s*1.61,2.038,13.47])
    b.box(.453,.44,.561,stone,[s*1.61,.592,13.47])
    b.box(.393,.079,.508,limestone,[s*1.61,.828,13.47])
    b.box(24.91,.057,.73,marble,[s*14.045,.829,13.47])
    b.box(24.91,.064,.1,black,[s*14.045,1.026,13.47])
    b.box(24.91,.049,.107,black,[s*14.045,1.614,13.47])
    gaslight(b,light,s*1.61,2.207,13.47)
    for(let i=0;i<6;i++){
      const x=s*(2.227+i*.3715)
      b.box(.128,.128,.096,brass,[x,1.308,13.47],[0,0,PI*.25])
    }
    // Stepped stone pilasters anchor the taller glazed transom.
    b.box(.449,5.4,.404,stone,[s*4.214,3.16,.309])
    for(const [y,w] of [[.66,.638],[1.04,.581],[5.512,.557],[5.76,.691]])
      b.box(w,.181,.51,marble,[s*4.214,y,.319])
    b.box(.057,4.361,.068,limestone,[s*4.157,3.283,.516])
    b.box(.057,4.361,.068,limestone,[s*4.281,3.283,.516])
  }
  b.box(9.368,.273,.791,limestone,[0,5.929,.362])
  b.box(9.119,.117,.67,sand,[0,5.752,.362])
  pointer(id,b,labels,3.419,1.73,13.695,2.343)
}

function greatSteps(b:Builder,light:Builder,labels:Marker[]){
  for(let i=0;i<21;i++){
    const z=13.6-i*.568,y=.439+i*.179
    b.box(2.226,.011,.547,'#b68568',[0,y+.001,z-.281])
    for(const s of sides){
      b.box(.052,.011,.547,bronze,[s*1.168,y+.001,z-.281])
      b.box(.137,.011,.547,sand,[s*1.293,y+.001,z-.281])
    }
    b.box(2.222,.035,.035,'#8d6049',[0,y-.046,z-.011])
  }
  for(const s of sides){
    const x=s*15
    // Railed side bays are closed to visitors. Leave only the central
    // route open and signpost it from both ends of the landing.
    b.box(9.098,3.576,.096,pine,[x,5.806,.597])
    for(const j of [-1,0,1]){
      const u=x+3.076*j
      b.box(2.807,2.52,.027,glass,[u,6.138,.659])
      trim(b,2.903,3.234,u,5.878,.679,bronze,.077)
      for(const k of [-1,0,1])b.box(.024,2.513,.027,brass,[u+.673*k,6.136,.689])
      b.box(2.838,.067,.045,gold,[u,6.644,.694])
    }
    b.box(9.178,.094,.167,brass,[x,4.927,.685])
    b.box(9.14,.116,.148,slate,[x,4.753,.677])
    pointer(421,b,labels,x,5.783,.806,3.084)
    for(const u of [6,9]){
      b.box(.475,.621,.422,bronze,[s*u,6.054,3.442])
      b.box(.378,.164,.568,black,[s*u,6.093,3.535])
      gaslight(b,light,s*u,6.16,3.626)
    }
  }
}

function rotunda(b:Builder,light:Builder,labels:Marker[]){
  const r=new Rng(1930)
  for(let j=-1;j<=1;j++){
    const x=14.22*j
    b.box(6.821,.107,4.361,limestone,[x,.841,.96])
    b.box(6.309,.167,3.81,'#443e32',[x,.952,.96])
    for(let i=0;i<7;i++){
      const u=x+.839*(i-3)
      const leaf=r.pick(['#52673b','#728542','#64783a','#3d542f'])
      b.add(new T.IcosahedronGeometry(1),leaf,[u,1.145+r.next()*.137,.976+r.range(-.644,.644)],[.162,i,.31],[.741,r.range(.27,.63),1.026])
    }
  }
  for(let i=0;i<16;i++){
    const x=3.31+.788*i
    b.box(.043,.088,2.593,'#e1dad0',[x,3.229,-.469])
    if(i%3===0)for(const z of [-1.162,.27]){
      b.cyl(.116,.129,.048,steel,[x+.381,3.234,z],undefined,8)
      light.cyl(.085,.099,.027,'#fff6e5',[x+.381,3.21,z],undefined,8,1.432)
    }
  }
  b.box(25.886,.084,.091,'#aeada9',[3,3.315,.943])
  for(const x of [-5.617,14.55]){
    b.box(6.726,.162,.157,steel,[x,1.067,-2.923])
    b.box(6.726,.091,.113,slate,[x,2.214,-2.919])
  }
  pointer(283,b,labels,6.9,4.259,.659,3.082)
}

function bridge(b:Builder,light:Builder,labels:Marker[]){
  for(const s of sides){
    const x=-3+s*2.42
    b.box(.192,.034,12.314,steel,[x,1.273,-5.277])
    b.box(.077,.056,11.769,iron,[x-s*.074,.82,-5.121])
    b.box(.117,.017,8.376,'#51463f',[x-s*.249,.651,-4.431])
    for(let i=0;i<9;i++){
      const z=.481-i*1.152
      b.box(.057,.361,.095,slate,[x,1.37,z])
      if(i%2===0)light.box(.031,.051,.227,'#ffe6bf',[x-s*.088,.823,z],undefined,1.146)
    }
    b.box(.075,.054,9.926,steel,[x,1.566,-4.405])
  }
  for(let i=0;i<16;i++)b.box(4.311,.013,.019,sand,[-3,.651,-.346-i*.561])
  for(let i=0;i<19;i++){
    const z=-1.345-i*.422
    b.box(5.247,.123,.093,'#8b8072',[-3,4.168,z])
    if(i%4===1){
      b.box(3.769,.094,.163,black,[-3,4.191,z-.191])
      light.box(3.549,.034,.084,'#fff2d0',[-3,4.149,z-.191],undefined,1.192)
    }
  }
  pointer(728,b,labels,.937,.798,.131,1.961)
}

function limestoneGate(b:Builder,light:Builder,labels:Marker[]){
  const x=halls[165].offset
  for(const s of sides){
    const u=x+s*1.914
    b.box(.337,4.291,.672,stone,[u,2.374,.476])
    b.box(.439,.628,.792,sand,[u,.581,.531])
    b.box(.483,.084,.813,limestone,[u,.923,.531])
    for(const y of [1.113,2.627,3.709,4.16]){
      b.box(.467,.131,.786,marble,[u,y,.492])
      b.box(.418,.063,.741,sand,[u,y+.097,.492])
    }
    for(let i=-1;i<=1;i++)b.box(.033,2.339,.081,marble,[u+i*.074,2.372,.838])
    b.box(.232,.168,.524,black,[u,2.393,.984])
    b.box(.232,.341,.178,bronze,[u,2.848,1.117])
    gaslight(b,light,u,2.476,1.154)
    rod(b,[u,2.113,.877],[u,2.396,1.168],.032,slate,true)
  }
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/8
    b.box(.75,.261,.512,marble,[x+1.867*Math.cos(a),4.238+1.867*Math.sin(a),.578],[0,0,a-PI*.5])
  }
  b.box(4.242,.213,.604,limestone,[x,4.091,.518])
  b.box(4.093,.081,.537,sand,[x,3.958,.519])
  for(const s of sides)rod(b,[x,5.716,.599],[x+s*1.573,4.189,.599],.064,bronze,true)
  b.box(.573,.573,.32,'#295a67',[x,4.926,.683],[0,0,PI*.25])
  b.box(.38,.38,.024,paper,[x,4.926,.861],[0,0,PI*.25])
  pointer(165,b,labels,x+3.947,1.536,.549,1.816)
}

function runner(id:number,b:Builder,end:number){
  const e=lots[id].entry,h=halls[id],start=h.front+.818
  const grade=(u:number)=>{
    const p=at(e,u,-1.092)
    return streetLevel(p.x,p.z)-elevation(h.z)
  }
  const slope=Math.atan((grade(1)-grade(-1))*.5)
  const strip=(u:number,from:number,to:number,w:number,c:string,lift=.003)=>{
    b.box(w,.009,to-from,c,[h.offset+u,grade(u)+lift,(to+from)*.5],[0,0,slope])
  }
  strip(0,start,end,1.807,id===660?'#743139':'#8f3835')
  for(const s of sides){
    strip(s*.859,start,end,.031,'#c8a560',.006)
    strip(s*.806,start,end,.016,'#c8a560',.006)
    strip(s*.936,start,end,.052,'#46272b')
    const z=s<0?start+.016:end-.084
    strip(0,z,z+.034,1.698,'#cba767',.006)
    strip(0,z+.048,z+.066,1.629,'#cba767',.006)
  }
}

function plaza(b:Builder,light:Builder){
  runner(1308,b,5.88)
  const radius=6.6*Math.cos(PI/10)
  for(const s of sides)for(const j of [1,3,5]){
    const a=-s*j*PI/10,x=s*9+radius*Math.sin(a),z=-2+radius*Math.cos(a)
    const bay=new Builder('indexed'),glints=new Builder('indexed')
    // Each bay sits on one facet of the existing ten-sided tower.
    bay.box(4.043,.981,.181,sand,[0,.551,.076])
    bay.box(3.938,5.106,.182,stone,[0,3.217,.078])
    bay.box(3.251,4.11,.24,bronze,[0,3.171,.094])
    bay.box(3.122,3.971,.196,glass,[0,3.172,.131])
    for(const d of sides){
      bay.box(.061,3.971,.084,brass,[d*.521,3.172,.249])
      bay.box(3.106,.083,.092,brass,[0,3.488+d*.939,.25])
      bay.box(.207,4.3,.216,limestone,[d*1.778,3.226,.143])
    }
    for(const [y,h] of [[.247,.296],[1.047,.216],[5.417,.181],[5.719,.246],[6.004,.148]])
      bay.box(4.074,h,.348,marble,[0,y,.156])
    if(j===3){
      bay.box(1.114,2.487,.113,pine,[0,3.171,.262])
      trim(bay,1.089,2.46,0,3.171,.328,gold,.038)
      for(let i=0;i<3;i++)bay.box(.389,.389,.056,brass,[0,2.574+i*.597,.332],[0,0,PI*.25])
    }else{
      bay.box(.331,.184,.32,bronze,[0,2.614,.319])
      gaslight(bay,glints,0,2.698,.434)
      light.merge(glints,[x,0,z],a)
    }
    b.merge(bay,[x,0,z],a)
  }
}

function carlyle(b:Builder,light:Builder){
  runner(660,b,3.59)
  for(const s of sides){
    const x=2+s*3.94
    b.cyl(.113,.177,.546,bronze,[x,.351,3.15],undefined,8)
    b.cyl(.201,.088,.379,gold,[x,2.947,3.15],undefined,8)
    for(const y of [.64,1.315,2.608,2.779])b.cyl(.118,.121,.061,gold,[x,y,3.15],undefined,8)
    b.box(.361,.18,3.146,bronze,[x,3.024,1.643])
    b.box(.13,.039,3.013,cream,[x,2.921,1.646])
    b.box(.082,.064,3.072,brass,[2+s*1.456,3.071,1.641])
    light.box(.054,.038,2.891,'#ffe7ad',[2+s*1.456,3.033,1.726],undefined,1.271)
  }
  for(let j=-9;j<=9;j++){
    const x=2+.381*j
    b.box(.194,.072,.179,bronze,[x,3.047,3.217])
    light.box(.134,.056,.122,honey,[x,2.993,3.218],undefined,1.73)
  }
}

export function forecourt(id:number,b:Builder,light:Builder,labels:Marker[]){
  switch(id){
    case 165:return limestoneGate(b,light,labels)
    case 248:case 879:return manors(id,b,light,labels)
    case 283:return rotunda(b,light,labels)
    case 421:return greatSteps(b,light,labels)
    case 660:return carlyle(b,light)
    case 728:return bridge(b,light,labels)
    case 1308:return plaza(b,light)
  }
}
