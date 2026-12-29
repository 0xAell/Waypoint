import {smooth} from '../core/math'
import type {CompanyLine} from './company'

type Mood='ask'|'deadpan'|'warm'|'confide'|'think'|'surprise'|'smile'|'laugh'|'doubt'|'listen'|'nod'|'recall'
type Eyes='hem'|'feet'|'page'|'hands'|'pane'|'window'|'ahead'|'sky'
export type Business='shoes'|'rims'|'offer'|'one'|'open'|'chest'|'chin'|'point'|'show'|'mic'|'dryer'|'drawing'|'mark'|'diagram'|'measure'|'cup'
interface Direction {
  mood:Mood
  eyes?:Eyes
  hand?:Business
  page?:'hold'|'release'
  start?:number
  end?:number
}
export interface Beat extends Direction {
  /** Position between the breaths on this take. */
  time:number
  weight:number
  gesture:number
}

// Each pair of notes is speaker first, then listener. The acting belongs
// to the current line, even when it is the quiet partner who moves first.
// Fractions of a take keep the scene playable on the caption clock.
const score:Record<string,[Direction,Direction]>={
  // Vera takes an interest in Leon's dancing lesson.
  shoes1:[{mood:'ask',eyes:'hem',start:0,end:.72},{mood:'surprise',eyes:'feet',start:.31}],
  shoes2:[{mood:'deadpan',eyes:'feet',hand:'shoes',start:0,end:.79},{mood:'smile',eyes:'hem',start:.11,end:.68}],
  shoes3:[{mood:'surprise',hand:'chest',start:.21},{mood:'smile',eyes:'hands',end:.77}],
  shoes4:[{mood:'confide',start:.15},{mood:'laugh',start:.62}],
  coats1:[{mood:'recall',eyes:'window',start:.17,end:.67},{mood:'warm'}],
  coats2:[{mood:'ask',hand:'open'},{mood:'think',eyes:'hands',start:.48}],
  coats3:[{mood:'deadpan',hand:'chest',start:.43},{mood:'smile',start:.54}],
  coats4:[{mood:'warm',hand:'offer',start:.05},{mood:'surprise',start:.33}],
  turn1:[{mood:'ask',eyes:'page',hand:'rims',start:.08},{mood:'nod',eyes:'hands',hand:'show',page:'hold',start:.47,end:1}],
  turn2:[{mood:'think',eyes:'hands',hand:'diagram',page:'hold',start:0,end:.9},{mood:'listen',eyes:'page',start:0,end:1}],
  turn3:[{mood:'warm',eyes:'page',hand:'point',start:.26},{mood:'think',eyes:'hands',page:'release',start:.22,end:.75}],
  turn4:[{mood:'smile',eyes:'ahead',start:.19,end:.62},{mood:'laugh',start:.57}],
  hem1:[{mood:'ask',eyes:'feet',start:.09,end:.75},{mood:'think',eyes:'hem',start:.34}],
  hem2:[{mood:'think',eyes:'hem',hand:'measure',start:0,end:.71},{mood:'nod',eyes:'feet',start:.39}],
  hem3:[{mood:'surprise'},{mood:'smile'}],
  hem4:[{mood:'deadpan',eyes:'window',start:.42,end:.8},{mood:'laugh',start:.57}],
  kitchen1:[{mood:'warm'},{mood:'think',eyes:'ahead',start:.39}],
  kitchen2:[{mood:'confide',hand:'open',start:.47},{mood:'surprise',start:.26,end:.62}],
  kitchen3:[{mood:'warm',start:.12},{mood:'nod',start:.47}],
  kitchen4:[{mood:'smile',eyes:'window',start:.35,end:.78},{mood:'warm',eyes:'hem',start:.67}],

  // Kit is recording the city. June has been drawing an old laundromat.
  squeak1:[{mood:'ask',eyes:'hands',end:.4},{mood:'surprise',eyes:'window',end:.82}],
  squeak2:[{mood:'warm',eyes:'window',hand:'point',start:0,end:.59},{mood:'nod',eyes:'pane',hand:'mic',start:.43}],
  squeak3:[{mood:'smile',eyes:'hands',hand:'show',start:.22,end:.77},{mood:'listen',eyes:'page',start:.3,end:.84}],
  squeak4:[{mood:'ask',eyes:'ahead',end:.49},{mood:'think'}],
  dryer1:[{mood:'recall',eyes:'hands',hand:'dryer',start:.31,end:.96},{mood:'smile',eyes:'page',start:.42}],
  dryer2:[{mood:'think',eyes:'pane',end:.6},{mood:'listen',start:.57}],
  dryer3:[{mood:'listen',eyes:'hands',start:0,end:.81},{mood:'listen',start:.05}],
  dryer4:[{mood:'ask'},{mood:'nod',start:.57}],
  drawing1:[{mood:'ask',eyes:'page',start:0,end:.94},{mood:'smile',eyes:'hands',start:.25}],
  drawing2:[{mood:'confide',eyes:'hands',hand:'drawing',page:'hold',start:.12,end:1},{mood:'warm',eyes:'page',start:.16,end:1}],
  drawing3:[{mood:'smile',eyes:'page',hand:'chin',start:.04,end:.82},{mood:'warm',eyes:'hands',page:'release',start:0,end:.62}],
  drawing4:[{mood:'laugh',start:.43},{mood:'smile',start:.54}],
  knock1:[{mood:'surprise',eyes:'ahead',start:.04,end:.52},{mood:'ask'}],
  knock2:[{mood:'surprise',hand:'open',start:.08},{mood:'smile'}],
  knock3:[{mood:'recall',eyes:'window',start:.19,end:.63},{mood:'smile',start:.51}],
  knock4:[{mood:'ask',start:.04},{mood:'nod',start:.56}],
  pin1:[{mood:'confide',hand:'offer',start:.28},{mood:'listen'}],
  pin2:[{mood:'smile',eyes:'hands',start:.42,end:.81},{mood:'warm',start:.5}],
  pin3:[{mood:'warm',start:.12},{mood:'recall',eyes:'window',start:.23}],
  pin4:[{mood:'nod',eyes:'hands',hand:'mark',start:.34},{mood:'warm',eyes:'page',start:.43}],

  // Two old friends negotiate the fate of a rooftop garden.
  seed1:[{mood:'confide',hand:'show',start:.31},{mood:'smile',eyes:'page',end:.81}],
  seed2:[{mood:'deadpan'},{mood:'smile'}],
  seed3:[{mood:'deadpan',hand:'one',start:0,end:.36},{mood:'laugh',start:.56}],
  seed4:[{mood:'smile',hand:'open'},{mood:'laugh',start:.51}],
  nest1:[{mood:'ask',eyes:'sky',start:.28,end:.65},{mood:'think',eyes:'hands'}],
  nest2:[{mood:'deadpan',eyes:'hands',hand:'show',start:.36},{mood:'doubt',eyes:'page',start:.43}],
  nest3:[{mood:'doubt'},{mood:'smile'}],
  nest4:[{mood:'warm',hand:'cup',start:.13,end:.59},{mood:'surprise',start:.31,end:.64}],
  bowl1:[{mood:'deadpan',hand:'cup',start:.12,end:.67},{mood:'doubt',start:.47}],
  bowl2:[{mood:'doubt',hand:'chin',start:.24},{mood:'think',eyes:'window',start:.39}],
  bowl3:[{mood:'surprise',hand:'open',start:.15},{mood:'smile',start:.53}],
  bowl4:[{mood:'ask',hand:'point',start:.46},{mood:'deadpan',eyes:'hands',start:.67}],
  name1:[{mood:'confide',start:.15},{mood:'deadpan',start:.46}],
  name2:[{mood:'deadpan',start:0},{mood:'surprise',start:.24}],
  name3:[{mood:'surprise',start:.05},{mood:'nod',start:.43}],
  name4:[{mood:'deadpan',hand:'chest',start:.18,end:.51},{mood:'laugh',start:.51}],
  sandwich1:[{mood:'confide',eyes:'hands',end:.49},{mood:'smile',start:.43}],
  sandwich2:[{mood:'warm',hand:'show',start:.26},{mood:'smile',eyes:'page',start:.34}],
  sandwich3:[{mood:'ask',start:.05},{mood:'think',start:.43}],
  sandwich4:[{mood:'smile',eyes:'sky',hand:'open',start:.23,end:.78},{mood:'laugh',start:.51}],
}

export function direction(line:CompanyLine|undefined|null,listener:boolean):Beat|undefined{
  if(!line)return
  const note=score[line.key]?.[listener?1:0]
  if(!note)return
  const progress=line.elapsed/line.duration
  const start=note.start??(listener?.24:.09),end=note.end??.962
  const time=(progress-start)/(end-start)
  const length=(end-start)*line.duration
  const rise=Math.min(.47,.33/length),fall=Math.min(.53,.41/length)
  const gesture=smooth(0,rise,time)*smooth(1,1-fall,time)
  const weight=smooth(0,rise*.68,time)*smooth(1,1-fall*.57,time)
  return {...note,time,weight,gesture}
}
