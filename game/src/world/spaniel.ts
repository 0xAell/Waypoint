import * as T from 'three';
import { clamp, lerp, smooth } from '../core/math';
import { joint, sides, type Point, type Sculpt } from '../passengers/sculpt';
import { solve, type Local, type Site } from './footfall';
import { welt, type Detail } from './handcraft';

const { sin, cos, PI, sqrt, max } = Math;
const chestnut='#a95428', white='#f5ddba', ear='#743522', dark='#301f1d', yellow='#e7a33d', lead='#925537';
const stone: Site = { x:0,y:0,z:0,yaw:0,slope:0 };
const offset=.627, sole=.037;
const up=new T.Vector3(0,1,0), delta=new T.Vector3(), collar=new T.Vector3(), hand=new T.Vector3(), end=new T.Vector3();

/** The morning walk at Maple Crescent. A dog at heel follows an offset
 * curve. At either end the walker turns inwards and the dog trots along
 * the outer semicircle. Neither needs to cross the other's path. */
export class Spaniel {
  readonly root = new T.Group();
  readonly body = joint(this.root);
  readonly neck = joint(this.body,0,.067,-.143);
  readonly head = joint(this.neck,0,.074,-.128);
  readonly ears = sides.map(d=>joint(this.head,d*.103,.034,.023));
  readonly tail = joint(this.body,0,.064,.225);
  readonly coat = joint(this.body);
  readonly leash = Array.from({length:6},()=>joint(this.root));
  readonly legs = sides.flatMap(row=>sides.map(side=>{
    const upper=joint(this.root);
    return {row,side,upper,bend:joint(upper,0,row>0?-.176:-.189),lower:joint(this.root),foot:joint(this.root),planted:true};
  }));
  floor = 0;

  pose(owner: Local, t: number, direction: number, turn: number, wet: boolean) {
    const { place, beat, travel }=owner;
    const { body, head } = this;
    const yaw = place.yaw, curved=turn>0;
    const length = curved ? offset*PI : beat.length;
    const d = curved ? offset*turn : direction>0 ? travel : length-travel;
    const steps = Math.round(length/.267);
    const s = clamp(d*steps/length,0,steps);
    // Ease into the first diagonal pair and leave all four paws on the
    // ground during the pause, without pulling a supporting paw forward.
    const u = s<.5 ? sqrt(2*s) : steps-s<.5 ? steps+1-sqrt(2*(steps-s)) : s+.5;
    const moving = clamp(Math.min(u,steps+1-u),0,1);
    const bob = moving*sin(u*PI)**2;
    const sniff = (1-moving)*smooth(.01,.846,cos(1.141*t));
    const sway = (.33+.58*(1-moving))*sin(1.176*t);

    beat.read(travel,stone);
    this.floor = place.y + offset*sin(turn)*direction*Math.tan(stone.slope);
    body.position.set(place.x+offset*cos(yaw),this.floor+.352+.011*bob,place.z-offset*sin(yaw));
    body.rotation.set(place.slope+.021*moving*sin(2*u*PI),yaw,.026*sway,'YXZ');
    this.coat.scale.setScalar(wet?1:0);
    this.neck.rotation.set(-.052-1.093*sniff,.212*sway,.037*sway);
    head.rotation.set(.055+.082*cos(2*t)-.31*sniff,.281*sway,.051*sin(t*1.756));
    this.ears.forEach((e,i)=>e.rotation.set(.031+sniff*1.191+.249*bob,.051*sway,(2*i-1)*(.084+.167*bob)));
    this.tail.rotation.set(.015-.107*bob,.506*sin(t*6.36+.628*sin(t)),.142*sway);

    for(const leg of this.legs) {
      const { side,row,upper,lower,foot }=leg;
      const hind = row>0;
      const fore = row*.181;
      const phase = (u + Number(side===row))%2;
      const base = u-phase;
      const w = smooth(1,2,phase);
      const goal = lerp(clamp(base,0,steps),Math.min(steps,base+2),w)*length/steps;
      const lift = phase<1 ? 0 : .063*sin((phase-1)*PI);
      leg.planted = lift<.00001;
      const along = curved ? travel : direction>0?goal:length-goal;
      beat.read(along,stone);
      const angle = (direction>0?0:PI)+(curved?goal/offset:0);
      const heading = stone.yaw+angle, lateral=offset+.076*side;
      const height = stone.y+(lateral*sin(angle)-fore*cos(angle))*Math.tan(stone.slope);
      foot.position.set(stone.x+lateral*cos(heading)+fore*sin(heading),height+sole+lift,
        stone.z-lateral*sin(heading)+fore*cos(heading));
      foot.rotation.set(stone.slope*cos(angle),heading,0,'YXZ');
      upper.position.set(.078*side,hind?.018:0,fore).applyQuaternion(body.quaternion).add(body.position);
      end.set(0,hind?.091:0,hind?.036:0).applyQuaternion(foot.quaternion).add(foot.position);
      solve(upper,lower,end,hind?.176:.189,hind?.163:.179,-row*sin(yaw),0,-row*cos(yaw));
    }

    // Six leather sections between fixed endpoints. Let slack hang under
    // gravity, then straighten it as the harness pulls away from the hand.
    hand.setFromMatrixPosition(owner.arms[1].hand.matrixWorld);
    collar.set(0,.189,-.109).applyQuaternion(body.quaternion).add(body.position);
    const slack = .395*sqrt(max(0,.554**2-hand.distanceToSquared(collar)));
    end.copy(hand);
    for(let i=0;i<this.leash.length;i++){
      const link=this.leash[i], k=(i+1)/this.leash.length;
      link.position.copy(end);
      end.lerpVectors(hand,collar,k);
      end.y-=4*k*(1-k)*slack;
      delta.subVectors(end,link.position);
      link.scale.y=delta.length();
      link.quaternion.setFromUnitVectors(up,delta.normalize());
    }
    this.root.updateMatrixWorld(true);
  }

