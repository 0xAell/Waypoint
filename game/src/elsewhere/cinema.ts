import * as T from 'three'
import {Builder} from '../core/builder'
import {canopyDepth,frontAt} from './masonry'
import type {Plot} from './boulevard'
import {rod,scatter,type Pin} from './props'
import {panels,plaque,type as letter,type Pen} from './lettering'
import type {Site} from './site'

export const pictures=[
  ['ORISON','THE CITY NEVER DREAMS','CAROL FORD'],
  ['LARK','MEMORY LANE','AUGUST REX'],
  ['VALE','THE LAST EXPRESS','CAROL FORD'],
  ['VESPER','A PILOT IN WINTER','WILLIAM FINCH'],
  ['SUNBEAM','THE COPPER BIRD','IVO VANES'],
  ['ROBIN','STARS OVER FIFTH','SUE WEST'],
  ['PENNANT','A NIGHT IN THE PARK','WILLIAM FINCH'],
]
const tall='"Barlow Condensed",sans-serif'
const ivory='#faedc4',chrome='#c9ad76',red='#941826',ink='#21202a'
const brass=0xb78643,casework=0x322527,rose=0xb41f36,lamp=0xffc853
function blade(g:Pen,i:number){
  const name=pictures[i][0]
  g.fillStyle=ink;g.fillRect(0,0,144,768)
  g.strokeStyle=red;g.lineWidth=7;g.strokeRect(6,6,132,756)
  g.strokeStyle='#ffd271';g.lineWidth=2;g.strokeRect(10,9,124,750)
  g.fillStyle=red;g.fillRect(15,13,114,742)
  const size=Math.min(125,681/name.length)
  for(const [j,c] of [...name].entries()){
    const y=389+(j-(name.length-1)*.5)*size
    letter(g,c,74,y+3,size*1.21,93,ink,tall)
    letter(g,c,72,y,size*1.21,93,ivory,tall)
  }
  for(let k=0;k<47;k++)for(const x of [5,134]){
    g.fillStyle=ivory;g.fillRect(x,15+k*16,4,4)
  }
}
function bill(g:Pen,i:number){
  const [name,film,lead]=pictures[i]
  g.fillStyle=ivory;g.fillRect(0,0,512,174)
  g.strokeStyle=chrome;g.lineWidth=1
  for(let j=1;j<6;j++){g.beginPath();g.moveTo(0,29*j);g.lineTo(512,29*j);g.stroke()}
  g.fillStyle=red;g.fillRect(0,0,512,49)
  letter(g,name+'   •   TONIGHT',256,25,37,467,ivory,tall)
  letter(g,film,256,86,48,479,ink,tall)
  letter(g,lead+'     &     NEWSREEL   1936',256,141,27,469,ink,tall)
}
function poster(g:Pen,i:number){
  const [,film,lead]=pictures[i]
  const sky=g.createLinearGradient(0,0,40,402)
  sky.addColorStop(0,i%2?'#2e4562':'#3c726f')
  sky.addColorStop(1,i%2?'#bd623c':'#e4b473')
  g.fillStyle=sky;g.fillRect(0,0,244,402)
  g.fillStyle=ivory;g.beginPath();g.arc(166,118,53,0,6.29);g.fill()
  for(let k=0;k<9;k++){
    const x=k*30-13,h=119+78*Math.sin(8.9*k+i)+i
    g.fillStyle=ink;g.fillRect(x,347-h,32,h)
    g.fillRect(x+11,329-h,11,26)
    g.fillStyle=chrome
    for(let j=0;j<h-44;j+=18)g.fillRect(x+6,358-h+j,8,7)
  }
  g.fillStyle=red;g.fillRect(0,276,244,81)
  letter(g,lead,122,32,21,209,ivory)
  const words=film.split(' '),cut=Math.ceil(words.length/2)
  for(const [j,part] of [words.slice(0,cut),words.slice(cut)].entries()){
    letter(g,part.join(' '),122,299+j*34,33,204,ivory,tall)
  }
  letter(g,'GALA PREMIÈRE',122,376,18,217,ink)
  g.strokeStyle=chrome;g.lineWidth=3;g.strokeRect(4,4,236,394)
}

