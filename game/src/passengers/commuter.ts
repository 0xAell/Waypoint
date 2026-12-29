import type { Rng } from '../core/math';
import { Figure } from './figure';
import { crownTone, face, lock, palettes, spectacles, type Skin } from './portrait';
import { Sculpt, sides, tau } from './sculpt';
import {
  band, biscuit, boots, bow, button, coat, glint, gold, ink, lapels,
  oxblood, parchment, petrolDark, russet, saddle, scarf, sleeve,
} from './tailor';

const { sin, cos } = Math;
const jobs = [
  'Night nurse', 'Baker', 'Student', 'Cellist', 'Security guard', 'Night editor',
  'Cook', 'Insomniac', 'Taxi driver, off duty', 'Bride, early', 'Accountant', 'Man with fish',
] as const;
type Job = (typeof jobs)[number];

const complexion = [
  ['#edb794','#e98169','#9a493a'], ['#d9a37a','#d57655','#81382d'], ['#ac674b','#ac4d3e','#672d29'],
  ['#814632','#8c4235','#4b2125'], ['#f0c4a3','#e08c75','#9f5447'], ['#bc7854','#b65543','#80362d'],
] as const;
const coats = ['#425c7a','#994451','#4c6447','#a37034','#564474','#286262','#a04b31','#6d6b81','#233b58','#a28b5f'];
const heads = [
  ['#352023','#604238'], ['#6b3529','#995444'], ['#b8783c','#eead67'],
  ['#251f29','#50384b'], ['#998b85','#dfc1a7'], ['#9c3923','#dc7138'],
] as const;

function knittedCap(b: Sculpt, colour: string, brim: string, bobble: boolean) {
  b.place([0,.006,.006],[.067,0,.053],()=>{
    b.loft(colour,[
      [.089,.193,.189],[.11,.207,.209],[.163,.207,.203],[.218,.191,.175,.019],
      [.26,.131,.118,.043],[.284,.049,.04,.047],[.285,0,0,.051],
    ],22,(p,a,j)=>{
      const fold = .0032 * sin(a * 8 + j * .236);
      p[0] += fold * sin(a);
      p[2] -= fold * cos(a);
    });
    band(b,brim,.119,.217,.214,.067);
    for(let i=0; i<34; ++i) {
      const a = tau * i / 34;
      b.stroke(brim,[[.213*sin(a),.093,-.21*cos(a),.002],[.218*sin(a),.141,-.213*cos(a),.004]],2,5);
    }
    if (bobble) b.bead('#efd6b7',[0,.302,.052],[.051,.049,.054],9);
  });
}

function flatCap(b: Sculpt, c: string, taxi: boolean) {
  b.place([0,0,.006],[.041,0,taxi?-.112:.011],()=>{
    b.loft(c,[[.105,.188,.198],[.128,.21,.217],[.173,.223,.244,-.022],
      [.215,.221,.224,-.039],[.255,.172,.171,-.018],[.277,0,0]],22);
    b.bead(ink,[0,.104,-.108],[.18,.018,.183],16);
    band(b,ink,.141,.219,.225,.049);
    if (taxi) {
      b.grid('#ffb947',32,3,(u,v,i,j)=>[.221*sin(u*tau),.121+.042*v,-.228*cos(u*tau),1,(i+j)%2 ? ink : '#ffc339'],true);
    } else {
      band(b,gold,.119,.219,.226,.011);
      button(b,0,.183,-.27,.027);
    }
  });
}

function bakeryCap(b: Sculpt, cook: boolean) {
  b.place([0,.015,.008],[.05,0,.116],()=>{
    b.loft('#f0deba',[
      [.1,.185,.185],[.146,.205,.203],[.181,.222,.209],[.231,.219,.204,.02],
      [cook?.302:.26,.131,.13,.038],[cook?.319:.283,0,0,.038],
    ],32,(p,a,j)=>{
      const fold=.018*cos(a*10)*sin(Math.PI*j/5);
      p[0]+=fold*sin(a);
      p[2]-=fold*cos(a);
      p[3]=.97+5*fold;
    });
    band(b,biscuit,.124,.213,.211,.066);
    band(b,cook?oxblood:'#cb9764',.104,.214,.212,.008);
  });
}

