import { Color } from 'three';
import { clamp, lerp } from '../core/math';
import type { Bone } from 'three';
import type { Arm, Figure } from './figure';
import { Sculpt, sides, tau, type Knot, type Ring, type Side } from './sculpt';

const { sin, cos, sqrt, PI } = Math;
const shade = (c: string, k: number) => '#' + new Color(c).multiplyScalar(k).getHexString();
export const gold = '#dda653', glint = '#ffda89', biscuit = '#f4debe', parchment = '#ffeeca';
export const russet = '#82402d', saddle = '#502b2b', oxblood = '#81283b', ink = '#242033';
export const petrol = '#174457', lapis = '#203d59', copper = '#bd6637', petrolDark = '#132b43';

export function band(b: Sculpt, c: string, y: number, rx: number, rz: number, h: number, z = 0, width = .006, seg = 24) {
  const q = h*.5, k = Math.min(q*.62, .007);
  b.loft(c, [
    [y-q,rx-width,rz-width,z,0,.61],[y-q+k,rx,rz,z,0,.88],
    [y+q-k,rx,rz,z],[y+q,rx-width,rz-width,z,0,1.15],
  ],seg);
}

/** Fit jacket details to its actual contour, including side seams. */
export function jacket(b: Sculpt, c: string, rows: Ring[]) {
  b.loft(c,rows,26,(p,a,j)=>{
    const fall = sin(PI*j/(rows.length-1));
    const fold = cos(a * 6 + j * .11);
    p[2] += .003 * fold * fall;
    // Let the dye pool in the folds and darken the cloth under each arm.
    // This follows the existing cut when the coat bends over a seat.
    const sleeve = sin(a) ** 6;
    p[3] = (p[3] ?? 1) * (1 - fall * (.062 * fold * cos(a) + .135 * sleeve));
  });
  const contour = (x: number, y: number, lift: number, direction: Side) => {
    const i = rows.findIndex(r=>r[0]>y);
    const [a, z] = i<1 ? [rows[0],rows[0]] : [rows[i-1],rows[i]];
    const t = clamp((y-a[0]) / (z[0]-a[0] || 1),0,1);
    const w = lerp(a[1],z[1],t), d = lerp(a[2],z[2],t);
    return lerp(a[3]??0,z[3]??0,t)+direction*(d*sqrt(Math.max(.026,1-(x/w)**2))+lift);
  };
  const front = (x: number, y: number, lift = .005) => contour(x, y, lift, -1);
  const back = (x: number, y: number, lift = .001) => contour(x, y, lift, 1);
  const panel = (colour: string, path: [y: number,left: number,right: number][], lift=.008) => {
    b.grid(colour,8,path.length-1,(u,v,_i,j)=>{
      const [y,l,r]=path[j];
      const x = lerp(Math.min(l,r),Math.max(l,r),u);
      const roll = sin(u * PI);
      const edge = (1 - roll) ** 2 * (.028 + .038 * v);
      return [x,y,front(x,y,lift+.004*roll),.853+.164*roll+edge];
    });
  };
  const seam = (colour: string, path: [x: number,y: number][], r=.004, lift=.014) => {
    b.stroke(colour,path.map(([x,y])=>[x,y,front(x,y,lift),r]),(path.length-1)*3,6);
  };
  const stud = (x: number,y: number,r=.013,colour=gold) => {
    button(b,x,y,front(x,y,.016),r,colour);
  };
  return { front,back,panel,seam,stud };
}