  dress(b: Sculpt, detail: Detail) {
    const n=[5,7,12][detail];
    b.on(this.body,()=>{
      b.place([0,0,0],[PI/2,0,0],()=>b.loft(chestnut,[
        [-.266,0,0],[-.222,.101,.123],[-.132,.117,.143],[-.006,.109,.133],[.093,.097,.116],
        [.163,.116,.125],[.231,.096,.104],[.266,0,0],
      ],n,(p,a,j)=>{if(j<3 && cos(a)<.17 || cos(a)<-.697)p[4]=white;}));
      b.loft(lead,[[.041,.041,.068,-.113],[.169,.017,.034,-.11]],6);
      if (detail) {
        b.rim('#d4954c',[0,.169,-.109],.021,.026,.005,8);
        b.place([0,.035,-.179],[.953,0,0],()=>b.loft(lead,[[0,.123,.123],[.039,.121,.124]],n));
      }
    });
    b.on(this.neck,()=>b.stroke(white,[[0,-.027,.044,.108],[0,.017,-.053,.113],[0,.083,-.141,.076]],4,n));
    b.on(this.coat,()=>{
      const wrap=(u:number,v:number,ease:number):Point=>{
        const a = (u-.5)*PI*1.132;
        const r = .137+.009*cos(2*PI*v)+ease;
        return [r*1.037*sin(a),.024+r*cos(a),-.179+.405*v+.011*cos(a)];
      };
      for(const outer of [false,true]) b.grid(yellow,n,7,(u,v)=>[...wrap(u,v,outer?.002:0),.847+.132*sin(u*PI)],false,!outer);
      if (detail) {
        for(const k of [.119,.813]) b.grid(k<.2?lead:'#fff0be',n,1,(u,v)=>wrap(u,k+v*.046,.005));
        for(const d of sides) b.grid(lead,1,7,(u,v)=>wrap(d<0?.021*u:1-.021+.021*u,v,.004));
      }
    });
    b.on(this.head,()=>{
      b.loft(chestnut,[[-.083,.039,.067,-.027],[-.041,.092,.113],[.028,.11,.127],[.072,.098,.103,.008],
        [.104,.072,.076,.014],[.119,.034,.047,.02],[.124,0,0,.022]],n,
        (p,a)=>{if(cos(a)>.943)p[4]=white;});
      b.bead(white,[0,-.034,-.121],[.067,.052,.094],n);
      b.bead(dark,[0,-.012,-.208],[.039,.027,.028],detail?8:5);
      for (const d of sides) {
        b.bead(dark,[d*.049,.014,-.109],[.016,.019,.013],detail?7:5);
        if(detail) {
          b.bead('#fbedcc',[d*.047,.02,-.121],.004,5);
          b.stroke('#c37643',[[d*.024,.048,-.105,.004],[d*.051,.049,-.098,.009],[d*.069,.038,-.081,.002]],4,5);
          b.stroke('#482829',[[0,-.063,-.197,.001],[d*.036,-.066,-.177,.003],[d*.061,-.051,-.143,.002]],4,4);
        }
        if(detail===2) for(let i=0;i<3;i++)b.bead('#bd805a',[d*(.029+.012*i),-.047,-.2+.011*i],.003,4);
      }
    });
    for (const [i,e] of this.ears.entries()) b.on(e,()=>{
      b.loft(ear,[[-.214,0,0,.041],[-.207,.024,.039,.04],[-.188,.036,.067,.035],[-.136,.045,.076,.019],
        [-.085,.039,.067,.012],[-.026,.039,.073],[.019,.031,.056],[.044,0,0]],n,(p,a,j)=>{
        p[0]+=(2*i-1)*.021*sin(.452*j)+.004*sin(5*a+j);
        p[3]=.85+.169*cos(4*a+.541*j);
      });
    });
    b.on(this.tail,()=>{
      b.stroke(chestnut,[[0,0,-.029,.036],[0,.046,.119,.041],[0,.137,.228,.022]],detail?7:3,n);
      b.stroke(white,[[0,.133,.223,.023],[0,.159,.249,.019],[0,.174,.273,.002]],3,n);
    });
    for(const { row, bend,lower,foot } of this.legs) {
      const hind=row>0;
      const reach=hind?.163:.179;
      // One surface rounds the elbow or stifle. The white socks then
      // follow the lower bones all the way into the hocks.
      b.on(bend,()=>b.flex(lower,.059,-.048,()=>b.loft(white,[
        [-reach-.013,.022,.025],[-reach+.023,.025,.028],[-.071,.029,.033],
        [-.037,.033,.036],[-.012,.036,.041],[.011,.037,.044],
        [.047,.041,.048],[.119,.052,hind?.071:.052],[.163,.056,hind?.068:.055],[.21,.043,.053],
      ],n,(p,a,j)=>{
        if(hind && j>=5)p[4]=chestnut;
        if(j===5)p[1]+=.009*cos(4*a+.491);
        if(hind && j>=6)p[2]+=.008;
      })));
      b.on(foot,()=>{
        if(hind) {
          welt(b,white,[0,.091,.036],[0,0,0],.025,n);
          if(detail)b.bead(white,[0,.091,.036],.027,6);
        }
        b.loft(white,[[-sole,0,0,-.023],[-sole,.037,.053,-.022,0,.671],[-.016,.039,.059,-.024],[.012,.034,.037],[.022,0,0]],n);
        if(detail===2) for(const d of sides) {
          b.stroke('#b58a69',[[d*.012,-.004,-.069,.001],[d*.012,-.017,-.082,.002],[d*.012,-.029,-.077,.001]],4,3);
        }
      });
    }
    for(const node of this.leash) b.on(node,()=>b.loft(lead,[[-.049,.007,.007],[1,.007,.007]],5));
  }
}
