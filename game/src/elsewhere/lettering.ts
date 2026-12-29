import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {scatter,type Pin} from './props'
import type {Site} from './site'

export type Pen=CanvasRenderingContext2D
export function type(g:Pen,word:string,x:number,y:number,size:number,max:number,ink:string,font='Georgia,serif',weight=700){
  g.fillStyle=ink
  g.font=weight+' '+size+'px '+font
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillText(word,x,y,max)
}

export function plaque(index:number,light=1,shine=0){
  return new T.Color().setRGB(index,light,shine)
}


/** Clip the view ray to the inside of either display case. Shelves sit
 * behind the sash. The door frame, house number and fascia never move. */
const caseDepth=/*glsl*/`
  vec2 center=vec2(coord.x<.5?.1953125:.8046875,.44140625);
  vec2 halfSize=vec2(.1561,.2768);
  vec2 glass=(coord-center)*span;
  vec2 edge=halfSize*span;
  vec2 inside=step(abs(glass),edge);
  float pane=inside.x*inside.y;
  vec3 sight=normalize(toward);
  vec3 tangent=vec3(signN.z,0.,-signN.x);
  float face=max(.053,dot(sight,signN));
  vec2 slope=-vec2(dot(sight,tangent),sight.y)/face;
  vec2 cut=(edge-sign(slope)*glass)/max(vec2(.0001),abs(slope));
  float depth=clamp(min(cut.x,cut.y),0.,.386);
  vec2 shift=clamp(glass+depth*slope,-edge,edge)-glass;
  vec2 original=vMapUv;
  vec2 shifted=original+shift*.992*pane/(sheetSize*span);
  vec4 poster=textureGrad(map,shifted,dFdx(original),dFdy(original));
  float side=pane*(1.-smoothstep(.367,.386,depth));
  vec3 lining=vec3(.116,.073,.043)*(.54+depth);
  diffuseColor*=mix(poster,vec4(lining,1.),.83*side);
  vec2 seal=smoothstep(vec2(0.),vec2(.091),edge-abs(glass));
  diffuseColor.rgb*=1.-.31*pane*(1.-min(seal.x,seal.y));
`
const glassLight=/*glsl*/`
  totalEmissiveRadiance+=diffuseColor.rgb*strength.x*(.26+dark*1.36);
  vec3 ray=reflect(-sight,signN);
  float street=glass.x+25.*dot(ray,tangent)/max(face,.37);
  float high=glass.y+22.*ray.y/max(face,.37)+3.;
  float floorId=fract(high/3.27);
  float bay=fract(street/2.73);
  vec2 frame=abs(vec2(bay-.5,floorId-.481));
  vec2 window=1.-smoothstep(vec2(.203,.258),vec2(.276,.331),frame);
  float border=window.x*window.y*smoothstep(.004,.038,frame.x);
  border*=smoothstep(.011,.041,abs(floorId-.59));
  float shade=fract(dot(floor(vec2(street/2.73,high/3.27)),vec2(.1861,.7491)));
  vec3 wall=vec3(.086,.11,.119)*(1.-dark);
  vec3 reflection=mix(vec3(.018,.038,.057),vec3(.41,.323,.207),step(.79,shade)*(.43+dark));
  wall=mix(wall,reflection,border*.643);
  float glare=pow(max(0.,1.-face),4.);
  vec3 image=mix(wall,skyline,smoothstep(17.,28.,high));
  totalEmissiveRadiance+=pane*image*(.247+.59*glare);
  totalEmissiveRadiance+=pane*skyline*.077*glare;
`

/** Paint signs in local pixel coordinates. A single material handles
 * painted boards, reflective display cases and illuminated lettering. */
export function panels(site:Site,name:string,items:Pin[],w:number,h:number,cols:number,count:number,
  draw:(g:Pen,i:number)=>void,far=162,display=false){
  const rows=Math.ceil(count/cols)
  const map=site.texture(canvasTexture(w*cols,h*rows,g=>{
    for(let i=0;i<count;i++){
      g.save()
      g.translate(i%cols*w,Math.floor(i/cols)*h)
      g.beginPath();g.rect(0,0,w,h);g.clip()
      draw(g,i)
      g.restore()
    }
  }))
  map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map})
  mat.customProgramCacheKey=()=>display?'shop-display':'enamel-plate'
  mat.onBeforeCompile=s=>{
    s.uniforms.sheetSize={value:new T.Vector2(cols,rows)}
    s.uniforms.dark=site.u.dark
    s.uniforms.skyline=site.u.skyline
    const vary='varying vec2 strength,coord,span; varying vec3 toward,signN;\n'
    s.vertexShader=vary+'uniform vec2 sheetSize;\n'+s.vertexShader.replace('#include <uv_vertex>',/*glsl*/`
      #include <uv_vertex>
      float tile=instanceColor.r;
      vec2 unit=vec2(mod(tile,sheetSize.x),sheetSize.y-1.-floor(tile/sheetSize.x));
      coord=uv;
      span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      strength=instanceColor.gb;
      vMapUv=(unit+vec2(.004)+uv*.992)/sheetSize;
      toward=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
      signN=normalize(instanceMatrix[2].xyz);
    `)
    s.fragmentShader=vary+'uniform vec2 sheetSize; uniform float dark; uniform vec3 skyline;\n'+s.fragmentShader
    if(display){
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',caseDepth).replace('#include <color_fragment>',glassLight)
      return
    }
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',/*glsl*/`
        totalEmissiveRadiance+=diffuseColor.rgb*strength.x*(.26+dark*1.36);
        float pane=step(.083,coord.y)*step(coord.y,.774);
        vec3 eye=normalize(toward);
        float glare=pow(max(0.,1.-abs(dot(eye,signN))),3.);
        float breakLine=smoothstep(.4,.83,coord.y+eye.y*.17+.19*coord.x);
        vec3 reflection=mix(vec3(.074,.128,.163)*(1.-dark),skyline,breakLine);
        totalEmissiveRadiance+=strength.y*reflection*pane*(.04+.18*glare);
      `)
  }
  return scatter(site,name,new T.PlaneGeometry(1,1),mat,items,{far,mirror:true})
}