export type Coat = ReturnType<typeof jacket>;
export function coat(b: Sculpt, colour: string, skin: string | null, width=.208, waist=.175, depth=.156, skirt=.11): Coat {
  if (skin) b.loft(skin, [[.49,.09,.084],[.596,.08,.081,-.005],[.742,.073,.069,-.012]],14);
  const m = jacket(b,colour,[
    [-skirt,.005,.005,0,0,.6],[-skirt+.006,width+.009,depth+.007,0,0,.7],
    [-skirt+.02,width+.017,depth+.017],[0,width+.006,depth+.003],[.071,waist+.016,depth-.005],
    [.151,waist,depth-.014],[.233,waist+.004,depth-.008],[.336,width-.006,depth+.002,-.003],
    [.411,width,depth], [.491,width+.007,depth-.014,.002],[.541,width-.018,depth-.04,.003],
    [.574,.15,depth-.072,.004],[.596,.071,.066],[.6,0,0],
  ]);
  // A vent, centre seam and back yoke follow the same cut as the lapels.
  const crease = shade(colour,.492), thread = shade(colour,1.197);
  const rows = [-skirt+.019,0,.071,.151,.233,.336,.411,.448];
  b.stroke(crease,rows.map(y => [0,y,m.back(0,y,.002),.004]),16,5);
  for (const d of sides) {
    const arc = [[0,.448],[d*width*.373,.452],[d*width*.641,.471],[d*width*.89,.473]];
    b.stroke(crease,arc.map(([x,y])=>[x,y,m.back(x,y,.002),.006]),9,6);
    b.stroke(thread,arc.map(([x,y])=>[x,y+.008,m.back(x,y+.008,.002),.003]),9,5);
    if (skirt > .089) b.stroke(crease,[
      [d*.013,-skirt+.018,m.back(.013,-skirt+.018),.005],
      [d*.012,.017,m.back(.012,.017),.004],
      [d*.005,.083,m.back(.005,.083),.002],
    ],6,5);
    b.stroke(thread,[
      [d*width*.54,.062,m.back(width*.54,.062),.001],
      [d*width*.48,.14,m.back(width*.48,.14),.003],
      [d*width*.537,.245,m.back(width*.537,.245),.002],
      [d*width*.665,.355,m.back(width*.665,.355),.0003],
    ],8,5);
  }
  return m;
}

export function button(b: Sculpt, x: number,y: number,z: number,r=.013,c=gold) {
  b.metal(()=>{
    b.bead('#592c26',[x,y,z+.003],[1.08*r,1.11*r,r*.45],7);
    b.bead(c,[x,y,z-.001],[r,r,r*.51],9);
    if (r>.016) b.bead(glint,[x-r*.19,y+r*.29,z-r*.49],r*.163,6);
  });
}

export function belt(b: Sculpt,w: number,d: number,y: number, colour=saddle) {
  band(b,colour,y,w,d,.076);
  b.metal(()=>{
    b.box(gold,[0,y,-d-.006],[.101,.066,.024]);
    b.box(colour,[0,y,-d-.019],[.074,.043,.008]);
    b.box(glint,[.027,y,-d-.023],[.051,.009,.009]);
  });
  for (const s of sides) {
    b.place([w*.583*s,y,-d*.827],[0,-.513*s,0],()=>{
      b.box(colour,[0,0,0],[.037,.091,.019]);
      button(b,0,.021,-.011,.006);
    });
  }
}

export function lapels(m: Coat, colour: string, edge: string, shirt: string, long = false) {
  const y = long ? .117 : .217;
  m.panel(shirt,[[y-.011,0,0],[y+.079,-.051,.051],[.36,-.092,.092],[.448,-.098,.098],[.519,-.092,.092],[.56,-.064,.064]]);
  for (const d of sides) {
    m.panel(colour,[
      [y-.059,d*.029,d*.032],[y,d*.011,d*.063],[(y+.376)*.5,d*.036,d*.097],[.383,d*.064,d*.128],
      [.437,d*.079,d*.174],[.459,d*.089,d*.128],[.487,d*.09,d*.17],[.549,d*.075,d*.101],
    ],.013);
    m.seam(edge,[[d*.029,y-.054],[d*.016,y],[d*.049,(y+.407)*.5],[d*.079,.409],[d*.096,.477],[d*.077,.546]],.004,.021);
  }
}

export function bow(b: Sculpt,y=.525,z=-.159,c=oxblood) {
  for (const d of sides) {
    b.bead(c,[d*.047,y+.001,z],[.043,.036,.023],13,d*.229);
    b.stroke('#d05848',[[d*.016,y,z-.017,.001],[d*.042,y+.007,z-.022,.004],[d*.075,y+.021,z-.011,.0004]],6,5);
    b.stroke('#581c34',[[d*.018,y,z-.019,.002],[d*.052,y-.009,z-.023,.005],[d*.069,y-.012,z-.02,.0004]],6,5);
  }
  b.bead(c,[0,y,z-.011],[.027,.028,.028]);
  button(b,0,y,z-.035,.01);
}

