import { carve } from './hollow';
import { Figure, apronFront } from './figure';
import { face, lock, palettes, spectacles } from './portrait';
import { Sculpt, sides, tau, type Point } from './sculpt';
import {
  band, belt, biscuit, boots, bow, button, coat, gold, ink, lapels, oxblood,
  parchment, petrolDark, russet, saddle, sleeve,
} from './tailor';
import { envelope, epaulets } from './uniforms';
export { professor, plumber, officer, hermit } from './uniforms';
export { kappa, bigfoot, mothman } from './creatures';

const { sin, cos, PI } = Math;

function rose(b:Sculpt, p:Point, r:number) {
  const [x,y,z] = p;
  for (let i=0;i<5;i++) {
    const a=tau*i/5;
    b.bead(i%2?'#ad283e':'#cf404a',[x+.59*r*sin(a),y+.59*r*cos(a),z],[r*.426,r*.644,r*.51],8,-a);
  }
  button(b,x,y,z-r*.49,r*.394);
}

function hood(b:Sculpt) {
  const red='#9e293f', cherry='#6c2039';
  const rings=[
    [0,0,.251,.016],[.153,.167,.201,.024],[.219,.238,.105,.019],
    [.236,.256,.016,.013],[.23,.254,-.059,.017],[.208,.24,-.107,.023],
    [.199,.219,-.136,.021],[.182,.211,-.14,.019],[.15,.182,-.129,.034],[.121,.125,-.079,.018],[.024,.047,-.021,.008],
  ];
  b.grid(red,36,rings.length-1,(u,v,_i,j)=>{
    const a=u*tau, [rx,ry,z,cy] = rings[j];
    const k = .0046*sin(a*9+.24*j);
    return [(rx+k)*sin(a), cy+(ry+k)*cos(a),z-.041*cos(a)**2*v,.75+.18*cos(a)+.14*sin(a*8.4+v),j===6?cherry:red];
  },true,true);
  b.stroke(cherry,Array.from({length:37},(_,i)=>{
    const a=tau*i/36;
    return [.197*sin(a),.022+.216*cos(a),-.137-.031*cos(a)**2,.013];
  }),72,7);
  for(let i=0;i<37;i++) {
    const a=i*tau/37;
    b.stroke(i%2?gold:'#f8c077',[
      [.196*sin(a),.022+.216*cos(a),-.149-.031*cos(a)**2,.0035],
      [.2*sin(a+.074),.022+.221*cos(a+.074),-.15-.031*cos(a+.074)**2,.0035],
    ],2,5);
  }
  for(const d of sides) {
    lock(b,palettes.yaga.hair,'#fbdfad',[[0,.154,-.106,.025],[d*.065,.136,-.164,.032],[d*.125,.101,-.138,.032],[d*.148,.011,-.097,.006]]);
    lock(b,'#eedcc1','#fff1d9',[[d*.116,.121,-.142,.009],[d*.157,.086,-.115,.024],[d*.161,.008,-.077,.024],[d*.155,-.06,-.064,.001]]);
    rose(b,[d*.194,.078,-.132],.032);
    spectacles(b,d,.071,.005,.048);
    b.stroke(cherry,[[d*.178,-.074,-.068,.032],[d*.129,-.167,-.107,.034],[0,-.201,-.13,.031]],8,8);
  }
  bow(b,-.212,-.143,red);
}

