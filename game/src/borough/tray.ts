import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Builder} from '../core/builder'
import {brass,chestnut,gold,iron,rod,shade,sides,walnut} from './joinery'
import {sample} from './objects'
import {printObject} from './objectPrint'
import type {Fixture,Room} from './rooms'

// Distances along the front of the shelf are measured as the customer
// sees it. Turn the whole fitting around for a left-hand cabinet.
const level=1.113,tagX=-.153,tagY=1.218,tagZ=.163
export function orderSlip(p:Fixture){
  const side=Math.sign(p.u)
  return {x:p.u-side*(p.hx+tagZ),y:tagY,z:-p.d+side*tagX,w:.291,h:.146,yaw:-side*Math.PI*.5}
}

export function offer(r:Room){
  const p=r.shelf,side=Math.sign(p.u),slip=orderSlip(p)
  const b=new Builder('indexed'),accent=shade(r.entry)
  const local=new T.Matrix4().makeRotationY(slip.yaw).setPosition(p.u-side*p.hx,0,-p.d)
  // Narrow brass brackets hook over the case. A felt-lined return tray
  // fits inside the player's shoulder clearance, even at a small kiosk.
  for(const t of sides){
    const x=t*.281
    b.box(.031,.24,.203,iron,[x,level-.128,-.084])
    rod(b,[x,level-.21,.007],[x,level-.031,.211],.011,brass,true)
    b.cyl(.011,.011,.014,gold,[x,level-.216,.02],[Math.PI/2,0,0],9)
  }
  b.box(.683,.032,.294,walnut,[0,level-.021,.098])
  b.box(.667,.009,.23,accent,[0,level-.0047,.123])
  b.box(.681,.005,.005,gold,[0,level-.019,.246])
  b.box(.684,.013,.009,chestnut,[0,level+.001,.241])
  for(const t of sides){
    b.box(.011,.016,.244,chestnut,[t*.335,level+.002,.122])
    b.box(.006,.003,.239,brass,[t*.335,level+.011,.123])
  }
  // The front of this plate shares the order printed in the shop atlas.
  b.box(.316,.166,.018,brass,[tagX,tagY,tagZ-.011])
  b.box(.306,.159,.005,walnut,[tagX,tagY,tagZ-.0036])
  for(const t of sides){
    b.box(.014,.106,.014,brass,[tagX+t*.104,level+.053,tagZ-.021])
    b.box(.024,.007,.032,brass,[tagX+t*.104,level+.004,tagZ-.023])
    b.box(.021,.019,.018,iron,[tagX+t*.103,tagY+.076,tagZ-.009])
    b.box(.017,.004,.003,gold,[tagX+t*.103,tagY+.078,tagZ+.001])
  }

  // Use the actual article and print the driver will examine in hand.
  // Thin envelopes sit upright on an easel. Heavy parcels rest on the mat.
  const article=sample(r.host.object),g=article.geometry
  g.computeBoundingBox()
  const box=g.boundingBox!,size=box.getSize(new T.Vector3())
  const x=.155,z=Math.min(.164,.246-size.z*.5)
  const thin=size.z<.029
  const foot=level+(thin?.013:0)
  const center=new T.Vector3(x,foot+size.y*.5,z)
  if(thin||article.grip==='loop'){
    const stop=z-size.z*.5-.006
    const h=size.y*.6
    b.box(Math.min(.088,size.x*.89),.013,.067,brass,[x,level+.006,stop+.012])
    b.box(.021,h,.009,brass,[x,level+h*.5,stop])
    b.box(size.x*.484,.012,.021,walnut,[x,level+h,stop-.003])
  }
  const move=center.clone().sub(box.getCenter(new T.Vector3()))
  const matrix=local.clone().multiply(new T.Matrix4().makeTranslation(move))
  const face=article.print?{print:article.print,matrix}:undefined
  const rack=b.geometry().applyMatrix4(local)
  g.applyMatrix4(matrix)
  const geometry=mergeGeometries([rack,g])
  rack.dispose();g.dispose()
  return {geometry,face,center:center.applyMatrix4(local)}
}

// Only the active request uses a tray. Damage, taking the article and
// streaming out all release the same small batch and optional paper face.
export function layOut(r:Room,parent:T.Group,finish:T.Mesh){
  const {geometry,face}=offer(r)
  const tray=new T.Mesh(geometry,finish.material)
  tray.name='For collection · '+r.host.label
  tray.layers.mask=finish.layers.mask
  const print=face&&printObject(r.host.object,face.print,228)
  if(print&&face){
    const panel=print.panel
    panel.layers.mask=tray.layers.mask
    panel.geometry.translate(panel.position.x,panel.position.y,panel.position.z).applyMatrix4(face.matrix)
    panel.position.set(0,0,0)
    tray.add(panel)
  }
  parent.add(tray)
  return ()=>{
    print?.dispose()
    tray.removeFromParent()
    geometry.dispose()
  }
}
