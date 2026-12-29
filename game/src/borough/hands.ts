import * as T from 'three'
import {clamp,lerp,smooth} from '../core/math'
import type {Builder} from '../core/builder'
import {lampSpread} from '../core/pigment'
import {curve,Paint,type XYZ} from '../inside/art'
import {felt,tailor} from '../inside/tailoring'
import {drivingGlove,sleeves} from '../manhattan/operator'
import {ServiceWatch} from '../manhattan/watch'
import {sample,type Grip} from './objects'
import {printObject} from './objectPrint'
import type {Item} from './neighbours'

const layer=28
const cork='#ba7a42',leather='#573933',rubber='#25303a',steel='#b6c3c2',brass='#cd943f'
const axis:XYZ=[Math.PI/2,0,0]

function mallet(b:Builder){
  // The tenon and ferrule carry a double-sided replaceable rubber head.
  const x=-.004,z=.009,y=.179
  tailor(b,[
    [-.112,.005,.005],[-.109,.019,.021],[-.096,.019,.021],[-.092,.016,.017],
    [.049,.014,.016],[.058,.016,.016],[.076,.013,.014],[.123,.012,.015],[.191,.014,.018]
  ],cork,[x,0,z],undefined,16)
  for(let i=0;i<7;i++)b.cyl(.017,.018,.005,leather,[x,-.096+i*.008,z],undefined,18)
  b.cyl(.017,.017,.006,brass,[x,.063,z],undefined,18)
  b.cyl(.019,.016,.024,brass,[x,.135,z],undefined,20)
  b.cyl(.037,.037,.087,'#4a5261',[x,y,z],axis,32)
  b.cyl(.031,.032,.041,leather,[x,y,z],axis,28)
  for(const d of [-1,1]){
    b.cyl(.039,.039,.018,brass,[x,y,z+d*.036],axis,32)
    b.cyl(.0395,.0395,.003,steel,[x,y,z+d*.029],axis,32)
    b.cyl(.037,.037,.018,rubber,[x,y,z+d*.052],axis,32)
    b.cyl(.041,.041,.015,'#354047',[x,y,z+d*.064],axis,32)
    b.cyl(.039,.039,.006,rubber,[x,y,z+d*.072],axis,32)
    b.cyl(.034,.034,.003,'#3e4855',[x,y,z+d*.076],axis,32)
    b.cyl(.013,.013,.002,rubber,[x,y,z+d*.078],axis,24)
  }
  return new T.Vector3(x,y,z-.079)
}

function ratchet(b:Builder){
  const x=.004,z=.009,y=.115
  const paint='#bc5b2a'
  // Compact right-angle driver. The bit stays at the screw while the
  // grip turns, then the pawl slips on the short return stroke.
  tailor(b,[
    [-.088,.005,.005],[-.083,.017,.018],[-.079,.021,.021],[-.058,.017,.018],
    [.052,.014,.016],[.063,.019,.02],[.071,.02,.022],[.094,.014,.015],[.118,.016,.018]
  ],paint,[x,0,z],undefined,18)
  for(const h of [-.075,-.068,.064])b.cyl(.021,.021,.004,rubber,[x,h,z],undefined,20)
  b.cyl(.017,.017,.016,steel,[x,.091,z],undefined,20)
  b.cyl(.026,.026,.055,paint,[x,y,z-.004],axis,28)
  b.cyl(.025,.025,.015,steel,[x,y,z-.026],axis,28)
  b.cyl(.023,.023,.01,leather,[x,y,z+.0215],axis,24)
  b.cyl(.018,.018,.005,steel,[x,y,z+.028],axis,24)
  b.cyl(.008,.008,.005,brass,[x,y,z+.031],axis,24)
  b.box(.006,.02,.005,'#32444e',[x+.004,y-.007,z+.033],[-.07,0,.56])
  b.cyl(.017,.017,.037,rubber,[x,y,z-.046],axis,24)
  for(let i=0;i<4;i++)b.cyl(.018,.018,.002,'#52616a',[x,y,z-.043-i*.005],axis,24)
  b.cyl(.011,.013,.021,steel,[x,y,z-.075],axis,18)
  b.cyl(.006,.006,.047,'#596167',[x,y,z-.102],axis,6)
  b.box(.011,.002,.01,steel,[x,y,z-.128])
  return new T.Vector3(x,y,z-.133)
}

