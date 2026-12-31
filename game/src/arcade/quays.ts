import { Rng } from '../core/math';
import { Paint, PI, gold } from '../inside/art';

const roof=['#432538','#24283b','#29404c','#32334a','#243338'];
const stone=['#433543','#553238','#383045','#383849','#553741','#6c4d45'];
const glass=['#f9ce87','#f99159','#ffefbe','#f7b783','#8dc1c4'];
const iron='#162536', bronze='#855540', tide='#214448', wood='#632d2c', cornice='#966951';
const snow='#8796aa';
const sides=[-1,1];

// Sight lines across the gulf pass very close to the top of the towers.
// Carry the shaft down to its own roof, including on the low buildings.
function beacon(p:Paint,x:number,y:number,z:number,height:number,tint:string,cap:number){
  const {b,l}=p,h=height-y;
  b.cyl(.674,.89,h+.102,cap%2?'#603736':'#4b3746',[x,y+h*.5,z],undefined,10);
  b.cyl(1.039,1.2,.66,iron,[x,y+.215,z],undefined,10);
  // Little paired slits follow the stairs up to the light.
  for(let level=1.421;level<h-.52;level+=1.497) {
    const radius=.886-.216*(level/h);
    const a=level*.703;
    b.cyl(radius+.024,radius+.024,.061,bronze,[x,y+level-.486,z],undefined,10);
    for(const d of sides){
      const ax=x+d*Math.cos(a)*radius,az=z+d*Math.sin(a)*radius;
      b.box(.124,.547,.278,iron,[ax,y+level,az],[0,-a,0]);
      l.box(.062,.406,.136,'#f0a059',[ax+d*Math.cos(a)*.063,y+level,az+d*Math.sin(a)*.063],[0,-a,0],1.122);
    }
  }
  for(const [level,radius,col] of [[-.22,.801,bronze],[0,.922,iron],[.084,.923,cornice],
    [1.017,.813,cornice],[1.084,.927,iron]] as const)
    b.cyl(radius,radius,.093,col,[x,height+level,z],undefined,10);
  l.cyl(.556,.556,.846,tint,[x,height+.54,z],undefined,12,1.98);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    b.box(.079,.914,.078,iron,[x+.598*Math.sin(a),height+.54,z+.598*Math.cos(a)],[0,a,0]);
  }
  const top=height+1.151;
  if(cap%2===1){
    b.cone(1.046,1.611,tide,[x,top+.759,z],undefined,10);
    b.cone(.693,.893,snow,[x,top+1.133,z],undefined,10);
    b.cyl(.744,.744,.086,bronze,[x,top+.504,z],undefined,10);
  }else{
    b.lathe([[.92,0],[.848,.1],[.823,.335],[.738,.577],[.537,.835],[.258,1.05],[.147,1.13]],
      cap===0?tide:'#693b40',[x,top,z],undefined,12);
    b.cyl(.123,.338,.651,bronze,[x,top+1.155,z],undefined,8);
    b.cyl(.891,.891,.086,bronze,[x,top+.116,z],undefined,10);
  }
  b.cyl(.037,.037,.9,'#b8814b',[x,top+1.728,z],undefined,7);
  l.ball(.084,gold,[x,top+2.128,z],1,6,1.82);
}

function balconies(p:Paint,s:number,z:number,x:number,y:number,h:number){
  const {b}=p;
  const place=x-s*.42;
  b.box(.96,.143,2.911,wood,[place,y,z]);
  b.box(.07,.059,2.88,bronze,[x-s*.843,y+h,z]);
  for(let j=-5;j<=5;j++)
    b.box(.048,h,.047,iron,[x-s*.829,y+h*.5,z+j*.277]);
  for(const d of sides){
    b.box(.786,.064,.06,iron,[place,y+h,z+d*1.394]);
    b.box(.45,.32,.68,d<0?'#964c36':'#735040',[place,y+.22,z+d*.899]);
    b.ball(.318,d<0?'#1b4444':'#223b36',[place,y+.459,z+d*.922],[.674,1,.89],6);
  }
}

/** A row of houses above the suspended street. By the telescope each
 * roof is about ten metres away. Keep the far silhouettes simple, and
 * save the light and fine metalwork for the near side. */
