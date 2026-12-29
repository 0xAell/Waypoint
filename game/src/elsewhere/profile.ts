import type {Rng} from '../core/math'
import type {Pen} from './lettering'

type Fill=string|CanvasGradient
const faces=['#8a4d31','#693b26','#f1b586','#c68655','#98583b','#d99156','#74442e']
const cuts=['#15212a','#c3c1a8','#242429','#77442d','#861f1e','#303339','#432b24','#282631']
const uniforms=['#1f6874','#964237','#283045','#744061','#97713d','#6b405b','#344559','#487562','#303235']
const trims=['#53e0e3','#ffcc78','#ffb6b8','#7bc5ad','#b5d2fb']
export const graphite='#17253a'

export function oval(g:Pen,x:number,y:number,w:number,h:number,fill:Fill,angle=0){
  g.fillStyle=fill
  g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fill()
}
export function figure(g:Pen,rng:Rng,x:number,y:number){
  g.save()
  g.translate(x,y)
  g.scale(rng.pick([-1,1]),1)
  const face=rng.pick(faces),hair=rng.pick(cuts),jacket=rng.pick(uniforms),trim=rng.pick(trims)
  const phones=rng.chance(.51),reader=rng.chance(.54)
  const fade=g.createLinearGradient(-17,-1,22,-1)
  fade.addColorStop(0,'#342d36');fade.addColorStop(.46,face);fade.addColorStop(1,face)
  const cloth=g.createLinearGradient(-22,39,25,39)
  cloth.addColorStop(0,'#1f2832');cloth.addColorStop(.43,jacket);cloth.addColorStop(1,jacket)
  g.fillStyle=cloth
  g.beginPath()
  g.moveTo(-21,110);g.quadraticCurveTo(-32,23,-12,22)
  g.lineTo(9,21);g.quadraticCurveTo(27,24,21,110)
  g.closePath();g.fill()
  g.strokeStyle='#172d3b';g.lineWidth=3
  g.beginPath();g.moveTo(13,27);g.quadraticCurveTo(17,63,13,95);g.stroke()
  g.fillStyle=trim;g.fillRect(1,38,9,3)
  oval(g,-1,18,7,9,fade)
  oval(g,0,22,13,5,jacket)
  oval(g,0,24,14,1.4,trim,.051)
  const look=reader?.31:rng.range(-.12,.115)
  g.save()
  g.rotate(look)
  oval(g,-1,0,11.6,14.4,fade)
  oval(g,6,4,5.3,9,face)
  oval(g,11,3.7,2.9,1.7,face,.31)
  oval(g,8.6,.17,1.5,1,graphite)
  oval(g,9.1,8.4,2.4,.65,'#713732')
  oval(g,5,-12,8.6,3.8,hair,.118)
  oval(g,-3,-8,12.6,9.2,hair)
  oval(g,-8,-2,6.5,12.9,hair,-.04)
  oval(g,-5,3,2.4,3.1,face)
  if(rng.chance(.47)){
    oval(g,-13,-12,7.7,6.4,hair)
    oval(g,-16,-1,4.3,12,hair)
    oval(g,-18,10,3.1,8,hair,.19)
  }
  if(phones){
    g.lineWidth=3;g.strokeStyle=graphite
    g.beginPath();g.moveTo(-6,2);g.quadraticCurveTo(-5,-16,0,-17);g.stroke()
    oval(g,-6,2,6.4,7.8,graphite)
    oval(g,-6,2,4.8,6.1,trim)
    oval(g,-6,2,3.3,4.3,jacket)
  }else{
    g.fillStyle=graphite;g.fillRect(-3,-2,14,.9)
    oval(g,8,0,4.6,3.8,'#092c40cc')
    g.fillStyle=trim;g.fillRect(9,-.2,3.9,.61)
  }
  g.restore()
  if(reader){
    g.save()
    g.translate(33,46)
    g.rotate(.217)
    g.fillStyle=graphite;g.fillRect(-2,-13,9,27)
    g.fillStyle=trim;g.fillRect(-3,-12,1.3,24)
    oval(g,1,1,6,4,face)
    g.restore()
    oval(g,16,56,8,22,cloth,.981)
    oval(g,-4,45,9,25,jacket,-.433)
  }else{
    oval(g,-13,45,9,23,cloth,-.129)
    if(rng.chance(.43)){
      g.fillStyle=graphite;g.fillRect(-14,26,3,26)
      g.fillStyle=trim;g.fillRect(-14,33,3,3)
      oval(g,-24,48,9,19,graphite,-.12)
    }
  }
  g.restore()
}
