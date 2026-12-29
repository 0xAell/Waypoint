import * as T from 'three'
import {hoop,leaf,rod,surface} from './forms'
import {type Pin,type World} from './world'

const ochre=0xb86a3f,fern=0x335741
export function glasshouse(w:World,plots:Pin[],metal:number,glass:number,petal:number,inside:(w:World)=>number){
  w.piece('Potting house',plots,(b,l)=>{
    b.box(11.89,.913,7.671,ochre,[0,.13,0])
    for(let j=0;j<6;j++){
      const z=-3.747+j*1.491
      hoop(b,metal,0,3.217,z,5.71,3.73,.081,0,Math.PI,1,17)
      for(const s of [-1,1])b.box(.157,3.49,.137,metal,[s*5.711,1.619,z])
    }
    for(let j=0;j<13;j++){
      const a=j*Math.PI/12
      b.box(.131,.131,7.691,metal,[5.71*Math.cos(a),3.217+3.73*Math.sin(a),0])
    }
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const x=s*(1.239+2.031*i)
        const y=3.217+3.73*Math.sqrt(1-(x/5.71)**2)
        rod(b,[x,.31,3.71],[x,y,3.71],.091,metal,5)
      }
      if(s<0)b.box(2.441,.181,.23,metal,[0,4.213,3.71])
      b.box(.117,.119,7.91,metal,[s*5.71,1.879,0])
      b.box(4.171,1.113,4.171,ochre,[s*3.371,1.093,0])
      for(let i=0;i<7;i++){
        const x=s*(1.97+1.47*(i%3)),z=i*.53-1.41,h=2.419+.97*Math.sin(i*4.3)
        rod(b,[x,1.419,z],[x,1.39+h,z],.047,fern,5)
        for(let j=0;j<4;j++)leaf(b,j%2?0x7ea94d:fern,[x,1.31+h*(.13+.17*j),z],
          [x+(j%2?1:-1)*.713,2.13+h*(.13+.17*j),z+.461],.317,.21,.141,4)
        l.ball(.31,petal,[x,1.39+h,z],[1.113,.91,1],7,1.311)
      }
    }
  },{far:159,emission:w.lens(inside)})
  const transparent=w.site.material(new T.MeshLambertMaterial({color:glass,transparent:true,opacity:.263,depthWrite:false,side:T.DoubleSide}))
  transparent.forceSinglePass=true
  w.piece('Glass roof',plots,b=>{
    surface(b,glass,28,1,(u,v)=>[5.71*Math.cos(Math.PI*u),3.217+3.731*Math.sin(Math.PI*u),(v-.5)*7.491])
    for(const s of [-1,1]){
      b.box(11.39,2.711,.063,glass,[0,1.851,s*3.631])
      b.box(.061,2.71,7.413,glass,[s*5.681,1.851,0])
    }
  },{far:151,cast:false,pigment:transparent})
}
