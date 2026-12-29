import * as T from 'three'
import {clamp,lerp,smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import type {Point} from './addresses'

// A mate in one on a public chess table. White has a king on g6 and
// a rook on one of the four clear files b through e. Black's king is on
// h8. The white king covers both exits on rank seven. The rook needs to
// reach the back rank. No other piece obstructs any possible rook move.
export const square=(i:number)=>(i-3.5)*.099
const eighth=.17+.839
const letters='abcdefgh'

export function brassMarker(root:T.Object3D){
  const geo=new T.RingGeometry(.055,.067,4,1,Math.PI/4).rotateX(-Math.PI*.5)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#ffb950'}))
  mesh.name='Chess court · square'
  mesh.visible=false
  root.add(mesh)
  return mesh
}

type State='idle'|'study'|'play'|'wait'|'return'|'mate'
export class Endgame {
  readonly rook=new T.Matrix4()
  private state:State='idle'
  private mesh?:T.InstancedMesh
  private index=0
  private watching=false
  private column=-1
  private row=-1
  private from=0
  private to=0
  private time=0
  private attempts=0
  private moveX=0
  private moveZ=0
  private readonly grade
  constructor(readonly x:number,readonly z:number,readonly file:number,private marker:T.Mesh){
    this.grade=elevation(z+.5)-elevation(z-.5)
    this.moveX=file;this.moveZ=7
    this.place(file,7)
  }
  bind(mesh:T.InstancedMesh,slot:number){
    this.mesh=mesh;this.index=slot
  }
  private place(i:number,j:number,lift=0){
    const z=this.z+square(j),y=elevation(z)+eighth+lift
    this.rook.makeTranslation(this.x+square(i),y,z)
    if(this.mesh){
      this.mesh.setMatrixAt(this.index,this.rook)
      this.mesh.instanceMatrix.needsUpdate=true
    }
  }
  clear(){
    this.state='idle';this.time=this.attempts=0
    this.watching=this.marker.visible=false
    this.place(this.file,7)
  }
  private get candidate(){return this.column>=0&&this.row>=0}
  private get legal(){return this.candidate&&(this.column===this.file)!==(this.row===7)}
  private get notation(){return 'R'+letters[this.column]+(8-this.row)}
  get hint(){
    if(!this.watching)return 'Chess court'
    if(this.state==='idle')return 'Look up to stand'
    if(this.state==='mate')return 'Checkmate · R'+letters[this.file]+'8'
    if(this.attempts>1)return 'White to play · Seal the back rank'
    return 'White to play · Mate in one with the rook'
  }
  get prompt(){
    if(!this.watching)return ''
    if(this.state==='idle')return 'Try mate in one'
    if(this.state==='mate')return 'Reset board'
    if(this.state!=='study')return 'Stand up'
    return this.legal?'Play '+this.notation:'Aim at a rook move'
  }
  // Intersect the gaze with the same graded plane the pieces stand on.
  gaze(eye:Point,y:number,yaw:number,pitch:number,hidden:boolean){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const tilt=Math.tan(pitch)+this.grade*c
    const d=(elevation(eye.z)+eighth-y)/tilt
    const x=eye.x-this.x-d*s,z=eye.z-this.z-d*c
    this.watching=d>0&&Math.abs(x)<.748&&Math.abs(z)<.67
    const inside=this.watching&&Math.abs(x)<.47&&Math.abs(z)<.48
    this.column=inside?clamp(Math.round(x/.099+3.5),0,7):-1
    this.row=inside?clamp(Math.round(z/.099+3.5),0,7):-1
    if(this.state==='study'&&inside){
      const z=this.z+square(this.row)
      this.marker.position.set(this.x+square(this.column),elevation(z)+eighth+.002,z)
      this.marker.rotation.x=-Math.atan(this.grade)
      this.marker.visible=!hidden
    }else this.marker.visible=false
  }
  hide(){this.marker.visible=false}
  play(){
    if(!this.watching)return
    if(this.state==='idle'){
      this.state='study'
      return 'Aim at a square for the white rook. Look up to stand.'
    }
    if(this.state==='mate'){
      this.move(1,0,'return')
      return 'Play the position again.'
    }
    if(this.state!=='study')return
    if(!this.legal){
      this.attempts++
      return 'The rook moves in a straight line along a file or rank.'
    }
    this.moveX=this.column;this.moveZ=this.row
    this.move(0,1,'play')
    if(this.row===0)return this.notation+'# · The white king covers g7 and h7.'
    this.attempts++
    return this.column===7?'The black king can still reach g8.':'The black king is not in check. Try another square.'
  }
  private move(from:number,to:number,state:State){
    this.from=from;this.to=to;this.state=state
    this.time=0;this.marker.visible=false
  }
  tick(dt:number,reduced:boolean){
    if(this.state==='wait'){
      if((this.time+=dt)>.563)this.move(1,0,'return')
      else return false
    }
    if(this.state!=='play'&&this.state!=='return')return false
    const d=reduced?1:clamp((this.time+=dt)/.391,0,1)
    const mix=lerp(this.from,this.to,smooth(.086,.892,d))
    const lift=.03*Math.sin(Math.PI*d)
    this.place(lerp(this.file,this.moveX,mix),lerp(7,this.moveZ,mix),lift)
    if(d<1)return false
    this.time=0
    this.state=this.to===0?'study':this.moveZ===0?'mate':'wait'
    return true
  }
}
