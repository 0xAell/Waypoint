import * as T from 'three';
import { DrivingHand } from '../bus/drivingHand';
import { smooth } from '../core/math';
import { Paint } from '../inside/art';
import { felt } from '../inside/tailoring';
import { armLength, cabSleeve, ServiceWatch, sleeveCut } from '../manhattan/watch';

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
  readonly watch=new ServiceWatch(this.arms[0].cuff,true);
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
    this.support(t,h,thickness,focus,distance);
  }
  /** A transfer is a much narrower piece of stock than a bound volume.
   * Relax the fingers in order on the turn, regrip the lower corners. */
  card(t:number,spin:number){
    this.support(t,.2055,.0021,0,0,spin);
  }
  private support(t:number,h:number,thickness:number,focus:number,distance:number,spin?:number){
    for(const part of this.arms){
      const {glove,cuff,side:d,geometry}=part;
      const leaf=spin!==undefined;
      const passing=leaf?Math.sin(Math.PI*spin):0;
      const hold=leaf?(d>0?smooth(0,.243,t):smooth(.244,.66,t)):
        d>0?smooth(.517,.821,t):smooth(.66,.964,t);
      const g=glove.root;
      g.visible=cuff.visible=hold>.001;
      if(!g.visible)continue;
      const move=1-hold;
      const span=(leaf?.151:.264)+move*.09;
      g.position.set(d*span+.121*focus,-h*.5+.002-move*.443,-distance-.011+.11*move);
      g.rotation.set(.321+move*.33,d*(.058+move*.25),-d*(.033+move*.18),'YXZ');
      if(leaf) {
        // Roll the far edge of the card from one grip into the other.
        // The right thumb leads high while the left catches below it.
        const u=d>0?spin:1-spin;
        const turn=Math.PI*(u-smooth(.601,.913,u));
        const clear=smooth(.536,.627,u)*(1-smooth(.874,.982,u));
        g.position.y+=-.004+(d>0?.136*passing+.074*(1-smooth(.34,.72,t)):0);
        g.position.x+=d*.063*clear;
        // The fold is only two millimetres thick. Seat the index pad
        // under the paper and the thumb on its face, clear of the ink.
        g.position.z-=.0119-.0016*smooth(.39,.82,spin);
        g.position.applyAxisAngle(up,d*turn);
        g.rotation.y+=d*turn;
        g.rotation.z+=d*.11*passing;
      }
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