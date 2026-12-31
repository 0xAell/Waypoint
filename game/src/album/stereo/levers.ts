import * as T from 'three';
import { Builder } from '../../core/builder';
import { Grip, gripOn } from '../../core/grip';
import { clamp01, smooth } from '../../core/math';

const half=Math.PI/2, right:[number,number,number]=[0,0,-half], front:[number,number,number]=[half,0,0];
const ivory='#fff0c3', steel='#fff1d5', copper='#a45b2f', gold='#f4b356', black='#1d1313';
const spread=.35, centre=.432, stem=.114, offset=.024;
const tilt=(t:number)=>-.62+t*1.25;

/** A plated gate on the case and a T-handle with a fluted grip.
 * The pawl rests below the arrow. Keep it clear of the adjacent keys
 * even as seen obliquely from the other end of the bus. */
function handle(side:number,gate:Builder){
  const x=side*spread;
  gate.box(.052,.176,.009,black,[x,centre,.006]);
  gate.box(.048,.172,.007,gold,[x,centre,.009]);
  gate.box(.042,.162,.006,'#5f1919',[x,centre,.011]);
  gate.box(.022,.132,.006,black,[x,centre,.012]);
  for(const d of [-1,1]){
    gate.box(.003,.16,.011,steel,[x+d*.021,centre,.012]);
    gate.cyl(.004,.004,.003,steel,[x,centre+d*.074,.015],front);
    gate.box(.006,.001,.002,copper,[x,centre+.074*d,.017],[0,0,.51*d]);
    gate.box(.009,.049,.026,copper,[x+.016*d,centre,.018]);
    gate.cyl(.019,.019,.012,gold,[x+.016*d,centre,offset],right,20);
    gate.cyl(.009,.009,.013,steel,[x+.017*d,centre,offset],right,18);
  }
  gate.cyl(.014,.014,.041,black,[x,centre,offset],right,20);

  const bar=new Builder('indexed');
  bar.cyl(.009,.008,stem,steel,[0,0,.5*stem],front,18);
  bar.cyl(.01,.012,.019,copper,[0,0,.026],front,18);
  for(const z of [.034,.085,.091])bar.cyl(.011,.011,.004,gold,[0,0,z],front,18);
  bar.cyl(.022,.022,.073,'#b4251f',[0,0,stem],right,28);
  for(const d of [-1,1]){
    bar.cyl(.024,.024,.006,gold,[d*.034,0,stem],right,28);
    bar.cyl(.022,.022,.004,black,[d*.039,0,stem],right,28);
    bar.cyl(.019,.019,.003,steel,[d*.041,0,stem],right,26);
    bar.ball(.011,gold,[d*.042,0,stem],[.4,1,1]);
    for(let i=0;i<4;i++){
      bar.cyl(.0228,.0228,.0016,'#7a1211',[d*(.018+i*.0033),0,stem],right,24);
    }
    bar.box(.018,.004,.0023,ivory,[0,d*.005,stem+.021],[0,0,-side*d*.7]);
  }
  return bar;
}

class Throw {
  readonly mesh:T.Mesh;
  private held=false;
  private elapsed=1;
  private initial=0;
  private bumped=false;
  value=0;
  constructor(public readonly side:number,gate:Builder,material:T.Material){
    this.mesh=handle(side,gate).mesh(material,false);
    this.mesh.name=side<0?'Previous rack · pull':'Next rack · pull';
    this.mesh.position.set(side*spread,centre,offset);
    this.pose(0);
  }
  get page(){return this.side<0?'<':'>'}
  private tip(t:number){
    return this.mesh.position.clone().add(new T.Vector3(0,-stem*Math.sin(tilt(t)),stem*Math.cos(tilt(t))));
  }
  private pose(value:number){
    this.value=value;
    this.mesh.rotation.x=tilt(value);
  }
  bump(){
    if(this.held)return;
    this.initial=this.value;
    this.elapsed=0;
    this.bumped=true;
  }
  step(dt:number,still:boolean) {
    if(this.held||this.elapsed>=.39)return;
    this.elapsed=still?.39:Math.min(.39,this.elapsed+dt);
    if(this.elapsed===.39)return this.pose(0);
    if(this.bumped && this.elapsed<.105){
      this.pose(this.initial+(1-this.initial)*smooth(0,.105,this.elapsed));
    }else{
      // Fast return spring and one quiet bounce on the upper bumper.
      const t=this.elapsed-(this.bumped?.105:0), k=15*t;
      this.pose((this.bumped?1:this.initial)*Math.exp(-k)*Math.abs(Math.cos(k*1.31)+.763*Math.sin(k*1.31)));
    }
  }
  grip(camera:T.Camera,event:PointerEvent,stop:()=>void,turn:(key:string)=>void) {
    const from=this.value;
    if(from>.75)return;
    const a=this.tip(from), b=this.tip(1);
    if(!gripOn(camera,this.mesh.parent!,event,a,b,Math.min(32,Math.max(12,innerHeight*.023))))return;
    return new Grip(a,b,t=>{
      if(!this.held)stop();
      this.held=true;
      this.pose(clamp01(from+(1-from)*t));
    },(amount,cancel)=>{
      this.held=false;
      this.elapsed=0;
      this.initial=this.value;
      this.bumped=false;
      if(!cancel&&amount>=.55)turn(this.page);
    });
  }
}

export class Levers {
  private readonly gate=new Builder('indexed');
  private readonly finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.29});
  readonly left=new Throw(-1,this.gate,this.finish);
  readonly right=new Throw(1,this.gate,this.finish);

  constructor(panel:T.Mesh){
    panel.add(this.gate.mesh(this.finish,false),this.left.mesh,this.right.mesh);
  }
  step(dt:number,still:boolean){
    this.left.step(dt,still);
    this.right.step(dt,still);
  }
  push(key:string){
    if(key==='<')this.left.bump();
    if(key==='>')this.right.bump();
  }
  grip(camera:T.Camera,event:PointerEvent,stop:()=>void,turn:(key:string)=>void){
    return this.left.grip(camera,event,stop,turn)??this.right.grip(camera,event,stop,turn);
  }
  contact(hits:T.Raycaster){
    if(hits.intersectObject(this.left.mesh,false).length)return '<';
    if(hits.intersectObject(this.right.mesh,false).length)return '>';
  }
}
