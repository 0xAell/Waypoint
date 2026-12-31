import { wrapAngle } from '../../core/math';
import type { DragControl } from '../../core/grip';

export type Change = (stage:'take'|'drag'|'drop'|'cancel', offset:number)=>void;

type Plane = (x: number, y: number) => {x:number; y:number; z:number};

// The turntable behind the glass, its enlarged image and the brass control
// all count the same fraction of a turn, regardless of the device or lens.
export class Turn implements DragControl {
  held=false;
  private offset=0;
  private last:number;
  private circular:boolean;
  constructor(private x:number, private y:number, private radius:number, private plane:Plane,
    private stop:()=>void, private change:Change){
    const p=plane(x,y);
    this.last=Math.atan2(-p.y,p.x);
    // A drag from the spindle is a straight back-cue. At small screen
    // sizes let any part act as a jog slider rather than demand precision.
    const dist=Math.hypot(p.x,p.y), xx=p.x;
    const tiny=Math.abs(plane(x+14,y).x-xx)>radius*.61;
    this.circular=dist>radius*.41 && dist<=radius*1.04 && !tiny;
  }
  move(dx:number,dy:number) {
    if(!this.held){
      if(Math.hypot(dx,dy)<7)return true;
      this.held=true;
      this.stop();
      this.change('take',0);
    }
    if(this.circular){
      const p=this.plane(this.x+dx,this.y+dy);
      const angle=Math.atan2(-p.y,p.x);
      // Keep the turn continuous through 12 o'clock. Passing through the
      // spindle briefly loses the tangent, so pick it up without jumping.
      if(p.z===0||Math.hypot(p.x,p.y)<this.radius*.24)this.last=NaN;
      else{
        if(Number.isFinite(this.last))this.offset+=wrapAngle(angle-this.last)/(2*Math.PI);
        this.last=angle;
      }
    }else this.offset=(dx-dy)/Math.max(164,Math.min(340,innerWidth*.24));
    this.change('drag',this.offset);
    return true;
  }
  release(cancel:boolean) {
    if(this.held)this.change(cancel?'cancel':'drop',this.offset);
    this.held=false;
  }
}

/** Offset and radius of the record in the cabinet painting. */
export const dialCentre={x:330,y:290,radius:109,width:672};
export function turnOnGlass(button: HTMLElement, e: PointerEvent, change: Change) {
  const b=button.getBoundingClientRect();
  const unit=b.width/dialCentre.width;
  const cx=b.left+dialCentre.x*unit,cy=b.top+dialCentre.y*unit;
  const toFace:Plane=(x,y)=>({x:x-cx,y:cy-y,z:1});
  return new Turn(e.clientX,e.clientY,unit*dialCentre.radius,toFace,()=>{},change);
}