function headset(b: Sculpt, accent: string) {
  b.stroke(ink,[[-.203,.001,0,.018],[-.167,.169,0,.016],[0,.247,0,.015],[.167,.169,0,.016],[.203,.001,0,.018]],18,6);
  for(const d of sides) {
    b.bead(ink,[d*.199,0,0],[.04,.081,.079],10);
    b.bead(accent,[d*.212,0,-.004],[.036,.069,.061],10);
    b.bead(gold,[d*.243,.002,-.003],[.01,.024,.028],8);
  }
}

function rosette(b: Sculpt) {
  for (let j=0;j<6;j++) {
    const a=tau*j/6;
    b.bead(j%2?parchment:biscuit,[.148+.026*sin(a),.111+.026*cos(a),-.099],[.018,.027,.018],7,-a);
  }
  button(b,.148,.111,-.117,.012);
  for (let i=0;i<5;i++) b.bead(parchment,[.102-.038*i,.138+.021*sin(i*.68),-.118-.024*sin(i*.68)],.009,7);
}

function hairdo(b: Sculpt, role: Job, skin: Skin, shine: string, accent: string, style: number) {
  const { hair } = skin;
  const nurse = role==='Night nurse', bride = role==='Bride, early';
  const taxi = role==='Taxi driver, off duty', sailor = role==='Man with fish';
  const whiskers = taxi || sailor || role==='Baker' && style%2===0;
  const formal = role==='Night editor' || role==='Accountant';
  const long = bride || role==='Cellist' || style===1 && !whiskers;
  const bun = nurse || bride || style===3 && !whiskers;
  const comb = style%2 ? 1 : -1;
  b.grid(hair,24,10,(u,v)=>{
    const a=u*tau, front=((1+cos(a))*.5)**3.5;
    const start=-.847+front*1.438;
    const p=start+v*(Math.PI/2-start);
    const r = .195+.0037*sin(10*a+3*v);
    return [r*sin(a)*cos(p),.019+.223*sin(p),.017-(r+.012)*cos(a)*cos(p),crownTone(a,v,comb)];
  },true);

  for (const d of sides) {
    lock(b,hair,shine,[[d*.067,.171,-.079,.018],[d*.144,.114,-.085,.041],[d*.173,.051,-.05,.027],[d*.156,-.026,-.047,.001]]);
    if (long) {
      b.bead(hair,[d*.124,-.025,.099],[.082,.16,.112],12);
      lock(b,hair,shine,[[d*.166,.057,-.051,.016],[d*.184,-.024,.011,.041],[d*.164,-.113,.034,.042],[d*.132,-.211,-.02,.001]]);
    }
    if (formal || style===4 && !bride) spectacles(b,d,.071,.009,formal?.049:.054);
    if (whiskers) lock(b,hair,shine,[
      [d*.004,-.057,-.189,.006],[d*.029,-.059,-.193,.015],[d*.061,-.069,-.174,.019],[d*.086,-.095,-.138,.001],
    ]);
    if (bride) b.bead(parchment,[d*.182,-.059,-.012],[.012,.017,.012],8);
  }
  lock(b,hair,shine,[[comb*.126,.13,-.08,.022],[comb*.077,.147,-.139,.038],[-comb*.037,.126,-.167,.032],[-comb*.137,.073,-.12,.001]]);
  if (taxi || role==='Security guard') flatCap(b,taxi?saddle:petrolDark,taxi);
  else if (role==='Baker'||role==='Cook') bakeryCap(b,role==='Cook');
  else if (sailor || role==='Insomniac') knittedCap(b,accent,sailor?petrolDark:accent,!sailor);
  else if (role==='Student') headset(b,accent);
  else if (bun) {
    b.bead(hair,[.031,.187,.136],.113,14);
    for(let j=0;j<3;j++) b.bead(hair,[.023,.174+j*.033,.161],[.113,.064,.095],11,.339-j*.26);
    b.rim(bride?parchment:accent,[.02,.183,.122],.127,.057,.009,14);
    if (bride) rosette(b);
  } else if (style===2) knittedCap(b,accent,accent,false);
  else if (style===5&&!formal) headset(b,accent);
}

