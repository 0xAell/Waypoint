import * as T from 'three';
import { Builder } from '../core/builder';
import { rail, roundHead } from './craft';
import { carPaint, FleetPanels } from './fleetFinish';

const pi = Math.PI, gold = '#bc8541', brass = '#e6b75e', wood = '#614134', iron = '#343137', green = '#31564b';
const axle = 1.273, radius = .504, track = .946;

/** Fit the existing pumpkin coach with a sprung chassis. Its doors, steps,
 * wheels and carriage lamps sit within the original body envelope. */
export function pumpkinCarriage(b: Builder, l: Builder) {
  b.box(1.633,.104,3.462,wood,[0,.681,0]);
  b.box(1.686,.064,3.523,gold,[0,.747,0]);
  b.cyl(.751,.699,.193,green,[0,.827,0],undefined,16);
  const colours = ['#d26b22','#c4591c','#df7624','#d06424','#ea822d'];
  for (let i = 0; i < 10; i++) {
    const a = i * pi / 5;
    b.ball(.727, colours[i % colours.length], [.332 * Math.sin(a),1.592,.474 * Math.cos(a)], [.917,1.216,1.167], 12);
  }
  const stem = new T.CatmullRomCurve3([
    new T.Vector3(0,2.174,0), new T.Vector3(0,2.572,.088),
    new T.Vector3(-.066,2.723,.24), new T.Vector3(.021,2.834,.432),
  ]);
  b.add(new T.TubeGeometry(stem,8,.089,6), '#526237');
  b.ball(.093, '#7b8239', [.021,2.834,.432], 1, 7);
  for (let i = 0; i < 6; i++) {
    const a = i * pi / 3;
    b.add(new T.IcosahedronGeometry(.233), i % 2 ? '#687f40' : '#536639',
      [.196 * Math.sin(a),2.452,.196 * Math.cos(a)], [0,a,.112], [.571,.274,1.229]);
  }
  for (const sign of [-1,1]) {
    const x = sign * .659, z = sign * axle;
    b.cyl(.074,.074,1.946,iron,[0,radius,z],[0,0,pi / 2],8);
    b.box(.125,.126,3.183,green,[x,.599,0]);
    b.box(.378,.076,.961,wood,[sign * .879,.456,0]);
    for (const side of [-1,1]) {
      rail(b,[x,.531,z],[x,.656,z + side * .339],.067,iron);
      rail(b,[x,.648,side * .371],[sign * .936,.457,side * .371],.057,gold);
    }
    const g = new Builder(), light = new Builder();
    g.extrude(roundHead(.419,.849), .353, gold,[0,.823,.677],undefined,0,6);
    g.extrude(roundHead(.369,.817), .166, green,[0,.862,.883],undefined,0,6);
    g.box(.519,.211,.033,wood,[0,1.069,1.048]);
    g.box(.413,.145,.036,'#82452b',[0,1.069,1.057]);
    g.cyl(.046,.046,.056,brass,[.284,1.238,1.066],[pi / 2,0,0],7);
    light.add(new T.ShapeGeometry(roundHead(.298,.409),6), '#f1a354',[0,1.262,1.054],undefined,1,1.43);
    g.box(.042,.745,.045,wood,[0,1.609,1.075]);
    g.box(.637,.046,.046,wood,[0,1.628,1.075]);
    g.box(.727,.052,.083,brass,[0,1.239,1.064]);
    b.merge(g,[0,0,0],sign * pi / 2);
    l.merge(light,[0,0,0],sign * pi / 2);

    // Lanterns stand on iron mounts above the cross-bars.
    for (const end of [-1,1]) {
      const z0 = end * 1.679;
      b.cyl(.067,.119,.295,iron,[x,.913,z0],undefined,8);
      b.cyl(.155,.112,.069,gold,[x,1.043,z0],undefined,8);
      b.cyl(.046,.158,.128,green,[x,1.361,z0],undefined,8);
      b.ball(.041,brass,[x,1.435,z0],1,6);
      l.cyl(.122,.107,.241,end < 0 ? '#fff1c4' : '#df370d',[x,1.184,z0],undefined,8,end < 0 ? 3.21 : 1.649);
      for (const k of [-1,1]) rail(b,[x + k * .122,1.017,z0],[x + k * .137,1.322,z0],.029,iron);
    }
    const u = sign * .231;
    b.extrude(roundHead(.221,.361),.228,green,[u,1.381,-1.347],undefined,0,6);
    l.add(new T.ShapeGeometry(roundHead(.169,.298),6),'#ffd68d',[u,1.409,-1.358],[0,pi,0],1,1.23);
    b.box(.039,.546,.051,wood,[u,1.664,-1.362]);
    b.box(.389,.039,.051,wood,[u,1.664,-1.362]);
  }
  b.box(1.131,.549,.358,wood,[0,1.063,1.504]);
  b.box(1.185,.113,.406,'#956239',[0,1.359,1.504]);
  for (const x of [-.369,.369]) b.box(.073,.669,.416,'#4d3125',[x,1.107,1.504]);
  b.box(.119,.148,.097,brass,[0,1.273,1.709]);
}

/** All four wheels share one draw. Integrate signed distance once when
 * the parent moves, so reflected views and paused frames add no spin. */
export class CarriageWheels extends T.InstancedMesh {
  private turn = 0;
  private prevX = Infinity;
  private prevZ = Infinity;
  private mount = new T.Matrix4();

  constructor() {
    const hub = new FleetPanels();
    hub.add(new T.TorusGeometry(.456,.048,6,20), iron, [0,0,0], [0,pi / 2,0]);
    hub.add(new T.TorusGeometry(.419,.031,5,20), gold, [0,0,0], [0,pi / 2,0]);
    for (let k = 0; k < 6; k++) hub.box(.041,.841,.029,brass,[0,0,0],[pi * k / 6,0,0]);
    hub.cyl(.091,.091,.159,wood,[0,0,0],[0,0,pi / 2],10);
    hub.cyl(.058,.058,.219,brass,[0,0,0],[0,0,pi / 2],10);
    super(hub.geometry(),carPaint(),4);
    this.castShadow = this.receiveShadow = true;
    this.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.reset();
    this.computeBoundingSphere();
  }

  private pose() {
    this.mount.makeRotationX(this.turn);
    for (let i = 0; i < 4; i++) {
      this.mount.setPosition(i < 2 ? -track : track, radius, i % 2 ? axle : -axle);
      this.setMatrixAt(i, this.mount);
    }
    this.instanceMatrix.needsUpdate = true;
  }

  reset() {
    this.prevX = this.prevZ = Infinity;
    this.turn = 0;
    this.pose();
  }

  override updateMatrixWorld(force?: boolean) {
    const body = this.parent;
    if (body && body.visible) {
      const { x,z } = body.position;
      const dx = x - this.prevX, dz = z - this.prevZ;
      const d = dx * dx + dz * dz;
      if (d > 0 && d < 16) {
        this.turn += (dx * Math.sin(body.rotation.y) + dz * Math.cos(body.rotation.y)) / radius;
        this.pose();
      }
      this.prevX = x;
      this.prevZ = z;
    }
    super.updateMatrixWorld(force);
  }
}