export function quays(p:Paint,seed:number){
  const b=p.b,l=p.l,r=new Rng(seed*47+3698);
  for(const s of sides){
    b.box(5.988,.49,24,'#362630',[s*14.666,-7.322,0]);
    b.box(.22,.22,24,'#77504c',[s*11.663,-7.146,0]);
    b.box(.262,.101,24,iron,[s*11.61,-7.495,0]);
    b.box(.192,.077,24,snow,[s*11.631,-7.037,0]);
    for(let j=0;j<6;j++){
      const z=-10+j*4,x=s*r.range(15.02,16.645);
      const top=r.range(-5.21,.29), W=r.range(2.77,3.929), D=r.range(3.291,3.673);
      const c=r.pick(stone),f=x-s*W*.5;
      const style=(j*7+seed+(s>0?2:0))%6;
      b.box(W,top+7.53,D,c,[x,(top-7.53)*.5,z]);
      b.box(W+.298,.184,D+.272,iron,[x,top,z]);
      b.box(W+.381,.062,D+.294,snow,[x,top+.116,z]);
      b.box(W+.168,.071,D+.16,cornice,[x,top-.241,z]);
      for(const d of sides)b.box(.179,top+7,.157,bronze,[f,(top-7.282)*.5,z+d*(D*.5-.08)]);
      if(j%3===1)beacon(p,x,top,z,r.range(1.076,3.755),r.pick(glass),style);
      else if(style<3){
        const h=r.range(1.132,1.761);
        const win=r.pick([1,-1]);
        b.cone(2.68,h,r.pick(roof),[x,top+.114+h*.5,z],[0,PI/4,0],4);
        b.box(.428,1.261,.673,c,[x+s*.67,top+1.23,z+win*.727]);
        b.box(.551,.214,.78,iron,[x+s*.67,top+1.777,z+win*.727]);
        b.box(.591,.053,.81,snow,[x+s*.67,top+1.902,z+win*.727]);
      }else if(style===3){
        b.box(1.948,.96,2.922,tide,[x,top+.577,z]);
        for(const j of [-1,0,1])l.box(.037,.541,.762,'#ffc184',[x-s*.98,top+.625,z+j*.89],undefined,1.136);
        b.box(2.15,.154,3.22,iron,[x,top+1.084,z]);
        b.box(2.179,.064,3.26,snow,[x,top+1.189,z]);
      }else{
        const xx=x+.657*s;
        b.box(1.276,.684,1.83,'#45373e',[xx,top+.416,z-.42]);
        b.box(1.392,.162,1.97,iron,[xx,top+.766,z-.42]);
        for(let i=-1;i<=1;i++){
          b.cyl(.177,.177,.775,wood,[xx,top+1.193,z-.42+.592*i],undefined,7);
          b.cyl(.206,.206,.127,bronze,[xx,top+1.511,z-.42+.592*i],undefined,7);
        }
        for(const d of sides)b.box(.087,.41,D,iron,[x+W*d*.438,top+.304,z]);
      }

      for(let floor=0;floor<5;floor++){
        const y=top-1.052-floor*1.213;
        if(y<-6.768)break;
        for(const u of [-1,0,1]){
          const v=z+u*.926;
          const light=r.chance(.516);
          b.box(.073,.913,.572,iron,[f,y,v]);
          (light?l:b).box(.037,.721,.383,light?r.pick(glass):'#151928',[f-.046*s,y,v],undefined,light?1.38:1);
          b.box(.043,.047,.462,'#43303d',[f-.079*s,y+.137,v]);
          b.box(.18,.065,.64,cornice,[f-.057*s,y-.433,v]);
          if(light&&r.chance(.382))b.box(.023,.174,.241,'#975c49',[f-.084*s,y+.295,v-.04]);
          if(u&&r.chance(.53))l.box(.546,.661,.047,r.pick(glass),[x+u*.643,y,z+s*D*.5],undefined,1.288);
        }
        if(floor===(style%2)&&style!==5)balconies(p,s,z,f,y-.571,.485);
      }
      // A hanging truss and a granite cut support the innermost houses.
      const h=r.range(7.62,13.7);
      b.cyl(2.621,.924,h,r.pick(stone),[s*15.38,-7.32-h*.5,z],undefined,7);
      b.cyl(1.379,.234,h*1.286,iron,[s*13.592,-7.339-h*.643,z+1.161],undefined,6);
      b.box(.376,4.356,.46,iron,[s*12.727,-9.422,z]);
      b.box(.412,1.966,.321,bronze,[s*12.222,-8.162,z],[0,0,-s*.681]);
      b.box(.146,1.852,.156,tide,[s*12.149,-6.308,z]);
      b.box(.281,.082,.292,iron,[s*12.149,-5.703,z]);
      l.box(.207,.385,.204,'#ffbd78',[s*12.149,-5.471,z],undefined,1.753);
      b.cone(.258,.354,iron,[s*12.149,-5.13,z],undefined,6);
      // Distant window wells carry the same palette below the cornice.
      for(const q of [-1,0,1])if(r.chance(.44))
        l.box(.063,.146,.235,'#ffc279',[s*11.673,-7.294,z+q*.585],undefined,1.199);
    }
  }
}
