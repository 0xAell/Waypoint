import * as T from 'three'
import type {Builder} from '../core/builder'
import {casePlate,shelter} from './shelter'
import {stampPlate,type Row} from './stopPrint'

const seal='#263542',blue='#17578a',paper='#fff5da',steel='#8b9592',stove='#454b4a',pine='#386060'
const half=Math.PI*.5
const sides=[-1,1]
export const flag={x:1.017,y:2.91,z:.052,w:2.197,h:.653}

function mast(b:Builder){
  const {x,y,w,h}=flag
  b.cyl(.044,.062,3.91,stove,[0,1.97,0],undefined,8)
  b.cyl(.071,.092,.21,seal,[0,.115,0],undefined,8)
  b.cyl(.063,.06,.076,paper,[0,.842,0],undefined,8)
  // The upper flag reaches over the sidewalk. Its old centre line on
  // the pole put 51 cm of the sign in the path of the bus body.
  b.box(w+.044,h+.058,.084,blue,[x,y,0])
  for(const t of sides)b.box(w+.029,.019,.089,steel,[x,y+t*(h*.5+.013),0])
  b.box(.276,.16,.12,seal,[.067,3.289,0])
  const u=.366
  b.cyl(.448,.448,.065,blue,[u,3.74,0],[half,0,0],20)
  for(const s of sides){
    b.box(.414,.451,.017,paper,[u,3.767,s*.038])
    b.box(.352,.176,.018,blue,[u,3.823,s*.049])
    for(const d of sides){
      b.box(.088,.104,.026,seal,[u+d*.134,3.517,s*.042])
      b.box(.047,.053,.021,blue,[u+d*.137,3.617,s*.053])
    }
  }
  b.box(.328,.804,.182,seal,[0,1.46,0])
  b.box(.299,.766,.192,steel,[0,1.46,0])
  for(const d of sides){
    b.box(.282,.751,.012,paper,[0,1.46,d*.093])
    b.box(.313,.035,.196,pine,[0,1.46+d*.384,0])
  }
  // Preserve the yellow front-door mark and the guide along the tyre line.
  b.box(1.19,.017,.199,'#f4c448',[-1.25,-.113,2.65])
  b.box(.142,.019,12.32,'#ecbe55',[-.73,-.112,7.26])
}

function shelterFrame(b:Builder){
  const {centre,radius,front,back,seat}=shelter
  for(const s of sides){
    const z=centre+s*radius
    b.box(.09,2.44,.09,stove,[back,1.22,z])
    b.box(.096,2.44,.096,stove,[front,1.22,z])
    b.box(.092,.761,.092,steel,[back,.436,z])
    b.box(.098,.688,.098,steel,[front,.389,z])
    b.box(.099,.052,.099,paper,[front,1.06,z])
    b.box(.099,.091,.099,pine,[front,1.134,z])
    b.box(back-front+.086,.15,.098,stove,[(front+back)*.5,2.371,z])
    b.box(.083,.291,.291,steel,[front,2.396,z-s*.143],[s*.785,0,0])
  }
  b.box(.092,.083,radius*2,steel,[back,2.394,centre])
  b.box(.096,.216,radius*2,seal,[back,.277,centre])
  for(const z of [centre-.284,centre+1.209]){
    b.box(.048,2.041,.052,steel,[back,1.371,z])
  }
  for(const y of [.944,1.634,1.709]){
    b.box(.066,.024,radius*2,steel,[back,y,centre])
  }
  b.box(back-front+.28,.14,6.08,stove,[(front+back)*.5,2.514,centre])
  b.box(back-front+.337,.058,6.142,steel,[(front+back)*.5,2.596,centre])
  b.box(.071,.127,5.906,pine,[front-.153,2.502,centre])
  for(let j=-3;j<=3;j++){
    b.box(1.087,.057,.046,steel,[(front+back)*.5,2.417,centre+j*.748])
  }
  // The six front-to-back boards share their top with the registered seat.
  for(let k=0;k<6;k++){
    b.box(.078,.074,4.8,k%2?'#9d623e':'#8a5333',[seat+(k-2.5)*.086,.516,centre])
  }
  for(const z of [centre-1.859,centre,centre+1.859]){
    b.box(.37,.452,.091,seal,[seat,.226,z])
    b.box(.435,.031,.172,steel,[seat,.033,z])
    b.box(.495,.057,.063,stove,[seat,.457,z])
  }
  for(const s of sides){
    const z=centre+s*2.346
    b.box(.473,.044,.051,steel,[seat,.733,z])
    for(const d of sides)b.box(.033,.184,.043,stove,[seat+d*.212,.639,z])
  }
  for(let i=0;i<3;i++)b.box(.043,.084,4.768,i===1?'#9d623e':'#8a5333',[seat+.212+.016*i,.728+i*.097,centre])
}

export function stopFurniture(b:Builder,row:Row){
  mast(b)
  shelterFrame(b)
  const {back}=shelter,{w,h,y,z}=casePlate
  b.box(.122,h+.084,w+.084,seal,[back,y,z])
  for(const s of sides){
    b.box(.129,h+.023,.036,steel,[back,y,z+s*(w+.024)*.5])
    b.box(.128,.033,w+.064,steel,[back,y+s*(h+.024)*.5,z])
    const [u,v,d]=stampPlate(row,s)
    b.cyl(.026,.026,.009,paper,[u,v,d],[0,0,half],10)
    b.cyl(.021,.021,.008,'#dd3518',[u+s*.006,v,d],[0,0,half],10,1.663)
  }
}

// The three strips go into the existing signal glow batch. Grade all of
// them with the frame, including their ends ten metres behind the mast.
export function stopLights(b:Builder,matrix:T.Matrix4){
  const {front,back,centre}=shelter
  const p=new T.Vector3(),a=new T.Euler().setFromRotationMatrix(matrix)
  const bar=(x:number,y:number,w:number,h:number,d:number)=>{
    p.set(x,y,centre).applyMatrix4(matrix)
    b.box(w,h,d,paper,[p.x,p.y,p.z],[a.x,a.y,a.z],1.161)
  }
  bar(front-.193,2.49,.019,.082,5.812)
  bar(front+.163,2.389,.12,.026,5.481)
  bar(back-.228,2.389,.089,.026,5.481)
}
