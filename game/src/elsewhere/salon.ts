import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import type {Pen} from './lettering'
import type {Site} from './site'

const oak='#614532',gilt='#d5a061',brass='#ab763f',umber='#382323',ebony='#211b20'
const lamps=['#fff0b9','#ffe8ba','#ffcf86','#f6d39f']
const cloth=['#8f3425','#8f4828','#3f5e4c','#544c5f','#602c29','#33404c']
const globes=['#ffffd6','#ffe396','#cd834d','#743b2e']

function oval(g:Pen,x:number,y:number,w:number,h:number,c:string,angle=0){
  g.fillStyle=c
  g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fill()
}
function paint(g:Pen,x:number,y:number,w:number,h:number,c:string){
  g.fillStyle=c;g.fillRect(x,y,w,h)
}
function panel(g:Pen,x:number,y:number,w:number,h:number,c:string){
  paint(g,x,y,w,h,umber)
  paint(g,x+2,y+2,w-4,h-4,brass)
  paint(g,x+3,y+3,w-6,h-6,c)
}

function room(g:Pen,rng:Rng,i:number){
  const glow=g.createRadialGradient(81,32,4,80,49,119)
  glow.addColorStop(0,lamps[i%4])
  glow.addColorStop(.48,['#d8a265','#ecc08b','#d4ac74'][i%3])
  glow.addColorStop(1,'#644530')
  g.fillStyle=glow;g.fillRect(0,0,160,160)
  for(let k=0;k<32;k++)paint(g,k*5,0,1,160,'#9542212f')
  paint(g,0,0,160,9,oak)
  paint(g,0,9,160,4,gilt)
  paint(g,0,110,160,50,oak)
  paint(g,0,108,160,3,gilt)
  for(let k=-1;k<5;k++)panel(g,20+32*k,117,29,35,'#583324')
  if(i===7)return
  if(i===3||i===4){
    for(const x of [6,85]){
      panel(g,x,27,68,139,oak)
      panel(g,x+7,35,54,73,'#4d2d22')
      panel(g,x+7,113,54,41,'#4d2d22')
      oval(g,x+33,67,12,21,'#ecd79a')
      oval(g,x+33,67,10,19,'#885635')
      oval(g,x+33,69,8,14,'#deb16b')
      paint(g,x+(x===6?52:13),101,3,15,gilt)
    }
    panel(g,66,6,27,17,ebony)
    for(let j=0;j<4;j++)paint(g,71+j*5,12,2,5,gilt)
  }else if(i===0||i===5){
    for(const x of [5,82]){
      panel(g,x,19,72,141,ebony)
      for(let k=0;k<5;k++){
        const y=46+k*22
        let u=x+4
        while(u<x+63){
          const w=rng.int(3,7),h=rng.range(11,20)
          paint(g,u,y-h,w,h,rng.pick(cloth))
          paint(g,u,y-h+4,w,1,gilt)
          paint(g,u,y-4,w,1,gilt)
          u+=w+1
        }
        paint(g,x+2,y,69,3,oak)
      }
    }
  }else{
    const left=i===6?49:i===1?18:66
    const w=i===1?113:56
    panel(g,left,31,w,67,ebony)
    paint(g,left+5,36,w-10,57,'#694939')
    if(i===1){
      paint(g,left+5,36,w-10,40,'#aca884')
      oval(g,96,54,11,11,'#f8ce88')
      for(let j=0;j<7;j++)oval(g,left+16+j*13,75,12,rng.range(7,17),j%2?'#695237':'#7b7448')
      paint(g,left+5,79,w-10,14,'#405460')
      paint(g,70,81,29,3,'#d99048')
    }else{
      oval(g,left+28,84,20,8,'#3e2922')
      oval(g,left+28,61,11,21,'#d69364')
      oval(g,left+24,55,11,15,'#412222')
      oval(g,left+34,60,2,2,ebony)
      oval(g,left+27,76,8,4,'#e7c18a')
    }
  }
}