function skirt(b:Sculpt) {
  const indigo='#523957', mauve='#6a3d5a';
  b.loft('#39243e',[[-.772,0,0,.013],[-.771,.299,.243,.013],[-.754,.302,.245,.013]],36);
  const rings=[
    [-.775,.29,.226],[-.76,.323,.276],[-.734,.322,.271],[-.713,.319,.269],
    [-.685,.314,.266],[-.667,.313,.265],[-.633,.309,.262],[-.487,.294,.248],
    [-.315,.28,.227],[-.232,.267,.214],[-.124,.243,.195],[-.035,.204,.171],[.056,.188,.151],
  ];
  b.grid(indigo,72,rings.length-1,(u,v,_i,j)=>{
    const a=u*tau;
    const [y,rx,rz]=rings[j];
    const fold=cos(14*a+v*1.13);
    const k=1+(.058*fold+.021*sin(22*a-v))*(1-.89*v**6);
    return [rx*sin(a)*k,y+.007*sin(a*7)*(1-v),.013-rz*cos(a)*k,.881+.168*fold,
      j===2||j===5?gold:sin(a*6)>.25?mauve:indigo];
  },true);
  // A folded edge lets the apron lift away from the skirt. From
  // behind, see the shadowed lining instead of the pocket and spoons.
  const cloth = (u:number,v:number,inside=0): Point => {
    const x=(u-.5)*2, length=.524+.068*(1-x*x);
    const a=x*(.699+.091*v);
    const fold=.009*(1-cos(15*a));
    const radius=.317-.104*v-fold;
    const z=apronFront(.018-.592*(1-v))+fold+radius*(1-cos(a));
    return [(radius+.012)*sin(a), .018-length*(1-v), z+.004*inside];
  };
  for (let inner=0;inner<2;inner++) {
    b.grid(biscuit,24,12,(u,v)=>{
      const a=(2*u-1)*(.699+.091*v);
      const edge = Math.abs(2*u-1)>.91 || v<.097;
      return [...cloth(u,v,inner), .92+.076*cos(15*a)+.05*v,
        edge ? '#b76448' : inner ? '#ad7956' : biscuit];
    },false,!!inner);
  }
  b.grid('#923f36',1,12,(u,v)=>cloth(0,v,u),false,true);
  b.grid('#923f36',1,12,(u,v)=>cloth(1,v,u));
  b.grid('#923f36',24,1,(u,v)=>cloth(u,0,v),false,true);
}

function apronPocket(b:Sculpt) {
  b.box('#943633',[0,0,.026],[.213,.13,.05]);
  b.box('#bd6142',[0,0,0],[.218,.138,.027]);
  b.box('#9a3a39',[0,.064,-.013],[.226,.018,.014]);
  for (const d of sides) {
    b.stroke('#ffe2a8',[[d*.093,.043,-.016,.002],[d*.091,-.044,-.016,.002],[d*.072,-.06,-.016,.002],[d*.007,-.06,-.016,.002]],6,5);
  }
  rose(b,[0,0,-.018],.032);
}

function spoons(b:Sculpt) {
  for (const d of sides) {
    const wood = d < 0 ? '#9f4d2d' : '#d48a4c';
    b.stroke(wood,[[.048*d,-.008,.006,.009],[.053*d,.127,.004,.007]],3,7);
    // Carved wooden bowls with a dark recess, a worn lip and a rounded back.
    const profile = [[.11,.006],[.125,.018],[.148,.024],[.169,.023],[.181,.018],[.188,.011],[.191,0]];
    b.grid(wood,14,profile.length-1,(u,_v,_i,j)=>{
      const [y,r] = profile[j], a = u*tau, depth = .54*r;
      return [d*.054 + r*sin(a), y, depth*(cos(a)<0 ? -cos(a):.434*cos(a))+.004,
        cos(a)<0 ? .81 : .51+.63*sin(a)**2];
    },true);
  }
}

