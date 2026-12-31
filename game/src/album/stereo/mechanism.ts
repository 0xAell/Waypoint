import { banks, pressingFor } from './codes';
import { clamp } from '../../core/math';

const digits='123456789';
export const keybed = `
  <div class="st-mechanism" role="group" aria-label="Select a letter and a number">
    <button type="button" class="st-lever" data-st="page-prev" title="Previous page" aria-label="Turn back one page">
      <i aria-hidden="true"></i><b aria-hidden="true">‹</b>
    </button>
    <div class="st-keys">
      ${[...banks].map(k => `<button type="button" data-st="letter" data-bank="${k}" aria-label="Page ${k}">${k}</button>`).join('')}
      ${[...digits].map(k => `<button type="button" data-st="digit" data-slot="${k}">${k}</button>`).join('')}
      <button type="button" data-st="clear" aria-label="Show every title">All</button>
    </div>
    <button type="button" class="st-lever" data-st="page-next" title="Next page" aria-label="Turn forward one page">
      <i aria-hidden="true"></i><b aria-hidden="true">›</b>
    </button>
  </div>`;

type Travel = {id:number; x:number; y:number; target:HTMLButtonElement; moved:boolean};
export type Change = (stage:'take'|'drag'|'drop'|'cancel', offset:number)=>void;

/** A rocker indexes once per stroke. Letting go or losing the pointer
 * returns the chrome cap under spring tension, without a second click. */
export class Mechanism {
  private gesture?:Travel;
  private block?:HTMLButtonElement;
  private bank='A';
  private readonly letters:HTMLButtonElement[];
  private readonly numbers:HTMLButtonElement[];
  constructor(
    private paper:HTMLElement,
    private readonly turn:(letter:string,step:number)=>void,
    private readonly pick:(n:number)=>void,
    private readonly scrub:Change,
  ) {
    this.letters=Array.from(paper.querySelectorAll('[data-bank]'));
    this.numbers=Array.from(paper.querySelectorAll('[data-slot]'));
    paper.addEventListener('pointerdown', e=>{
      if(e.button!==0||!e.isPrimary||this.gesture)return;
      this.block=undefined;
      const target=(e.target as Element).closest<HTMLButtonElement>('.st-lever, .st-face');
      if(!target)return;
      target.setPointerCapture(e.pointerId);
      this.gesture={id:e.pointerId,x:e.clientX,y:e.clientY,target,moved:false};
    });
    paper.addEventListener('pointermove',e=>{
      const g=this.gesture;
      if(!g||g.id!==e.pointerId)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.moved&&Math.hypot(dx,dy)<7)return;
      const platter=g.target.dataset.st==='play';
      if(!g.moved){
        g.moved=true;
        this.block=g.target;
        g.target.setAttribute('data-held','');
        if(platter)this.scrub('take',0);
      }
      if(platter)this.scrub('drag',(dx-dy)/Math.max(160,g.target.clientWidth*1.35));
      else{
        const shift=clamp(Math.abs(dy)>Math.abs(dx)?dy:dx,-22,22);
        g.target.style.setProperty('--stroke',shift+'px');
      }
    });
    const end=(e:PointerEvent)=>{
      if(this.gesture?.id===e.pointerId)this.release(e.type!=='pointerup');
    };
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
      paper.addEventListener(event,end);
    paper.addEventListener('click',e=>{
      const b=(e.target as Element).closest<HTMLButtonElement>('button');
      if(!b)return;
      if(this.block===b&&e.detail){
        e.preventDefault();e.stopImmediatePropagation();this.block=undefined;
        return;
      }
      this.block=undefined;
    },true);
    paper.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.repeat||e.target instanceof HTMLInputElement)return;
      const k=e.key.toUpperCase();
      if(k.length!==1)return;
      if(banks.includes(k)){
        e.preventDefault();
        this.letters[banks.indexOf(k)]?.click();
      }else if(digits.includes(k)){
        e.preventDefault();
        this.numbers[digits.indexOf(k)]?.click();
      }
    });
  }
  release(cancel=true){
    const g=this.gesture;
    this.gesture=undefined;
    if(!g)return;
    const t=g.target;
    if(t.hasPointerCapture(g.id))t.releasePointerCapture(g.id);
    t.removeAttribute('data-held');
    if(!g.moved)return;
    if(t.dataset.st==='play')this.scrub(cancel?'cancel':'drop',0);
    else{
      const shift=parseFloat(t.style.getPropertyValue('--stroke'));
      t.style.removeProperty('--stroke');
      if(!cancel&&Math.abs(shift)>=12)this.flip(t.dataset.st==='page-next'?1:-1);
    }
  }
  flip(step:number){
    const i=banks.indexOf(this.bank);
    this.turn(banks[(i+step+banks.length)%banks.length],step);
  }
  letter(k:string){this.turn(k,banks.indexOf(k)>=banks.indexOf(this.bank)?1:-1)}
  digit(k:string){
    const n=pressingFor(this.bank+k);
    if(n && !this.numbers[digits.indexOf(k)]?.disabled)this.pick(n);
  }
  light(bank:string, allowed:readonly number[]){
    if(!banks.includes(bank)||bank.length!==1)return;
    this.bank=bank;
    this.paper.dataset.page=bank;
    for(const key of this.letters)key.setAttribute('aria-pressed',String(key.dataset.bank===bank));
    for(const key of this.numbers){
      const code=bank+key.dataset.slot;
      const n=pressingFor(code);
      key.disabled=!n||!allowed.includes(n);
      key.setAttribute('aria-label',(key.disabled?'Unavailable ':'Play ')+code);
      key.title=key.getAttribute('aria-label')!;
    }
  }
}