function furniture(g:Pen,rng:Rng,i:number){
  const offset=i%2===0?106:45
  const curtain=rng.pick(cloth)
  if(i===4||i===5){
    panel(g,13,107,135,57,oak)
    for(const x of [24,67,111])panel(g,x,115,31,37,'#492b20')
    paint(g,9,104,142,6,umber)
    paint(g,9,104,142,2,gilt)
    if(i===4){
      paint(g,48,94,50,10,ebony)
      oval(g,73,86,8,11,'#d29158')
      oval(g,73,81,9,6,'#282122')
      paint(g,61,77,24,3,oak)
      oval(g,72,100,14,5,'#323445')
      oval(g,78,86,2,1,ebony)
      paint(g,69,97,8,7,gilt)
      oval(g,34,100,7,4,gilt)
      paint(g,33,95,2,4,umber)
    }else{
      for(let j=0;j<7;j++){
        const x=64+j*12,h=rng.range(8,18)
        paint(g,x,105-h,10,h,rng.pick(cloth))
        paint(g,x+4,105-h,2,h,gilt)
      }
    }
    const x=i===4?119:39
    paint(g,x-1,75,3,27,brass)
    oval(g,x,103,11,3,umber)
    oval(g,x,74,19,8,'#315040')
    oval(g,x,78,17,4,'#fff1b0')
  }else if(i===3||i===6){
    const x=i===3?108:43
    const y=i===3?77:48
    for(let j=0;j<25;j++){
      const u=rng.range(-35,35)
      const v=rng.range(y,y+39)
      g.beginPath();g.strokeStyle='#554528';g.lineWidth=1.7
      g.moveTo(x,136);g.quadraticCurveTo(x+u*.3,v-6,x+u,v);g.stroke()
      const green=rng.pick(['#213c1a','#355227','#554828','#272e1e'])
      oval(g,x+u,v,4,16,green,u*.041)
      oval(g,x+u+1,v,.72,13,'#bfa353',u*.041)
    }
    paint(g,x-13,128,26,32,'#79432a')
    paint(g,x-16,126,32,7,'#ae6b33')
    paint(g,x+5,134,4,23,'#552b23')
  }else{
    g.save();g.translate(0,38.4);g.scale(1,.76)
    for(const [x,y] of [[44,98],[112,108]]){
      const hue=rng.pick(cloth)
      const felt=g.createRadialGradient(x-4,y-5,3,x,y,26)
      felt.addColorStop(0,'#946143')
      felt.addColorStop(.46,hue)
      felt.addColorStop(1,'#2a1919')
      for(const side of [-1,1])paint(g,x+side*16-2,142,5,19,umber)
      g.fillStyle=felt
      g.beginPath();g.ellipse(x,y,22,18,0,0,6.29);g.fill()
      g.fillRect(x-22,y,44,145-y)
      paint(g,x-17,137,34,5,hue)
      for(const side of [-1,1]){
        const u=x+side*21
        oval(g,u,y+19,6,17,umber)
        oval(g,u,y+15,5,14,hue)
        oval(g,u,y+9,3,4,brass)
      }
      oval(g,x,y+20,17,5,ebony)
      oval(g,x,y+22,17,4,'#99563d')
      for(let j=0;j<5;j++)oval(g,x+(j-2)*7,y-4,1,1,umber)
    }
    g.restore()
  }
  for(const sign of [-1,1]){
    const deep=rng.int(9,22)
    for(let k=0;k<deep;k++){
      const twist=Math.sin(k*1.13)
      const x=(sign===1?0:160)+sign*k
      paint(g,x,0,2,160,curtain)
      paint(g,x,0,2,160,twist>.8?'#ffc9893c':twist<0?'#3218105a':'#44211030')
    }
  }
  paint(g,offset-1,0,2,32,umber)
  for(let k=0;k<4;k++)oval(g,offset,34,15-k*2.8,11-k*2.1,globes[3-k])
  paint(g,offset-12,23,24,4,umber)
  paint(g,offset-16,31,32,2,brass)
}

function porter(g:Pen){
  oval(g,80,90,6,8,'#7a4b31')
  oval(g,80,86,7,6,ebony)
  paint(g,73,81,15,7,'#272026')
  paint(g,73,84,17,2,gilt)
  oval(g,86,89,2,1,ebony)
  oval(g,80,108,12,12,'#211d24')
  paint(g,70,106,20,24,'#251d26')
  for(let k=0;k<4;k++)paint(g,85,104+k*6,2,2,gilt)
  paint(g,70,116,20,2,'#bc8631')
  for(const sign of [-1,1]){
    const x=80+sign*7
    oval(g,x,141,4,21,ebony,-sign*.231)
    oval(g,x+sign*4+3,157,6,3,ebony)
    oval(g,x+sign*5,115,3,14,ebony,-sign*.22)
  }
  panel(g,85,129,24,17,umber)
  paint(g,95,130,4,5,brass)
}

/** Top half for rear or side walls. Lower half is alpha-cut scenery
 * at different depths. Inset lookups reduce bleeding between tiles. */
export function salon(site:Site){
  const map=site.texture(canvasTexture(640,640,g=>{
    for(let i=0;i<16;i++){
      const rng=new Rng(1915+i)
      g.save()
      g.translate((i%4)*160,Math.floor(i/4)*160)
      g.beginPath();g.rect(0,0,160,160);g.clip()
      if(i<8)room(g,rng,i)
      else if(i===15)porter(g)
      else furniture(g,rng,i-8)
      g.restore()
    }
  }))
  map.anisotropy=2
  return map
}