const right=new T.Vector3(1,0,0)
function rig(finish:T.Material,d:number,glove:Paint,name:string){
  const coat=new Paint(),sleeve=new Paint()
  tailor(coat.b,[
    [0,.088,.082],[.067,.084,.076],[.145,.072,.073],[.187,.068,.068],
    [.202,.073,.067],[.214,.064,.065],[.239,.065,.064],[.258,.056,.055],
    [.273,.034,.035],[.277,.002,.002]
  ],'#1e354b')
  sleeves(sleeve.b,d)
  // At this distance the braid needs to clear the folds in the coat.
  for(const y of [.178,.184])sleeve.b.cyl(.058,.058,.0027,'#b7985e',[0,y,0],undefined,36)
  const root=new T.Group()
  const piece=(p:Paint,name:string)=>{
    const mesh=felt(p).children[0] as T.Mesh
    mesh.name=name
    mesh.layers.set(layer)
    mesh.castShadow=mesh.receiveShadow=false
    mesh.material=finish
    root.add(mesh)
    return mesh
  }
  const upper=piece(coat,'Coat'),lower=piece(sleeve,'Cuff'),grip=piece(glove,name)
  root.name=d<0?'Evelyn · left hand':'Evelyn · right hand'
  const shoulder=new T.Vector3(d*.192,-.255,.031)
  const wrist=new T.Vector3(),elbow=new T.Vector3(),delta=new T.Vector3(),pole=new T.Vector3()
  const x=new T.Vector3(),z=new T.Vector3(),frame=new T.Matrix4()
  const fit=(node:T.Mesh,a:T.Vector3,b:T.Vector3)=>{
    delta.subVectors(b,a)
    node.position.copy(a)
    node.scale.y=delta.length()/.237
    delta.normalize()
    z.crossVectors(right,delta).normalize()
    x.crossVectors(delta,z)
    node.quaternion.setFromRotationMatrix(frame.makeBasis(x,delta,z))
  }
  const reach=(offset:T.Vector3,turn=0)=>{
    wrist.copy(offset).applyQuaternion(grip.quaternion).add(grip.position)
    // Solve the elbow toward the outside and down. The hand uses the
    // same metacarpal offset and two constant sleeve lengths as the cab.
    const span=delta.subVectors(wrist,shoulder).length()
    delta.normalize()
    pole.set(.47*d,-1,-.12)
    pole.addScaledVector(delta,-pole.dot(delta)).normalize()
    elbow.lerpVectors(shoulder,wrist,.5).addScaledVector(pole,Math.sqrt(Math.max(0,.307*.307-span*span*.25)))
    fit(upper,shoulder,elbow)
    fit(lower,elbow,wrist)
    if(turn)lower.rotateY(turn)
  }
  return {root,grip,reach,cuff:d<0?lower:undefined}
}

function arm(repair:boolean,finish:T.Material){
  const d=repair?-1:1,glove=new Paint()
  drivingGlove(glove.b,d)
  const face=repair?ratchet(glove.b):mallet(glove.b)
  const {root,grip,reach,cuff}=rig(finish,d,glove,repair?'Ratchet driver':'Rubber mallet')
  const socket=new T.Object3D()
  socket.name='Working face'
  socket.position.copy(face)
  grip.add(socket)
  const wrist=new T.Vector3(.068*d,-.018,.055),delta=new T.Vector3()
  const solve=(t:number,aspect:number)=>{
    const contact=repair?.146:.089
    const up=smooth(0,contact,t),down=repair?smooth(.382,.592,t):smooth(.211,.424,t)
    const recoil=repair?0:smooth(.09,.215,t)
    const raised=up-down
    const turn=repair?smooth(.15,.233,t)-.696*smooth(.233,.289,t)+.613*smooth(.289,.381,t):0
    const narrow=clamp(aspect*1.1,.45,1)
    const horizontal=lerp(.287,.018,raised)+.088*recoil*(1-down)
    const height=lerp(-.384,-.048,raised)+.098*recoil*(1-down)
    const depth=lerp(.196,.622,raised)-.179*recoil*(1-down)
    const pitch=repair?lerp(.348,-.042,raised):lerp(.471,-.242,raised)+.457*recoil*(1-down)
    const tilt=repair?-.212+turn*.618:.394+.132*down
    grip.rotation.set(pitch,.116*d,tilt,'YXZ')
    grip.position.set(horizontal*d*narrow,height,-depth)
      .sub(delta.copy(face).applyQuaternion(grip.quaternion))
    reach(wrist,repair?-.24+.379*turn:0)
  }
  return {root,cuff,solve,stop:repair?.598:.431}
}

