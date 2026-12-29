import { sides, tau, type Sculpt, type Point } from '../passengers/sculpt';
import type { Local } from './footfall';
import { box, welt, type Detail } from './handcraft';
import { rose, wrappedLoaf } from './marketWares';
import { pot, trolley } from './teaTrolley';

const { PI, sin, cos } = Math;
const walnut = '#794732', brass = '#c78d45', cord = '#ecd199', slate = '#273c40';
const paper = '#ffe0af', kraft = '#c48c56', leaf = '#66884c';

function apple(b: Sculpt, detail: Detail) {
  b.surface(.212,.17,()=>b.loft('#d84026',[
    [-.041,0,0],[-.047,.034,.031],[-.022,.053,.052],[.016,.058,.056],
    [.048,.041,.042],[.054,.019,.018],[.044,0,0],
  ],[5,7,11][detail],(p,a,j) => {
    p[1]+=.003*cos(5*a);
    if(j>3)p[4]='#eb6a35';
  }),.31);
  if (detail) {
    welt(b,walnut,[0,.043,0],[.008,.078,.005],.004);
    b.bead(leaf,[.026,.069,.006],[.023,.008,.013],6,.231);
  }
}

function basket(b: Sculpt, detail: Detail) {
  const n = detail===2 ? 14 : 7;
  const cane = '#c38449', sun = '#e9b666';
  b.loft(cane,[[-.398,0,0],[-.389,.107,.168,0,0,.66],[-.332,.114,.184],[-.207,.129,.203],[-.211,0,0]],n);
  for (const side of sides) {
    b.stroke(walnut,[[0,.006,0,.012],[0,-.008,side*.116,.012],[0,-.112,side*.197,.013],[0,-.214,side*.197,.014]],6,4);
    if(detail) {
      b.bead(leaf,[.021,-.221,side*.096],[.074,.091,.073],6);
      b.bead('#e5ae65',[-.032,-.199,side*.028],[.061,.066,.104],6);
    }
  }
  if (!detail) return;
  for(let i=0;i<(detail===2?6:1);i++) {
    const k=1-i*.16, y=-.389+.184*k;
    const w=.115+.017*k, d=.184+.022*k;
    b.loft(sun,[[y-.009,w,d,0,0,.773],[y+.004,w,d]],n);
  }
  if(detail===2) for(let i=0;i<n;i++){
    const a=tau*i/n;
    welt(b,cane,[.11*sin(a),-.381,-.174*cos(a)],[.133*sin(a),-.203,-.208*cos(a)],.006);
  }
}

function loaf(b: Sculpt, detail: Detail) {
  wrappedLoaf(b,!!detail);
  // The paper opens towards the customer, leaving the golden crust visible.
  for(const inside of [false,true]) b.grid(inside ? '#f0ca90':kraft,detail?10:5,2,(u,v)=>{
    const a = (u-.5)*PI, r=.097+.006*cos(v*4);
    return [v*.546-.273, .013-r*cos(a)*1.11+.006*cos(v*11), r*sin(a), .95-.141*u];
  },false,inside);
}

function flowers(b: Sculpt, detail: Detail) {
  const n = [4,5,8][detail];
  const colours = ['#d94a47','#ffe0a1','#bd3243','#f49864','#de5a72'];
  for(let i=0;i<n;i++){
    const a=i*2.396;
    const r=i ? .101 : .013;
    const x=r*sin(a), z=r*cos(a), y=.379-.011*i;
    const stem:Point=[x,y,z];
    if(detail)welt(b,leaf,[-x*.307,-.184,-z*.307],stem,.005);
    if(detail===2){
      rose(b,colours[i%5],stem,a);
      b.bead(leaf,[x*1.24,y-.076,z*1.18],[.033,.067,.017],5,-.783*sin(a));
    } else b.bead(colours[i%5],stem,[.051,.052,.049],5,.11*i);
  }
  b.loft(paper,[[-.16,.046,.048],[-.046,.043,.047],[.087,.069,.071],[.243,.124,.125]],detail?10:6,(p,a,j)=>{
    if(j===3) p[1]+=.04*sin(3*a);
    p[3]=.92+.121*cos(3*a+j);
  });
  b.loft('#be4740',[[.012,.062,.062],[.046,.068,.068]],detail?10:6);
  if(detail===2) for(const side of sides) {
    b.rim('#da473d',[side*.029,.013,-.062],.031,.017,.006,9,.36*side);
    welt(b,'#da473d',[0,.01,-.064],[.04*side,-.082,-.058],.008);
  }
}

