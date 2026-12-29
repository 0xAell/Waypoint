import * as T from 'three';
import { sides, tau, type Point, type Sample, type Sculpt } from '../passengers/sculpt';
import { lerp } from '../core/math';
import { forearm, shin, sole, thigh, umbrellaGrip, upperArm, type Local } from './footfall';
import { box, welt, type Detail } from './handcraft';
import { tools } from './nightTools';

const { cos, sin, PI, abs } = Math;
const shadow = '#272732', leather = '#693b2c', soleInk = '#24232b', brass = '#d4a25e', paper = '#ebdabb';
const rose = new T.Color('#ce5b43');
const shade = new T.Color('#562729');

// Keep the actual faceted front of a loft, in rows from chin to brow (or
// hem to collar). Trim should follow a particular person's curved profile.
type Panel = Sample[][];
function trace(rows: Panel, p: Sample, a: number, j: number) {
  if (cos(a)<-.0001) return;
  const row=rows[j]??=[];
  // The seam of the revolution is at x=0. Its second half still visits
  // vertices left to right. Insert that run before the first half.
  if (a>PI) row.splice(row.findIndex(q=>q[0]>=0),0,p);
  else row.push(p);
}

function depth(rows: Panel, x: number, y: number) {
  const z=(row:Sample[])=>{
    let i=1;
    while(i+1<row.length && row[i][0]<x) i++;
    const a=row[i-1], b=row[i];
    return lerp(a[2],b[2],(x-a[0])/(b[0]-a[0]));
  };
  let j=1;
  while(j+1<rows.length && rows[j][0][1]<y) j++;
  const a=rows[j-1], b=rows[j];
  return lerp(z(a),z(b),(y-a[0][1])/(b[0][1]-a[0][1]));
}

/** A person this far down the block is about 20 to 30 pixels high. Keep
 * the shape and moving joints, a single band for the hat and a cuff that
 * fades to the hand. Most fastenings are smaller than a pixel. */
function silhouette(b: Sculpt, actor: Local) {
  const { look } = actor;
  const { coat, trim, cloth, skin, width, hat } = look;
  const hem = look.long ? -.154 : -.074;
  b.on(actor.body,()=>{
    b.flex(actor.hem,.094,hem,()=>b.loft(coat,[
      [hem,0,0],[hem,.227*width,.181],[.144,.174*width,.152],
      [.434,.213*width,.149],[.523,.177*width,.121],[.553,.071,.079],
    ],6));
    b.loft(look.uniform ? coat : trim,[[.443,.118,.139],[.499,.15,.164],[.57,.107,.119]],6);
    if (look.apron) b.grid(paper,3,1,(u,v)=>[(u-.5)*.271,-.078+.499*v,-.174]);
    if (actor.task==='pack') box(b,'#af6a3f',[0,.277,.211],[.33,.433,.187]);
  });
  b.on(actor.head,()=>{
    const upper = hat==='hood'||hat==='brim'||hat==='peak' ? coat : hat==='knit'||hat==='beret' ? trim :
      hat==='baker' ? paper : look.hair;
    const r = hat==='hood' ? .151 : hat==='brim' ? .168 : .132;
    b.loft(skin,[
      [-.133,.059,.072],[-.031,.108,.125],[.053,.104,.123],
      [.065,r,r*1.12],[.149,.104,.119],[.171,0,0],
    ],6,(p,a,j)=>{
      if(j>=3 || (cos(a)<.277 && hat==='hood')) p[4]=upper;
      else if(cos(a)<.277 || (look.beard && j===0))p[4]=look.hair;
    });
  });
  for (const leg of actor.legs) {
    b.on(leg.thigh,()=>b.loft(cloth,[[-thigh-.033,.071,.076],[.019,.084,.092]],5));
    b.on(leg.shin,()=>b.loft(cloth,[[-shin+.02,.072,.083],[.026,.069,.08]],5));
    b.on(leg.boot,()=>b.loft(leather,[[-sole,.072,.133,-.042],[.043,.059,.077],[.061,0,0]],5));
  }
  for (const arm of actor.arms) {
    b.on(arm.upper,()=>b.loft(coat,[
      [-upperArm-.03,.066,.071],[-.048,.081,.089],[.037,.072,.074],[.065,0,0],
    ],5));
    b.on(arm.lower,()=>b.loft(coat,[[-forearm-.041,.027,.033],[-forearm+.038,.052,.056],[.028,.067,.073]],5,
      (p,_a,j)=>{if(!j)p[4]=skin;}));
  }
}

