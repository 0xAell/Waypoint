import * as T from 'three'
import type {Builder} from '../core/builder'
import {curve} from '../inside/art'
import {tailor} from '../inside/tailoring'
import {PI,brass,gold,ink,paper,rod,sides,wood} from './joinery'
import type {Article} from './objects'

export function model(b:Builder):Article{
  const white='#efe7d5',ledge='#cfc8b8'
  b.box(.137,.01,.092,'#694735',[0,.005,0])
  b.box(.131,.005,.088,paper,[0,.011,0])
  b.box(.093,.016,.061,'#c2d1d1',[.002,.021,-.005])
  b.box(.118,.006,.079,white,[0,.028,0])
  b.cyl(.028,.021,.031,white,[-.034,.043,.008],undefined,24)
  b.cyl(.023,.023,.004,'#58686e',[-.034,.059,.008],undefined,20)
  b.cyl(.025,.025,.003,white,[-.034,.062,.008],undefined,20)
  b.cyl(.039,.031,.067,'#7d8885',[.025,.058,-.004],undefined,24)
  b.box(.051,.109,.037,ledge,[-.029,.062,-.024])
  for(let i=0;i<9;i++)b.box(.052,.004,.038,'#617378',[-.029,.042+.008*i,-.024])
  // A swept lip on the maquette mirrors the walk around the large skylight.
  for(let j=0;j<210;j++){
    const t=j/35,a=t*PI*2,r=.031+t*.0016
    b.box(r*.199,.009,.003,white,[.025+Math.sin(a)*r,.034+.0095*t,-.004+Math.cos(a)*r],[0,a,0])
  }
  b.cyl(.043,.043,.0047,white,[.025,.094,-.004],undefined,30)
  b.cyl(.023,.03,.0047,'#a7b5ad',[.025,.098,-.004],undefined,24)
  return {grip:'cup',focus:[0,.059,0]}
}

export function signature(b:Builder):Article{
  const x=.025,y=.029,copper='#c17b54',patina='#5c493e'
  const p=new T.Shape()
  p.moveTo(-.042,-.023);p.lineTo(-.024,-.042);p.lineTo(.017,-.039)
  p.lineTo(.04,-.021);p.lineTo(.036,.03);p.lineTo(.013,.043)
  p.lineTo(-.018,.039);p.lineTo(-.039,.023);p.closePath()
  b.extrude(p,.007,'#a3654b',[x,y,-.004],undefined,.0027)
  b.cyl(.031,.031,.003,patina,[x,y,.006],[PI*.5,0,0],18)
  b.torus(.029,.00174,copper,[x,y,.007])
  b.ball(.014,copper,[x,y,.008],[1.079,.543,.267])
  b.ball(.0068,copper,[x+.011,y+.008,.008],[1,1,.45])
  b.box(.008,.002,.003,brass,[x+.019,y+.008,.008],[0,0,-.12])
  b.ball(.00093,ink,[x+.013,y+.009,.011],1,6)
  for(let i=0;i<4;i++){
    const a=.22+i*.172
    rod(b,[x-.003,y,.011],[x-.02*Math.cos(a),y+.022*Math.sin(a),.011],.00224,copper)
  }
  for(const s of sides)rod(b,[x+s*.004,y-.006,.008],[x+s*.006,y-.014,.008],.00097,copper)
  return {grip:'pinch',focus:[x,y,0]}
}

export function reedCase(b:Builder):Article{
  const body='#532f2c',lining='#69273b'
  b.box(.145,.025,.067,body,[0,.0125,0])
  b.box(.139,.009,.061,lining,[0,.024,0])
  b.box(.142,.071,.014,body,[0,.059,-.034],[-.19,0,0])
  b.box(.136,.065,.008,lining,[0,.061,-.026],[-.19,0,0])
  for(const s of sides){
    b.box(.017,.009,.014,gold,[.047*s,.027,-.024])
    b.box(.017,.009,.008,brass,[.047*s,.017,.033])
  }
  // The polished reed and mouthpiece lie in an open, velvet-lined case.
  tailor(b,[[-.051,.001,.001],[-.051,.012,.012],[-.032,.0115,.0115],[-.029,.014,.014],
    [.002,.013,.013],[.044,.008,.007,.004],[.051,.007,.005,.005],[.051,.001,.001]],ink,[0,.042,.008],[0,0,-PI*.5],18)
  b.cyl(.0119,.0119,.016,'#af7950',[-.041,.042,.008],[0,0,PI*.5],14)
  for(const x of [-.012,.005])b.cyl(.015,.015,.004,gold,[x,.042,.008],[0,0,PI*.5],18)
  b.box(.067,.005,.016,'#e0bd73',[.015,.056,.008])
  b.box(.027,.003,.006,brass,[-.004,.044,.023])
  for(const x of [-.011,.005])b.cyl(.003,.003,.008,gold,[x,.045,.029],[PI*.5,0,0],12)
  return {grip:'cup',focus:[0,.053,0]}
}

export function relief(b:Builder):Article{
  const stone='#cabcac'
  b.box(.131,.142,.009,wood,[.05,.047,-.003])
  b.box(.123,.134,.011,stone,[.05,.047,.005])
  const cut=new T.Shape()
  cut.moveTo(-.046,-.037);cut.lineTo(.039,-.037);cut.lineTo(.019,.054);cut.closePath()
  b.extrude(cut,.0013,'#635951',[.049,.044,.011])
  b.extrude(cut,.021,stone,[.064,.05,.0119],undefined,.0011)
  curve(b,[[.019,.082,.012],[.03,.096,.012],[.056,.106,.012],[.093,.089,.012]],.00185,brass)
  return {grip:'pinch',focus:[.049,.051,.012]}
}
