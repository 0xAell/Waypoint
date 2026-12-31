import * as T from 'three';
import { DrivingHand } from '../bus/drivingHand';
import { smooth } from '../core/math';
import { Paint } from '../inside/art';
import { felt } from '../inside/tailoring';
import { armLength, cabSleeve, sleeveCut } from '../manhattan/watch';

const up=new T.Vector3(0,1,0);

// Keep the operator's gloves and service tunic. This pair is used while
// reading, so a relief driver can keep both hands on the wheel outside.
function arm(side:number){
  const glove=new DrivingHand(side);
  const cloth=new Paint();
  cabSleeve(cloth.b,side);
  const cuff=felt(cloth);
  cuff.scale.y=armLength/sleeveCut;
  const tips=glove.pieces.filter(([id])=>['index','middle','ring','little'].includes(id));
  const geometry=(glove.root.children[0] as T.Mesh).geometry;
  return {side,glove,cuff,tips,geometry,width:-1,pose:-1};
}

/** The thumb rests on the narrow outside margin. The other fingers
 * take the weight behind the board. The cuff follows the wrist, not
 * a fixed corner of the screen. The left palm arrives as the cover opens. */
export class BookHands {
  private readonly arms=[arm(-1),arm(1)];
  readonly root=new T.Group();
  private readonly wrist=new T.Vector3();
  private readonly lower=new T.Vector3();
  private readonly axis=new T.Vector3();
  constructor(){
    for(const {glove,cuff} of this.arms)this.root.add(glove.root,cuff);
  }
  set(t:number,h:number,thickness:number,focus:number,distance:number,cam:T.PerspectiveCamera){
    this.root.position.copy(cam.position);
    this.root.quaternion.copy(cam.quaternion);
    for(const part of this.arms){
      const {glove,cuff,side:d,geometry}=part;
      const hold=d>0?smooth(.517,.821,t):smooth(.66,.964,t);
      const g=glove.root;
      g.visible=cuff.visible=hold>.001;
      if(!g.visible)continue;
      const move=1-hold;
      const span=.264+move*.09;
      g.position.set(d*span+.121*focus,-h*.5+.002-move*.443,-distance-.011+.11*move);
      g.rotation.set(.321+move*.33,d*(.058+move*.25),-d*(.033+move*.18),'YXZ');
      const grip=move*.72+smooth(.078,.14,thickness)*.113;
      if(grip!==part.pose||thickness!==part.width){
        // A board is flat and a steering rim is round. Open the knuckle
        // around the board before supporting it underneath. Only this
        // reader's pair deforms. Never change a shared driving pose.
        if(grip===part.pose)glove.pose(1,0);
        part.pose=grip;
        part.width=thickness;
        glove.pose(grip,0);
        const point=geometry.getAttribute('position');
        for(const [,start,end] of part.tips){
          for(let i=start;i<end;i++){
            const u=smooth(.031,.001,d*point.getX(i));
            point.setZ(i,point.getZ(i)-u*hold*(thickness*.5-.021));
          }
        }
        point.needsUpdate=true;
        geometry.computeVertexNormals();
      }
      this.wrist.set(.037*d,-.039,.094).applyQuaternion(g.quaternion).add(g.position);
      this.lower.set(.193*d,-.397,.019);
      this.axis.subVectors(this.wrist,this.lower).normalize();
      cuff.position.copy(this.wrist).addScaledVector(this.axis,-armLength);
      cuff.quaternion.setFromUnitVectors(up,this.axis);
      cuff.rotateY(.24*d);
    }
  }
}