import * as T from 'three'
import {lampSpread} from '../../core/pigment'
import type {World} from './world'

export const bounce=/*glsl*/`
  uniform vec4 nearby[4];
  uniform vec3 radiance[4];
  vec3 lamplight(vec3 p,vec3 n){
    vec3 colour=vec3(0.);
    for(int i=0;i<4;i++){
      if(nearby[i].w==.0)continue;
      vec3 delta=nearby[i].xyz-p;
      float d2=dot(delta,delta);
      float q=max(.0,1.-d2*nearby[i].w);
      float face=max(.0,dot(delta,n)*inversesqrt(.011+d2));
      colour+=radiance[i]*q*q*(.183+.817*face);
    }
    return colour;
  }
`

/** Pigment wears thin on edges. Local coordinates keep the grain on a
 * moving plank or a stone. Anchor offsets break repeats in a row of them. */
export function pigment(w:World,finish:'paint'|'foil'|'wood'|'stone'|'snow'|'cloth'='paint'){
  const mat=w.site.material(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mat.shadowSide=T.BackSide
  mat.customProgramCacheKey=()=>'night-album-pigment-3'
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,w.brush)
    shader.uniforms.surface={value:new T.Vector4(...({
      paint:[.12,.18,.14,0],foil:[.71,.09,.54,0],wood:[.09,.38,.11,1],
      stone:[.04,.55,.14,2],snow:[.31,.24,.24,3],cloth:[.07,.12,.18,4],
    } as const)[finish])}
    const varying='varying vec3 swatch,rawN; varying vec2 lot;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      swatch=position;
      rawN=normal;
      #ifdef USE_INSTANCING
        lot=instanceMatrix[3].xz*vec2(.0371,.0312);
      #else
        lot=vec2(.0);
      #endif
    `)
    shader.fragmentShader=bounce+varying+/*glsl*/`
      uniform vec4 surface;
      uniform sampler2D field;
      uniform vec3 skyline,highSky,solar,glowTint;
      uniform float storm,dark;
    `+shader.fragmentShader.replace('#include <lights_pars_begin>',lampSpread(69))
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        vec3 grainAxis=abs(rawN);
        vec2 grain=vec2(swatch.x+.783*swatch.z,swatch.y-.473*swatch.z+.274*swatch.x);
        vec2 place=lot+.087*grain;
        vec4 rock=texture2D(field,place);
        vec4 grainFine=texture2D(field,grain*.793);
        vec4 tide=texture2D(field,vec2(.154,.021)*grain+rock.gr*.041);
        float tint=dot(grainFine,vec4(.162,.318,.357,.163));
        float mottling=dot(rock,vec4(.376,.313,.216,.095))-.5;
        float erosion=.46*(tint-.5)+mottling+.37*(tide.r-.5);
        // Height in metres. A worn patch changes both sheen and relief,
        // from the same filtered samples as the paint. Avoid screen noise.
        float fibreHeight=(tint-.5)*(.0019+.012*surface.y);
        float brass=step(.6,surface.x)*smoothstep(.043,.38,diffuseColor.r-diffuseColor.b);
        float oxide=brass*smoothstep(.584,.79,.42*rock.b+.36*tide.r+.22*grainFine.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.143,.124)*(.69+.75*tint),.57*oxide);
        if(surface.w>.5&&surface.w<1.5){
          vec2 rings=vec2(swatch.x+swatch.z,swatch.y+swatch.z*.079);
          vec4 rack=texture2D(field,rings*vec2(.033,.417)+rock.rr*.083);
          float vessel=.45*rack.r+.31*rack.g+.24*rack.b-.5;
          erosion+=vessel*1.61;
          fibreHeight+=.0061*vessel;
          diffuseColor.rgb*=1.+vec3(.17,.021,-.094)*vessel;
        }
        if(surface.w>1.5&&surface.w<2.5){
          float plane=swatch.y*.67-swatch.x*.17+swatch.z*.26;
          vec4 strata=texture2D(field,vec2(.017*grain.x,plane*.18+tide.g*.12));
          float seam=(strata.g-.5)*.47+(strata.r-.5)*.49;
          erosion+=seam;
          fibreHeight+=.018*seam;
          diffuseColor.rgb*=1.+(vec3(.29,.06,-.19)*seam);
        }
        float foot=1.-smoothstep(-.54,1.74,swatch.y+.76*mottling);
        float wet=storm*.27*(.56+.44*grainAxis.y);
        // Cool return light at the ground and a little soot under eaves.
        float canopy=max(.0,-rawN.y);
        diffuseColor.rgb*=max(vec3(.29),1.+erosion*surface.y-
          vec3(.278,.244,.201)*(foot+.37*canopy)-.52*wet);
        if(surface.w>2.5&&surface.w<3.5){
          float frost=smoothstep(.41,.72,rawN.y*.67+.31*rock.g+.21*grainFine.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.779,.874,1.)*(.79+.35*tint),frost);
        }
      `)
      .replace('#include <normal_fragment_maps>',/*glsl*/`
        #include <normal_fragment_maps>
        {
          // The slope is bounded even on the thin edges of moving sails
          // or sub-pixel cladding. No tangent stream or normal map needed.
          vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
          vec3 side=cross(dy,normal),along=cross(normal,dx);
          float area=dot(dx,side);
          vec3 slope=dFdx(fibreHeight)*side+dFdy(fibreHeight)*along;
          normal=normalize(normal-sign(area)*slope*inversesqrt(
            max(1.e-16,area*area+30.*dot(slope,slope))));
        }
      `)
      .replace('#include <opaque_fragment>',/*glsl*/`
        vec3 eye=normalize(vViewPosition);
        float rim=1.-clamp(dot(normal,eye),0.,1.);
        vec3 worldR=transpose(mat3(viewMatrix))*reflect(-eye,normal);
        float sylvan=smoothstep(-.61,.28,worldR.y);
        float echo=pow(clamp(dot(worldR,solar),0.,1.),23.);
        vec3 skyReflection=mix(skyline,highSky,smoothstep(.03,.91,worldR.y));
        skyReflection+=glowTint*echo*(.79+1.47*surface.x);
        skyReflection*=mix(vec3(1.),vec3(1.13,.904,.634),brass)*(1.-.68*oxide);
        vec3 edge=glowTint*rim*rim*(.07+.073*tint)*surface.z;
        vec3 location=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        outgoingLight+=diffuseColor.rgb*lamplight(location,transpose(mat3(viewMatrix))*normal);
        outgoingLight+=edge+.27*rim*rim*sqrt(max(vec3(0.),outgoingLight))*surface.z;
        float burnish=(.41+.63*tint)*mix(.68,1.13,step(.6,surface.x));
        outgoingLight+=skyReflection*sylvan*burnish*(.055+.31*rim*rim)*(surface.x+wet);
        #include <opaque_fragment>
      `)
  }
  return mat
}