export function babaYaga() {
  const plum='#57304c', berry='#9f293e', skin=palettes.yaga;
  return new Figure({
    role:'yaga',scale:.915,seed:1,shoulder:.21,hunch:.25,head:[0,.747,-.026],
    dress(b,f) {
      b.on(f.torso,()=>{
        coat(b,plum,skin.base,.219,.215,.192,.071);
        b.grid(berry,44,9,(u,v)=>{
          const a=u*tau, radius=(1-.44*v*v);
          const x=.296*radius*sin(a), z=.025-.262*radius*cos(a);
          return [x,.293+.316*v+.031*cos(4*a)+.072*v*v, z, .775+.19*v+.083*cos(12*a+.7*v),v<.138?'#76213b':berry];
        },true);
        for (let i=0;i<24;i++){
          const a=i*tau/24,x=.298*sin(a),z=.024-.265*cos(a),y=.31+.031*cos(a*4);
          b.stroke(i%2?gold:'#c35841',[[x,y+.032,z,.007],[x,y-.026,z,.007],[x*.987,y-.066,z,.009],[x*.989,y-.079,z,.001]],6,6);
          if(cos(a)>.475) button(b,x,y+.044,z-.003,.009);
        }
        for (const d of sides) {
          b.stroke('#c8454b',[[d*.213,.511,-.097,.037],[d*.123,.493,-.173,.038],[0,.454,-.209,.025]],9,8);
          b.stroke(gold,[[d*.2,.485,-.126,.003],[d*.118,.463,-.194,.003],[0,.427,-.214,.003]],10,6);
        }
        rose(b,[0,.453,-.222],.041);
      });
      // Rebase the lower skirt about the knees. Its lower hem can drop
      // towards the boots while the apron drapes over the lap.
      // The gathered wool immediately below the waist bears her weight
      // independently of the two folds following the moving knees.
      b.on(f.hips,()=>b.loft('#492c48',[
        [-.113,0,0,-.012],[-.113,.088,.069,-.012],[-.108,.127,.094,-.008],
        [-.089,.146,.114],[-.048,.154,.122],[.025,.144,.104],[.057,.093,.072],
      ],20));
      const pleat = f.extra(b,'pleat',f.robe,[0,-.363,0],()=>{});
      const drop = f.extra(b,'drop',pleat,[0,.363,0],()=>{});
      f.extra(b,'lap',f.robe,[0,0,0],b=>b.flex(drop,-.268,-.463,()=>skirt(b)));
      const pocket = f.extra(b,'pocket',f.robe,[0,-.341,-.304],apronPocket);
      f.extra(b,'spoons',pocket,[0,.05,0],spoons);
      b.on(f.head,()=>{
        face(b,f.head,f.portrait,'yaga');
        hood(b);
      });
      for(const arm of f.sleeves) sleeve(b,arm,{cloth:plum,glove:skin.base,cuff:berry,braid:gold,holds:1});
      f.extra(b,'staff',f.sleeves[1].wrist,[-.017,-.058,-.019],b=>{
        b.stroke('#85492b',[[0,-.778,0,.019],[.01,-.521,.006,.016],[-.008,-.293,.007,.018],[0,0,0,.018],[.013,.37,.024,.018],[0,.677,.014,.023]],17,9);
        b.stroke('#b97744',[[0,-.778,-.018,.001],[.01,-.521,-.009,.002],[-.01,-.293,-.009,.002],[0,0,-.017,.002],[.013,.37,.007,.002],[0,.677,-.006,.002]],17,5);
        for(let i=0;i<21;i++) {
          const a=i*2.4, x=sin(a), z=cos(a), r=.07+.038*sin(i*4);
          b.stroke(['#b67638','#df9d4b','#f1b25f'][i%3],[
            [.019*x,.503,.016+.02*z,.011],[.032*x,.588,.015+.031*z,.017],
            [r*x,.76+.021*z,.016+r*z,.021],[1.19*r*x+.025,.897+.037*cos(i*2.3),r*z,.001],
          ],9,6);
        }
        for(const y of [.54,.56,.58]) band(b,berry,y,.052,.052,.021,.016,.009,14);
      });
      boots(b,f,plum,saddle,.912,true);
    },
  });
}

function collar(b:Sculpt) {
  for (const d of sides) {
    for (const outer of [false,true]) b.grid(outer?ink:'#a51e3b', 8,8,(u,v)=>{
      const r=.152+.087*v, t=.083+.026*v;
      return [d*(t+u*r),.498+.238*v+.144*v*u**2, .093-.146*u*u+.087*v+(outer?.01:0),
        .59+.49*v, u>.916||v>.925?'#321529':undefined];
    },false,d<0!==outer);
    b.stroke('#54213e',[[d*.233,.492,-.054,.013],[d*.283,.703,-.013,.015],[d*.348,.88,.034,.004]],8,7);
  }
}