function backpack(b: Sculpt, colour: string) {
  b.box(colour,[0,.322,.161],[.283,.365,.129],.048);
  b.box(saddle,[0,.275,.218],[.235,.126,.05],.018);
  b.box(russet,[0,.423,.211],[.269,.123,.027],.026);
  for(const d of sides) {
    b.box(saddle,[d*.081,.399,.225],[.038,.127,.031]);
    b.box(gold,[d*.081,.385,.244],[.047,.041,.013]);
  }
  b.place([0,.306,.244],[0,Math.PI,0],()=>button(b,0,0,0,.01));
}

/** A wrapped fish peeking out of the market basket. */
function fish(b: Sculpt) {
  b.place([.119,.174,-.143],[.071,-.328,-.222],()=>{
    b.bead('#588893',[0,.077,-.018],[.041,.119,.026],11);
    b.bead('#192834',[.012,.159,-.033],.008,8);
    b.stroke('#b8d6c2',[[-.022,.096,-.029,.002],[.006,.085,-.044,.004],[.036,.098,-.024,.002]],6,5);
    b.loft('#ae733c',[[-.09,0,0],[-.082,.091,.057],[.066,.112,.075],[.074,.108,.071]],18);
    for (let i=0;i<5;i++) band(b,i%2?'#ac6234':'#d29753',-.057+i*.03,.1+i*.003,.061+i*.004,.012,0,.004,16);
  });
}

/** The trip generator also serves the timetable. Keep all decoration derived
 * from the passenger's existing draws, including the optional backpack. */
