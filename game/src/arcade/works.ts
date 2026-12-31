import { smooth } from '../core/math';
import { moulding } from '../core/sweep';
import { Paint, beam, half } from '../inside/art';
import { bendStart, harbourEnd } from '../inside/layout';

const plum='#4a2323', red='#7d3529', ink='#1c1620', green='#143537', patina='#286059';
const brass='#ce914e', gilt='#f3c380', copper='#9a5639', iron='#17272b';
const start=harbourEnd+.012, end=bendStart-.026;
const outer=(side:number,z:number)=>side>0?
  2.682+1.647*smooth(9.98,14.735,z):-2.682+2.571*smooth(9.33,14.61,z);

// Seen only obliquely from outside. The glazed compartments follow the
// actual bend, running clear of both the still room and the deep selector
// recess. A blind behind each light backs the panelling seen from within.
export function carriageWorks(p:Paint) {
  const b=p.b, l=p.l;
  for(const s of [-1,1]){
    const x=(z:number)=>outer(s,z);
    const band=(y:number,h:number,d:number,w:number,tint:string)=>
      moulding(b,start,end,23,z=>[x(z)+s*d,y,w,h],tint);
    band(1.367,2.815,0,.078,plum);
    for(const [y,h,d,w,c] of [
      [-.187,.224,-.093,.268,ink],[-.225,.082,-.034,.188,green],[-.084,.013,.025,.081,brass],
      [.016,.122,.015,.122,green],[.044,.017,.057,.064,copper],[.131,.056,.019,.062,copper],
      [.47,.512,.038,.025,red],[.693,.039,.039,.058,brass],[.768,.101,.021,.156,ink],
      [.826,.031,.061,.152,gilt],[.889,.081,.041,.131,green],[.933,.027,.04,.087,copper],
      [2.236,.044,.029,.09,brass],[2.297,.097,.047,.129,green],[2.396,.061,.064,.125,ink],
      [2.44,.013,.053,.132,gilt],[2.537,.172,.026,.103,patina],
      [2.637,.046,.052,.158,gilt],[2.711,.139,.053,.234,green],[2.798,.048,.098,.212,brass],
      [2.855,.058,.057,.302,ink],[2.931,.126,.015,.238,iron],
    ] as const)band(y,h,d,w,c);
    for(let j=0;j<6;j++){
      const step=(end-start)/6,a=start+step*j+.106,finish=start+(j+1)*step-.106;
      const mid=(a+finish)*.5;
      const tint=j===4?'#684235':j===2?'#aa7747':j%2?'#ffca77':'#ffc291';
      for(const [y,h,d,c] of [[1.405,.868,.052,tint],[2.027,.307,.052,j%3?'#ffce7f':'#ffecae']] as const)
        moulding(l,a,finish,5,z=>[x(z)+s*d,y,.013,h],c);
      for(const [y,h,d,w,c] of [[1.011,.158,.067,.04,green],[1.09,.021,.09,.029,copper],
        [1.865,.071,.06,.058,plum],[2.188,.052,.063,.032,ink],[2.082,.019,.067,.022,copper]] as const)
        moulding(b,a,finish,5,z=>[x(z)+s*d,y,w,h],c);
      const close=1.19+(j*7%5)*.123;
      moulding(b,a,finish,5,z=>[x(z)+s*.069,(close+1.094)/2,.014,close-1.09],'#8a492e');
      for(const [m,w] of [[a,.043],[finish,.043],[mid,.024],[(mid+a)/2,.011],[(mid+finish)/2,.011]]){
        b.box(.073,1.245,w,plum,[x(m)+s*.069,1.561,m]);
        b.box(.018,1.24,w*.31,brass,[x(m)+s*.109,1.56,m]);
      }
      moulding(b,a,finish,6,z=>[x(z)+s*.057,.422,.043,.381],copper);
      moulding(b,a+.04,finish-.04,6,z=>[x(z)+s*.079,.422,.02,.302],plum);
      for(const u of [-.219,0,.219]) {
        const z=mid+u;
        b.box(.076,.16,.076,ink,[x(z)+s*.065,2.541,z],[0,0,0]);
        l.box(.042,.096,.034,'#ffb557',[x(z)+s*.109,2.54,z]);
      }
      // Clench bolts on the wooden upright and a dark post below.
      const m=a-.095;
      b.box(.196,2.87,.135,green,[x(m)+s*.028,1.32,m]);
      b.box(.061,2.473,.069,plum,[x(m)+s*.113,1.26,m]);
      for(const y of [.193,.756,.809,1.871,2.361,2.607])
        b.cyl(.034,.041,.041,brass,[x(m)+s*.148,y,m],[0,0,half],8);
      b.box(.17,.359,.177,iron,[x(m)-.112*s,-.279,m]);
      if(j===5)continue;
      const z=m+step;
      beam(b,[x(m)-.177*s,-.35,m],[x(z)-.386*s,-1.012,z],.062,iron);
      beam(b,[x(m)-.386*s,-1.012,m],[x(z)-.177*s,-.35,z],.055,copper);
    }
    moulding(b,start,end,23,z=>[x(z)-s*.364,-1.023,.174,.162],iron);
    moulding(b,start,end,23,z=>[x(z)-s*.35,-1.094,.184,.029],brass);
  }
  // Keep the curved underframe sealed when the viewer looks straight
  // down past the first corner. Leave the passenger way itself open.
  for(const [y,h,tone] of [[-.138,.22,ink],[-.694,.731,'#231d23'],[3.013,.143,iron]] as const)
    moulding(b,start,end,30,z=>{
      const a=outer(-1,z),u=outer(1,z);
      return [(a+u)/2,y,u-a-(y<-.42?.847:.051),h];
    },tone);
  for(const [y,d,h,c] of [[-.208,.121,.166,green],[-.307,.129,.039,brass],[-.442,.147,.107,iron],
    [-.527,.119,.046,copper],[-.657,.173,.186,plum],[-.788,.156,.099,ink]] as const)
    b.box(5.259+d,h,d,c,[0,y,harbourEnd+.108]);
  for(const s of [-1,1]){
    b.box(.21,.918,.195,green,[s*2.595,-.376,harbourEnd+.093]);
    b.box(.186,2.829,.143,green,[s*2.694,1.36,harbourEnd+.051]);
    for(const y of [.039,.791,2.312,2.689])
      b.box(.242,.057,.183,brass,[s*2.691,y,harbourEnd+.048]);
  }
}
