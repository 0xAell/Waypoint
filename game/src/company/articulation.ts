import {clamp01,lerp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'
import type {CompanyLine} from './company'
import type {Voice} from './script'

// Relative duration, jaw, round (+) or spread (-), exposed teeth.
// The lips and chin already have their own opening/closing inertia.
const poses={
  m:[.73,0,0,0],       // lips meet for m, b, p
  f:[.71,.139,-.31,.87],
  s:[.68,.147,-.65,.81],
  h:[.48,.239,.056,.06],
  t:[.52,.235,-.37,.46],
  k:[.47,.251,-.21,.1],
  j:[.78,.296,.56,.64],
  r:[.73,.295,.39,.074],
  w:[.64,.245,.88,.014],
  o:[1.39,.664,.835,0],
  u:[1.39,.312,.95,.023],
  a:[1.51,.782,-.076,0],
  e:[1.16,.539,-.72,.132],
  i:[1.19,.392,-.861,.214],
  x:[.89,.393,-.127,.042],
  ' ':[.129,.146,.043,.018],
  '.':[2.73,0,0,0],
  ',':[1.48,.038,.028,0],
  '_':[.24,0,0,0],
}
type Sound=keyof typeof poses
interface Target {
  at:number
  jaw:number
  round:number
  teeth:number
}
const words:Record<string,string>={
  a:'x',i:'ai',"i'm":'aim',the:'tx',then:'tet',there:'ter',them:'tem',they:'te',
  you:'iu',your:'iur',"you're":'iur',"you've":'iuf',to:'tu',do:'tu',doing:'tuik',
  be:'mi',he:'hi',we:'wi',me:'mi',she:'ji',her:'hr',us:'xs',or:'or',
  are:'ar',our:'aur',who:'hu',that:'tat',what:'wxt',how:'hau',my:'mai',
  one:'wxt',once:'wxts',two:'tu',of:'xf',on:'at',no:'to',know:'to',so:'so',
  oh:'o',okay:'okei',good:'kxt',look:'txk',right:'rait',night:'tait',
  through:'tru',though:'to',about:'xmaut',would:'wxt',could:'kxt',should:'jxt',
  now:'tau',like:'taik',got:'kat',too:'tu',long:'tak',wait:'weit',
  shoes:'jus',feet:'fit',wheel:'wit',all:'ot',here:'hir',ghost:'kost',diane:'taiat',
  "they're":'ter',"i've":'aif',"i'd":'ait',"i'll":'ait',"that's":'tats',"she's":'jis',"he's":'his',
}
const groups:Record<string,string>={
  igh:'ai',eigh:'ei',th:'t',ch:'j',sh:'j',zh:'j',ph:'f',ng:'k',ck:'k',
  ee:'i',ea:'i',ei:'ei',ie:'i',oo:'u',ou:'au',oi:'oi',ow:'au',oa:'o',
  oy:'oi',au:'o',aw:'o',ay:'ei',ai:'ei',ew:'iu',qu:'kw',wh:'w',
  a:'a',b:'m',c:'k',d:'t',e:'e',f:'f',g:'k',h:'h',i:'i',j:'j',k:'k',l:'t',
  m:'m',n:'t',o:'o',p:'m',r:'r',s:'s',t:'t',u:'x',v:'f',w:'w',x:'ks',y:'i',z:'s',
}
const scale:Record<Voice,number>={vera:.86,leon:.84,june:.82,kit:.92,inez:.93,frank:.803}
function mouth(word:string){
  const known=Object.hasOwn(words,word)?words[word]:undefined
  if(known)return known
  // Approximate visible groups, not a pronunciation dictionary. Catch
  // the held vowels and closures first and coalesce doubled consonants.
  const sound=word.replace(/([a-z]{2})e$/,'$1').match(/eigh|igh|th|ch|sh|ph|ng|ck|ee|ea|ei|ie|oo|ou|oi|ow|oa|oy|au|aw|ay|ai|ew|qu|wh|[a-z]/g)
  return (sound??[]).map(s=>groups[s]).join('').replace(/([mfstkh])\1+/g,'$1')
}
function targets(text:string,recorded:boolean){
  let code='_'
  for(const word of text.toLowerCase().replaceAll('’',"'").match(/[a-z']+|[,.!?]/g)??[]){
    if(word.length===1&&',.!?'.includes(word)){
      if(!recorded)code+=word===','?',':'.'
    }else code+=mouth(word)+' '
  }
  let tick=0
  const result:Target[]=[]
  for(const c of code+'_'){
    const [weight,jaw,round,teeth]=poses[c as Sound]
    result.push({at:tick+weight*.5,jaw,round,teeth})
    tick+=weight
  }
  for(const shape of result)shape.at/=tick
  return result
}
const level=(v:number)=>Number.isFinite(v)?clamp01(v):0

// The audio data describes energy, not words. Use its accumulated active
// speech time to distribute the mouth shapes, giving real pauses their
// full duration. A long breath can't spend the next clause's vowels.
function tempo(values:ArrayLike<number>){
  const map=new Float32Array(values.length+1)
  let sum=0
  for(let i=0;i<values.length;i++){
    const x=level(values[i])
    sum+=smooth(.006,.123,x)*(.74+.26*Math.sqrt(x))
    map[i+1]=sum
  }
  if(sum>0)for(let i=1;i<map.length;i++)map[i]/=sum
  return map
}

export class Articulation {
  private line?:CompanyLine
  private shapes:Target[]=[]
  private envelope?:ArrayLike<number>
  private map?:Float32Array
  private index=0

  step(f:Figure,line:CompanyLine|null,values?:ArrayLike<number>){
    if(!line){
      if(this.line)f.lips.stop()
      this.line=undefined
      f.talk=0
      return
    }
    if(line!==this.line||values!==this.envelope){
      this.line=line
      this.envelope=values
      this.shapes=targets(line.text,!!values?.length)
      this.map=values?.length?tempo(values):undefined
      this.index=0
    }
    const u=clamp01(line.elapsed/line.duration)
    let phase=u,force=1
    if(values&&this.map){
      const p=u*values.length,i=Math.min(values.length-1,Math.floor(p))
      phase=lerp(this.map[i],this.map[i+1],p-i)
      const j=Math.max(0,p-.5),a=Math.floor(j),b=Math.min(values.length-1,a+1)
      const volume=lerp(level(values[a]),level(values[b]),j-a)
      force=smooth(.014,.119,volume)*(.45+.55*Math.sqrt(volume))
    }
    const t=this.shapes
    while(this.index<t.length-2&&t[this.index+1].at<phase)this.index++
    while(this.index>0&&t[this.index].at>phase)this.index--
    const a=t[this.index],b=t[this.index+1],blend=smooth(a.at,b.at,phase)
    const jaw=lerp(a.jaw,b.jaw,blend)*force*scale[line.voice]
    f.lips.articulate(jaw,lerp(a.round,b.round,blend)*force,lerp(a.teeth,b.teeth,blend)*force)
    f.talk=values?.length?force:clamp01(jaw*1.61)
  }
}