export function count() {
  const midnight='#211b31', cinder='#40304a', skin=palettes.count;
  return new Figure({
    role:'count',scale:1.084,seed:2,shoulder:.196,hunch:-.026,head:[0,.814,-.016],
    dress(b,f) {
      b.on(f.torso,()=>{
        const m=coat(b,midnight,skin.base,.194,.152,.147,.109);
        collar(b);
        m.panel('#822739',[[.061,-.134,.134],[.132,-.129,.129],[.2,-.09,.09],[.332,-.043,.043]]);
        lapels(m,cinder,'#af824e',parchment);
        for(let i=0;i<4;i++)m.stud(0,.099+i*.056,.011);
        for(let i=0;i<3;i++)m.stud(0,.334+i*.052,.006,saddle);
        band(b,parchment,.589,.092,.092,.081);
        bow(b,.508,-.147,'#a72742');
        b.metal(()=>{
          b.stroke(gold,[[.014,.216,-.17,.003],[.071,.123,-.16,.003],[.137,.139,-.107,.003],[.166,.204,-.061,.003]],16,5);
          b.stroke(gold,[[-.051,.493,-.166,.003],[0,.351,-.184,.004],[.051,.493,-.166,.003]],11,6);
          b.bead(gold,[0,.343,-.184],[.028,.04,.014],11);
          b.bead('#d42749',[0,.345,-.194],[.02,.03,.01],10);
        });
        rose(b,[.126,.403,m.front(.126,.403,.029)],.022);
      });
      f.extra(b,'cape',f.torso,[0,.553,.039],b=>{
        for (const inside of [false,true]) b.grid(inside?'#86213e':'#241b32',48,16,(u,v)=>{
          const a=(u-.5)*PI*1.345, k=1-v, fold=cos(9*a-1.6*v);
          const radius=.217+.119*k+.014*k*fold+(inside?-.012:0);
          return [radius*sin(a),-1.265*k-.027*cos(6*a)*k,.012+radius*.84*cos(a),.81+.162*fold,
            u<.017||u>.983||v<.023?'#582139':undefined];
        },false,!inside);
      });
      b.on(f.head,()=>{
        face(b,f.head,f.portrait,'count');
        lock(b,skin.hair,'#47314a',[[0,.067,-.189,.001],[-.002,.089,-.18,.024],[.004,.139,-.14,.056],[.018,.181,-.095,.063],[.038,.202,-.025,.051],[.104,.19,.098,.002]]);
        for (const d of sides) {
          for (let j=0;j<4;j++) lock(b,j%2?'#271932':'#31213a','#563451',[
            [d*(.005+j*.021),.08+j*.031,-.178+j*.029,.012],
            [d*(.078+j*.014),.117+j*.025,-.133+j*.035,.035],
            [d*(.139+j*.003),.12+j*.017,-.061+j*.026,.046],
            [d*.164,.102,.068,.031],[d*.087,.046,.219,.003],
          ]);
          lock(b,skin.hair,'#53304f',[[d*.155,.093,-.076,.029],[d*.174,.047,-.024,.024],[d*.145,-.049,-.046,.001]]);
          b.stroke('#d4a19b',[[d*.169,-.014,-.006,.004],[d*.185,.018,.002,.018],[d*.216,.067,.021,.001]],10,7);
        }
        b.bead('#24182e',[0,-.102,.157],[.067,.108,.054],12);
        b.metal(()=>b.rim(gold,[0,-.071,.155],.063,.027,.005,16));
      });
      for(const arm of f.sleeves) sleeve(b,arm,{cloth:midnight,glove:biscuit,cuff:cinder,braid:gold,broad:.906});
      boots(b,f,midnight,'#221723',.92,false,'#71445b');
    },
  });
}

function pumpkin(b:Sculpt) {
  b.loft('#b85521',[[-.218,0,0],[-.215,.042,.042],[-.201,.054,.051],[-.171,.077,.073]],15);
  carve(b);
  b.stroke('#59643b',[[.04,.154,.021,.033],[.056,.218,.019,.021],[.096,.241,.024,.012]],7,8);
  b.place([0,.143,.022],[.019,0,.105],()=>{
    b.loft(petrolDark,[[0,.166,.172],[.052,.175,.18],[.079,.195,.192],[.086,.191,.191],[.1,.137,.154],[.105,0,0]],24);
    band(b,oxblood,.062,.191,.191,.039);
    band(b,gold,.038,.184,.185,.009);
    b.bead(ink,[0,0,-.102],[.173,.012,.135],16);
    for (let i=0;i<40;i++) {
      const a=tau*i/40;
      b.stroke('#efac5f',[[.192*sin(a),.077,-.188*cos(a),.0011],[.192*sin(a+.061),.077,-.188*cos(a+.061),.0011]],2,4);
    }
    for(const d of sides)button(b,.162*d,.052,-.098,.015);
    b.place([0,.044,-.19],[0,.03,.07],()=>envelope(b,.093));
  });
}