function boots(b: Sculpt, actor: Local, near: boolean) {
  const { look } = actor;
  const leather = look.uniform ? '#312a2a' : '#55362e';
  const n = near ? 10 : 7;
  const legWidth = .947 * look.width;
  for (const leg of actor.legs) {
    b.on(leg.knee,()=>b.flex(leg.shin,.089,-.087,()=>b.loft(look.cloth,[
      [-shin+.015,.067,.079,0,0,.62],
      [-shin+.061,.073,.084,.005,0,1.14],[-.19,.07,.084,.015],
      [-.085,.066,.071,.004,0,.849],[-.042,.071,.074,-.001],
      [.003,.072,.08,-.003],[.067,.073,.079,.002],[.182,.08,.086,.009,0,.84],
      [thigh-.104,.083*legWidth,.089],[thigh-.027,.071*legWidth,.082],[thigh+.031,.054*legWidth,.068],
    ],n)));
    if (near) b.on(leg.shin, () => {
      b.loft(look.cloth,[[-shin+.034,.076,.088,0,0,.68],[-shin+.048,.076,.087,.001,0,1.13]],n);
      welt(b,look.cloth,[leg.side*.069,-.061,0],[leg.side*.07,-.311,0],.004);
    });
    b.on(leg.boot, () => {
      b.loft(leather, [
        [-sole,0,0,-.039],[-sole,.066,.124,-.045,0,.43],[-.04,.07,.128,-.047],
        [.013,.061,.092,-.012],[.058,.057,.068,.005],
      ], n);
      b.loft(soleInk,[[-sole,.069,.128,-.045],[-sole+.023,.072,.13,-.045]],n);
      if (near) {
        for (let i=0;i<3;i++) welt(b,'#ab7953',[-.032,-.02+i*.012,-.123+i*.01],[.032,-.02+i*.012,-.123+i*.01],.003);
      }
    });
  }
}

/** Cupped to catch an apple, flatter with both thumbs on the paper tray. */
function support(b:Sculpt, side:number, c:string, loaf:boolean) {
  const y=loaf?0:.016;
  b.place([0,y,0],[0,loaf?side*PI/2:0,0],()=>{
    b.bead(c,[0,0,.004],[.044,.026,.047],8);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.019;
      const length=.086+.008*sin(1.61*i);
      b.stroke(c,[[x,0,-.011,.013],[x,.004,-.043,.012],[1.09*x,loaf?.008:.021,-.062,.011],
        [1.197*x,loaf?.011:.043,loaf?-length:-length+.017,.008]],6,5);
    }
    b.stroke(c,[[-side*.021,.001,.018,.019],[-side*.044,.008,.026,.016],
      [-side*.059,.023,.011,.013],[-side*.06,.046,-.017,.009]],7,5);
  });
}

/** Fingers curl around the edge with the thumb on the reader's side. */
function pinch(b:Sculpt, side:number, c:string, thickness:number) {
  b.bead(c,[side*.021,0,.004],[.026,.044,.029],8);
  for(let i=0;i<4;i++) {
    const y=.029-.018*i, reach=.041+.007*sin(i*1.614);
    b.stroke(c,[[side*.026,y,.005,.011],[side*.022,y,-thickness-.016,.012],
      [-side*.009,y-.003,-thickness-.019,.011],[-side*(reach-.009),y-.002,-thickness-.015,.009],
      [-side*reach,y,-thickness-.014,.001]],7,5);
  }
  b.stroke(c,[[side*.017,.001,.018,.017],[side*.003,.016,.027+thickness,.015],
    [-side*.029,.036,.014+thickness,.013],[-side*.038,.037,.014+thickness,.001]],6,5);
}

function writingHand(b:Sculpt, c:string) {
  // The pencil runs diagonally from the index finger to the web of the
  // thumb. Three curled fingers rest below it, just clear of the board.
  b.bead(c,[.021,-.009,.023],[.037,.036,.047],8);
  b.stroke(c,[[.024,.012,.028,.012],[.014,.026,.006,.012],[-.008,.021,-.023,.011],
    [-.024,.009,-.031,.009],[-.025,.003,-.033,.002]],7,5);
  b.stroke(c,[[-.004,-.014,.041,.018],[-.021,.004,.019,.016],[-.018,-.002,-.004,.012],
    [-.019,-.003,-.014,.002]],6,5);
  for(let i=0;i<3;i++) {
    const x=.039-.009*i,y=-.008-.014*i;
    b.stroke(c,[[x,y,.022,.012],[x,y-.004,-.017,.012],[x-.021,y-.009,-.046,.011],
      [x-.051,y-.003,-.039,.009],[x-.055,y,-.033,.001]],7,5);
  }
}