function marquee(){
  const b=new Builder('indexed'),lit=new Builder('indexed')
  b.box(9.94,1.74,3.63,casework,[0,5.02,2.02])
  for(const h of [4.14,5.92]){
    b.box(10.28,.14,3.82,brass,[0,h,2.07])
    b.box(10.43,.14,3.89,rose,[0,h+(h<5?-.138:.138),2.094])
    lit.box(10.46,.051,3.91,lamp,[0,h+(h<5?-.234:.234),2.094],undefined,1.21)
  }
  for(const sign of [-1,1]){
    rod(b,[sign*4.41,8.76,.085],[sign*4.41,6.08,3.69],.062,casework)
    const x=sign*3.53
    b.box(1.98,3.84,.32,rose,[x,1.96,.181])
    b.box(1.72,2.68,.39,brass,[x,1.93,.228])
    b.box(.17,4.15,.59,casework,[sign*4.57,2,.293])
    for(const y of [.79,2.94])lit.box(.194,.41,.31,lamp,[sign*4.57,y,.63],undefined,1.93)
  }
  b.box(.53,10.72,1.98,brass,[0,11.36,1.76])
  b.box(.57,10.37,1.82,rose,[0,11.42,1.76])
  b.box(.41,11.65,1.27,casework,[0,11.47,1.76])
  for(const y of [7.93,11.48,15.08]){
    b.box(.38,.28,1.42,casework,[0,y,.62])
    b.box(.57,.26,.32,brass,[0,y,.16])
  }
  for(const x of [-.154,.154])lit.box(.063,10.56,.094,lamp,[x,11.37,2.782],undefined,1.69)
  for(let j=0;j<4;j++)lit.box(10.18-j*.54,.047,.078,lamp,[0,6.26+.114*j,3.86],undefined,1.28)
  for(const x of [-2.21,2.21])for(const z of [1.35,2.76]){
    b.cyl(.143,.21,.37,brass,[x,.19,z],undefined,8)
    b.cyl(.067,.093,.82,casework,[x,.74,z],undefined,7)
    b.ball(.116,brass,[x,1.17,z],1,7)
  }
  return {b,lit}
}

function sideAt(p:Plot,sign:number,u:number,y:number,z:number,w:number,h:number,index:number,light:number){
  const s=frontAt(p,sign*u,y,z,1,plaque(index,light))
  s.matrix.multiply(new T.Matrix4().makeRotationY(sign*Math.PI*.5))
  s.matrix.scale(new T.Vector3(w,h,1))
  return s
}

export function theatres(site:Site,plots:Plot[],timber:Pin[]){
  const signs:Pin[]=[],bills:Pin[]=[],placards:Pin[]=[],chase:Pin[]=[],buildings:Pin[]=[]
  for(const [index,p] of plots.filter(p=>p.kind==='theatre').entries()){
    const depth=canopyDepth(p,timber,5.27)
    buildings.push(frontAt(p,0,0,0,[1,1,depth]))
    const i=index%pictures.length
    for(const sign of [-1,1]){
      signs.push(sideAt(p,sign,.302,11.39,1.76*depth,1.91*depth,10.29,i,1.42))
      bills.push(sideAt(p,sign,4.99,5.02,2.03*depth,3.42*depth,1.61,i,.57))
      placards.push(frontAt(p,sign*3.53,1.94,.456*depth,[1.54,2.56,1],plaque(i,.63,1)))
    }
    bills.push(frontAt(p,0,5.02,3.856*depth,[9.78,1.61,1],plaque(i,.57)))
    for(let j=0;j<41;j++){
      for(const h of [4.16,5.94]){
        chase.push(frontAt(p,(j-20)*.25,h,4.031*depth))
      }
    }
  }
  const m=marquee()
  scatter(site,'Marquees',m.b,site.paint,buildings,{far:274,cast:true,mirror:true})
  scatter(site,'Footlights',m.lit,site.lit,buildings,{far:278,mirror:true})
  panels(site,'Cinema blades',signs,144,768,4,pictures.length,blade,311)
  panels(site,'Now showing',bills,512,174,2,pictures.length,bill,218)
  panels(site,'Gala posters',placards,244,402,4,pictures.length,poster,109)
  const lamps=new T.MeshBasicMaterial()
  lamps.onBeforeCompile=s=>{
    s.uniforms.seconds=site.u.seconds
    const vary='varying float lampPower;\n'
    s.vertexShader=vary+'uniform float seconds;\n'+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      float phase=instanceMatrix[3].z*4.19-seconds*6.23;
      lampPower=1.62+1.21*cos(phase);
    `)
    s.fragmentShader=vary+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      diffuseColor.rgb=vec3(1.,.67,.24)*lampPower;
    `)
  }
  scatter(site,'Marquee bulbs',new T.IcosahedronGeometry(.061,0),lamps,chase,{far:113,mirror:true})
}
