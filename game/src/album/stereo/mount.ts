import * as T from 'three';
import { Builder, enamel } from '../../core/builder';
import { plate } from '../../core/joinery';
import { StereoFace } from './face';
import type { AlbumFrame } from '../types';

const width = .328;
const height = width * 352/1024;
const brass = '#d0a569', leather = '#241b19';
function body() {
  const b = new Builder('indexed');
  plate(b,width+.022,height+.018,.074,.012,'#583322',[0,0,-.044],undefined,.004);
  plate(b,width+.013,height+.011,.006,.008,brass,[0,0,-.006],undefined,.002);
  plate(b,width+.006,height+.004,.004,.006,leather,[0,0,-.0025],undefined,.001);
  // Two rubber feet and flush bars that clamp to the receiver, outside
  // the standing passenger's head space. The cabinet backs stay opaque.
  for (const side of [-1,1]) {
    b.box(.033,.008,.046,leather,[side*.126,-.067,-.039]);
    b.box(.018,.022,.042,'#3e3732',[side*.114,.069,-.048]);
    b.box(.011,.018,.002,brass,[side*.114,.069,-.026]);
    b.box(.002,.096,.063,brass,[side*.175,0,-.044]);
    for(let j=0;j<7;j++) b.box(.003,.006,.043,leather,[side*.176,(j-3)*.012,-.048]);
  }
  for (const x of [-.092,.092]) {
    b.cyl(.012,.013,.008,'#815533',[x,-.036,.003],[Math.PI/2,0,0],16);
    b.cyl(.010,.010,.006,brass,[x,-.036,.008],[Math.PI/2,0,0],16);
    b.box(.0015,.006,.001,leather,[x,-.03,.011]);
  }
  return b.geometry();
}

/** A single transport with wired remote heads. No animation textures or
 * listeners are duplicated as passengers move between rows. */
export class CabinetRadio {
  readonly dial = new StereoFace();
  private readonly texture = new T.CanvasTexture(this.dial.canvas);
  private readonly film = new T.MeshBasicMaterial({map:this.texture, toneMapped:false});
  private readonly receivers: T.InstancedMesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  private readonly hardware: T.InstancedMesh<T.BufferGeometry,typeof enamel>;
  private readonly ray = new T.Raycaster();
  private readonly cursor = new T.Vector2();

  constructor(parent:T.Group, monitors:T.Matrix4[]) {
    const stations = monitors.map(p=>p.clone().multiply(new T.Matrix4().makeTranslation(0,-.214,-.005)));
    // The dashboard copy sits on the right-hand windscreen plinth and
    // faces the driver. Keep the clipboard and the boarding step clear.
    stations.push(new T.Matrix4().makeRotationFromEuler(new T.Euler(-.22,-.685,0,'YXZ'))
      .setPosition(.299,1.338,-5.307));
    this.receivers = new T.InstancedMesh(new T.PlaneGeometry(width,height),this.film,stations.length);
    this.hardware = new T.InstancedMesh(body(),enamel,stations.length);
    this.texture.colorSpace=T.SRGBColorSpace;
    this.texture.anisotropy=4;
    this.receivers.name='Line 13 · illuminated stereo';
    this.hardware.name='Walnut cassette cabinets';
    stations.forEach((m,i)=>{
      this.receivers.setMatrixAt(i,m);
      this.hardware.setMatrixAt(i,m);
    });
    this.ray.far=2.65;
    parent.add(this.receivers, this.hardware);
    this.update(null,true);
  }
  update(frame: AlbumFrame | null,reduced:boolean) {
    if (this.dial.paint(frame,reduced)) this.texture.needsUpdate=true;
  }
  hit(camera:T.PerspectiveCamera,x:number,y:number,glass:T.Object3D[]) {
    this.cursor.set(2*x/innerWidth-1,1-2*y/innerHeight);
    this.ray.setFromCamera(this.cursor,camera);
    return this.ray.intersectObjects([this.receivers,this.hardware,...glass],false).length>0;
  }
  dispose(){
    for(const object of [this.receivers,this.hardware]){
      object.removeFromParent();
      object.geometry.dispose();
      object.dispose();
    }
    this.texture.dispose();
    this.film.dispose();
  }
}