function palm(b: Sculpt, actor: Local, side: number, c: string, near: boolean) {
  const { task } = actor;
  const cup = task==='tea' && side===1;
  const vertical = task==='sweep' || task==='rain' && side===1 || cup || task==='brew';
  const carrying = side===-1 && (task==='case'||task==='porter'||task==='basket'||task==='bag') || task==='dog' && side===1;
  if(!near) {
    b.loft(c,[[-.061,.023,.029,0,.033*Number(cup)],[0,.036,.047,0,.043*Number(cup)],[.061,.032,.031]],5);
  } else if (task==='bread'||task==='apples' && side>0) {
    support(b,side,c,task==='bread');
  } else if (task==='paper'||task==='mail' && side>0||task==='ledger' && side<0) {
    pinch(b,side,c,task==='mail'?.015:task==='ledger'?.009:.003);
  } else if (task==='ledger') {
    writingHand(b,c);
  } else if (vertical) {
    const r = cup ? .041 : task==='brew' ? (side<0?.011:.014) : .017;
    b.bead(c,[side*(r+.006),0,.008],[.022,.049,.036],7);
    for(let i=0;i<4;i++) {
      const h=.029-.019*i, reach=r*(.633+.084*sin(1.493*i));
      b.stroke(c,[
        [side*(r+.02),h,.017,.011],[side*(r+.009),h,-r*.73,.011],
        [side*.012,h-.004,-r-.009,.01],[-side*reach,h-.002,-r*.913,.008],
        [-side*(reach+.007),h,-r*.782,.001],
      ],7,5);
    }
    b.stroke(c,[[side*(r+.011),.013,.024,.015],[side*.011,.023,r+.013,.014],
      [-side*.017,.036,r+.004,.009],[-side*.024,.037,r+.001,.001]],6,5);
  } else if(carrying) {
    b.bead(c,[side*.014,.021,0],[.026,.036,.044],7);
    for(let i=0;i<4;i++) {
      const z=.029-.019*i;
      b.stroke(c,[
        [side*.023,.026,z,.013],[side*.026,-.012,z,.011],[0,-.028,z,.011],[-side*.021,-.013,z,.009],
      ],5,4);
    }
    b.bead(c,[-side*.021,.014,-.013],[.017,.025,.032],6);
  } else {
    b.bead(c,[0,.018,0],[.032,.045,.043],7);
    b.bead(c,[-side*.031,.008,-.029],[.015,.032,.018],6,side*.373);
    const reach = task==='talk' || task==='porter' ? .061 : .048;
    for(let i=0;i<4;i++) {
      const z = -.027+i*.018;
      const r = reach+.007*sin(i*1.42);
      b.stroke(c,[[.009*side,.008,z,.014],[.002*side,-.029,z,.013],[-side*.015,-r,z,.009],
        [-side*.018,-r-.006,z,.002]],5,4);
    }
  }
}

function sleeves(b: Sculpt, actor: Local, near: boolean) {
  const { look, task } = actor;
  const w = .073 * look.width;
  const n = near ? 10 : 7;
  for (const arm of actor.arms) {
    const { side } = arm;
    const c = look.uniform || task==='sweep' ? '#8e5538' : look.skin;
    const cuff = -forearm+.066;
    b.on(arm.elbow,()=>b.flex(arm.lower,.077,-.077,()=>b.loft(look.coat,[
      [cuff,0,0,0,0,.49],[cuff,w*.763,w*.784,0,0,.74],[cuff+.014,w*.79,w*.81],
      [-.133,w*.831,w*.9],[-.079,w*.904,w*.953,0,0,.894],
      [-.036,w*.963,w*.998],[0,w,w*1.033],[.036,w*.98,w*1.015,0,0,.949],
      [.079,w*.947,w*.981],[upperArm-.075,w*1.049,w*1.094],[upperArm-.007,w*1.076,w*1.083],
      [upperArm+.039,w*.921,w*.928],[upperArm+.064,w*.541,w*.572],[upperArm+.072,0,0],
    ],n)));
    b.on(arm.upper, () => {
      if (look.uniform) b.loft(look.trim,[[-.19,w*1.016,w*1.077],[-.158,w*1.046,w*1.117]],n);
      if (near && !look.uniform) welt(b,look.coat,[side*w*1.065,-.043,0],[side*w*.952,-.214,0],.003);
    });
    b.on(arm.lower, () => {
      b.loft(c,[[-forearm-.011,.024,.024],[-forearm+.021,.036,.036],[cuff+.006,.037,.036]],6);
      const band = look.uniform ? look.trim : look.coat;
      b.loft(band,[[cuff-.009,w*.79,w*.84,0,0,.71],[cuff+.027,w*.81,w*.87]],n);
      if (near) b.bead(brass,[side*w*.825,cuff+.008,0],.007,5);
    });
    b.on(arm.hand,()=>palm(b,actor,side,c,near));
  }
}

