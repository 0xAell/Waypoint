import * as T from 'three'
import {pilot} from '../bus/cockpit'
import {board} from '../bus/stock'
import {deck} from '../bus/saloon'
import {canvasTexture} from '../core/builder'
import {smooth} from '../core/math'
import type {ShiftNotes} from './notes'

// The new slip lies against the existing pencil and clip. Never attach
// it to the windscreen, so it cannot obscure a crossing or pedestrian.
export class Clip {
  private image=canvasTexture(512,320,()=>{})
  readonly paper=new T.Mesh(new T.PlaneGeometry(.183,.111),new T.MeshBasicMaterial({map:this.image}))
  private age=0
  private previous=''
  constructor(body:T.Group){
    this.paper.visible=false
    this.paper.name='Incoming transfer'
    body.add(this.paper)
  }
  update(dt:number,n:ShiftNotes,reduced:boolean){
    this.paper.visible=n.pending
    if(!n.pending){this.previous='';return}
    const key=n.seed+' '+n.clues
    if(key!==this.previous){
      this.age=0
      this.previous=key
      const g=this.image.image.getContext('2d')!
      const ink=n.kind==='invite'?'#07524e':'#ac402a'
      g.fillStyle='#fff2c7';g.fillRect(0,0,512,320)
      g.fillStyle=ink;g.fillRect(9,12,494,67)
      g.textAlign='center';g.fillStyle='#fff6df';g.font='bold 40px sans-serif'
      g.fillText('WAYPOINT    /    13',256,59)
      g.fillStyle=ink;g.font='bold 61px Georgia'
      g.fillText(n.kind==='invite'?'FOR PIP':'EVIDENCE',256,163,475)
      g.fillRect(41,184,430,5)
      g.font='bold 36px monospace'
      g.fillText(n.kind==='invite'?n.story.where.toUpperCase():'Nº '+n.file.number+'   '+n.clues+' / 3',256,235,452)
      for(let i=0;i<16;i++){
        g.beginPath();g.arc(32+i*30,285,7,0,Math.PI*2);g.fill()
      }
      this.image.needsUpdate=true
    }
    this.age+=dt
    const lift=reduced?0:1-smooth(0,.48,this.age)
    this.paper.position.set(pilot.x+board.x+.003,deck+.879+.024*lift,pilot.z+board.z+.013-.041*lift)
    this.paper.rotation.set(-Math.PI*.5+.18*lift,0,-.1-.166*lift,'YXZ')
  }
}