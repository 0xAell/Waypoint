/** The lower-left corner is a walking surface, never a pedal. Leave taps
 * intact until a finger has actually moved. A second finger remains free
 * to look around or reach a handle. */
export class WalkingThumb {
  private id?: number;
  private anchorX=0;
  private anchorY=0;
  private radius=0;
  private moved=false;
  private disc?:HTMLDivElement;
  forward=0;
  steer=0;
  readonly allowed:()=>boolean;

  constructor(allowed:()=>boolean) {this.allowed=allowed;}

  down(e:PointerEvent,canvas:HTMLElement) {
    if(e.pointerType!=='touch'||this.id!==undefined||e.button!==0||
       e.clientX>innerWidth*.41||e.clientY<innerHeight*.52||!this.allowed())return false;
    this.id=e.pointerId;
    this.anchorX=e.clientX;
    this.anchorY=e.clientY;
    this.radius=Math.max(38,Math.min(62,Math.min(innerWidth,innerHeight)*.115));
    canvas.setPointerCapture(e.pointerId);
    return true;
  }
  move(e:PointerEvent) {
    if(this.id!==e.pointerId)return false;
    const x=e.clientX-this.anchorX,y=e.clientY-this.anchorY;
    const length=Math.hypot(x,y);
    if(!this.moved&&length<9)return true;
    this.moved=true;
    if(!this.disc){
      this.disc=document.createElement('div');
      this.disc.className='walk-touch';
      this.disc.setAttribute('aria-hidden','true');
      this.disc.append(document.createElement('div'));
      document.body.append(this.disc);
    }
    // Scale radially. Correct the natural few degrees of thumb drift on
    // a long forward walk without snapping the diagonals to fixed angles.
    const power=Math.min(1,Math.max(0,(length-8)/(this.radius-8)));
    const gain=power/Math.max(length,1);
    const axis=(v:number)=>Math.sign(v)*Math.max(0,Math.abs(v)-.115)/.885;
    const hx=axis(-x/Math.max(length,1)),hy=axis(-y/Math.max(length,1));
    const unit=power/Math.max(.001,Math.hypot(hx,hy));
    this.steer=hx*unit;
    this.forward=hy*unit;
    const disc=this.disc;
    disc.hidden=false;
    disc.style.transform=`translate3d(${this.anchorX}px,${this.anchorY}px,0) scale(${this.radius/50})`;
    const knob=disc.firstElementChild as HTMLElement;
    knob.style.transform=`translate3d(${x*gain*39}px,${y*gain*39}px,0)`;
    return true;
  }
  release(e:PointerEvent) {
    if(this.id!==e.pointerId)return false;
    const travel=this.moved;
    this.clear();
    return travel;
  }
  clear(){
    this.id=undefined;
    this.moved=false;
    this.steer=this.forward=0;
    if(this.disc)this.disc.hidden=true;
  }
}