function face(b: Sculpt, actor: Local, near: boolean) {
  const { look: { skin, hair, beard, glasses }, seed } = actor;
  const broad = .983+.064*cos(seed*.44);
  const jaw = beard ? 1.044 : .94+.092*sin(seed);
  const flush = new T.Color(skin).lerp(rose,.274);
  const lips = new T.Color(skin).lerp(shade,.69);
  const cheek:Panel=[];
  const n = near ? 24 : 10;
  b.loft(skin,[
    [-.121,.01,.02,-.058,0,.69],[-.108,.059*jaw,.083,-.017],[-.07,.086*jaw,.106,-.002],
    [-.026,.098,.115],[.012,.097,.114],[.066,.103,.113,.007],
    [.117,.071,.08,.012],[.143,.009,.021,.016],
  ], n, (p,a,j) => {
    p[0] *= broad;
    if (j===3 && cos(a)>.32) p[4]=flush;
    if ((j===3 || j===4) && cos(a)>.25) p[2]-=.004*sin(a)**2;
    if (j===4 && cos(a)>.52) p[3]=.81;
    if (near && j>=1 && j<=5) trace(cheek,p,a,j-1);
  });
  if (!near) {
    b.loft(flush.getStyle(),[[-.034,.018,.012,-.107],[-.024,.017,.021,-.111],[.021,.006,.011,-.108]],5);
    for (const d of sides) welt(b,hair,[d*.022,.012,-.11],[d*.05,.015,-.101],.006);
  } else {
    b.loft(skin,[
      [-.042,.01,.008,-.108,0,.55],[-.033,.02,.019,-.113],[-.024,.018,.024,-.114],
      [.01,.011,.012,-.108],[.037,.01,.009,-.103],
    ],8,(p,_a,j)=>{if(j===1||j===2)p[4]=flush;});
    const smile = .004+.0022*sin(seed)+.002*Number(actor.task==='talk'||actor.task==='tea'||actor.task==='porter');
    b.on(actor.lips,()=>{
      b.grid('#50201e',8,2,(u,v)=>{
        const k=2*u-1;
        const x=.026*k,y=smile*k*k+(1-k*k)*(v-.5)*.005;
        return [x,y,.107+depth(cheek,x,-.065+y)];
      });
      const end=.107+depth(cheek,.027,smile-.065);
      b.stroke(lips.getStyle(),[[-.027,smile,end,.0009],[0,-.003,-.001,.0027],[.027,smile+.001,end,.0009]],6,5);
    });
    for (const d of sides) {
      b.bead(skin,[d*.1*broad,-.015,.006],[.019,.032,.021],7,-d*.09);
      b.bead(flush.getStyle(),[d*.114*broad,-.013,.004],[.007,.021,.014],6);
      const x = .038*d*broad;
      const front=(x:number,y=0)=>depth(cheek,x,.01+y);
      b.on(actor.eyes,()=>{
        // A shallow almond over the socket with the lash rooted at both ends.
        b.grid('#e2cbb4',7,3,(u,v)=>{
          const k=2*u-1, f=(1-k*k)**.758, px=x+.019*k;
          const y=.016*(v-.492)*f+.002*d*k;
          return [px,y,front(px,y)-.0013-.0017*f,.827+.14*(1-v)];
        });
        b.on(actor.pupils,()=>b.place([x,0,front(x)-.0038],[0,-d*.389,0],()=>{
          b.bead('#37292a',[0,0,0],[.0077,.0069,.0019],7);
          // Leave headroom for the brightest vertex of the catchlight.
          // That keeps every coat in this skin eligible for 16-bit colour.
          b.bead('#fbe3bc',[-.002,.002,-.002],.00147,5);
        }));
        b.stroke('#39242a',[
          [x-.019*d,-.001,front(x-.019*d,-.001)-.001,.0007],
          [x,.008,front(x,.008)-.0034,.002],[x+.019*d,.003,front(x+.019*d,.003)-.001,.001],
        ],5,4);
      });
      const lift=.038+.002*cos(seed);
      b.stroke(hair,[[.018*d,.034,depth(cheek,.018,.034),.002],[.041*d,lift,depth(cheek,.041,lift)-.001,.0046],
        [.065*d,.032,depth(cheek,.065,.032),.0007]],5,4);
      if (glasses) {
        b.rim('#583c2b',[x,.008,-.12],.031,.025,.0026,14);
        b.stroke('#efd28e',[[x-.029,.019,-.121,.001],[x-.016,.03,-.122,.0018],[x,.033,-.122,.0005]],4,4);
        welt(b,'#493121',[d*.067,.015,-.12],[d*.104,.006,-.011],.0027);
      }
    }
    if (glasses) welt(b,'#493121',[-.01,.012,-.119],[.01,.012,-.119],.003);
  }
  if (beard) {
    // Roll the edges into the cheek. Shape the curl and comb marks in
    // the same surface so the chin holds together against a bright sky.
    b.loft(hair,[[-.132,0,0,-.048],[-.129,.034,.052,-.039],[-.113,.074,.086,-.018],
      [-.092,.086,.106,-.007],[-.067,.093,.112],[-.038,.096,.111],[-.034,.091,.104]],
      near?36:n,(p,a,j)=>{
        const fringe=sin(11*a-.36*j+seed)+.49*cos(7*a+.27*j);
        const curl=near && j>0 ? fringe : 0;
        p[0]*=broad*(1.081+.013*curl);
        p[2]*=1.038+.011*curl;
        p[3]=.897+.067*curl+.074*cos(a);
        if (j>=5) p[1]+=.058*sin(a)**8-.041*maxFront(a);
        if (j===4) p[1]-=.024*maxFront(a);
        if (j===3) p[1]-=.01*maxFront(a);
      });
    if (near) for (const d of sides) {
      b.stroke(hair,[[0,-.051,-.114,.004],[.019*d,-.054,-.115,.008],[.035*d,-.064,-.108,.006],
        [.052*d,-.079,-.093,.001]],8,6);
    }
  }
}

const maxFront = (a:number) => Math.max(0,cos(a))**8;

