import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { smooth } from '../core/math';
import { sides, type Point, type Sculpt } from '../passengers/sculpt';
import { box, welt, type Detail } from './handcraft';

const { PI, cos, sin } = Math;
const ink='#283436', lacquer='#7d3030', cream='#f7d796', brass='#d09345';
const copper='#cb6b36', oak='#75422a', glass='#ffca69', tea='#8c4620';

export const counter = -.624;
export const spout: Point = [-.226,.044,0];
export const pourAt: Point = [-.167,1.204,-.467];

/** Thin wisps break up under the awning. One small painted texture serves
 * the vent and the cup. Both disappear before they shrink to a few pixels. */
export class TeaSteam {
  readonly group=new T.Group();
  private readonly vent: T.Sprite;
  private readonly cup: T.Sprite;

  constructor() {
    const map=canvasTexture(112,176,(g,w,h)=>{
      const image=g.createImageData(w,h);
      for(let j=0;j<h;j++){
        const v=1-j/(h-1);
        const centre=.5+v*.093*sin(8.54*v)+.018*sin(v*17.6);
        const veil=.039+.137*v*v;
        const taper=smooth(0,.14,v)*smooth(1,.31,v);
        for(let i=0;i<w;i++){
          const u=(i/w-centre)/veil;
          const strand=.521*sin(v*18.417)+.216*cos(u*1.97+v*11);
          const density=.476*Math.exp(-u*u*.517)+.483*Math.exp(-3.763*(u-strand)**2);
          const k=(j*w+i)*4;
          image.data[k]=255;
          image.data[k+1]=244;
          image.data[k+2]=229;
          image.data[k+3]=255*taper*density;
        }
      }
      g.putImageData(image,0,0);
    });
    const plume=(x:number,y:number,z:number)=>{
      const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}));
      sprite.center.set(.5,.024);
      sprite.position.set(x,y,z);
      this.group.add(sprite);
      return sprite;
    };
    this.vent=plume(.572,1.441,counter-.057);
    this.cup=plume(pourAt[0],1.054,pourAt[2]);
    this.group.visible=false;
  }

  rise(root: T.Object3D, t: number, d2: number) {
    this.group.visible=true;
    this.group.position.copy(root.position);
    this.group.quaternion.copy(root.quaternion);
    const fade=smooth(23*23,12*12,d2);
    this.vent.scale.set(.319,.418+.058*sin(t*2.413),1);
    this.vent.material.rotation=.114*cos(1.376*t)-.09;
    this.vent.material.opacity=fade*(.168+.043*sin(t*2.7));
    this.cup.scale.set(.187,.263+.045*cos(1.836*t),1);
    this.cup.material.rotation=.175*sin(1.872*t)+.116;
    this.cup.material.opacity=fade*(.127+.043*sin(t*1.724));
  }
}

function wheel(b:Sculpt, z:number, detail:Detail) {
  const n = [8,12,18][detail];
  const x=.406;
  b.rim(ink,[x,.289,z],.264,.264,.025,n);
  if(detail)b.rim(brass,[x,.289,z],.233,.233,.013,n);
  for(let i=0;i<n;i+=2){
    const a=i*PI/n;
    const dx=.253*sin(a), dy=.253*cos(a);
    welt(b,oak,[x+dx,.289+dy,z],[x-dx,.289-dy,z],.012);
  }
  b.bead(brass,[x,.289,z],[.059,.059,.051],detail?8:5);
}

function canopy(b:Sculpt, detail:Detail) {
  const count=9;
  for(let i=0;i<count;i++){
    const dye = i%2 ? cream : lacquer;
    const x=(i/count-.5)*1.92, width=1.92/count;
    for(const inside of [false,true]) {
      b.grid(dye,1,detail?5:2,(u,v)=>[x+width*u,2.332-.213*(2*v-1)**2,-.085+.799*(2*v-1),inside?.51:.99],false,inside);
    }
    b.grid(dye,detail?6:2,1,(u,v)=>[x+width*u,2.12-(1-v)*(.123+.039*sin(PI*u)),-.884,.76+.24*v]);
  }
  for(const side of sides){
    const x=side*.771;
    welt(b,oak,[x,.912,.195],[x,2.305,.195],.027,6);
    welt(b,oak,[x,2.064,-.857],[x,2.064,.656],.031,6);
    b.stroke(oak,[[x,2.066,-.849,.031],[x,2.279,-.476,.026],[x,2.321,-.081,.024],
      [x,2.266,.357,.024],[x,2.065,.654,.03]],10,4);
    welt(b,oak,[x,1.839,.195],[x,2.064,-.334],.022);
    if(detail){
      box(b,brass,[x,1.192,.195],[.072,.078,.072]);
      box(b,ink,[x,1.905,-.521],[.132,.04,.134]);
      box(b,ink,[x,1.743,-.521],[.131,.024,.134]);
      b.light(.98,()=>box(b,glass,[x,1.821,-.521],[.108,.141,.113]));
      welt(b,ink,[x,1.94,-.521],[x,2.057,-.521],.012);
    }
  }
}

