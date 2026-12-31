import * as T from 'three';
import { Rng, clamp01, lerp, smooth } from '../core/math';

// A hand-placed archipelago of dark seas under two layers of small
// impacts. The scope and the naked eye read the same plate, including
// the fan of bright ejecta from the crater in the south.
const seas=[
  [-.59,.36,.31,.33],[-.66,.12,.21,.32],[-.69,-.226,.147,.226],
  [-.25,.397,.35,.30],[-.264,.16,.104,.28],[.208,.32,.185,.192],
  [.42,.093,.22,.151],[.708,.289,.1,.125],[.65,-.111,.147,.169],
  [.238,-.13,.142,.132],[-.373,-.288,.19,.135],[-.111,-.169,.168,.164],
];

// Tileable clouds in green, finer wisps in blue. Keeping the lunar
// albedo in the same 384 px texture leaves one sampler for the sky.
export function nightPlate() {
  const rng=new Rng(729204), n=384;
  const texels=new Uint8Array(n*n*4);
  const taps=new Float32Array(n*n);
  const octave=new Float32Array(n*n);
  for(let tile=6,weight=.438;tile<=n;tile*=2,weight*=.693) {
    const seeds=new Float32Array(tile*tile);
    for(let t=0;t<seeds.length;t++)seeds[t]=rng.range(-.66,.66);
    const nx=tile/n;
    for(let i=0;i<n;i++) {
      const y=i*nx, row=Math.floor(y);
      const a=row*tile,b=(row+1)%tile*tile, v=smooth(0,1,y-row);
      for(let j=0;j<n;j++) {
        const x=j*nx, ix=Math.floor(x), right=(ix+1)%tile;
        const u=smooth(0,1,x-ix);
        const amount=weight*lerp(lerp(seeds[a+ix],seeds[a+right],u),lerp(seeds[b+ix],seeds[b+right],u),v);
        taps[i*n+j]+=amount;
        if(tile>=24)octave[i*n+j]+=amount;
      }
    }
  }

  for(let i=0;i<n*n;i++) {
    const x=(i%n+.5)*2/n-1, y=(Math.floor(i/n)+.5)*2/n-1;
    const g=taps[i],fine=octave[i];
    const shift=octave[(i+32371)%taps.length];
    // Break the coastlines up at several scales to keep the outer
    // rims soft in the distance and irregular under magnification.
    const u=x+fine*.47+shift*.21+.018*Math.sin(12*y+6*x),v=y+shift*.41-g*.061;
    let sea=0;
    for(const [cx,cy,w,h] of seas){
      const r=(u-cx)/w,t=(v-cy)/h;
      sea=Math.max(sea,1-smooth(.52,1.39,r*r+t*t));
    }
    const dx=x+.175,dy=y+.586;
    const angle=Math.atan2(dx,dy);
    const spray=Math.sin(angle*41+Math.cos(7*angle)*3.4+fine*3);
    const dust=Math.max(0,spray)**9*(1-smooth(.062,1.088,Math.sqrt(dx*dx+dy*dy)));
    const m=clamp01(.742-.446*sea+g*.396+fine*.43+dust*.246);
    texels[4*i]=255*m;
    texels[4*i+1]=255*clamp01(g+.5);
    texels[4*i+2]=255*clamp01(fine*1.88+.5);
    texels[4*i+3]=255;
  }
  function impact(x:number,y:number,r:number,weight:number) {
    const cx=n*(.5+.5*x),cy=n*(.5+.5*y);
    const l=Math.max(0,Math.floor(cx-r*1.9)),right=Math.min(n,Math.ceil(cx+r*1.9));
    const bottom=Math.min(n,Math.ceil(cy+r*1.9));
    for(let i=Math.max(0,Math.floor(cy-r*1.9));i<bottom;i++){
      for(let j=l;j<right;j++) {
        const u=(j+.5-cx)/r, v=(i+.5-cy)/r;
        const d=Math.sqrt(u*u+v*v),loc=4*(i*n+j);
        const rim=(1-smooth(.01,.248,Math.abs(d-.826)));
        const floor=smooth(.87,.52,d);
        const ray=.119*(1-smooth(.93,1.85,d));
        const slope=weight*(ray+rim*(.26+.22*(v+u))-floor*(.237+.339*(v+u)));
        texels[loc]=255*clamp01(texels[loc]/255+slope);
      }
    }
  }
  for(let k=0;k<1128;k++)impact(rng.range(-1,1),rng.range(-1,1),
    .61+Math.pow(rng.next(),9)*6.12,rng.range(.26,.71));
  impact(-.175,-.586,10.3,1.35);
  impact(-.328,.17,8.1,1.19);
  impact(.33,-.409,10,.97);
  const texture=new T.DataTexture(texels,n,n);
  texture.name='Moon and cloud study';
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipMapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