export const roomView=/*glsl*/`
  uniform sampler2D suite;
  uniform float seconds;
  vec4 salonTile(float tile,vec2 xy,vec2 dx,vec2 dy){
    vec2 block=vec2(mod(tile,4.),3.-floor(tile*.25));
    vec2 uv=(block+.022+.956*clamp(xy,0.,1.))*.25;
    return textureGrad(suite,uv,dx*.25,dy*.25);
  }
  // Front wall normal is +Z. UV is measured from the floor on the
  // inside of this window, with ray advancing one unit to the back.
  vec3 roomView(vec2 uv,vec2 ray,float decor,float style,float pass,
    vec2 dx,vec2 dy,bool hall){
    vec2 dist=(.5-sign(ray)*(uv-.5))/max(vec2(.0001),abs(ray));
    float depth=clamp(min(dist.x,dist.y),.0,1.);
    vec2 hit=uv+depth*ray;
    bool rear=depth>.9999;
    bool wall=dist.x<dist.y;
    vec2 coord=rear?hit:vec2(depth,hit.y);
    vec3 radiance=salonTile(rear?decor:7.,coord,dx,dy).rgb;
    if(!rear&&!wall){
      float stone=step(1.,mod(floor(hit.x*7.)+floor(depth*7.),2.));
      vec3 marble=mix(vec3(.34,.187,.107),vec3(.094,.052,.02),stone*.79);
      vec3 stucco=vec3(.86,.546,.25)*(.86-.33*length(vec2(hit.x,depth)-.5));
      radiance=ray.y<0.?marble:stucco;
    }
    radiance*=.53+.62*depth;
    if(hall&&depth>.63){
      vec2 person=uv+ray*.63;
      float phase=seconds*(.043+fract(pass*14.)*.029)+pass;
      float swing=fract(phase)*5.-2.5;
      person.x+=swing*sign(fract(phase*.5)-.5);
      float heel=sin(phase*237.);
      person.y+=.007*abs(heel);
      person.x+=.05*heel*max(0.,.22-person.y);
      if(abs(person.x-.5)<.21){
        vec4 guest=salonTile(15.,person,dx,dy);
        radiance=mix(radiance,guest.rgb,guest.a);
      }
    }
    if(depth>.297){
      vec2 scene=uv+.297*ray;
      vec4 object=salonTile(style+8.,scene,dx,dy);
      radiance=mix(radiance,object.rgb*1.63,object.a*smoothstep(.297,.34,depth));
    }
    return radiance;
  }
`

export function parlor(site:Site,map:T.Texture){
  const mat=site.material(new T.MeshBasicMaterial())
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u,{suite:{value:map}})
    const vary='varying vec3 ray,footprint,decoration,frameN; varying vec2 pane; \n'
    s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      footprint=(instanceMatrix*vec4(position,1.)).xyz;
      ray=cameraPosition-footprint;
      frameN=normalize(instanceMatrix[2].xyz);
      pane=position.xy;
      decoration=instanceColor;
    `)
    s.fragmentShader=roomView+vary+/*glsl*/`
      uniform float dark;
      uniform vec3 skyline;
    `+s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
      vec3 eye=normalize(ray);
      float face=max(.061,dot(eye,frameN));
      vec3 axis=vec3(frameN.z,0.,-frameN.x);
      vec2 slope=-vec2(dot(eye,axis),eye.y)/face;
      vec2 door=vec2(.5+.31*pane.x,.012+.264*pane.y);
      float decor=floor(decoration.x);
      bool entry=decoration.y<0.;
      float style=entry?4.:floor(decoration.y);
      vec3 scene=roomView(door,slope*vec2(.86,.71),decor,style,
        fract(decoration.x),dFdx(door),dFdy(door),fract(decoration.y)>.1);
      float glare=pow(max(0.,1.-face),4.);
      vec3 mirror=reflect(-eye,frameN);
      float reach=dot(mirror,axis)/max(.12,face);
      float opposite=dot(axis,footprint)+reach*23.;
      float above=pane.y+mirror.y*26.;
      vec2 across=vec2(opposite*.376,above*.292);
      vec2 f=abs(fract(across)-.5);
      float panelet=1.-smoothstep(.194,.279,max(f.x,f.y));
      vec3 masonry=mix(vec3(.174,.129,.092)*(1.-.95*dark),vec3(.037,.052,.072)*(1.-dark),panelet);
      float lamp=fract(dot(floor(across),vec2(.123,.761)));
      masonry+=vec3(.78,.39,.17)*step(.829,lamp)*panelet*(.18+dark);
      float horizon=.53+.26*sin(opposite*.134);
      vec3 reflection=mix(masonry,skyline,smoothstep(horizon-.06,horizon+.05,mirror.y));
      float gold=decoration.z;
      vec3 unlit=vec3(.025,.044,.066)+vec3(.19,.17,.173)*scene;
      vec3 room=mix(unlit*(1.-.73*dark),scene*vec3(1.05,.95,.839),gold);
      room*=.67+dark*1.28;
      float rim=1.-smoothstep(.86,1.,abs(pane.x));
      room*=.58+.42*rim;
      vec3 surface=mix(room,reflection,.264+.43*glare);
      if(entry){
        vec2 etch=abs(vec2(abs(pane.x)-.65,pane.y-1.69));
        float edge=min(.394-etch.x,.683-etch.y);
        float etched=1.-smoothstep(.008,.022,abs(edge));
        float line=1.-smoothstep(.01,.029,abs(etch.x+etch.y*.74-.243));
        surface=mix(surface,vec3(.94,.682,.32),.74*max(etched,line));
      }
      diffuseColor.rgb=surface;
    `)
  }
  return mat
}