type Pose=Grip|'tray'
function gripPose(style:Pose,finish:T.Material){
  const hand=new Paint(),b=hand.b
  const glove='#66413a',palm='#4f3533',stitch='#ae7e5e'
  const wrist=new T.Vector3(-.068,-.018,.055)
  if(style==='loop')drivingGlove(b,-1)
  else if(style==='pinch'){
    // Bring the thumb over the lower corner. The book's pages pass
    // between the thumb and forefinger; the other digits brace its back.
    wrist.set(-.087,-.091,.003)
    b.ball(.037,palm,[-.08,-.084,.004],[1.06,1.224,.85],17)
    b.ball(.044,glove,[-.058,-.049,-.006],[1.061,1.062,.605],17)
    for(let i=0;i<4;i++){
      const x=-.027-i*.012,y=-.013-.013*i
      const end:XYZ=[.023-.012*i,y+.035-i*.008,-.018]
      curve(b,[[x-.023,y-.026,-.012],[x,y,-.022],[x+.02,y+.012,-.023],end],.0109,palm)
      b.ball(.011,glove,end)
      curve(b,[[x-.027,y-.02,.004],[x-.011,y-.009,-.009],[x+.005,y+.004,-.012]],.00089,stitch)
    }
    b.ball(.031,glove,[-.047,-.044,.012],[.979,1.07,.837],16)
    curve(b,[[-.061,-.056,.019],[-.04,-.029,.024],[-.017,-.01,.023],[.002,.004,.016]],.0164,glove)
    b.ball(.0164,glove,[.002,.004,.016],1,16)
    curve(b,[[-.069,-.046,.03],[-.046,-.024,.038],[-.024,-.004,.036],[-.006,.011,.028],[.004,.018,.02]],.00113,stitch,12)
  }else{
    // Fingers support the weight. The thumb turns in to steady the rim.
    wrist.set(-.061,-.074,.041)
    b.ball(.038,palm,[-.058,-.067,.037],[1,1.176,1],15)
    b.ball(.045,glove,[-.037,-.038,.011],[1.183,.793,1.189],18)
    for(let i=0;i<4;i++){
      const z=.033-i*.022,x=.051-Math.abs(i-1)*.009
      const end:XYZ=[x,-.008,z*.87]
      curve(b,[[-.039,-.029,z+.005],[-.009,-.021,z],[x*.61,-.016,z],end],.01146,i%2?glove:palm)
      b.ball(.0117,glove,end)
      curve(b,[[-.039,-.055,z],[-.009,-.032,z],[x*.61,-.027,z],[x,-.018,z*.87]],.00108,stitch)
    }
    const flat=style==='tray'
    const joint:XYZ=flat?[-.048,-.022,.059]:[-.047,.008,.038]
    const tip:XYZ=flat?[-.023,-.017,.054]:[-.031,.015,.035]
    curve(b,[[-.066,-.046,.048],[-.059,-.033,.052],joint,tip],.0169,glove)
    b.ball(.0169,glove,tip,1,15)
    curve(b,[[-.078,-.044,.058],[-.07,-.026,.064],[joint[0]-.006,joint[1]+.008,joint[2]+.014],[tip[0],tip[1]+.009,tip[2]+.014]],.00112,stitch)
  }
  return {...rig(finish,-1,hand,'Inspect'),wrist}
}

const readTime=1.737

