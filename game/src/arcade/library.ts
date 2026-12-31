import * as T from 'three';
import { Paint, half, brass, star, sign, pool, curve } from '../inside/art';
import { ease, plate } from '../core/joinery';
import { bookcase, shelfAt } from './bindings';
import { onCurve } from './course';
import { benchZ } from './rest';

const root='#30191a',oak='#6a3923', lacquer='#592722', bevel='#9a5934', iron='#182523', burnish='#8c532e';
const bright='#e3b681', green='#193a35', bronze='#b67c44';

// Cabinet and shelf recesses run uninterrupted behind the rolled edges
// of the bindings. Only one of the nine live bays can lend at a time.
function library(){
  const p=new Paint(), b=p.b;
  b.box(2.498,2.98,.105,root,[0,1.493,-.152]);
  b.box(2.224,2.44,.08,'#1c1517',[0,1.555,-.068]);
  b.box(2.481,.313,.416,oak,[0,.192,.03]);
  for(const x of [-.781,0,.781]) {
    plate(b,.735,.278,.027,.039,root,[x,.221,.241]);
    plate(b,.695,.239,.026,.027,bronze,[x,.221,.247]);
    plate(b,.683,.227,.028,.023,lacquer,[x,.221,.249]);
    plate(b,.625,.169,.026,.024,oak,[x,.221,.255]);
    plate(b,.581,.132,.026,.021,root,[x,.221,.261]);
    plate(b,.56,.115,.026,.019,lacquer,[x,.221,.264]);
    b.cyl(.047,.049,.016,burnish,[x,.221,.284],[half,0,0],12);
    star(b,[x,.221,.293],.036,bright,1);
  }
  for(const [w,y,h,z,tint] of [[2.657,.04,.078,.574,root],[2.594,.083,.024,.527,brass],
      [2.606,.342,.069,.511,lacquer],[2.514,2.83,.161,.481,lacquer],[2.6,2.91,.067,.486,bevel],
      [2.641,2.957,.031,.528,brass],[2.689,3.007,.068,.578,root]] as const){
    ease(b,w,h,z,.016,tint,[0,y,.028]);
  }
  for(let i=0;i<6;i++){
    const y=shelfAt(i-1);
    b.box(2.325,.045,.421,root,[0,y-.023,.006]);
    b.box(2.298,.042,.077,bevel,[0,y-.021,.189]);
    b.box(2.285,.022,.019,lacquer,[0,y-.02,.223]);
    b.box(2.29,.006,.021,bronze,[0,y-.036,.224]);
    if(i===5)break;
    p.l.box(2.215,.005,.029,'#fec685',[0,y-.046,.188],undefined,1.41);
    // Gilt dividers, like the flutes around the last aisle light.
    const h=y-.257;
    b.box(.103,.432,.337,lacquer,[0,h,.032]);
    b.cyl(.023,.033,.334,brass,[0,h,.211],undefined,9);
    for(const d of [-1,1]){
      b.box(.108,.08,.063,oak,[0,h+.18*d,.2]);
      b.box(.116,.011,.085,brass,[0,h+.141*d,.20]);
    }
  }
  for(const s of [1,-1]){
    const x=1.191*s;
    b.box(.162,2.464,.421,oak,[x,1.581,.027]);
    for(const q of [-1,1])b.cyl(.018,.021,2.37,bronze,[x+q*.066,1.55,.244],undefined,8);
    for(let j=-1;j<=1;j++)b.cyl(.014,.012,2.05,j?bevel:burnish,[x+j*.036,1.56,.242],undefined,8);
    for(const y of [.452,2.618]){
      b.box(.215,.172,.478,root,[x,y,.046]);
      b.box(.179,.127,.068,green,[x,y,.272]);
      for(const q of [-1,1])b.box(.207,.016,.494,brass,[x,y+.08*q,.047]);
      star(b,[x,y,.307],.054,bright,1);
    }
    // Two curled brackets hold the box sign above the skirting.
    for(const u of [-1,1]){
      curve(b,[[s*.77,2.805,.26],[s*.965,2.805+.058*u,.256],[s*1.09,2.805,.26],
        [s*.978,2.805-.035*u,.256],[s*.955,2.805,.26]],.007,brass,12);
    }
    b.ball(.031,bright,[s*.945,2.805,.26],1,10);
    b.box(.141,.293,.064,iron,[s*1.224,.19,.217]);
    b.box(.029,.259,.071,brass,[s*1.224,.19,.219]);
  }
  plate(b,1.603,.187,.051,.055,root,[0,2.803,.262]);
  sign(p.group,{text:'LETTERS FROM THE LINE',w:1.534,h:.183,pos:[0,2.802,.29],fg:'#ffda91',bg:'#16302e'});
  p.group.add(bookcase());
  pool(p.group,0,.211,3.11,.685,'#140910',.94,.011);
  return p.finish();
}

let stack:T.Group;
export function installLibrary(parent:T.Group,k:number) {
  const unit=(stack??=library()).clone();
  const at=onCurve(k,-2.635,benchZ);
  unit.rotation.y=half+at.yaw;
  unit.position.set(at.x,0,at.z);
  parent.add(unit);
}