function hairdo(b: Sculpt, actor: Local, near: boolean) {
  const { look: { hat, hair, coat, trim, uniform }, seed } = actor;
  const n = near ? 20 : 10;
  const loose = hat === 'curl';
  const bonnet = hat === 'knit' || hat === 'baker';
  const braid = hat === 'bun';
  const covered = !loose && !braid && hat!=='hood';
  const sheen = new T.Color(hair).lerp(new T.Color('#e9bc95'),.062).getStyle();
  const layers=near ? 6 : 4;
  b.grid(hair,n,layers+1,(u,_v,_i,j)=>{
    const a = tau*u;
    const fringe = ((1+cos(a))*.5)**3;
    const cut = loose ? -1.075 + 1.68*fringe : -.827 + 1.38*fringe+.342*sin(a)**2+.179*sin(a)**8;
    const v=j?(j-1)/layers:0;
    const angle=lerp(covered?Math.min(.453,cut):cut,covered?.526:PI*.5,v);
    const r = (loose ? .133 : .119) * cos(angle) * (j?1:.734);
    return [r*sin(a), (j?.016:.028)+.154*sin(angle), .012-1.117*r*cos(a),
      j?.773+.25*v+.071*sin(9*a+v*3):.562];
  },true);
  if (braid) {
    b.bead(hair,[.008,.105,.113],[.071,.075,.068],n);
    if (near) b.rim(trim,[.011,.099,.118],.072,.064,.005,12,.083);
  }
  if (loose || braid || hat==='beret') {
    if (near) {
      const k=cos(seed)<0?-1:1;
      const brow = hat==='beret'?.048:.077;
      b.stroke(hair,[[k*.083,brow,-.063,.014],[k*.044,brow+.006,-.089,.025],[-k*.024,brow+.007,-.092,.023],[-k*.094,.037,-.065,.009]],10,6);
      if(!covered)b.stroke(sheen,[[k*.078,.092,-.076,.001],[k*.044,.086,-.112,.004],[-k*.024,.09,-.112,.004],[-k*.093,.043,-.074,.001]],8,4);
      for (const d of sides) {
        b.stroke(hair,[
          [d*.067,.079,-.05,.008],[d*.098,.052,-.05,.017],[d*.103,.013,-.04,.013],[d*.102,-.016,-.034,.001],
        ],7,5);
        if(!covered)b.stroke(sheen,[
          [d*.093,.105,-.016,.001],[d*.115,.061,-.023,.006],[d*.114,.012,-.038,.001],
        ],6,4);
      }
    }
    if (loose) {
      for (const d of sides) {
        b.loft(hair,[[-.157,.022,.048,.043],[-.123,.043,.067,.039],[-.029,.048,.079,.034],[.077,.052,.05,.044]], n, (p,a,j)=>{
          p[0]+=d*(.077+.018*sin(j))+.007*sin(a*3);
        });
        if(near)for(let i=0;i<2;i++){
          const z=.029*i;
          b.stroke(i?hair:sheen,[[d*.091,.068,-.062+z,.001],[d*.122,.017,-.049+z,.013],
            [d*.121,-.051,-.019+z,.018],[d*.134,-.091,-.012+z,.014],[d*.099,-.147,-.004+z,.001]],10,5);
        }
      }
    }
  }
  if (bonnet) {
    const c=hat==='baker'?paper:trim;
    b.loft(c,[[.049,.115,.134],[.09,.12,.134],[.15,.112,.112,.018],[.188,.056,.063,.037],[.194,0,0,.041]],n,
      (p,a,j)=>{
        const fold=(hat==='baker'?.016:.004)*sin(a*7+j*.397)*(j>1?1:.15);
        p[0]+=fold*sin(a);
        p[2]-=fold*cos(a);
      });
    b.loft(c,[[.039,.115,.125],[.044,.125,.138,0,0,.69],[.091,.125,.14],[.096,.117,.133]], n);
    if (near) {
      const stripe=hat==='baker' ? coat : c;
      b.loft(stripe,[[.051,.127,.142,0,0,.66],[.061,.127,.142,0,0,1.12]],n);
      if (hat!=='baker') for(let i=0;i<19;i++){
        const a=i*tau/19;
        welt(b,c,[.123*sin(a),.065,-.138*cos(a)],[.122*sin(a),.091,-.137*cos(a)],.0027,3);
      }
    }
  } else if (hat==='peak' || hat==='beret' || hat==='brim') {
    const felt = hat==='beret'?trim:coat;
    const cap = hat==='peak';
    b.loft(felt,[
      [.039,.118,.135],[.082,.126,.142],[.115,.138,.143,cap?-.012:.005,hat==='beret'?-.034:0],
      [.152,.101,.101,.005,-.016],[.164,0,0],
    ],n);
    if (hat==='brim') b.loft(felt,[[.058,0,0],[.057,.174,.193],[.071,.172,.19],[.079,0,0]],n);
    if (cap) b.loft(shadow,[[.033,0,0,-.092],[.04,.103,.101,-.095],[.056,.119,.096,-.089],[.07,0,0,-.058]],n);
    b.loft(uniform?shadow:leather,[[.046,.124,.14],[.079,.128,.144]],n);
    if (uniform && near) {
      b.loft(brass,[[.057,.128,.144],[.064,.129,.146]],n);
      b.bead(brass,[0,.103,-.155],[.018,.019,.003],7);
    }
  } else if (hat==='hood') {
    const hood=(u:number,v:number,inside:number):Point=>{
      const a=tau*u, opening = Math.min(1,Math.max(0,(cos(a)+.014)*1.31));
      const c=-1.09+1.36*opening, h=c+v*(PI*.5-c);
      const r=(.147-.009*inside)*cos(h);
      return [r*sin(a),.006+(.195-.006*inside)*sin(h),.01-r*cos(a)*1.25];
    };
    for (const inside of [false,true]) b.grid(inside ? shadow : coat,n,6,
      (u,v)=>[...hood(u,v,Number(inside)),.84+v*.22],true,inside);
    b.grid(trim,n,1,(u,v)=>hood(u,0,1-v),true);
    if(near) {
      b.stroke(coat,Array.from({length:n+1},(_,i)=>[...hood(i/n,0,0),.008]),n*2,5);
      for(const d of sides) welt(b,coat,[.089*d,.11,-.097],[.149*d,.047,.038],.004);
    }
  }
}