// The action follows the driver's eye. It never rotates or translates the
// camera. Keep hands out of mirrors, wet-road passes and other viewpoints.
export class Hands {
  private readonly arms=new Map<boolean,ReturnType<typeof arm>>()
  private readonly poses=new Map<Pose,ReturnType<typeof gripPose>>()
  private readonly finish=new T.MeshPhongMaterial({vertexColors:true,specular:0x352923,shininess:28})
  private readonly dial=new T.Group()
  private watch?:ServiceWatch
  private playing?:ReturnType<typeof arm>
  private picked?:{item:Item;reach:number}
  private held?:T.Mesh
  private print?:ReturnType<typeof printObject>
  private last?:T.PerspectiveCamera
  private time=0
  constructor(private parent:T.Group){
    this.finish.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>',lampSpread(22))
        .replace('#include <opaque_fragment>',`
        float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float rim=(1.-facing)*(1.-facing);
        outgoingLight+=diffuseColor.rgb*(.246+.139*normal.y+.32*rim);
        outgoingLight+=.058*rim*vec3(1.,.8,.59);
        #include <opaque_fragment>`)
    }
  }
  begin(repair:boolean,reach:number){
    this.clear()
    let item=this.arms.get(repair)
    if(!item){
      item=arm(repair,this.finish)
      this.arms.set(repair,item)
      this.parent.add(item.root)
    }
    // Keep the projected grip unchanged when the driver is pressed up
    // against glass. The normal depth test still hides it behind scenery.
    item.root.scale.setScalar(clamp(reach/.672,.452,1))
    this.playing=item
    // Breakage and its cue are immediate. Let the driver finish the last
    // few centimetres as the first chips begin to separate.
    this.time=repair?0:.043
  }
  inspect(item:Item,reach:number){
    this.clear()
    this.picked={item,reach}
    this.time=0
  }
  private lift(item:Item,reach:number){
    const article=sample(item)
    const style=article.grip
    article.geometry.computeBoundingBox()
    const size=article.geometry.boundingBox!.getSize(new T.Vector3())
    // A model base or instrument case covers the whole palm. Slide the
    // thumb underneath so it cannot pass through the article.
    const hold=style==='cup'&&size.x>.124&&size.z>.058?'tray':style
    let pose=this.poses.get(hold)
    if(!pose){
      pose=gripPose(hold,this.finish)
      this.poses.set(hold,pose)
      this.parent.add(pose.root)
    }
    const {root,cuff,grip,wrist,reach:solveArm}=pose
    root.scale.setScalar(clamp(reach/.52,.436,1))
    const held=this.held=new T.Mesh(article.geometry,this.finish)
    held.name='In hand · '+item
    held.layers.set(layer)
    grip.add(held)
    if(style==='pinch'&&article.print){
      // Leave the first digit clear on the short slips, particularly
      // the dairy stamp and apartment plates.
      if(article.print.round)held.position.y=.009
      else held.position.set(.013,.021,0)
    }
    if(article.print){
      const print=this.print=printObject(item,article.print)
      print.panel.layers.set(layer)
      held.add(print.panel)
    }
    const distance=.283+Math.min(.174,.587*Math.max(size.x,size.y))
    const focus=new T.Vector3(...article.focus).add(held.position),delta=new T.Vector3()
    const solve=(t:number,aspect:number)=>{
      const rise=smooth(0,.323,t)-smooth(1.364,readTime,t)
      const turn=smooth(.209,.674,t)-smooth(.847,1.59,t)
      const narrow=clamp(aspect*1.34,.45,1)
      const pitch=style==='cup'?.156+.19*turn:-.158+.108*turn
      grip.rotation.set(lerp(-.647,pitch,rise),.264-.365*turn,lerp(-.573,.083,rise)-.121*turn,'YXZ')
      grip.position.set(lerp(-.165*narrow,-.008,rise),lerp(-.448,style==='loop'?.003:-.032,rise)-.012*turn,
        -lerp(.176,distance+.118*(1-narrow),rise)+.041*turn)
        .sub(delta.copy(focus).applyQuaternion(grip.quaternion))
      solveArm(wrist,-.209+.163*turn)
    }
    this.playing={root,cuff,solve,stop:readTime}
  }
  advance(dt:number){
    if((this.playing||this.picked)&&(this.time+=dt)>=(this.playing?.stop??readTime))this.clear()
  }
  frame(cam:T.PerspectiveCamera,clock=0){
    if(!this.playing&&this.picked)this.lift(this.picked.item,this.picked.reach)
    if(!this.playing)return
    const {root,solve,cuff}=this.playing
    if(cuff){
      // Keep one set of mechanical hands for all left-handed poses.
      if(!this.watch){
        this.watch=new ServiceWatch(this.dial)
        this.dial.traverse(o=>o.layers.set(layer))
      }
      if(this.dial.parent!==cuff)cuff.add(this.dial)
      this.watch.set(clock)
    }
    root.visible=true
    root.position.copy(cam.position)
    root.quaternion.copy(cam.quaternion)
    solve(this.time,cam.aspect)
    cam.layers.enable(layer)
    this.last=cam
  }
  restore(){
    this.last?.layers.disable(layer)
    this.last=undefined
  }
  clear(){
    this.restore()
    if(this.playing)this.playing.root.visible=false
    this.print?.dispose()
    this.print=undefined
    this.held?.removeFromParent()
    this.held?.geometry.dispose()
    this.held=undefined
    this.picked=undefined
    this.playing=undefined
  }
  dispose(){
    this.clear()
    this.dial.removeFromParent()
    this.dial.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
    })
    for(const {root} of [...this.arms.values(),...this.poses.values()]){
      root.removeFromParent()
      root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    }
    this.finish.dispose()
    this.arms.clear()
    this.poses.clear()
  }
}
