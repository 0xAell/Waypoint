import * as T from 'three'
import type {Builder} from '../../core/builder'
import {smooth} from '../../core/math'
import {FIFTH,MADISON} from '../../manhattan/line'
import {hoop,rod,stem,surface} from './forms'
import {tau,up,type Pin,type World} from './world'

const median=(FIFTH+MADISON)/2

/** Each avenue needs the spectacle on both sides of the vehicle.
 * Hold it back in the haze of the next avenue. At the two end turns,
 * transfer the light gradually over the middle of the cross street. */
export function orbitalLight(w:World,p:Pin){
  const {x,z}=w.site.focus
  const e=(p.assembly?.base??p.matrix).elements
  const across=(x-median)*(e[12]<median?-1:1)
  const distance2=(e[12]-x)**2+(e[14]-z)**2
  return smooth(-17,17,across)*(1-smooth(77*77,127*127,distance2))
}

/** Triplanar weather, a frozen cap and a thin sunlit atmospheric limb.
 * Camera and light are sampled in world space, while the geology turns
 * with the small planet. */
export function globe(w:World,pins:Pin[],rock:number,sand:number,air:number,ice:number,rotation=.013){
  const m=w.site.material(new T.ShaderMaterial({
    transparent:true,depthWrite:true,
    uniforms:{...w.brush,basalt:{value:new T.Color(rock)},desert:{value:new T.Color(sand)},
      rim:{value:new T.Color(air)},cap:{value:new T.Color(ice)}},
    vertexShader:/*glsl*/`
      varying vec3 pole,here,face;
      varying float veil;
      void main(){
        veil=instanceColor.r;
        pole=position;
        vec4 pos=instanceMatrix*vec4(position,1.);
        here=pos.xyz;
        face=mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 pole,here,face;
      varying float veil;
      uniform vec3 solar,cap,desert,basalt,rim,fogTone;
      uniform sampler2D field;
      uniform float fogRate,seconds;
      vec3 map(vec3 p,vec3 wt){
        return texture2D(field,p.yz).rgb*wt.x+texture2D(field,p.zx).rgb*wt.y+texture2D(field,p.xy).rgb*wt.z;
      }
      void main(){
        vec3 up=normalize(face),local=normalize(pole),toEye=cameraPosition-here;
        vec3 wt=pow(abs(local),vec3(3.));
        wt/=dot(wt,vec3(1.));
        vec3 shelf=map(local*.93+.43,wt);
        vec3 dust=map(local*5.67+shelf*.17,wt);
        vec3 chips=map(local*13.39+dust*.19,wt);
        float plane=abs(local.y);
        float swale=smoothstep(.29,.61,shelf.r*.63+dust.g*.26+chips.b*.11);
        float storm=smoothstep(.41,.79,shelf.g*.73+dust.b*.27);
        float permafrost=smoothstep(.76,.94,plane+shelf.b*.17-.077*dust.g);
        vec3 ground=mix(basalt,desert,swale)*(.44+.87*dust.r+.39*chips.r);
        ground=mix(ground,cap,permafrost);
        float tone=dot(normalize(up+.057*(dust-.5)),normalize(solar+vec3(-.53,.29,-.32)));
        float edge=pow(max(0.,1.-dot(up,normalize(toEye))),3.);
        float breeze=map(local*1.13+vec3(.012*seconds,0.,0.),wt).g;
        vec3 cloud=cap*storm*smoothstep(.31,.87,breeze)*.51;
        vec3 colour=(ground+cloud)*(.097+1.57*smoothstep(-.13,.91,tone));
        colour+=rim*edge*(.31+1.36*smoothstep(-.29,.41,tone));
        colour=mix(fogTone,colour,exp(-fogRate*fogRate*dot(toEye,toEye)*.63));
        gl_FragColor=vec4(colour,veil);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  const orbs=pins.map(p=>({...p,tint:new T.Color()}))
  w.piece('Turning planet',orbs,(_b,l)=>l.ball(1,0xffffff,[0,0,0],1,43),
    {far:193,cast:false,emission:m,motion:(w,o,_f,_i,p)=>{
      const veil=orbitalLight(w,p)
      if(veil<.004){o.scale.setScalar(0);return}
      p.tint!.setScalar(veil)
      o.rotation.set(.16,w.t*rotation,-.29,'ZXY')
    }})
}

const steel=0xaab5cb,ink=0x24253e
export function parabolic(b:Builder,l:Builder,r:number,trim:number,light:number,y=0,z=0){
  const face=(u:number,v:number):[number,number,number]=>{
    const a=u*tau
    return [Math.cos(a)*v*r,y+Math.sin(a)*v*r,z+v*v*r*.41]
  }
  surface(b,steel,32,7,face)
  hoop(b,trim,0,y,z+r*.411,r,r,.039*r,0,tau,1,29)
  for(let i=0;i<11;i++){
    const f=i/11
    stem(b,trim,t=>face(f,t),.013*r,7,4)
    if(i%3===0)rod(b,face(f,.89),[0,y,z+r*.711],.019*r,ink,5)
  }
  b.cyl(r*.131,r*.07,r*.211,ink,[0,y,z+r*.743],up,9)
  l.ball(r*.071,light,[0,y,z+r*.861],1,8,2.21)
}

export function collectors(b:Builder,l:Builder,x:number,y:number,z:number,trim:number,cell:number,hot:number,count=4){
  for(let j=0;j<count;j++){
    const a=x+(j-(count-1)*.5)*1.541
    b.box(1.47,4.71,.127,trim,[a,y,z])
    b.box(1.31,4.53,.14,cell,[a,y,z])
    for(let k=0;k<9;k++)b.box(1.31,.043,.169,steel,[a,y-1.961+.487*k,z])
    l.box(.047,4.43,.173,hot,[a,y,z],undefined,.919)
  }
}