function tailor(b: Sculpt, actor: Local, near: boolean) {
  const { look, task } = actor;
  const { width, coat, trim } = look;
  const n = near ? 16 : 10;
  const hem = look.long ? -.154 : -.074;
  const broad = .185*width+.015;
  const front:Panel=[];
  // Ease the lower panels over the advancing thigh. Rounded corners keep
  // enough cloth at each side without ballooning the front of the coat.
  b.flex(actor.hem,.094,hem,()=>b.loft(coat,[
    [hem,0,0,0,0,.42],[hem,broad+.019,.174,0,0,.74],
    [.012,broad,.149],[.195,.164*width,.137,0,0,.91],
    [.396,.187*width,.147,-.005],[.467,.213*width,.132],[.51,.207*width,.117],
    [.535,.145*width,.099],[.556,.081,.078,-.011],
  ],n,(p,a,j)=>{
    const fold = .004*sin(a*6+j*.39);
    if(j===1 || j===2) {
      const w = j===1 ? .69 : .771;
      p[0] = (broad + (j===1?.019:0))*Math.sign(sin(a))*abs(sin(a))**w;
      p[2] = -(j===1?.174:.149)*Math.sign(cos(a))*abs(cos(a))**w;
    }
    p[0]+=fold*sin(a);
    p[2]-=fold*cos(a);
    if(j===1) p[1]+=.006*sin(3*a);
    if(j>0 && j<8) trace(front,p,a,j-1);
  }));
  b.loft(look.skin,[[.499,.065,.072,-.011],[.619,.064,.071,-.021]],n);
  const work = task==='sweep' || task==='ledger' || task==='parcel';
  if (work) {
    b.surface(.127,.179,()=>{
      for(const y of [.156,.343]) b.loft('#edcc7a',[[y,.187*width,.154,0,0,.79],[y+.04,.191*width,.157]],n);
    },.289);
  }
  if (look.apron) {
    b.grid(paper,6,2,(u,v)=>{
      const a=(u-.5)*(1.97-v*.83);
      return [.205*width*sin(a),-.081+v*.512,-.177*cos(a),.79+.25*v];
    });
    for(const d of sides) welt(b,paper,[d*.091,.42,-.148],[d*.124,.547,-.078],.013);
  }
  if (!look.apron) {
    const placket=[hem,.012,.195,.396,.467,.486];
    b.flex(actor.hem,.094,hem,()=>b.grid(look.uniform ? shadow : coat,2,placket.length-1,(u,_v,i,j)=>{
      const x=-.004+.014*u, y=placket[j];
      return [x,y,depth(front,x,y)-(i===1?.005:.0013),.643+.51*u];
    }));
    if(near){
      for (let i=0;i<4;i++){
        const y=.051+i*.114;
        b.bead(look.uniform ? brass:'#b0804c',[-.022,y,depth(front,-.022,y)-.002],[.01,.01,.006],5);
      }
      for(const d of sides) {
        b.flex(actor.hem,.094,hem,()=>b.grid(coat,5,2,(u,v,_i,j)=>{
          const x=d*(.073+.063*u+.009*v), y=.047+.083*u-.011*v;
          return [x,y,depth(front,x,y)-(j===1?.006:.002),1.167-.63*v];
        },false,d>0));
        if(look.uniform){
          box(b,trim,[d*.169,.53,.001],[.084,.018,.081]);
          b.bead(brass,[d*.136,.543,0],.009,6);
        }
      }
    }
  }
  if (look.uniform) {
    b.loft(coat,[[.494,.115,.117],[.565,.09,.093],[.566,.072,.082],[.524,.059,.068]],n);
    b.loft(trim,[[.545,.101,.104,0,0,.67],[.553,.098,.101]],n);
    b.grid(brass,4,2,(u,v)=>{
      const x=.061+.075*u,y=.381+.029*v;
      return [x,y,depth(front,x,y)-.002,.81+.27*v];
    });
    if(near)for(const x of [.069,.128]) b.bead(shadow,[x,.395,depth(front,x,.395)-.005],.0024,5);
    const lapel=[[.004,.013,.409],[.015,.071,.439],[.038,.121,.482],[.05,.102,.501],[.078,.112,.527]];
    const edging=[0,.137,.837,.859,1];
    for(const d of sides)b.grid(coat,edging.length-1,lapel.length-1,(_u,_v,i,j)=>{
      const [inside,outside,y]=lapel[j], x=d*lerp(inside,outside,edging[i]);
      return [x,y,depth(front,x,y)-(i===1?.012:.006),i===0?.638:i===3?.739:1.083,i>=3?trim:coat];
    },false,d<0);
  } else {
    const drape=(p:Sample,a:number)=>{p[1]+=.015*sin(a+.16)+.019*sin(a)**2;};
    b.loft(trim,[[.437,.096,.147,-.012,0,.666],[.483,.147,.162,-.009],[.541,.141,.143],
      [.572,.115,.119],[.565,.074,.083],[.542,.057,.061,-.019,0,.632]],n,drape);
    const scarf = (u:number,v:number,back=0): Point=>{
      const x=.039+.089*(u-.5)+.026*sin(3*v);
      const tuck=v===0?.061:0;
      return [x,.529-v*.316-.015*u,-.179+tuck+.012*v+.008*cos(u*4)+back*.007];
    };
    b.grid(trim,4,5,(u,v)=>[...scarf(u,v),.88+u*.21],false,true);
    b.grid(trim,4,5,(u,v)=>scarf(u,v,near?1:0));
    if (near) {
      for(const side of [0,1])b.grid(trim,1,5,(u,v)=>[...scarf(side,v,u),1.022-.415*u],false,side===1);
      b.grid(trim,4,1,(u,v)=>[...scarf(u,1,v),.723],false,true);
      for(const edge of [.847,.914]) b.grid(paper,4,1,(u,v)=>{
        const p=scarf(u,edge+v*.016);
        p[2]-=.001;
        return p;
      },false,true);
      b.loft(trim,[[.509,.147,.157,-.006,0,.69],[.523,.146,.154,-.004]],n,drape);
    }
  }
  if (task==='mail' || task==='paper') {
    const x = -.192*width;
    box(b,leather,[x,.036,.098],[.148,.263,.302]);
    // The shoulder strap runs over the lapel or scarf, then wraps around
    // the back and terminates at the second end of the satchel.
    const bulk=look.uniform?0:.033;
    b.stroke(leather,[[x,.129,.041,.026],[-.184,.168,-.061,.024],[-.119,.238,-.119,.024],
      [-.027,.334,-.165,.024],[.047,.407,-.172-bulk*.5,.024],[.112,.471,-.139-bulk,.024],
      [.157,.532,-.083,.024],[.163,.55,-.013,.024],[.161,.534,.064,.024],
      [.112,.481,.119,.024],[.027,.382,.158,.024],[-.124,.218,.124,.024],[x,.123,.155,.023]],
      near?24:12,near?7:4,.456);
    box(b,'#975332',[x-.061,.088,.093],[.042,.15,.32]);
    box(b,brass,[x-.085,.039,.088],[.017,.043,.058]);
    for(let i=-1;i<=1;i++)box(b,paper,[x+i*.022,.127,.121],[.017,.153,.185]);
  }
  if (task==='pack') {
    const canvas = '#af6a3f';
    b.box(canvas,[0,.277,.211],[.331,.433,.187],.046);
    b.box('#8b452e',[0,.206,.302],[.268,.179,.084],.027);
    b.box(leather,[0,.397,.308],[.314,.106,.042],.019);
    for(const d of sides) {
      b.stroke(leather,[
        [.135*d,.131,.198,.024],[.185*d,.174,-.021,.024],[.128*d,.328,-.115,.024],
        [.134*d,.495,-.109,.026],[.139*d,.537,.005,.027],[.112*d,.474,.16,.026],
      ],12,5,.734);
      box(b,leather,[.095*d,.312,.332],[.032,.14,.016]);
      box(b,brass,[.095*d,.326,.34],[.044,.041,.012]);
    }
    if(near)b.rim(leather,[0,.491,.211],.051,.03,.012,10);
  }
}