export function commuter(rng: Rng) {
  const [base,flush,crease]=rng.pick(complexion);
  const coatColour=rng.pick(coats), [hair,shine]=rng.pick(heads);
  const pants=rng.pick(['#2b2f3a','#3c3630','#4a4f5c','#26303a']);
  const style=rng.int(0,5), accent=rng.pick(['#b8452f','#386589','#d0a040','#546b4a']);
  const scale=rng.range(.93,1.06), seed=rng.range(0,9);
  const warm=rng.chance(.4), pack=rng.chance(.35)?rng.pick(coats):'';
  const role=rng.pick(jobs);
  const apron=role==='Baker', cook=role==='Cook', guard=role==='Security guard';
  const taxi=role==='Taxi driver, off duty', bride=role==='Bride, early', nurse=role==='Night nurse';
  const student=role==='Student', editor=role==='Night editor', fishmonger=role==='Man with fish';
  const musician=role==='Cellist', office=editor||role==='Accountant';
  const bundled=role==='Insomniac'||fishmonger||warm&&!bride&&!nurse&&!musician&&!office&&!guard&&!cook;
  const stocky=guard||taxi||apron;
  const broad=stocky ? .994 : .883+.063*sin(seed);
  const skin: Skin = {
    ...palettes.local, base, flush, crease, hair, lips: crease, iris:['#945525','#537977','#653634','#638992','#ad6728','#59794f'][style],
    aperture:role==='Insomniac'?.347:guard?.401:student?.551:.452+.062*sin(1.713*seed),
    slant:guard?.047:taxi?-.069:.089*cos(1.33*seed),
    jaw: stocky ? 1.089 : .926 + .074*sin(seed*5),
    nose: stocky ? .044 : .029 + .007*cos(seed),
    smile: bride ? .013 : guard ? .001 : .006+.005*sin(seed),
    arch: guard ? .071 : -.101 + .138*sin(seed*.91),
    mature: taxi || editor || hair==='#998b85',
  };
  const wool=bride?'#f6ddc1':cook?'#e8d4ba':guard?petrolDark:nurse?'#3f817c':coatColour;
  const width=(stocky?.212:.193)+.009*sin(seed*3.13);
  const depth=stocky?.166:.144;
  const fig = new Figure({
    role:'local',seed,scale,shoulder:width-.008,hunch:editor||fishmonger?.081:.033+.019*sin(seed),hipWidth:broad*.092,
    habit: fishmonger ? 'basket' : student || nurse ? 'strap' : bride || apron || musician ? 'hands' :
      guard || taxi ? 'belt' : editor || cook ? 'lapel' : 'pocket',
    dress(b,f) {
      b.on(f.torso,()=>{
        const m=coat(b,wool,base,width,width-(stocky?.015:.031),depth,bride?.177:style%2?.127:.078);
        if (office||musician||bride||taxi) {
          lapels(m,bride?'#bba37b':taxi?'#8e6142':ink,bride?parchment:wool,parchment);
          if (musician) bow(b,.511,-depth,oxblood);
          else if (!bride) {
            m.panel(accent,[[.239,-.003,.003],[.289,-.033,.033],[.468,-.02,.02],[.507,-.029,.029]],.02);
            m.stud(0,.36,.012);
          }
          m.stud(.029,.143,.015);
          m.stud(.029,.063,.015);
        } else {
          m.seam(cook?russet:ink,[[0,.024],[0,.106],[0,.228],[0,.38],[0,.49],[0,.546]],.004,.008);
          for(let i=0;i<4;i++) {
            if(cook) for(const d of sides) m.stud(.073*d,.114+i*.103,.011,ink);
            else m.stud(-.024,.091+i*.113,.011);
          }
        }
        if (apron) {
          m.panel('#e2bf8d',[[-.047,-.153,.153],[.111,-.167,.167],[.203,-.141,.141],[.414,-.119,.119]],.016);
          for (const d of sides) m.seam(biscuit,[[d*.096,.398],[d*.111,.481],[d*.128,.551]],.019,.018);
          m.seam(russet,[[-.157,.203],[0,.187],[.157,.203]],.009,.023);
          for(let i=0;i<6;i++) m.stud(sin(i*12)*.108,.263+.044*cos(i*1.233),.009,biscuit);
        }
        if (guard) {
          for(const d of sides) b.box(gold,[d*.166,.555,0],[.107,.018,.092]);
          m.panel('#30394b',[[.117,-.142,.142],[.172,-.141,.141]],.018);
          m.stud(.105,.407,.033);
          m.stud(.105,.407,.014,glint);
        }
        if (nurse||editor) {
          b.place([.109,.372,m.front(.109,.372,.019)],[0,-.547,.043],()=>{
            b.box(nurse?biscuit:russet,[0,0,0],[.085,.093,.016]);
            b.box(ink,[0,.043,-.008],[.023,.031,.009]);
            if(nurse) {
              for (const d of sides) b.bead(oxblood,[d*.011,0,-.011],[.012,.022,.005],8,-d*.58);
            } else {
              b.stroke(glint,[[0,-.009,-.011,.006],[.014,.079,-.008,.006],[.017,.1,-.008,.001]],4,6);
            }
          });
        }
        if (fishmonger) {
          m.seam(saddle,[[-.15,.521],[-.091,.422],[.017,.31],[.107,.207]],.016,.028);
          fish(b);
        }
        for(const d of sides) {
          if (!apron&&!fishmonger) m.seam(wool,[[d*.081,.094],[d*.113,.122],[d*.142,.161]],.009,.01);
          if(pack||student) b.stroke(saddle,[[d*.146,.118,.096,.012],[d*.162,.342,-.093,.022],[d*.142,.516,-.089,.021],[d*.124,.562,.028,.022],[d*.113,.451,.136,.02]],11,6);
        }
        if (bundled) scarf(b,accent,style%2?accent:wool,.174);
        else if (cook) scarf(b,oxblood,'#b13943',.142);
        else band(b,musician?parchment:wool,.551,.106,.11,.058);
      });
      if (pack||student) f.extra(b,'pack',f.torso,[0,0,0],b=>backpack(b,pack||accent));
      f.head.scale.set(stocky?1.077:.956+.04*sin(seed*4),1+.047*cos(seed*4),1);
      b.on(f.head,()=>{
        face(b,f.head,f.portrait,'local',skin);
        hairdo(b,role,skin,shine,accent,style);
      });
      for (const arm of f.sleeves) sleeve(b,arm,{
        cloth:wool,glove:base,cuff:student?accent:wool,braid:guard||student||bride?gold:undefined,broad,
      });
      boots(b,f,bride?'#ba9789':pants,guard?ink:style%2?saddle:'#37242b',broad,guard);
    },
  });
  return { fig,role };
}