export function horseman() {
  const blue='#27455c', cream='#cab08a';
  return new Figure({
    role:'horseman',scale:1.073,seed:6,shoulder:.211,
    dress(b,f){
      b.on(f.torso,()=>{
        const m=coat(b,blue,null,.225,.187,.167,.171);
        b.loft(petrolDark,[[.531,.114,.109],[.603,.133,.12],[.715,.14,.128],[.722,.119,.109],[.685,.084,.077],[.674,0,0]],24);
        band(b,oxblood,.698,.142,.129,.032);
        band(b,gold,.717,.144,.131,.009);
        b.loft('#a64d24',[[.681,.075,.075],[.716,.085,.077],[.742,.069,.067],[.748,.056,.05],[.748,0,0]],17);
        band(b,gold,.731,.079,.076,.013);
        b.light(.23,()=>b.bead('#e98635',[0,.742,0],[.061,.012,.063],13));
        for(const d of sides) {
          for(let i=0;i<4;i++) m.stud(d*(.061+.009*i),.167+i*.097,.014);
          m.seam('#668293',[[d*.069,.063],[d*.095,.218],[d*.118,.408],[d*.139,.517]],.004,.011);
        }
        epaulets(b,.211);
        belt(b,.209,.176,.076);
        const path=[[-.174,.535],[-.126,.464],[-.056,.361],[.04,.246],[.133,.146],[.184,.086]];
        m.panel(russet,path.slice().reverse().map(([x,y])=>[y,x-.032,x+.032]),.022);
        for(const d of sides) m.seam('#cf8856',path.map(([x,y])=>[x+.023*d,y]),.002,.029);
        b.stroke(russet,[[-.151,.499,-.132,.027],[-.174,.539,-.077,.031],[-.166,.562,-.02,.034],[-.16,.544,.082,.035],[-.124,.466,.133,.033],[-.045,.354,.171,.032],[.066,.217,.151,.034],[.159,.139,.099,.032],[.203,.103,0,.033],[.191,.074,-.124,.031]],22,8,.455);
      });
      f.extra(b,'bag',f.torso,[.145,.054,-.191],b=>{
          b.box('#8a392c',[0,0,0],[.242,.204,.102],.029);
          b.place([.018,.112,-.007],[0,0,-.153],()=>envelope(b,.171));
          b.box('#b35532',[0,.041,-.06],[.246,.117,.031],.011);
          button(b,0,.005,-.079,.018);
          for(const d of sides) b.stroke('#f9c382',[[d*.111,.094,-.078,.002],[d*.113,.014,-.078,.002],[d*.094,-.001,-.078,.002],[d*.018,-.003,-.078,.002]],8,5);
      });
      f.extra(b,'pumpkin',f.torso,[0,.928,0],pumpkin);
      const cord=f.extra(b,'lanyard',f.torso,[0,.712,0],b=>{
        b.light(.139,()=>b.loft('#efa83a',[[0,.0039,.0039],[1,.0039,.0039]],6));
      });
      cord.scale.y=.001;
      for (const arm of f.sleeves) b.on(arm.elbow,()=>b.place([arm.side*.063,-.169,0],[0,0,-arm.side*PI/2],()=>{
        b.loft(oxblood,[[-.024,.035,.035],[0,.037,.037],[.014,.035,.035],[.016,0,0]],13);
        band(b,gold,.009,.039,.038,.007);
        b.bead(gold,[0,.016,0],[.018,.006,.018],9);
        b.bead(ink,[0,.019,0],.007,7);
      }));
      for (const arm of f.sleeves) sleeve(b,arm,{cloth:blue,glove:saddle,cuff:petrolDark,braid:gold});
      boots(b,f,cream,'#43242a',1.018,true);
    },
  });
}
