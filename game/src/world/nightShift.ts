import * as T from 'three';
import { clamp } from '../core/math';
import { Sculpt } from '../passengers/sculpt';
import { discContact, type Box } from './colliders';
import { packStatic } from './craft';
import { Beat, Local, type Hat, type Outfit, type Task } from './footfall';
import type { Detail } from './handcraft';
import { landmarkPlots } from './landmarks';
import { cobbles, platform, stall } from './market';
import { dress } from './nightDress';
import { PavementShade } from './pavementShade';
import type { Route } from './route';
import { Spaniel } from './spaniel';
import { counter, TeaSteam } from './teaTrolley';
import { warehouseFloor } from './warehouse';

const { PI, cos, sin } = Math;
const turn = PI/2;
const ink = '#303442', moss = '#487260', rust = '#b45036', blue = '#36587a', indigo = '#343755';
const wine = '#833f51', honey = '#e6ad50', pearl = '#edd4ab', jade = '#3e8177', saffron = '#d28536';
const faces = [
  ['#e4a16d','#532f26'], ['#bf7354','#352533'], ['#9f573a','#241f23'], ['#f1bf9b','#954730'],
  ['#d48b64','#50332b'], ['#efb789','#846858'], ['#81462e','#261c22'], ['#edb892','#cec0ab'],
  ['#dc976f','#322125'], ['#b36e4d','#989291'],
];

export function outfit(hat: Hat, coat: string, trim: string, id: number, scale: number, width: number, extra: Partial<Outfit> = {}): Outfit {
  const [skin,hair] = faces[id];
  const cloth = ['#32364b','#554040','#2e3c49','#444049','#454551'][id%5];
  return { hat, coat, trim, cloth, skin, hair, scale, width, ...extra };
}

