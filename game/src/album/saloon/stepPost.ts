import * as T from 'three';
import { Builder, canvasTexture, enamel } from '../../core/builder';
import { ease, plate } from '../../core/joinery';
import type { Duty } from '../../manhattan/duty';

type Status = 'ready' | 'called' | 'open';
const legend = {
  ready:  ['PRESS TO', 'EXIT',   '#b6ded0', '#142e2b'],
  called: ['STOP', 'REQUESTED', '#ffce78', '#4c2718'],
  open:   ['WATCH YOUR', 'STEP', '#a4ffdb', '#10332c'],
};

/** The post lives in the fixed 150 mm rebate aft of the door. The
 * illuminated sign holds the request until the leaves are fully open. */
export class StepPost {
  private readonly type=canvasTexture(416,322,()=>{});
  private readonly lamp=new T.MeshBasicMaterial({map:this.type,toneMapped:false});
  private readonly pane=new T.PlaneGeometry(.121,.0936);
  private readonly rail:T.BufferGeometry;
  display?:Status;

  constructor(post:T.Group){
    const b=new Builder('indexed'),brass='#c49059',shadow='#5a3021',black='#162220';
    const along:[number,number,number]=[Math.PI/2,0,0];
    const x=0, y=.218, z=-.047;
    // The wool wrap ends just short of the two brass compression rings.
    b.cyl(.017,.017,1.47,brass,[x,-.095,z],undefined,20);
    b.cyl(.019,.019,.314,'#4b2c24',[0,-.296,z],undefined,20);
    for(const h of [-.827,-.471,-.129,.14,.303,.62]){
      b.cyl(.022,.022,.021,shadow,[x,h,z],undefined,20);
      b.cyl(.023,.023,.013,brass,[x,h,z],undefined,20);
    }
    for(const h of [-.799,.595]){
      b.cyl(.018,.017,.085,brass,[x,h,-.081],along,18);
      b.cyl(.029,.029,.029,black,[x,h,-.118],along,18);
    }
    ease(b,.05,.2,.039,.01,black,[x,y,z]);
    plate(b,.146,.128,.047,.019,shadow,[x,y,-.009]);
    plate(b,.143,.126,.017,.017,brass,[x,y,.014]);
    plate(b,.133,.115,.007,.014,black,[x,y,.023]);
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        b.cyl(.0021,.0029,.0024,brass,[s*.058,y+t*.051,.027],along,10);
      }
      b.box(.032,.0015,.002,brass,[0,y+s*.051,.027]);
    }
    this.rail=b.geometry();
    const bar=new T.Mesh(this.rail,enamel);
    bar.name='Front handrail and call lamp';
    const lamp=new T.Mesh(this.pane,this.lamp);
    lamp.position.set(0,y,.0275);
    lamp.name='Stop request · front door';
    post.add(bar,lamp);
    this.paint('ready');
  }

  private paint(state:Status){
    if(state===this.display)return;
    this.display=state;
    const [upper,lower,light,dark]=legend[state];
    const g=(this.type.image as HTMLCanvasElement).getContext('2d')!;
    const field=g.createLinearGradient(0,0,0,322);
    field.addColorStop(0,'#0b1817');field.addColorStop(.47,dark);field.addColorStop(1,'#071412');
    g.fillStyle=field;g.fillRect(0,0,416,322);
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=light;g.fillRect(13,10,390,8);g.fillRect(13,306,390,6);
    const waiting=state==='called';
    g.font=waiting?'bold 148px Arial, sans-serif':'bold 77px Arial, sans-serif';
    g.fillText(upper,208,waiting?110:81,385);
    g.shadowColor=light;g.shadowBlur=14;
    g.font=waiting?'bold 91px Arial, sans-serif':'bold 159px Arial, sans-serif';
    g.fillText(lower,208,waiting?238:215,391);
    g.shadowBlur=0;
    g.fillStyle='#0002';
    for(let i=0;i<322;i+=8)g.fillRect(0,i,416,1);
    this.type.needsUpdate=true;
  }

  update(d:Duty){
    const open=d.bus.locked && d.model.stepwells.front>=.99 && d.model.stepwells.frontTarget;
    this.paint(open?'open':d.relief.exitRequested?'called':'ready');
  }
  dispose(){
    this.type.dispose();this.lamp.dispose();this.pane.dispose();this.rail.dispose();
  }
}
