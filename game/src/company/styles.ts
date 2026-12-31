import {Rng} from '../core/math'
import type {Skin} from '../passengers/portrait'
import type {Point} from '../passengers/sculpt'
import type {Identity} from './casting'
import type {Voice} from './script'
import {laterByName} from './longRun'

export type Hair='wave'|'cropped'|'bob'|'headphones'|'kerchief'|'workcap'|'knit'|'coils'|'bun'|'braids'|'sweep'|'fade'|'part'
export type Outfit=Voice|'blazer'|'parka'|'pea'|'cardigan'|'varsity'|'quilt'
export interface Style {
  scale:number
  head:Point
  breadth:number
  hunch:number
  seed:number
  skin:Skin
  cut:Hair
  shine:string
  glasses?:boolean
  earring?:boolean
  outfit:Outfit
  wool:string
  trim:string
  cloth:string
  trousers:string
  leather:string
}
const regulars:Record<Voice,Style>={
  vera:{
    scale:.946,head:[.763,.813,.798],breadth:.875,hunch:.084,seed:2.8,
    skin:{base:'#daa07b',flush:'#ce705a',crease:'#824336',lips:'#a43842',hair:'#a49a9a',iris:'#476551',
      jaw:.922,aperture:.387,slant:.041,arch:-.157,mature:true,smile:.009,nose:.033,noseTip:-.039,detail:true},
    cut:'wave',shine:'#fce5cb',glasses:true,earring:true,
    outfit:'vera',wool:'#5b304d',trim:'#a55866',cloth:'#ecb75f',trousers:'#433849',leather:'#762f33',
  },
  leon:{
    scale:1.048,head:[.777,.835,.806],breadth:.955,hunch:.048,seed:5.2,
    skin:{base:'#7e4530',flush:'#954336',crease:'#422428',lips:'#6c2f2b',hair:'#474048',iris:'#6d432d',
      jaw:1.034,aperture:.384,slant:-.052,arch:-.093,mature:true,smile:.006,nose:.047,noseTip:-.028,brow:.012,detail:true},
    cut:'cropped',shine:'#c2b1a2',
    outfit:'leon',wool:'#1e4140',trim:'#2e5c56',cloth:'#9d4842',trousers:'#243b3b',leather:'#502726',
  },
  june:{
    scale:.974,head:[.733,.827,.784],breadth:.836,hunch:.042,seed:8.09,
    skin:{base:'#e4af87',flush:'#cb735f',crease:'#6d3a32',lips:'#9f493f',hair:'#231b26',iris:'#593b2c',
      jaw:.894,aperture:.401,slant:.105,arch:-.044,nose:.024,smile:.003,noseTip:-.03,brow:.0064,detail:true},
    cut:'bob',shine:'#614244',earring:true,
    outfit:'june',wool:'#253756',trim:'#415777',cloth:'#acc8d2',trousers:'#2e3751',leather:'#241f30',
  },
  kit:{
    scale:1.017,head:[.725,.806,.795],breadth:.842,hunch:.096,seed:4.03,
    skin:{base:'#efbc96',flush:'#dc8366',crease:'#955036',lips:'#a45143',hair:'#814124',iris:'#4b8084',
      jaw:.94,aperture:.519,slant:.027,arch:-.21,smile:.007,nose:.03,noseTip:-.034,brow:.0093,freckles:true,detail:true},
    cut:'headphones',shine:'#df9953',
    outfit:'kit',wool:'#215f67',trim:'#133c52',cloth:'#e8a540',trousers:'#53483c',leather:'#6c3825',
  },
  inez:{
    scale:.963,head:[.81,.791,.774],breadth:.979,hunch:.038,seed:6.91,
    skin:{base:'#aa6041',flush:'#b94c3f',crease:'#653128',lips:'#932c33',hair:'#331e24',iris:'#64482d',
      jaw:1.019,aperture:.48,slant:.078,arch:-.191,smile:.014,nose:.038,noseTip:-.027,brow:.011,detail:true},
    cut:'kerchief',shine:'#744035',earring:true,
    outfit:'inez',wool:'#d18244',trim:'#994038',cloth:'#fff0d2',trousers:'#333d54',leather:'#6b3826',
  },
  frank:{
    scale:1.009,head:[.809,.825,.794],breadth:.997,hunch:.07,seed:1.3,
    skin:{base:'#c38a66',flush:'#be5f4c',crease:'#744038',lips:'#853d37',hair:'#392a2b',iris:'#697147',
      jaw:1.087,aperture:.381,slant:-.097,arch:.029,smile:.002,nose:.042,noseTip:-.042,brow:.013,beard:.52,detail:true},
    cut:'workcap',shine:'#93694a',
    outfit:'frank',wool:'#395071',trim:'#60748a',cloth:'#af5036',trousers:'#4b443b',leather:'#6c402d',
  },
}