function* cast(route: Route) {
  const walk = (task: Task, look: Outfit, a: number, b: number, edge: number, seed: number, pace?: number) =>
    new Local(task, Beat.street(route,a,b,edge), look, seed, pace, task==='dog' ? new Spaniel() : undefined);
  const stand = (task: Task, look: Outfit, s: number, edge: number, angle: number, seed: number) =>
    new Local(task, Beat.street(route,s,s,edge,angle), look, seed);
  const company = (...locals: Local[]) => {
    if (locals.length===2) {
      locals[0].partner=locals[1];
      locals[1].partner=locals[0];
    }
    return locals;
  };
  const [central,clock,market,port] = route.stops;
  const plots = landmarkPlots(route);
  // The first departure. The porter's case stays behind the roundel, with
  // the boarding queue and driver's sightline left entirely to themselves.
  yield company(stand('porter',outfit('peak','#355861',honey,4,1.028,1.055,{uniform:true,beard:true}),
    central+1.961,2.391,1.07,1.06));
  yield company(walk('case',outfit('beret',wine,pearl,2,.973,.97,{long:true}),central+6.42,central+21.88,2.13,6.47,1.22));
  yield company(walk('rain',outfit('bun',indigo,'#e9ac43',3,.95,.93,{long:true}),central-22.9,central-7.8,2.14,9.39,1.045));
  yield company(walk('rain',outfit('curl',jade,'#c64739',8,.971,.938,{long:true}),173.8,224.6,-2.26,32.43,1.19));
  yield company(walk('mail',outfit('hood',saffron,blue,1,1.025,1.046),228.3,250.64,-2.28,22.64));

  // Last shift out of the printing works, first shift in at the bakery.
  yield company(stand('tea',outfit('knit',blue,honey,2,1.062,1.081,{beard:true}),242.63,2.35,.38,4.86),
    stand('talk',outfit('bun',rust,pearl,5,.946,.94,{long:true}),243.92,2.16,2.87,.31));
  yield company(walk('rain',outfit('beret',saffron,'#447991',6,.984,.97),247,277.81,2.26,10.98,1.32));
  yield company(stand('sweep',outfit('knit','#b65e32','#f1c767',7,1.035,1.095,{beard:true}),255.97,-2.247,-.246,.391));
  yield company(walk('case',outfit('brim',indigo,rust,7,1.045,1.097,{glasses:true,long:true}),257.44,293,-2.255,12.72,1.057));
  yield company(stand('rain',outfit('curl',moss,'#bb5350',4,.956,.97),292.39,2.042,1.85,3.16));
  yield company(walk('rain',outfit('peak',ink,'#579387',5,1.04,1.04,{long:true}),314.25,352.97,-2.303,37.2));
  // On a punctual first run their paths meet as the lights change.
  const shopper=walk('basket',outfit('beret',wine,pearl,0,.957,1.082,{glasses:true}),312.55,335.63,2.386,6.766,1.14);
  const student=walk('pack',outfit('hood','#477990',honey,6,1.034,.962),312.177,326.758,1.167,15.716,1.268);
  shopper.neighbour = student;
  student.neighbour = shopper;
  yield company(shopper);
  yield company(student);
  yield company(walk('rain',outfit('knit',jade,'#e3a64b',1,1.031,1.017),344.45,372.68,2.27,6.16,1.17));

  // Clocktower Square. Keep the bends sparse and frame the open shopfronts.
  yield company(walk('case',outfit('hood',rust,honey,9,1.062,1.137,{beard:true}),365,395,-2.281,13.18,1.32));
  yield company(stand('paper',outfit('brim',blue,rust,0,1.024,1.061,{glasses:true}),401.49,-2.212,-.78,8.44));
  yield company(walk('rain',outfit('curl',wine,'#47797b',2,.986,.953,{long:true}),394.37,415.67,2.27,8.81,1.29));
  yield company(walk('rain',outfit('bun',ink,'#bb5551',4,.939,.982,{long:true}),410.43,451.82,-2.251,3.53,1.17));
  yield company(stand('talk',outfit('peak',jade,pearl,1,1.035,1.052),clock-11.23,2.3,.53,10.74),
    stand('rain',outfit('beret',rust,'#e2b255',0,.947,.913),clock-9.88,2.21,2.89,8.22));
  yield company(walk('roses',outfit('brim',moss,pearl,9,1.003,1.14,{beard:true}),452.23,476.54,2.25,7.81,1.16));
  yield company(walk('pack',outfit('knit',indigo,rust,1,.962,.927),462.5,504.8,-2.26,15.36,1.38));
  yield company(walk('rain',outfit('curl',blue,'#c84739',3,.95,.984),490.22,521,2.27,19.39,1.28));
  yield company(walk('mail',outfit('peak','#624865',honey,2,1.056,1.082,{uniform:true}),511,547.21,-2.274,10.56));
  yield company(stand('rain',outfit('bun',wine,'#578c77',5,.94,1.003),546.26,2.23,1.86,1.18));

  // The streets flanking the market stay clear of the stallholders.
  yield company(walk('rain',outfit('peak',ink,honey,6,1.069,1.097,{beard:true}),569,592.41,-2.306,21.15));
  yield company(walk('basket',outfit('curl',rust,indigo,0,.961,.92),571.37,609.85,2.273,13.04,1.18));
  yield company(walk('rain',outfit('bun',indigo,'#a5455d',8,1.003,.954,{long:true}),601.5,635.6,-2.266,19.86));
  const vendor = (index: number, yaw: number) => Beat.at(plots.market, stall(index),cobbles+platform,2.591,yaw);
  yield company(new Local('apples',vendor(4,-.271),outfit('peak',jade,honey,8,1.043,1.091,{apron:true,beard:true}),3.064),
    new Local('basket',Beat.at(plots.market,stall(4)-1.303,cobbles,5.638,PI-.509),
      outfit('brim',wine,pearl,7,.974,1.013,{long:true,glasses:true}),5.213));
  yield company(new Local('bread',vendor(1,.147),outfit('baker',rust,pearl,4,1.068,1.061,{apron:true}),3.934));
  yield company(new Local('roses',Beat.at(plots.market,stall(3)+1.269,cobbles,6.743,-1.137),
    outfit('bun','#d9b98e',wine,2,.967,.941,{long:true}),1.388));
  yield company(walk('case',outfit('knit',moss,saffron,7,1.035,1.067),market+4.06,market+36.72,-2.263,17.48,1.06));
  yield company(walk('rain',outfit('beret',wine,'#406b92',4,.977,.941),660.73,682.04,2.27,10.09));
  yield company(walk('bag',outfit('hood',jade,rust,2,.955,.982),680.13,713,-2.233,9.91));
  yield company(stand('brew',outfit('bun',wine,honey,4,1,.985,{apron:true}),698.08,2.591,turn,8.371),
    stand('tea',outfit('brim',blue,pearl,8,1.058,1.073,{long:true}),699.486,1.516,-2.226,8.648));

  // North Quay and the waterfront turn onto Long Bridge.
  yield company(walk('rain',outfit('knit',saffron,'#486374',1,1.028,1.064),733.65,766.74,2.281,18.38,1.26));
  yield company(walk('rain',outfit('beret',jade,'#cf613e',7,.944,1.019,{long:true}),742.11,790.8,-2.26,3.97,1.059));
  yield company(walk('parcel',outfit('hood',blue,honey,4,1.063,1.102),771,800.58,2.26,9.62));
  yield company(stand('tea',outfit('knit',rust,blue,2,1.01,1.086,{beard:true}),port-12.46,-2.41,-1.941,4.79));
  yield company(walk('rain',outfit('bun',wine,'#deab52',0,.959,.964),port-6.28,port+29.34,-2.287,7.918));
  yield company(new Local('ledger',Beat.at(plots.harbour,.079,warehouseFloor,7.251,.424),
    outfit('knit','#286968','#e69e3c',1,1.035,1.062,{glasses:true}),1.997));
  yield company(walk('parcel',outfit('peak',moss,rust,5,1.06,1.062),port+9.07,port+23.77,2.25,12.41));
  yield company(walk('rain',outfit('curl',rust,'#397e79',8,.981,.941,{long:true}),850.15,883.81,2.328,17.58,1.28));
  yield company(walk('pack',outfit('hood',jade,pearl,6,1.026,1.062),859.24,907.8,-2.28,19.922));
  yield company(walk('rain',outfit('brim',blue,'#bc573f',4,1.037,1.088),904.33,940.29,2.297,10.08,1.206));

  // Maple Crescent and the quieter western approach to the terminus.
  yield company(walk('rain',outfit('beret',wine,'#d29b44',1,.973,.923),-279,-230,-2.504,19.97,1.24));
  yield company(walk('dog',outfit('knit',moss,rust,7,1.049,1.108,{beard:true}),-190,-154,2.26,18.64,1.068));
  yield company(walk('mail',outfit('hood',saffron,indigo,9,1.04,1.044),-141,-101,-2.28,3.96));
  yield company(walk('rain',outfit('curl',blue,'#c05143',3,.965,.951),-113,-66,2.284,18.16));
  yield company(walk('rain',outfit('peak',indigo,'#528d7a',5,1.076,1.003),-38,-9,-2.307,6.16));
  yield company(walk('bag',outfit('bun',rust,pearl,6,.944,1.014),-34,.35,2.29,8.91));
  yield company(walk('parcel',outfit('knit',blue,moss,1,1.071,1.12),16.37,48.83,2.292,3.78,1.225));
  yield company(walk('rain',outfit('beret',jade,wine,8,.979,.93,{long:true}),21,66,-2.341,8.34));
  yield company(walk('rain',outfit('curl',ink,'#d8a64b',2,.948,.943),53.92,88.96,2.287,8.93));
  yield company(walk('case',outfit('brim',blue,rust,4,1.05,1.106,{glasses:true}),109.08,156.84,-2.241,5.872));
  yield company(walk('rain',outfit('bun',wine,'#3c7877',1,1.01,.985),110.8,144.26,2.27,16.39));
  yield company(walk('bag',outfit('hood',rust,honey,3,.974,.969),153.75,176.2,2.275,13.829));
}

