import {PI} from './joinery'

export type Brush=CanvasRenderingContext2D
export const green='#244939',vermillion='#b64731',navy='#233952',teal='#26726e'
export const indigo='#314352',ochre='#d6a441',jade='#578165',ivory='#f2e3c3'

export function box(g:Brush,x:number,y:number,w:number,h:number,c:string){
  g.fillStyle=c;g.fillRect(x,y,w,h)
}
export function oval(g:Brush,x:number,y:number,w:number,h:number,c:string,angle=0){
  g.fillStyle=c
  g.beginPath();g.ellipse(x,y,w,h,angle,0,PI*2);g.fill()
}
export function line(g:Brush,color:string,width:number,...points:number[]){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
export function poly(g:Brush,color:string,...points:number[]){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath();g.fillStyle=color;g.fill()
}
export function type(g:Brush,label:string,x:number,y:number,font:string,c:string,width:number){
  g.textAlign='center';g.fillStyle=c;g.font=font;g.fillText(label,x,y,width)
}
export function wash(g:Brush,top:string,bottom:string){
  const grad=g.createLinearGradient(0,0,0,256)
  grad.addColorStop(0,top);grad.addColorStop(1,bottom)
  g.fillStyle=grad;g.fillRect(0,0,256,256)
}