export function hand(b: Sculpt, d: Side, c: string, held = false, broad = 1, claws = false,thumb?:Bone,fingers?:Bone,stain?:string,index?:Bone) {
  b.place([0,0,0],[0,0,0],()=>{
    b.loft(c,[
      [-.091,.014,.025],[-.073,.032,.043],[-.046,.037,.047],[-.015,.032,.037],[.034,.029,.032],
    ],12);
    const n = claws?3:4;
    const curl=(first=0,end=n)=>{
    for (let i=first;i<end;i++) {
      const z = (i-(n-1)/2) * (claws ? .028 : .021), l = i===n-1 ? .031 : .047;
      const path: Knot[] = [
        [d*.007,-.058,z,.014],[d*.008,-.079,z*1.085,.013],
        [d*(held?-.014:-.001),-.077-l*.59,z*1.14,.011],
        [d*(held?-.036:-.012),-.076-l*(held?.35:1),z*1.18,.007],
        [d*(held?-.04:-.013),-.076-l*(held?.26:1.038),z*1.19,.001],
      ];
      b.stroke(c,path,8,6);
      if (stain && (i===0 || (i===1 && d===1))) {
        b.stroke(stain, path.slice(2).map(([x,y,z,r])=>[x+d*.0015,y-.0004,z,r+.00036]),6,6);
      }
      if (claws) b.bead('#dcba87',[-d*.006,-.115,z*1.18],[.006,.013,.006],7);
    }
    };
    if(index&&fingers&&!held){
      b.flex(index,-.06*broad,-.124*broad,()=>curl(0,1));
      b.flex(fingers,-.06*broad,-.128*broad,()=>curl(1));
    }
    else if(fingers&&!held)b.flex(fingers,-.06*broad,-.128*broad,curl);
    else curl();
    const pinch=()=>b.stroke(c,[[d*.003,-.031,-.021,.017],[-d*.022,-.043,-.042,.019],[-d*.039,-.066,-.045,.014],[-d*.036,-.079,-.042,.001]],8,8);
    if(thumb)b.flex(thumb,-.017*broad,-.044*broad,pinch);
    else pinch();
  },[broad,broad,broad]);
}

