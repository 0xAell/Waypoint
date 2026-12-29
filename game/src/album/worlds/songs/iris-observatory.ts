import * as T from 'three'
import {halos} from '../air'
import {archivolt,iris,pendulums} from '../observatory'
import {grassShoulder} from '../camp'
import {banks,belt,orchard} from '../flora'
import {bars,hoop,rod,stem,Strokes,surface} from '../forms'
import {fireGlass} from '../glaze'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type World} from '../world'

const amber=0xffb844,glass=0x46b7cf,brass=0xb47945,pearl=0xffebcb,stone=0x99959d
const dawn=(w:World)=>w.cue(150.79,163.91)
const look=(w:World)=>w.cue(2.63,7.57)*(1-.87*w.cue(30.31,35.11))+.81*w.cue(49.11,57.91)*
  (1-w.cue(62.36,72.17))+.87*w.cue(117.7,126.34)
const swing=(w:World)=>.11+.83*w.arc(.061,.074,.091,.119)+.711*w.arc(.42,.461,.623,.679)+.67*dawn(w)

function towers(w:World,site:Pin[]){
  w.piece('Twin observatories',site,(b,l)=>{
    b.box(24.74,.939,8.16,stone,[0,.19,-1.37])
    for(const s of [-1,1]){
      const x=6.41*s
      for(const side of [-1,1]){
        const a=x+4.41*side
        b.box(1.291,15.91,4.41,stone,[a,7.66,-.711])
        b.box(1.74,1.61,4.91,0x626378,[a,.641,-.71])
        b.box(1.79,.671,4.71,brass,[a,6.97,-.717])
        l.box(.121,4.91,.147,amber,[a,3.891,1.529],undefined,1.36)
        for(let i=0;i<3;i++)b.box(1.37,.17,4.47,brass,[a,10.91+i*1.461,-.71])
      }
      b.box(9.81,.573,5.226,stone,[x,7.273,-.71])
      b.box(9.81,.681,5.227,brass,[x,15.859,-.71])
      archivolt(b,x,3.117,-.719,3.911,3.971,stone)
      bars(b,brass,[x-3.91,6.44,0],[x+3.91,6.44,0],.289)
      for(const q of [-1,1]){
        surface(b,0x2b6c74,13,9,(u,v)=>{
          const a=u*Math.PI,t=v*Math.PI*.5
          return [x+q*(.459+4.074*Math.sin(a)*Math.cos(t)),16.114+4.181*Math.sin(t),-.71+3.39*Math.cos(a)*Math.cos(t)]
        })
        stem(b,brass,t=>[x+q*.459,16.114+4.181*Math.sin(t*Math.PI),-.71+3.39*Math.cos(t*Math.PI)],.134,21)
      }
      rod(b,[x,16.841,-.93],[x,20.793,3.37],.397,0x152239,13)
      rod(b,[x,20.531,3.13],[x,20.976,3.63],.481,brass,13)
      l.ball(.331,glass,[x,21.053,3.74],1,8,1.481)
    }
  },{far:286,pigment:pigment(w,'stone')})
  const arms=[...w.offset(site,6.41,6.41,.03,1.771),...w.offset(site,-6.41,6.41,.03,1.771)]
  pendulums(w,arms,swing)
}

function eyes(w:World,at:Pin[]){
  const lenses=[...w.offset(at,-6.41,11.74,1.391),...w.offset(at,6.41,11.74,1.391)]
  iris(w,lenses,look)
  w.piece('Hand-leaded eyes',lenses,(b,l)=>{
    b.cyl(3.873,3.873,.29,0x29263a,[0,0,-.201],up,41)
    for(const r of [3.83,3.49,2.131])hoop(b,brass,0,0,.219,r,r,.127,0,tau,1,47)
    for(const s of [-1,1]){
      stem(b,pearl,t=>[(t-.5)*9.13,s*3.51*Math.sin(t*Math.PI),.147],.181,27,6)
    }
    const shards=[new Strokes(),new Strokes(),new Strokes()]
    for(let k=0;k<72;k++){
      const a=k*tau/72
      const x=Math.sin(a),y=Math.cos(a)
      const r=2.781+.671*Math.sin(k*2.371)
      shards[k%3].line([x*.791,y*.791,.091],[x*r,y*r,.153],.071,1.57)
    }
    shards[0].merge(l,glass,1.73)
    shards[1].merge(l,amber,1.51)
    shards[2].merge(l,pearl,1.119)
    l.ball(.47,pearl,[-.81,.611,.591],1,8,2.71)
  },{far:223,emission:w.lens(w=>.27+.93*look(w)+.239*dawn(w)),motion:(w,o)=>{o.rotation.z=.13*Math.sin(w.t*.319)}})
  w.piece('Dawn caught in the pupils',lenses,(_,l)=>{
    l.ball(.949,0xffffff,[0,0,.417],[1,1,.29],16,1.89)
  },{far:194,emission:fireGlass(w,0xff6c1a,0xffef87,w=>.17+.311*look(w)+1.71*dawn(w)),motion:(w,o)=>{
    o.scale.setScalar(.413+.41*look(w)+.941*dawn(w))
  }})
  halos(w,w.offset(lenses,0,0,1.01),amber,11,11,.831,dawn)
  w.glow(w.offset(lenses,0,.391,3.61),amber,11.41,w=>.57*look(w)+1.41*dawn(w))
}

export const irisObservatory:Place={
  number:9,id:'tvoi-glaza',name:'Iris Observatory',accent:'#ffd184',duration:168.229,
  description:'A pair of stained-glass irises opens above star pendulums and catches the rising sun.',
  setting:{
    light:[[0x223869,0xf0b791,0xa56974,0xffcf8b,.53,.139],[0x081534,0x2a497b,0x2b395d,0x93c1ff,.931,.193],
      [0x63476d,0xffcc65,0xba6f53,0xffcb71,.339,.193]],
    sky:'moon',air:'motes',ground:['garden',0x2e3f39,0x7c9060],horizon:['folds',0x403952,0x7d6477],
    lamps:'copper',wet:.37,haze:3.671,bearing:-.47,changes:[.131,.39,.837,.966],
  },
  *build(w){
    const pair=w.row(p=>p.feature()&&p.at(27.19,p.sign*13.14,1,-.251,p.outer?.21:-.21))
    w.assembly(pair,211)
    towers(w,pair)
    yield
    eyes(w,pair)
    yield
    orchard(w,w.row((p,r)=>p.at(21.331,p.sign*-15.141,r.range(1.37,2.39),-.21)),0x593831,[0x74575c,0xb66061,0xd99079])
    grassShoulder(w,banks(w,4),[0x2c4c42,0x638153,0x869d63],.84)
    const small=belt(w,2,43.13,7.17,1.43,3.19)
    orchard(w,small,0x54332b,[0x35554e,0x526f52,0x9a7b39])
    mist(w,pearl,.27,w=>.63+.47*dawn(w),4.96)
    const gold=new T.Color(0xffce5f)
    w.clouds(w=>.17+.69*w.arc(.079,.11,.127,.143))
    w.play(w=>{
      w.site.light.horizon.lerp(gold,.47*dawn(w))
      w.brush.sparks.value=.19+1.21*dawn(w)
    })
  },
}