function umbrella(b: Sculpt, actor: Local, detail: Detail) {
  const { trim, coat } = actor.look;
  const style = Math.floor(actor.seed*3)%4;
  const gores = style===2 ? 10 : 8, facets = detail === 2 ? 4 : detail ? 2 : 1;
  const rows = detail === 2 ? 5 : detail ? 3 : 2;
  const radius=(style===3?.536:.564)/Math.max(1,actor.look.scale);
  // Raising the spreader on a lower grip keeps the ribs clear of the cap.
  const hub=.892-umbrellaGrip(actor.look.scale);
  b.on(actor.prop, () => {
    const point = (a:number, h:number, curve:number):Point => {
      const r = radius*(1-h*h) * (1-.054*curve);
      const y = .585 + .253*h - (style===2?.031:.012)*curve*(1-h);
      return [r*sin(a),y,-r*cos(a)];
    };
    for (const underside of [false,true]) {
      const panels = style===1 && !underside && detail ? gores : 1;
      for(let j=0;j<panels;j++) {
        b.grid(panels===1 || j%2 ? trim : coat,gores*facets/panels,rows,(u,v,i)=>{
          const fold=sin(PI*(i%facets)/facets);
          const p=point(tau*(u+j)/panels,v,fold);
          p[1]-=underside?.003:0;
          return [...p,((underside?.56:.863) + .139*fold)*(.819+.245*v)];
        },panels===1,underside);
      }
    }
    welt(b,'#8d7962',[0,-.055,0],[0,.904,0],.009);
    if (detail) {
      b.grid(style===3?coat:'#ecd9ab',gores*facets,1,(u,v,i)=>{
        const p = point(tau*u,.058*v,sin(PI*(i%facets)/facets));
        return [p[0]*1.007,p[1]+.002,p[2]*1.007];
      },true);
      b.stroke(leather,[[0,.082,0,.017],[0,-.101,0,.016],[.029,-.139,0,.016],[.072,-.136,0,.016],[.088,-.087,0,.015]],8,5);
      b.loft(brass,[[.864,.015,.015],[.885,.018,.018],[.904,0,0]],6);
    }
    if (detail===2) for (let i=0;i<gores;i++) {
      const a = tau * i / gores;
      const rib = (v:number):Point => {
        const p=point(a,v,0);p[1]-=.013;
        return p;
      };
      b.stroke('#74533c',[[...rib(0),.004],[...rib(.4),.004],[...rib(.8),.004],[0,.823,0,.006]],7,3);
      welt(b,'#8b6d53',[0,hub,0],rib(.6),.005,3);
      b.bead(brass,point(a,0,0),.009,4);
    }
  });
  b.on(actor.aux, () => {
    welt(b,leather,[0,.087,0],[0,-.648,0],.014);
    b.loft(trim,[[-.592,.027,.027],[-.391,.04,.039],[-.183,.06,.053],[-.155,.017,.018]],8);
    if(detail) b.loft(leather,[[-.438,.042,.042],[-.408,.042,.042]],8);
  });
}

