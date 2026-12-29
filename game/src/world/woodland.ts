import * as T from 'three';
import { Builder } from '../core/builder';
import { Rng } from '../core/math';
import type { Point } from './craft';

const up = new T.Vector3(0,1,0);
const tau = Math.PI * 2;

function limb(b:Builder, root:Point, end:Point, width:number, tip:number, bark:string){
  const a = new T.Vector3(...root), v = new T.Vector3(...end).sub(a);
  const length=v.length();
  const branch = new T.CylinderGeometry(tip,width,length,width>.18?7:4,1,true);
  branch.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  a.addScaledVector(v,length/2);
  b.add(branch,bark,[a.x,a.y,a.z]);
}

/** Flat, creased leaves cut from tinted card. Keep the sunward face up so
 * that the two folded edges of each individual bough catch different light. */
export class Sprays {
  private vertices:number[]=[];
  private tints:number[]=[];
  private tint=new T.Color();
  leaf(a:Point,b:Point,c:Point,ink:string,light=1) {
    const y=(b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
    if(y>0)this.vertices.push(...a,...b,...c);
    else this.vertices.push(...a,...c,...b);
    const {r,g,b:blue}=this.tint.set(ink).multiplyScalar(light);
    for(const factor of [.67,1,1]) this.tints.push(r*factor,g*factor,blue*factor);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.tints,3));
    g.computeVertexNormals();
    return g;
  }
  finish(b:Builder) {
    if(b.empty)return this.geometry();
    const src=b.geometry().attributes;
    // Preserve the trunk's smooth, tapered normals, while retaining a
    // single draw per tile for both trunk and crown.
    const mesh=this.geometry();
    for(const name of ['position','normal','color']){
      const old = mesh.attributes[name].array;
      const data = new Float32Array(old.length + src[name].array.length);
      data.set(old);data.set(src[name].array,old.length);
      mesh.setAttribute(name,new T.BufferAttribute(data,3));
    }
    return mesh;
  }
}

function spruce() {
  const trunk = new Builder(), branch = new Builder();
  const crown=new Sprays(), tips=new Sprays(), rng=new Rng(45191);
  limb(trunk,[0,-.28,0],[.13,7.21,0],.25,.052,'#775342');
  const layers = ['#23473e','#2d5045','#305b50','#396557','#447766','#508372','#5c8d79'];
  for(let row=0;row<layers.length;row++){
    const c=layers[row];
    const y=1.12+row*1.14, radius=2.16-row*.297;
    const count = row>3 ? 6 : 8;
    const points:Point[]=[];
    const offset=rng.range(0,tau);
    const axis:Point=[.029*y,y+1.86 + (row === 6 ? .13 : .105*row),0];
    for(let i=0;i<count;i++){
      const a=offset+tau*i/count, r=radius*rng.range(.53,.79);
      points.push([Math.cos(a)*r+axis[0],y+rng.range(.13,.68),Math.sin(a)*r]);
    }
    for(let i=0;i<count;i++){
      const a=offset+tau*(i+.5)/count;
      const r=radius*rng.range(.8,1.15),ux=Math.cos(a),uz=Math.sin(a);
      const tip:Point=[axis[0]+r*ux,y+rng.range(-.31,.25),r*uz];
      const shade=rng.range(.76,1.08);
      crown.leaf(axis,points[i],tip,c,shade);
      crown.leaf(axis,tip,points[(i+1)%count],c,.81*shade);
      // Individual drooping, forked boughs break up the skyline at the
      // roadside. The same undercoat remains visible between the needles.
      const root:Point=[axis[0]+ux*r*.36,axis[1]-.55,uz*r*.36];
      for (const sign of [-1,1]){
        const spread=(k:number,h:number,l:number):Point=>[
          axis[0]+ux*r*k-uz*r*l*sign,h,uz*r*k+ux*r*l*sign,
        ];
        const a=spread(.88,tip[1]+.23,.04);
        const b=spread(.59,y+.23,.35);
        const d=spread(rng.range(.85,1.09),y+rng.range(-.36,.06),.274);
        const e=spread(1.07,tip[1]-.11,.126);
        tips.leaf(root,a,b,c,shade*.88);
        tips.leaf(a,d,b,c,shade*.96);
        tips.leaf(a,tip,e,layers[Math.min(6,row+1)],shade);
      }
      if(row<3 && i%2===0)limb(branch,[axis[0],y+.71,0],[axis[0]+ux*r*.85,y+.07,uz*r*.85],.069,.014,'#624c40');
    }
  }
  for(let j=0;j<6;j++){
    const a=tau*j/6;
    limb(branch,[0,.31,0],[Math.cos(a)*.57,-.03,Math.sin(a)*.57],.11,.049,'#675144');
  }
  return [crown.finish(trunk),tips.finish(branch)] as const;
}