/** Judge the apparent height in each view. A wide cab or portrait shot and
 * a telephoto across the street need different detail at the same distance.
 * THREE.LOD accounts for zoom separately. */
class StreetLOD extends T.LOD {
  eco = false;

  override update(camera: T.Camera) {
    const lens = camera instanceof T.PerspectiveCamera
      ? camera.projectionMatrix.elements[5] / camera.zoom : 1.8;
    const scale = clamp(lens*.557, .738, 1.41) * (this.eco ? .687 : 1);
    this.levels[1].distance = 12.67*scale;
    this.levels[2].distance = 35.15*scale;
    this.levels[3].distance = this.eco ? 73 : 115;
    super.update(camera);
  }
}

/** The lofts close at a pole. Discard the zero-area half of each end
 * quad after the shared normals have been built. Each grid belongs to a
 * single joint and coincident points in it receive identical weights. */
function compactSkin(mesh:T.SkinnedMesh) {
  const g=mesh.geometry;
  const {position,finish,skinIndex}=g.attributes;
  const p=position.array, index=g.getIndex();
  if (index) {
    const order=index.array;
    const same=(a:number,b:number)=>Math.abs(p[3*a]-p[3*b])<1e-8 &&
      Math.abs(p[3*a+1]-p[3*b+1])<1e-8 && Math.abs(p[3*a+2]-p[3*b+2])<1e-8;
    let kept=0;
    for(let i=0;i<order.length;i+=3) {
      const a=order[i],b=order[i+1],c=order[i+2];
      if (same(a,b)||same(a,c)||same(b,c)) continue;
      order[kept++]=a;
      order[kept++]=b;
      order[kept++]=c;
    }
    if (kept<order.length) g.setIndex(new T.BufferAttribute(order.slice(0,kept),1));
  }
  // Most parts sit within one metre of their joints. Signed normalised
  // shorts resolve 0.03 mm there. Leave full precision on the few longer
  // objects such as the trolley canopy.
  const packed=new Int16Array(p.length);
  let i=0;
  for(;i<p.length && Math.abs(p[i])<=1;i++) packed[i]=Math.round(p[i]*32767);
  if(i===p.length) g.setAttribute('position',new T.BufferAttribute(packed,3,true));
  const surface=new Uint8Array(finish.array.length);
  for(let i=0;i<surface.length;i++) surface[i]=Math.round(finish.array[i]*255);
  g.setAttribute('finish',new T.BufferAttribute(surface,3,true));
  if (mesh.skeleton.bones.length<256) g.setAttribute('skinIndex',new T.Uint8BufferAttribute(skinIndex.array,4));
}