export interface Sleeve {
  cloth: string;
  glove: string;
  cuff?: string;
  braid?: string;
  broad?: number;
  holds?: Side | 'both';
  grip?: (b: Sculpt, side: Side, skin: string) => void;
  claws?: boolean;
  bare?: boolean;
  stain?: string;
  tapered?: boolean;
  bareHands?: boolean;
}
export function sleeve(b: Sculpt,{side:d,upper,elbow,wrist,thumb,fingers,index}: Arm,opts: Sleeve) {
  const { cloth,glove,cuff,braid,broad=1,holds,claws,bare } = opts;
  const arm = bare ? glove : cloth;
  b.on(upper,()=>{
    b.place([0,0,0],[0,0,0],()=>{
      b.loft(cloth,[
        [-.316,.024,.029,.002,0,.59],[-.307,.056,.059,.002,0,.74],[-.268,.073,.074,.005],
        [-.243,.066,.064,.006,0,.75],[-.229,.079,.076,.007],[-.214,.071,.066,.004,0,.84],
        [-.179,.074,.075,.006],[-.118,.069,.073,.008],[-.059,.078,.081],
        [-.024,.079,.079],[.018,.071,.071,.004,-d*.007],[.048,.059,.065,0,-d*.026],
        [.069,.042,.042,0,-d*.047],[.079,.011,.024,0,-d*.063],
      ],15,(p,a,j)=>{
        if (j>1 && j<7) p[1]+=.0067*sin(2*a+j*.41)+.004*cos(3*a);
        p[3]=(p[3]??1)*(.955+.041*cos(5*a+j*.34));
      });
      if (bare) band(b,braid??cloth,-.264,.076,.077,.036,.004,.004,14);
      else b.stroke(cloth, [[d*.048,.023,0,.001],[d*.075,-.027,0,.004],[d*.068,-.114,0,.003],[d*.072,-.172,0,.002]],8,5);
    },[broad,1,broad]);
  });
  b.on(elbow,()=>{
    b.place([0,0,0],[0,0,0],()=>{
      if (bare && opts.tapered) b.loft(arm,[
        [-.255,.018,.024],[-.235,.031,.035],[-.212,.035,.039],[-.173,.037,.043],
        [-.126,.044,.047,.002],[-.071,.054,.056,.007],[-.025,.056,.058,.012],
        [.004,.058,.055,.007],[.038,.051,.052],[.069,0,0]
      ],17,(p,a,j)=>{p[3]=.96+.035*cos(2*a+j*.281);});
      else b.loft(arm,[
        [-.252,.027,.029,0,0,.6],[-.24,.053,.053],[-.216,.057,.058],
        [-.152,.055,.053,0,0,.79],[-.133,.064,.061,.004],[-.102,.066,.064,.006],
        [-.048,.073,.072,.006],[.008,.071,.068,.008],[.045,.042,.047],[.049,.003,.003],
      ],14,(p,a,j)=>{
        if (j>1 && j<7) p[1]+=.0084*sin(a+j*.25);
        p[3]=(p[3]??1)*(.97+.045*cos(4*a-j*.32));
      });
      if (cuff) {
        band(b,cuff,-.186,.065,.064,.089,0,.009,14);
        if (braid) {
          for (const y of [-.215,-.161]) band(b,braid,y,.067,.066,.009,0,.003,14);
          button(b,d*.041,-.186,-.052,.01,braid);
        } else band(b,shade(cuff,.671),-.205,.066,.065,.007,0,.003,13);
      }
    },[broad,1,broad]);
  });
  const palm = () => opts.grip ? opts.grip(b,d,glove)
    : hand(b,d,glove,holds==='both'||holds===d,broad,claws,thumb,fingers,opts.stain,index);
  b.on(wrist,()=>opts.bareHands ? b.skin(.042,.18,palm) : palm());
}

/** Full-cut knees hide the hinge. The welt is a continuous separate ring,
 * and the toe can roll at the ankle without swinging the trouser cuff. */