function urn(b:Sculpt, detail:Detail) {
  const n = detail===2?14:8;
  b.loft(ink,[[0,.146,.146],[.089,.127,.127],[.141,.092,.092]],n);
  b.surface(.29,.077,()=>{
    b.loft(copper,[[.103,.051,.051],[.149,.131,.131],[.284,.158,.158],[.403,.147,.147],[.426,.123,.123],[.455,0,0]],n);
    b.loft(brass,[[.409,.153,.153],[.421,.153,.153],[.461,.05,.05],[.478,.037,.037],[.481,0,0]],n);
    if(detail) {
      b.loft(brass,[[.164,.136,.136],[.177,.14,.14]],n);
      b.stroke(brass,[[0,.206,-.144,.017],[0,.197,-.211,.016],[0,.141,-.216,.014]],5,5);
      welt(b,brass,[0,.181,-.193],[0,.253,-.193],.009,6);
      welt(b,ink,[-.031,.257,-.193],[.031,.257,-.193],.008,6);
      b.loft(brass,[[.428,.016,.016,0,.078],[.492,.013,.013,0,.078]],7);
      for(const d of sides)b.rim(ink,[d*.153,.296,0],.051,.069,.013,9);
    }
  },.23);
  if(detail)b.bead(ink,[0,.49,0],.029,6);
}

/** The trolley, canopy and attendant share a skin and fall away together. */
export function trolley(b:Sculpt, detail:Detail) {
  b.place([0,0,counter],[0,0,0],()=>{
    box(b,oak,[0,.354,0],[1.54,.127,.578]);
    box(b,lacquer,[0,.636,0],[1.569,.541,.617]);
    box(b,brass,[0,.881,0],[1.59,.048,.643]);
    box(b,cream,[0,.926,0],[1.702,.05,.716]);
    for(const side of sides){
      const z=.349*side;
      wheel(b,z,detail);
      box(b,oak,[-.639,.171,z*.719],[.077,.342,.076]);
      welt(b,oak,[-.694,.816,z*.644],[-1.014,.925,z*.644],.027);
      if(detail)box(b,brass,[side*.744,.603,-.321],[.031,.508,.032]);
    }
    welt(b,ink,[-1.014,.925,-.24],[-1.014,.925,.24],.029,6);
    if(detail){
      // A painted cup leaves the shop's illuminated fascia legible overhead.
      box(b,cream,[-.296,.608,-.324],[.77,.343,.027]);
      box(b,ink,[-.296,.608,-.34],[.746,.318,.024]);
      b.loft(cream,[[.518,.085,.018,-.351,-.303],[.569,.124,.019,-.351,-.303],[.651,.139,.016,-.351,-.303]],10);
      b.rim(cream,[-.151,.601,-.365],.044,.039,.009,12);
      box(b,cream,[-.289,.501,-.365],[.348,.014,.011]);
      for(const dx of [-.064,0,.064]) {
        const x=-.304+dx;
        b.stroke(cream,[[x,.674,-.362,.005],[x-.012,.705,-.362,.007],[x+.009,.743,-.362,.004]],5,4);
      }
    }
    canopy(b,detail);
    b.place([.494,.951,-.057],[0,0,0],()=>urn(b,detail));
    if(detail)for(let i=0;i<3;i++) {
      const x=-.638+i*.131;
      const top=1.114+.027*(i%2);
      b.loft(i%2?lacquer:cream,[[.951,.053,.053,-.061,x],[top,.053,.053,-.061,x],[top+.006,0,0,-.061,x]],8);
      b.loft(brass,[[top-.02,.056,.056,-.061,x],[top,.056,.056,-.061,x],[top+.009,0,0,-.061,x]],8);
      if(detail===2) {
        b.bead(oak,[x,top+.011,-.061],.016,6);
        box(b,i%2?cream:ink,[x,1.037,-.115],[.067,.052,.009]);
        b.bead(brass,[x,1.037,-.123],[.011,.021,.003],5,.463);
      }
    }
  });
  b.place([pourAt[0],.951,pourAt[2]],[0,0,0],()=>{
    b.loft(cream,[[0,.042,.042],[.102,.057,.057],[.111,.054,.054],[.106,.05,.05]],10);
    b.loft(tea,[[.095,.052,.052],[.095,0,0]],10);
    if(detail){
      b.rim(cream,[-.063,.059,0],.034,.029,.008,9);
      b.loft(lacquer,[[.077,.056,.056],[.093,.058,.058]],10);
    }
  });
}

export function pot(b:Sculpt, detail:Detail) {
  const n=detail===2?12:7;
  b.loft('#4b8480',[[-.109,.067,.067],[-.06,.105,.105],[.026,.108,.108],[.073,.073,.073],[.077,0,0]],n);
  b.loft(brass,[[.068,.084,.084],[.081,.081,.081],[.101,.026,.026],[.109,0,0]],n);
  b.stroke('#3b6863',[[-.065,-.037,0,.042],[-.141,-.022,0,.03],[-.193,.033,0,.018],[...spout,.016]],detail?7:4,6);
  b.rim(oak,[.112,-.005,0],.061,.076,.013,detail?12:6);
  if(detail)b.bead(ink,[0,.108,0],.022,6);
}