function maple(){
  const tree=new Builder(), detail=new Builder();
  const autumn=['#755337','#8c6139','#915d39','#a57940','#906842','#aa7940'];
  const leaves=['#4d653f','#5f7347','#78884c','#839250','#708444','#9b9a55'];
  const rng=new Rng(1951);
  limb(tree,[0,-.27,0],[.11,3.76,.08],.29,.092,'#735441');
  for(let i=0;i<7;i++){
    const a=i*2.4, r=i===6?.09:rng.range(.65,1.32), y=i===6?5.15:rng.range(3.5,4.65);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const c=(i===3||i===4)?autumn:leaves;
    if(i<5)limb(tree,[0,1.73+i*.155,0],[x,y,z],.106,.032,'#654b39');
    tree.add(new T.IcosahedronGeometry(rng.range(.99,1.41)),rng.pick(c),[x,y,z],[i*.18,a,.17],[1,.86,1]);
    for(let j=0;j<4;j++){
      const t=tau*j/4+a;
      detail.add(new T.IcosahedronGeometry(rng.range(.325,.67)),rng.pick(c),
        [x+Math.cos(t)*.84,y+rng.range(-.51,.68),z+Math.sin(t)*.84],[.42,t,.73],[1,.9,1]);
    }
  }
  return [tree.geometry(),detail.geometry()] as const;
}

/** Bare ash trees along St Agnes. Let the branch fork and taper all the way
 * out to the twigs rather than terminating as straight cut cylinders. */
function ash(){
  const tree = new Builder(), sprig = new Builder();
  const bark='#63554f',rng=new Rng(272);
  limb(tree,[0,-.26,0],[-.11,2.14,.094],.31,.189,bark);
  limb(tree,[-.11,2.1,.094],[.38,3.67,-.21],.204,.127,bark);
  limb(tree,[.38,3.62,-.21],[.16,5.11,.056],.136,.058,bark);
  for(let i=0;i<8;i++){
    const h=i*.38+2.029, a=2.44*i;
    const base:Point=h<3.66?[-.11+(h-2.1)*.29,h,.09-(h-2.13)*.21]:[.38-(h-3.6)*.16,h,-.2+(h-3.65)*.17];
    const next=(v:Point,dir:number,len:number,dy:number):Point=>[v[0]+Math.cos(dir)*len,v[1]+dy,v[2]+Math.sin(dir)*len];
    const elbow=next(base,a,rng.range(.39,1.16),rng.range(.2,1.04));
    const joint=next(elbow,a+rng.range(-.69,.69),rng.range(.33,.67),rng.range(.31,1.1));
    limb(tree,base,elbow,.105,.063,bark);
    limb(tree,elbow,joint,.065,.021,bark);
    for(const sign of [-1,1]){
      const bud=next(elbow,a+sign*.77,.52,rng.range(.48,.9));
      limb(sprig,elbow,bud,.052,.021,bark);
      limb(sprig,bud,next(bud,a+sign*.5,.28,.61),.026,.005,bark);
      limb(sprig,joint,next(joint,a+sign*.62,.47,.48),.029,.005,bark);
    }
  }
  return [tree.geometry(),sprig.geometry()] as const;
}

export const canopies = () => [spruce(),maple(),ash()];

export function foliage() {
  const mat = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile = shader => {
    // Diffuse light scattered back through the coloured leaves. Darken the
    // trunk naturally without crushing the deep blue shadows in the woods.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = 1. - abs(dot(normal, normalize(vViewPosition)));
      outgoingLight += diffuseColor.rgb * vec3(.103,.122,.162) * (.72 + .84*rim*rim);
      // The waxy leaf scatters a headlamp across both faces.
      outgoingLight /= 1. + .46 * max(0., outgoingLight.g - .096);
      #include <opaque_fragment>
    `);
  };
  mat.customProgramCacheKey=()=> 'waypoint-forest-canopy';
  return mat;
}
