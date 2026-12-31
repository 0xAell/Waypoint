import type {World} from './world'
import {landing} from './shopfronts'

/** One opaque batch for the panes, including the dark ones. The positions
 * of their four corners supply both a room number and local coordinates.
 * A street address survives instance sorting in mirrors and wet paving. */
export function roomGlass(w:World,layout:number|'cottage',bright:number,power?:(w:World)=>number){
  // Cottage glass shares the existing apartment program. A zero-bay
  // facade uses the proportions of a kitchen, attic and two returns.
  const bays=layout==='cottage'?0:layout
  const mat=w.lens(power??(()=>1))
  mat.customProgramCacheKey=()=>'album-homes-4'
  mat.onBeforeCompile=shader=>{
    const {seconds,skyline,highSky}=w.brush
    Object.assign(shader.uniforms,{seconds,skyline,highSky,bayCount:{value:bays},
      district:{value:w.place.number},occupied:{value:bright},lobby:{value:landing(bays,w.place.number)}})
    const rooms='varying vec4 paneRoom,insideRoom;\n'
    shader.vertexShader=rooms+/*glsl*/`
      uniform float seconds,bayCount,district,occupied,lobby;
    `+shader.vertexShader.replace('#include <color_vertex>',/*glsl*/`
      #include <color_vertex>
      #ifdef USE_INSTANCING
        bool cottage=bayCount==0.;
        bool shop=!cottage&&position.y<3.54;
        bool side=!shop&&abs(position.z)<(cottage?3.:5.8);
        bool rear=position.z < -5.8;
        float axis=side?position.z:position.x;
        float pitch=side?3.27:3.04;
        float cols=side?3.:bayCount;
        float bay=floor(axis/pitch+.5*cols);
        float row=shop?-1.:floor((position.y-3.54)/2.94);
        vec2 centre=vec2((bay-.5*(cols-1.))*pitch,shop?1.876:5.01+2.94*row);
        vec2 size=shop?vec2(2.54,2.36):side?vec2(1.67,1.68):rear?vec2(1.52,1.64):vec2(1.72,1.79);
        if(cottage){
          bool centrePane=!side&&abs(position.x)<.67;
          bool upper=position.y>3.;
          row=upper?1.:0.;
          if(centrePane){
            // Loft roofs use the full second storey.
            bay=1.;
            centre=vec2(0.,upper?(position.y>5.62?6.76:4.64):2.13);
            size=upper?vec2(.91,1.06):vec2(.73,.78);
          }else{
            bay=2.*step(0.,axis);
            centre=vec2(sign(axis)*(side?1.79:2.44),side?2.04:upper?4.51:2.06);
            size=side?vec2(1.27,1.32):upper?vec2(1.19,1.41):vec2(1.34,1.48);
          }
        }
        vec2 st=.5+(vec2(axis,position.y)-centre)/size;

        vec2 house=floor(instanceMatrix[3].xz+.5);
        float face=side?2.+step(.0,position.x):rear?1.:0.;
        float street=13.*house.x+37.*house.y+73.*district;
        float key=mod(street+31.*bay+17.*row+41.*face,997.);
        float rank=mod((key+13.)*(key+271.),997.)/997.;
        float furniture=mod(109.*key,997.)/997.;
        float tint=mod(47.*key,997.)/997.;
        float threshold=shop?.32+.56*occupied:rear?.87*occupied:occupied;
        float lamp=1.-step(threshold,rank);
        // A dim landing light remains on after the street shops close.
        if(shop&&bay==lobby)lamp=max(lamp,.31);
        vec3 wash=tint>.85?vec3(.36,.62,.91):vec3(.98,.37,.14);
        if(cottage){
          // Amber oil and cooler wax in neighbouring rooms. Keep authored
          // fades on every pane, including the one light under the gable.
          vColor.rgb*=mix(vec3(1.,.75,.49),vec3(1.,1.1,1.38),tint)
                     *(.79+.43*fract(tint*6.67));
        }else{
          vColor.rgb=mix(vColor.rgb,wash,(shop&&bay==lobby?.17:.61)*step(.68,tint));
          vColor.rgb*=lamp*(.53+.77*fract(tint*6.67));
        }
        paneRoom=vec4(st,furniture,shop?1.:0.);

        // The curtains hang just inside the sash. A lamp or a person
        // further back slips past it as the coach passes the house.
        vec3 view=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
        vec3 right=normalize(side?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
        vec3 wall=normalize(side?instanceMatrix[0].xyz:instanceMatrix[2].xyz);
        vec2 parallax=vec2(dot(view,right),view.y)/max(1.,abs(dot(view,wall)));
        vec2 offset=-.21*clamp(parallax,vec2(-1.),vec2(1.));
        float pace=.5+1.17*sin((.311+.196*tint)*seconds+key);
        insideRoom=vec4(offset,pace,min(1.,abs(parallax.x)));
      #endif
    `)
    shader.fragmentShader=rooms+/*glsl*/`
      uniform vec3 skyline,highSky;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 st=paneRoom.xy;
      float style=paneRoom.z;
      float shop=paneRoom.w;
      float px=max(fwidth(st.x),fwidth(st.y));
      float aa=clamp(px*.61,.004,.16);
      float detail=1.-smoothstep(.11,.27,px);
      vec2 room=st+insideRoom.xy;
      float side=style>.5?st.x:1.-st.x;
      float cloth=.035+.24*fract(style*13.7);
      float curtain=smoothstep(cloth-aa,cloth+aa,side+.063*sin(st.y*3.4));
      float roll=.987-.43*step(.56,style)*fract(style*7.31);
      float blind=1.-smoothstep(roll-aa,roll+aa,st.y);
      float reveal=mix(.31,1.,blind*curtain);
      float sill=smoothstep(.12-aa,.12+aa,room.y);
      float shade=.0;
      if(style<.37){
        // A little floor lamp with a flared linen shade.
        vec2 q=room-vec2(.31+.29*style,.55);
        float shadeEdge=max(abs(q.x)-.135+q.y*.29,abs(q.y)-.086);
        float stand=max(abs(q.x)-.021,q.y);
        shade=1.-smoothstep(-aa,aa,min(stand,shadeEdge));
      }else if(style<.89){
        // Uneven spines of books on the sill.
        float book=.17+.173*fract(floor(room.x*8.)*.379+style);
        shade=1.-smoothstep(book-aa,book+aa,room.y);
      }else{
        vec2 q=room-vec2(insideRoom.z,.61-.097*shop);
        float head=length(q*vec2(1.13,1.))-.092;
        float shoulders=length(vec2(q.x,q.y+.251)*vec2(.81,1.))-.171;
        float coat=max(abs(q.x)-.163,q.y+.249);
        shade=1.-smoothstep(-aa,aa,min(head,min(coat,shoulders)));
      }
      float scene=mix(.83,reveal*(.49+.51*sill)*(1.-.75*shade),detail);
      // Recessed sashes occlude the lit room at its edges. A linen lamp
      // warms its own corner more than the opposite end of the room.
      vec2 margin=.5-abs(st-.5);
      float inset=smoothstep(.0,.094+aa,min(margin.x,margin.y));
      vec2 focus=room-vec2(style<.37?.31+.29*style:.63,.55);
      float spill=1./(1.+7.6*dot(focus,focus));
      float fold=.077*cos(side*91.)*(1.-curtain)*(1.-smoothstep(.023,.071,px));
      scene*=mix(1.,(.807+.193*inset)*(.751+.657*spill+fold),detail);
      vec3 sky=mix(skyline,highSky,smoothstep(.11,1.13,st.y));
      float glancing=insideRoom.w*insideRoom.w;
      vec3 glass=vec3(.003,.006,.013)+sky*(.063+.112*glancing);
      glass*=1.+detail*(.16*(1.-inset)-.24*(1.-st.y));
      outgoingLight=outgoingLight*scene+glass*(.67+.33*reveal);
      #include <opaque_fragment>
    `)
  }
  return mat
}
