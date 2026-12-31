/** A single finger still aims. When the second finger makes contact,
 * the pair belongs to the eyepiece until both fingers leave. Suppress
 * their releases as well, including an interrupted or reversed pinch. */
export class Magnifier {
  private readonly tips=new Map<number,PointerEvent>();
  private pinching=false;
  private span=0;
  constructor(canvas:HTMLElement,focus:()=>((delta:number)=>void)|undefined,release:()=>void,
    approach?:(x:number,y:number)=>boolean){
    const distance=()=>{
      const [a,b]=this.tips.values();
      return Math.max(28,Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY));
    };
    canvas.addEventListener('wheel',e=>{
      const turn=focus();
      if(e.metaKey||e.ctrlKey)return;
      if(!turn && (e.deltaY>=0||!approach?.(e.clientX,e.clientY)))return;
      turn?.(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?376:1));
      e.preventDefault();
    },{passive:false});
    canvas.addEventListener('pointerdown',e=>{
      if(!focus()||e.pointerType!=='touch')return;
      this.tips.set(e.pointerId,e);
      if(this.tips.size===1&&!this.pinching)return;
      this.pinching=true;
      this.span=distance();
      release();
      canvas.setPointerCapture(e.pointerId);
      e.stopImmediatePropagation();
    },true);
    canvas.addEventListener('pointermove',e=>{
      if(!this.tips.has(e.pointerId))return;
      this.tips.set(e.pointerId,e);
      if(!this.pinching)return;
      if(this.tips.size>=2){
        const next=distance();
        focus()?.(438*Math.log(this.span/next));
        this.span=next;
      }
      e.stopImmediatePropagation();
    },true);
    const lift=(e:PointerEvent)=>{
      if(!this.tips.delete(e.pointerId)||!this.pinching)return;
      if(this.tips.size>=2)this.span=distance();
      if(!this.tips.size)this.pinching=false;
      e.stopImmediatePropagation();
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
      canvas.addEventListener(type,lift,true);
  }
  clear(){
    this.pinching=false;
    this.tips.clear();
  }
}