export function boots(b: Sculpt, f: Figure, trouser: string, leather: string, broad=1, tall=false, stripe?: string) {
  const skirt = !!f.extras.lap;
  for (const { side:d, thigh,shin,shoe } of f.legs) {
    // A full skirt already follows each knee. Keep the joints and
    // boots, but omit the trouser legs that would poke through a fold.
    if (!skirt) b.on(thigh,()=>{
      b.place([0,0,0],[0,0,0],()=>{
        b.loft(trouser,[
          [-.437,.004,.005,0,0,.64],[-.424,.061,.062],[-.391,.079,.087,-.009],
          [-.35,.081,.085,-.007],[-.312,.077,.082,-.006,0,.86],[-.281,.085,.092],
          [-.186,.088,.104],[-.112,.096,.116],[.006,.101,.122],[.06,.039,.073],
        ],16,(p,a,j)=>{
          if (j>2&&j<7) p[1]+=.008*sin(3*a+j*.337)+.004*cos(a);
          p[3]=(p[3]??1)*(.981+.036*cos(4*a-j*.151));
        });
        b.stroke(stripe??shade(trouser,.561), [[d*.095,-.055,0,.003],[d*.089,-.19,0,.005],[d*.08,-.303,0,.004],[d*.08,-.37,0,.003]],9,6);
      },[broad,1,broad]);
    });
    b.on(shin,()=>{
      const shaft = skirt ? broad*.78 : broad;
      b.place([0,0,0],[0,0,0],()=>{
        const cut = skirt ? -.264 : tall ? -.102 : -.295;
        // A close stocking and a short boot leave enough room to
        // bend the wool around the calf, including the top band.
        if (skirt) b.loft(trouser,[
          [cut-.01,.063,.062],[cut,.067,.066],[-.136,.062,.063],[-.055,.049,.046],[.001,.024,.026],
        ],12);
        else b.loft(trouser,[
          [cut-.038,.05,.044],[cut-.026,.079,.066],[cut,.076,.068],
          [cut+.026,.069,.066,.003,0,.76],[cut+.043,.077,.071,.005],[-.043,.076,.078,.004],[.014,.069,.076],
        ],14,(p,a,j)=>{
          if (j>1&&j<5) p[1]+=.007*cos(a*3-j*.435);
        });
        b.surface(.092,.26,()=>{
          b.loft(leather,[
            [-.418,.044,.052],[-.379,.061,.065],[-.344,.061,.068],[-.319,.065,.068,.006,0,.82],
            [(cut-.311)*.5,.071,.078,.014],[cut,.079,.086,.011],[cut+.017,.068,.074,.011],
          ],14);
          band(b,leather,cut,.086,.089,.043,.005,.009,16);
          band(b,tall?gold:russet,cut-.013,.087,.09,.008,.005,.005,16);
        });
      },[shaft,1,shaft]);
    });
    b.on(shoe,()=>{
      b.place([0,0,0],[0,0,0],()=>{
        b.loft('#251c29',[
          [-.095,0,0,-.055],[-.095,.072,.13,-.055],[-.086,.078,.136,-.055],[-.066,.078,.137,-.055],[-.064,.067,.12,-.056],
        ],18,(p,_a,j)=>{
          if (j<3) p[1]+=.008*Math.exp(-((p[2]+.025)**2/.00076));
        });
        b.surface(.126,.26,()=>{
          b.loft(leather,[
            [-.065,.075,.133,-.055],[-.047,.076,.132,-.055],[-.022,.073,.121,-.047],[.002,.068,.096,-.032],
            [.018,.063,.074,-.014],[.039,.056,.055,0],[.056,.032,.041],
          ],18);
          band(b,saddle,-.065,.079,.137,.011,-.055,.004,18);
          b.stroke(shade(leather,.536),[[-.067,-.042,-.1,.002],[-.042,-.025,-.123,.003],[0,-.019,-.135,.003],[.042,-.025,-.123,.003],[.067,-.042,-.1,.002]],9,5);
          for(let i=0;i<2;i++) b.stroke(tall?saddle:russet,[
            [-.051,-.015+i*.009,-.095+i*.019,.003],[0,.012+i*.01,-.114+i*.019,.006],[.051,-.015+i*.009,-.095+i*.019,.003],
          ],6,6);
        });
        if (tall) button(b,d*.049,.017,-.069,.011);
      },[broad,1,1]);
    });
  }
}

export function scarf(b: Sculpt,c: string,inner: string,width=.19) {
  for (const d of sides) {
    b.place([0,.555+d*.021,-.009],[.097*d,0,.124*d],()=>{
      b.loft(d===1?inner:c,[
        [-.058,width*.76,.118,0,0,.62],[-.051,width*.96,.166,0,0,.81],[-.018,width,.179],
        [.024,width*.98,.167],[.048,width*.81,.145],[.05,.105,.086],
      ],24);
    });
  }
}

export function dial(b:Sculpt,x:number,y:number,z:number,r:number,colour=parchment) {
  b.bead(saddle,[x,y,z],[r*1.16,r*1.16,.018],16);
  b.place([x,y,z-.016],[-PI/2,0,0],()=>b.loft(colour,[[0,r,r],[.008,r,r],[.008,0,0]],24));
  b.metal(()=>b.rim(gold,[x,y,z-.019],r,r,r*.102,28));
  for(let i=0;i<12;i++) {
    const a=i*tau/12;
    b.stroke(ink,[[x+r*.87*sin(a),y+r*.87*cos(a),z-.025,.003],[x+r*(i%3?.736:.576)*sin(a),y+r*(i%3?.736:.576)*cos(a),z-.025,.003]],1,5);
  }
  b.stroke(ink,[[x,y,z-.026,.006],[x-r*.366,y+r*.281,z-.027,.003]],2,6);
  button(b,x,y,z-.029,.009);
}
