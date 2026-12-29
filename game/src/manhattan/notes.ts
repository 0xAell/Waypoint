import { Rng } from '../core/math'
import type { Service } from './line'
import type { Fare } from './schedule'

// One counter of passenger business and one slot for the uncanny. No
// timer rolls: idling at a signal cannot summon another guest or clue.
export const invites=[
 {key:'gazette',where:'Row three',title:'The evening edition',line:'A folded paper has appeared under the wiper switch. There is an empty square where tomorrow’s headline ought to be. Finch wants your help.'},
 {key:'sheet',where:'Row five',title:'A line in pencil',line:'Somebody has drawn more stops on the back of your run card. The last one is halfway down a seat. A folded timetable is waiting there.'},
 {key:'moss',where:'Row seven',title:'Half a fare',line:'A tin tram rolls out of the change tray, wheels turning. A paper flag on its roof reads “Please return to Mrs Moss.”'},
 {key:'hatbox',where:'Row nine',title:'A very small stowaway',line:'A warm feather turns up in your cuff. A passenger has put in a lost property slip for six ounces of birdsong. Ask Miss Linnet.'},
 {key:'seat',where:'Row twelve',title:'The last window seat',line:'A luggage ticket slides out from behind the sun visor. It is marked “For the porter, under the last seat.” The punch is still warm.'},
 {key:'printer',where:'The print shop',title:'Wet ink',line:'A tiny print dries on the dashboard. It shows the back of the bus from a hundred yards inside it. Ask Nina who took it.'},
 {key:'find:0',where:'The library',title:'Overdue',line:'A library card has slipped underneath a fresh transfer. One of the names in the borrower column is a paw print.'},
 {key:'find:1',where:'The tea table',title:'A question of cream',line:'A perfect ring of cream sits on your running board. A row of smaller rings leads down the aisle. Look for the cup.'}
] as const
const witnesses=['Mabel Thorne','Ludo Grey','Ada Lark','Percy Fenn','Lin Reed','Max Stitch','Nora Vale','Ivo Moss']
const jobs=['route clerk','porter','lamp tender','night cook','typesetter','mail guard','ticket cutter','sign painter']
export const hh=(m:number)=>'23:'+String(m).padStart(2,'0')
export function caseFile(seed:number){
   const rng=new Rng(seed^0x5ff0476)
   const alarm=rng.int(21,38)
   const skew=rng.pick([-6,-5,-4,4,5,6])
   // One true interval, one attractive lead before the reader adjusts
   // the clock, one control. No shared endpoints or midnight wrap.
   const marks=[alarm+skew,alarm,alarm-skew-rng.int(0,2)*Math.sign(skew)]
   const names=witnesses.slice(),roles=jobs.slice()
   const entries=marks.map(m=>({
     name:names.splice(rng.int(0,names.length-1),1)[0],
     job:roles.splice(rng.int(0,roles.length-1),1)[0],
     from:m-rng.int(1,2),until:m+rng.int(1,2)
   }))
   for(let i=entries.length-1;i>0;i--){
      const other=rng.int(0,i)
      ;[entries[other],entries[i]]=[entries[i],entries[other]]
   }
   return {alarm,skew,entries,number:143+seed%813}
}

export class ShiftNotes{
  readonly story
  readonly start:number
  readonly kind:'case'|'invite'|'quiet'
  readonly file
  readonly favor?:Fare
  question:string
  patron:string
  clues=0
  read=0
  asked=false
  helped=false
  delivered=false
  answer=-1
  constructor(readonly line:Service,tickets:Fare[],readonly seed:number,rest:boolean){
    const rng=new Rng(seed^0x6139aa21)
    const visitor=tickets.find(q=>q.guest)
    this.start=visitor?.from??rng.int(2,line.calls.length-4)
    const draw=rng.next()
    this.kind=rest?'quiet':visitor?(draw<.35?'case':'invite'):draw<.08?'case':draw<.245?'invite':'quiet'
    this.story=rng.pick(invites)
    this.file=caseFile(seed)
    const options=tickets.filter(t=>!t.guest&&t.to<line.calls.length&&t.from!==this.start&&t.to!==this.start&&t.from+1<t.to)
    this.favor=options.length&&rng.next()<.73?rng.pick(options):undefined
    this.patron=rng.pick(['A first-time rider','A visitor','A tired passenger','A commuter'])
    this.question=this.favor?this.patron+' asks for a reminder before '+line.calls[this.favor.to].name+'.':''
  }
  identify(name:string){
    if(!this.favor)return
    this.patron=name
    this.question=name+' asks for a reminder before '+this.line.calls[this.favor.to].name+'.'
  }
  get discovered(){return this.clues>0}
  get pending(){return this.clues>this.read}
  get solved(){return this.answer>=0&&this.correct(this.answer)}
  get label(){return this.kind==='case'?'The last punch':this.story.title}
  get alertText(){return this.favor?this.line.calls[this.favor.to].name:''}
  get head(){return this.kind==='case'?['','A torn clipping under the tray.','Three timecards in the farebox.','The last scrap of evidence.'][this.clues]:'A note for the porter.'}
  // A bypassed call does not award its clue. A later safe stop can
  // supply the next piece. Only a single piece per actual arrival.
  private recorded=-1
  docked(i:number){
    if(i<=this.recorded||this.kind==='quiet'||i<this.start)return false
    this.recorded=i
    const n=this.kind==='case'?3:1
    if(this.clues>=n)return false
    this.clues++
    return true
  }
  met(t:Fare){
    if(t!==this.favor||this.asked)return false
    this.asked=true
    return true
  }
  requested(i:number,d:number){
    return this.asked&&this.favor?.to===i&&d<=112&&d>=-4.75&&!this.helped
  }
  alert(i:number,d:number){
    if(!this.requested(i,d))return false
    this.helped=true
    return true
  }
  correct(i:number){
    const q=this.file.entries[i]
    const m=this.file.alarm+this.file.skew
    return !!q&&q.from<=m&&q.until>=m
  }
  choose(i:number){
    if(this.solved||this.clues!==3||!Number.isInteger(i)||i<0||i>=3)return false
    this.answer=i
    return this.solved
  }
}