// The background company has a fitting for each name too. The ticket
// supplies secondary colours and the tiny differences in the performance.
export type Pattern=[hair:Hair,outfit:Outfit,skin:number,hairColour:number,build:number,glasses?:boolean]
const fittings:Record<string,Pattern>={
  Odette:['bun','blazer',1,0,2,true], Silvio:['workcap','pea',4,2,3],
  Maribel:['coils','cardigan',5,1,2], Étienne:['part','varsity',3,3,3,true],
  Alma:['bun','pea',5,2,2,true], Sid:['fade','quilt',6,1,4], Pat:['sweep','blazer',1,3,2],
  Ruth:['wave','cardigan',0,0,1,true],Leo:['workcap','varsity',4,5,3],Danny:['part','blazer',3,1,3,true],
  Mira:['braids','parka',6,5,1], Gia:['bob','varsity',0,4,1], Ted:['knit','pea',1,2,4],
  Moe:['sweep','cardigan',2,0,3,true], Rae:['coils','quilt',5,5,2], Nico:['headphones','varsity',2,2,2],
  Maris:['kerchief','pea',3,1,2],Imani:['coils','blazer',6,2,1,true],Shan:['bun','cardigan',4,5,2],
  Rafi:['part','quilt',3,5,3],Nora:['braids','varsity',4,2,3],Em:['knit','parka',0,1,1,true],
  Dara:['bob','pea',2,1,1],Rose:['wave','blazer',4,0,2],Ari:['headphones','parka',5,5,2],
  Asha:['sweep','quilt',3,2,1,true],Jack:['cropped','pea',6,0,4],Nell:['bun','parka',1,3,2],
  Lou:['fade','varsity',2,3,3],Max:['workcap','blazer',0,0,2,true],Ty:['knit','cardigan',6,5,3],
  Naomi:['coils','parka',3,5,2],Cal:['sweep','pea',4,1,3,true],Bess:['kerchief','cardigan',5,0,1],
  Manny:['part','varsity',4,2,4],Zoe:['wave','quilt',0,4,1],Wes:['cropped','blazer',5,5,4],
  Linn:['bob','cardigan',1,5,2,true],Clara:['braids','pea',5,5,2],Vik:['fade','parka',3,5,3],
}
const color=[
  ['#f0bc99','#df7769','#944b43','#9f483f'],['#dfb289','#d3725d','#7c4031','#9d453d'],
  ['#ca926c','#c66348','#844537','#904035'],['#aa6d47','#b14b39','#66322a','#823536'],
  ['#d59872','#bc5b4a','#71352b','#924338'],['#91523b','#9c4433','#542627','#77312e'],
  ['#663625','#82362d','#401e24','#5f2726'],
]
const dyes=[
  ['#8d7e79','#ead3bf'],['#33272b','#79534a'],['#63342b','#b26a48'],['#a75d39','#efa965'],
  ['#be8646','#f6cc7a'],['#251f24','#5d4240'],
]
const wool=[
  ['#7e3343','#aa5252'],['#345d72','#587e8e'],['#505d3a','#748156'],['#6b5232','#936b3b'],
  ['#675279','#91758b'],['#235552','#367567'],['#985037','#b96a40'],['#2c3c52','#49657a'],
  ['#8f714f','#d39869'],['#326059','#749984'],['#b77435','#d69940'],['#444860','#767995'],
]
const accent=['#b74635','#eba040','#80a9ac','#e9c28d','#5f8759','#f2dfb2','#e36b47','#cf7480']

export function style(part:Identity):Style{
  if(part.voice)return regulars[part.voice]
  const [cut,outfit,tone,dye,build,glasses]=fittings[part.name]??laterByName.get(part.name)![1]
  const [base,flush,crease,lips]=color[tone]
  const [hair,shine]=dyes[dye]
  const rng=new Rng(part.look)
  const [coat,trim]=rng.pick(wool)
  return {
    scale:rng.range(.92,.997)+build*.013,
    head:[rng.range(.703,.777)+build*.011,rng.range(.746,.85),rng.range(.745,.803)],
    breadth:rng.range(.807,.856)+build*.035,hunch:rng.range(.025,.102),seed:rng.range(.31,9.3),
    skin:{base,flush,crease,lips,hair,iris:rng.pick(['#584132','#684134','#71503a','#5c827a','#779564','#577993']),
      jaw:rng.range(.85,.96)+build*.035,aperture:rng.range(.336,.52),slant:rng.range(-.097,.118),
      arch:rng.range(-.19,.074),mature:dye===0||cut==='cropped',smile:rng.range(.001,.014),
      nose:rng.range(.018,.032)+build*.003,noseTip:rng.range(-.046,-.026),brow:rng.range(.006,.012),
      beard:build>2&&rng.chance(.34)?.42:0,freckles:rng.chance(.19)},
    cut,shine,glasses,earring:build<=2&&rng.chance(.49),outfit,
    wool:coat,trim,cloth:rng.pick(accent),trousers:rng.pick(['#393744','#2c414e','#5a4136','#655850','#293642','#4c4656']),
    leather:rng.pick(['#502a27','#362934','#67382b','#30252b','#362b29']),
  }
}
