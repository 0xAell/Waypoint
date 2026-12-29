import * as T from 'three'
import {Builder,matte} from '../core/builder'
import type {Point} from './addresses'
import type {Journal} from './journal'
import type {Sidewalk,Stall,Model} from './sidewalk'
import {stand} from './stands'
import type {Winter} from './winter'
import {distance} from './trail'

/** The view from the bus. A single instanced draw per type supplies the
 * smaller models until the address's full room arrives. */
export class Market {
  private readonly types=new Map<Model,T.InstancedMesh>()
  private readonly pose=new T.Object3D()
  constructor(private root:T.Group,private pavement:Sidewalk,private winter?:Winter){}
  private batch(p:Stall){
    const known=this.types.get(p.model)
    if(known)return known
    const b=new Builder('indexed')
    stand(b,p,false)
    const mesh=new T.InstancedMesh(b.geometry(),this.winter?.stalls()??matte,96)
    mesh.name='Pavement · '+p.label
    mesh.count=0
    mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.types.set(p.model,mesh)
    this.root.add(mesh)
    return mesh
  }
  sync(eye:Point,log:Journal,small:boolean,shown:Set<number>){
    this.clear()
    const reach=small?29:44
    for(const p of this.pavement.near(eye.x,eye.z,reach)){
      const e=p.entry
      if(shown.has(e.id)||log.damage(e.id)&p.bit||distance(p,eye)>reach)continue
      const batch=this.batch(p)
      if(batch.count>=batch.instanceMatrix.count)continue
      this.pose.position.set(p.x,e.y+p.rise,p.z)
      this.pose.rotation.y=e.yaw
      this.pose.updateMatrix()
      batch.setMatrixAt(batch.count++,this.pose.matrix)
    }
    for(const b of this.types.values())if(b.count){
      b.visible=true
      b.instanceMatrix.needsUpdate=true
      b.computeBoundingSphere()
    }
  }
  clear(){
    for(const b of this.types.values()){b.visible=false;b.count=0}
  }
  dispose(){
    for(const b of this.types.values()){
      b.removeFromParent()
      b.geometry.dispose()
      b.dispose()
    }
    this.types.clear()
  }
}

const offers:Record<Model,[string,string]>={
  menu:['Read the sidewalk sign','The chalk is fresh. The counter is open.'],
  press:['Read the front page','The paper leads with a story on local buses.'],
  apple:['Check the fruit','A dozen apples sit on a bed of straw.'],
  planter:['Check the soil','The soil is still damp from watering.'],
  cycle:['Read the repair tag','Front tire patched · ready for pickup.'],
  flowers:['Smell the flowers','A hint of lemon and the smell of rain.'],
  books:['Browse the cart','A folded transfer marks a poem about Fifth.'],
  vinyl:['Turn over a sleeve','A radio station stamped it in violet ink.'],
  post:['Read the pickup times','The last collection is at five.'],
  coffee:['Check the spare table','A receipt for two sits under the saucer.'],
  bread:['See what is baking','A few last warm rolls under a linen cloth.'],
  coats:['Check the tailoring','Two threads mark a cuff for hemming.'],
  bags:['Read a luggage tag','Grand Central · please hold for the evening train.']
}
export function inspect(p:Stall){
  if(p.model==='menu'){
    const {entry:e}=p
    switch(e.kind){
      case 'gallery':return ['Read the exhibition sign','Sketchbooks welcome · ask for a pencil.']
      case 'cafe':return ['Read the coffee menu','A cup and toast are seven dollars.']
      case 'books':return ['Check the reading list','This evening’s reading starts at the counter.']
      case 'workshop':return ['Read the service board','Puncture repairs while you wait.']
      case 'bakery':return ['Read the bakery board','Seeded rye and apple turnovers today.']
    }
  }
  return offers[p.model]
}