/** One skin for people working together. The same set of bones moves for
 * all the views including rear-view, wet road and parked bus cameras. */
export class Company {
  readonly model = new StreetLOD();
  readonly centre = new T.Vector3();
  readonly reach: number;
  readonly layers: T.SkinnedMesh[] = [];
  constructor(readonly people: Local[]) {
    for (const p of people) this.centre.add(p.beat.centre);
    this.centre.multiplyScalar(1/people.length);
    this.reach = Math.max(...people.map(p=>p.beat.centre.distanceTo(this.centre) + p.beat.radius));
    const radius = 1.69 + (people.length > 1 ? this.reach : 0);
    for (const level of [2,1,0] as Detail[]) {
      const b = new Sculpt();
      for (const p of people) dress(b,p,level);
      const mesh = b.bind(this.model, { radius, centre: new T.Vector3() });
      mesh.castShadow = false;
      mesh.matrixAutoUpdate = false;
      compactSkin(mesh);
      this.layers.push(mesh);
      this.model.addLevel(mesh, [35.15,12.67,0][level], .067);
    }
    this.model.addLevel(new T.Object3D(),115,.058);
    this.model.visible=false;
    packStatic(this.model);
  }
}

function overlaps(actor: Local, vehicle: Box) {
  const {x,z,yaw}=actor.place;
  if(discContact(x,z,actor.task==='sweep'?1.24:.96,vehicle)) return true;
  if(actor.task==='brew') return !!discContact(x+counter*sin(yaw),z+counter*cos(yaw),1.377,vehicle);
  const dog=actor.dog?.body.position;
  return !!dog && !!discContact(dog.x,dog.z,.608,vehicle);
}

export class NightShift {
  readonly group = new T.Group();
  private readonly groups: Company[];
  private readonly shade: PavementShade;
  private readonly steam=new TeaSteam();
  private lastTime=-1;
  static *arrive(route: Route, lamps?: T.Group) {
    const groups: Company[]=[];
    for(const locals of cast(route)){
      groups.push(new Company(locals));
      yield 'street performers';
    }
    return new NightShift(groups,lamps);
  }
  private constructor(groups: Company[], lamps?: T.Group) {
    this.group.name = 'Alderwick after midnight';
    this.groups = groups;
    this.shade=new PavementShade(this.groups.reduce((n,b)=>n+b.people.length,0),lamps);
    this.group.add(this.shade.mesh,this.steam.group);
  }

  update(time: number, bus: Box, cars: readonly { drift?:Box }[], wet: boolean, reduced: boolean, eco: boolean) {
    const { shade } = this;
    this.steam.group.visible=false;
    const reach = eco ? 77 : 118;
    const restart=time<this.lastTime;
    this.lastTime=time;
    for (const company of this.groups) {
      const { model, people, centre } = company;
      if ((bus.x-centre.x)**2 + (bus.z-centre.z)**2 > (reach + company.reach)**2) {
        // An invisible skin would still invert its bind matrix on every
        // camera pass. Keep distant batches out of the scene graph.
        if (model.parent) model.removeFromParent();
        model.visible = false;
        for(const p of people)p.hidden=false;
        continue;
      }
      if (!model.parent) this.group.add(model);
      model.eco=eco;
      let visible = false;
      for (const p of people) {
        if(restart)p.hidden=false;
        p.pose(time,wet,reduced,bus);
        const { x,z } = p.place;
        const d2 = (bus.x-x)**2 + (bus.z-z)**2;
        // A deliberate departure from the road can occupy the whole
        // pavement. Clear those bystanders from the scene until it is safe.
        let occupied = d2 < 66 && overlaps(p,bus);
        if (!occupied) for (const car of cars) {
          if(car.drift && overlaps(p,car.drift)) { occupied=true;break; }
        }
        p.hidden = occupied || (p.hidden && d2 < 12*12);
        if (p.hidden) {
          // Only a shared skin may still draw. Solve at full scale first
          // so a lead or handhold remains attached on the return frame.
          if (people.length>1) {
            p.root.scale.setScalar(0);
            p.root.updateMatrixWorld(true);
          }
          continue;
        }
        if (d2 < 42*42) shade.ground(p,d2);
        if (p.task==='brew' && d2<23*23 && !eco) this.steam.rise(p.root,reduced ? 0 : time,d2);
        visible=true;
      }
      model.visible=visible;
      if (!visible) continue;
      if (people.length===1) {
        model.position.copy(people[0].root.position);
        model.position.y+=1;
      } else model.position.copy(centre);
    }
    shade.finish();
  }
}