function casework(b: Sculpt, detail: Detail, carrier: boolean) {
  const w=carrier?.229:.181, len=carrier?.502:.384;
  const colour = carrier ? '#8e412d' : '#53635f';
  box(b,colour,[0,-.247,0],[w,.332,len]);
  for(const d of sides) {
    welt(b,leather,[0,0,.092*d],[0,-.098,.092*d],.016);
    if(detail) {
      box(b,leather,[0,-.247,d*len*.31],[w+.006,.337,.034]);
      box(b,brass,[-w*.5-.007,-.168,d*len*.31],[.012,.045,.047]);
      box(b,leather,[0,-.25,d*len*.489],[w+.005,.341,.025]);
    }
  }
  welt(b,leather,[0,0,-.1],[0,0,.1],.019);
  if (detail===2) {
    box(b,paper,[-w*.52,-.19,.047],[.019,.097,.072]);
    box(b,'#386868',[-w*.54-.009,-.198,.047],[.007,.016,.068]);
    for (const d of sides) for(const j of sides) b.bead(brass,[-w*.499,-.247+.142*j,d*(len*.5-.016)],[.014,.026,.026],6);
  }
}

function teacup(b:Sculpt, detail:Detail) {
  const n = detail===2 ? 10 : 6;
  b.loft(paper,[[-.068,0,0],[-.067,.034,.034],[.069,.049,.049],[.073,.043,.043],[.072,0,0]],n);
  if (detail) {
    b.loft('#a45c3b',[[-.034,.041,.041],[.036,.048,.048]],n);
    b.loft('#653727',[[.066,.049,.049],[.081,.051,.051],[.084,0,0]],n);
  }
}

/** Wardrobe in three levels. Silhouettes and anchors are shared across
 * levels, then lettering-sized fastenings and creases fall away first. */
export function dress(b: Sculpt, actor: Local, detail: Detail) {
  const { task, look } = actor;
  const bounce = look.apron || task==='porter' ? .249 : task==='ledger' ? .211 : .134;
  b.surface(.018,.53,()=>{
    if(!detail) silhouette(b,actor);
    else {
      boots(b,actor,detail===2);
      b.on(actor.body,()=>tailor(b,actor,detail===2));
      sleeves(b,actor,detail===2);
      b.on(actor.head,()=>{
        b.surface(.047,.163,()=>face(b,actor,detail===2),bounce+.093);
        hairdo(b,actor,detail===2);
      });
    }
    if (task==='rain') b.surface(.126,.223,()=>umbrella(b,actor,detail),.103);
    if (task==='case' || task==='porter' || task==='bag') b.on(actor.prop,()=>casework(b,detail,task!=='bag'));
    if (task==='tea') b.on(actor.prop,()=>teacup(b,detail));
    tools(b,actor,detail);
    actor.dog?.dress(b,detail);
  },bounce);
}
