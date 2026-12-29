import {bindings} from '../core/bindings'
import type {Duty} from './duty'
import type {Sound} from '../core/audio'
import {button} from './sheet'

// Each position is relative to the actual bus. Stand ahead of the nose,
// behind the tail, beside the kerb and finally sit at the instruments.
const stations=[
  {label:'Front indicators',pose:[-1.6,1.7,-9.35,-.19,1.54,-5.67],todo:'Check the amber lamp on the driver’s side.',go:'Signal left'},
  {label:'Rear indicators',pose:[1.51,1.59,9.31,.44,1.54,5.54],todo:'Watch the curbside indicator beside the brake lights.',go:'Signal right'},
  {label:'Stepwell',pose:[3.48,1.22,-5.55,1.17,1.21,-4.44],todo:'Cycle the doors. Check the step and the door seals.',go:'Cycle doors'},
  {label:'Air supply',pose:[-.7,1.78,-4.284,-.68,1.04,-5.19],todo:'Apply the service brake once. Watch the pressure settle.',go:'Apply brake'}
]
export class Check {
 readonly full=false
 get cockpit(){return this.index===3}
 index=0
 elapsed=-1
 private observed=false
 private drawn=''
 private before=0
 private cycled=false
 private panel=document.createElement('section')
 get pose(){return stations[this.index].pose}
 private get done(){return this.observed&&this.elapsed>=1.98}
 constructor(readonly duty:Duty,readonly host:HTMLElement,private sound:Sound) {
   this.panel.className='ms-check'
   this.panel.setAttribute('aria-label','Pre-trip inspection')
   host.classList.add('on-stand')
   host.append(this.panel)
   this.render()
 }
 private render(){
   const {index:i,elapsed:t,duty:d}=this,item=stations[i]
   const done=this.done
   const air=d.gear.psi.toFixed(1)+' psi'
   const result=['Left circuit seen','Right circuit seen','Doors sealed · interlock held','Steady · '+air][i]
   const live=i===3?air:i===2?(d.model.doors>.99?'Fully open':this.cycled?'Closing':'Opening'):'Flashing'
   const cta=done?(i===3?'Sign on':'Next check'):t<0?item.go:live
   const help=done?result:item.todo
   const hash=[i,cta,help].join(':')
   if(this.drawn===hash)return
   this.drawn=hash
   const hadFocus=this.panel.contains(document.activeElement)
   this.panel.innerHTML=`<div class="ms-serial"><small>Pre-trip · ${d.line.code} &nbsp;/&nbsp; ${i+1} of 4</small>${button('curtail','Skip')}</div><strong>${item.label}</strong><p aria-live="polite">${help}</p>
   <div class="ms-testing">${button('exercise',cta,done?'arrow':undefined,'ms-exercise')}<span>${i===3?'Reservoir':'Interlock'}<b>${i===3?(t<0?air:this.before.toFixed(1)+' start'):'Locked'}</b></span></div>${!i&&t<0?button('walkaround','Full inspection · 8 checks & repairs · '+bindings.name('X'),undefined,'ms-extended'):''}`
   const b=this.panel.querySelector<HTMLButtonElement>('.ms-exercise')!
   b.disabled=!done&&t>=0
   if(hadFocus&&!b.disabled)b.focus({preventScroll:true})
 }
 press(){
   if(this.done){
     if(this.index===3)return true
     this.duty.turn=0
     this.index++
     this.observed=false
     this.elapsed=-1
     this.render()
     return false
   }
   if(this.elapsed>=0)return false
   const d=this.duty
   this.elapsed=0
   if(this.index<2)d.signal(this.index===0?-1:1)
   else if(this.index===2){
     d.gear.door();this.sound.play('door')
     d.model.doorTarget=1
   }else{
     this.before=d.gear.psi
     d.testBrake=true
     this.sound.play('airbrake')
   }
   this.render()
   return false
 }
 step(dt:number,lit:number){
   const d=this.duty
   if(this.elapsed<0)return
   this.elapsed+=dt
   if(this.index<2){
     if(lit===(this.index===0?-1:1))this.observed=true
   }else if(this.index===2){
     if(!this.cycled&&d.model.doors>=.99&&d.bus.locked&&this.elapsed>1.13){
        d.model.doorTarget=0;this.cycled=true
        d.gear.door();this.sound.play('door',false)
     }
     if(this.cycled&&d.model.doors===0&&d.bus.locked)this.observed=true
   }else{
     if(this.elapsed>=1.04)d.testBrake=false
     const loss=this.before-d.gear.psi
     this.observed=!d.gear.warning&&loss>3.8&&loss<4.6
   }
   // A skipped animation or a missed flash must never strand the driver.
   if(!this.observed&&this.elapsed>3.3){
      this.elapsed=-1
      d.model.doorTarget=0;d.turn=0;this.cycled=false;d.testBrake=false
   }
   this.render()
 }
 dispose(){
   const d=this.duty
   d.model.doorTarget=0;d.testBrake=false;d.turn=0
   this.panel.remove();this.host.classList.remove('on-stand')
 }
}