function parcel(b: Sculpt, detail: Detail) {
  box(b,kraft,[0,0,0],[.414,.27,.282]);
  for(const side of sides) {
    box(b,cord,[side*.124,0,0],[.011,.273,.285]);
    if (detail) {
      welt(b,'#96613e',[-.171,.136,side*.009],[.171,.136,side*.009],.0024);
      b.rim(cord,[side*.031,.144,0],.033,.014,.004,7,.2*side);
    }
  }
  box(b,cord,[0,0,0],[.417,.273,.013]);
  box(b,paper,[.041,.019,-.144],[.111,.074,.005]);
  if (detail) {
    for(let i=0;i<3;i++)box(b,'#63503d',[.043,.001+i*.012,-.148],[i===1?.053:.069,.004,.003]);
    box(b,'#a84b39',[.079,.044,-.148],[.024,.014,.005]);
  }
}

function ledger(b: Sculpt, detail: Detail) {
  box(b,'#385455',[0,0,0],[.281,.392,.018]);
  box(b,paper,[0,-.008,.012],[.253,.342,.009]);
  box(b,brass,[0,.153,.024],[.123,.054,.018]);
  if (detail) {
    box(b,slate,[0,.112,.018],[.197,.018,.002]);
    for(let i=0;i<5;i++)box(b,'#988263',[0,.069-.051*i,.018],[.207,.004,.002]);
    welt(b,walnut,[-.099,-.149,.02],[-.099,.09,.02],.002);
    welt(b,walnut,[.069,-.149,.02],[.069,.09,.02],.002);
  }
}

function broom(b: Sculpt, detail: Detail) {
  welt(b,'#cc975c',[0,0,0],[0,1.455,0],.018,detail?7:4);
  b.loft(slate,[[0,.03,.03],[.103,.026,.026]],6);
  if (detail) {
    b.loft(walnut,[[1.242,.022,.022],[1.435,.022,.022],[1.463,0,0]],6);
    b.loft(brass,[[.078,.03,.03],[.105,.03,.03]],6);
  }
}

function newspaper(b: Sculpt, detail: Detail) {
  for(const side of sides) {
    b.place([side*.098,0,.018],[0,-side*.19,0],()=>{
      box(b,'#ecdab5',[0,0,0],[.207,.307,.005]);
      for (const face of sides) {
        box(b,slate,[0,.109,.004*face],[.176,.033,.002]);
        box(b,face===side?'#557273':'#ae7252',[.039*side,.033,.004*face],[.087,.084,.002]);
        if(detail===2) for(let j=0;j<10;j++){
          const w=j<4?.066:j%3?.166:.142;
          box(b,'#7e705c',[j<4?-.053*side:0,.068-.021*j,.004*face],[w,.006,.002]);
        }
      }
    });
  }
}

function mail(b: Sculpt, detail: Detail) {
  box(b,paper,[0,0,0],[.191,.116,.031]);
  box(b,'#ac5238',[0,0,0],[.013,.119,.034]);
  if(detail) {
    box(b,'#457369',[-.072,.035,-.018],[.032,.028,.005]);
    for(const side of sides)welt(b,'#aa7654',[0,0,-.017],[side*.089,.051,-.017],.0024);
  }
}

export function tools(b: Sculpt, actor: Local, detail: Detail) {
  const { task, prop, aux } = actor;
  switch(task) {
    case 'dog':
      if(detail)b.on(actor.arms[1].hand,()=>{
        welt(b,walnut,[0,0,-.039],[0,0,.046],.01);
        b.stroke(walnut,[[0,0,-.039,.008],[0,.061,-.046,.007],[0,.089,.01,.008],
          [0,.057,.068,.007],[0,0,.046,.008]],8,4);
      });
      break;
    case 'brew':
      b.on(actor.root,()=>trolley(b,detail));
      b.on(prop,()=>pot(b,detail));
      b.on(aux,()=>welt(b,'#ad5929',[0,0,0],[0,-.171,0],.005));
      break;
    case 'apples': b.on(prop,()=>apple(b,detail)); break;
    case 'basket': b.on(prop,()=>basket(b,detail)); break;
    case 'bread': b.on(prop,()=>loaf(b,detail)); break;
    case 'roses': b.on(prop,()=>flowers(b,detail)); break;
    case 'parcel': b.on(prop,()=>parcel(b,detail)); break;
    case 'paper': b.on(prop,()=>newspaper(b,detail)); break;
    case 'mail': b.on(prop,()=>mail(b,detail)); break;
    case 'ledger':
      b.on(prop,()=>ledger(b,detail));
      b.on(aux,()=>{
        welt(b,'#e8ab3e',[.011,-.004,.012],[.131,-.044,.16],.006);
        if(detail) welt(b,slate,[0,0,0],[.014,-.006,.017],.003);
      });
      break;
    case 'sweep':
      b.on(prop,()=>broom(b,detail));
      b.on(aux,()=>{
        box(b,walnut,[0,.063,0],[.474,.034,.089]);
        box(b,'#37363a',[0,.024,0],[.462,.047,.078]);
        if (detail===2) for(let i=-9;i<=9;i++) {
          box(b,'#66504a',[i*.023,.022,-.041],[.012,.043,.011]);
        }
      });
      break;
  }
}
