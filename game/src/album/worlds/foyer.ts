import type {Builder} from '../../core/builder'
import {Strokes,surface,twig} from './forms'
import type {Metro} from './metro'
import type {V,World} from './world'

export const landing:V=[4.61,11.61,7.59],speed=.196,travel=31.42
const steel=0x9198ad,cord=0xaa1e51,bronze=0xdb9653
const start=3.491,end=12.793,rise=5.018,steps=18
const tread=(end-start)/steps,riser=rise/steps
// The three surfaces share one opaque batch. Each lies in its own
// depth range in the unscaled lobby, before the lift and stair motion.
const rearGlass=7.967,display=9.439,nose=8.861,heel=8.251

/** The nine small bars report the actual exterior lift. Read the phase
 * of its offset anchor exactly as World does for the animated cage. This
 * keeps the car and the indicator together even on a scaled tower. */
export function foyerLights(w:World,o:Metro){
  const mat=w.lens(o.power??(()=>1))
  const stairPhase={value:-1}
  if(w.place.number===23)w.play(w=>{stairPhase.value=(w.t*.97)%1})
  mat.customProgramCacheKey=()=>'album-lobbies-2'
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{seconds:w.brush.seconds,stairPhase})
    shader.vertexShader='uniform float seconds,stairPhase;\n'+shader.vertexShader.replace('#include <color_vertex>',/*glsl*/`
      #include <color_vertex>
      #ifdef USE_INSTANCING
        bool movingStep=position.y<8.&&stairPhase>=0.&&
          (abs(position.z-${nose})<.011||abs(position.z-${heel})<.002);
        if(position.y<8.){
          if(movingStep)vColor.rgb*=position.z<8.3?1.41:position.z>${nose}-.004?1.:.17;
          if(abs(position.z-${display})<.002){
            vec2 car=(instanceMatrix*vec4(${landing.join(',')},1.)).xz;
            float phase=abs(dot(car,vec2(.11753,.063277)));
            float level=4.+4.*sin(phase+seconds*${speed});
            float indexBar=floor((position.y-.87)/.69);
            vColor.rgb*=.137+1.12*(1.-smoothstep(.12,1.16,abs(level-indexBar)));
          }else if(abs(position.z-${rearGlass})<.002){
            float bay=floor(position.x/3.36+4.);
            vec2 house=floor(instanceMatrix[3].xz+.5);
            float key=mod(13.*house.x+37.*house.y+31.*bay,997.);
            float brightness=mod((key+13.)*(key+271.),997.)/997.;
            vColor.rgb*=(.42+.73*brightness)*(.57+.081*position.y);
          }
        }
      #endif
    `).replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        // One extra tread lets the first and last slide under the combs.
        if(movingStep){
          float u=position.x<0.?stairPhase:1.-stairPhase;
          transformed.x=sign(position.x)*clamp(abs(position.x)+u*${tread},${start},${end});
          transformed.y+=u*${riser};
        }
      #endif
    `)
  }
  return mat
}

/** An emptied check desk, five coats on their hangers and a velvet rope. */
function cloakroom(b:Builder,l:Builder,o:Metro){
  const frame=new Strokes(),coats=new Strokes()
  frame.band([-12.79,3.937,8.76],[-4.12,3.937,8.76],[0,.097,0])
  for(const x of [-12.59,-4.31])frame.band([x,.597,8.76],[x,4.11,8.76],[.089,0,0])
  for(let j=0;j<5;j++){
    const x=-11.71+j*1.53
    const y=1.147+.63*Math.sin(1.71*j)**2
    frame.line([x,3.991,8.76],[x,3.491,8.76],.047)
    coats.band([x,3.571,8.74],[x,y,8.74],[.413,0,0],1.19)
    for(const s of [-1,1]){
      coats.band([x+s*.351,3.461,8.74],[x+s*.603,2.167,8.77],[.19,0,0],.63)
    }
  }
  coats.merge(b,o.shell)
  for(const s of [-1,1]){
    for(const k of [1.97,3.717,5.464])frame.line([s*k,.573,9.693],[s*k,1.917,9.693],.087)
    for(let j=0;j<2;j++)surface(b,cord,5,1,(u,v)=>[s*(1.97+1.747*(j+u)),
      1.869-.473*Math.sin(Math.PI*u)-.121*v,9.693],2.31)
  }
  frame.merge(b,bronze,1.71)
  b.box(6.731,1.191,.763,o.shell,[9.14,1.221,8.617])
  b.box(7.071,.167,.989,steel,[9.14,1.853,8.671])
  b.box(.963,.521,.57,cord,[11.413,2.189,8.613])
  for(const x of [6.53,8.931,11.33]){
    const y=3.957+.397*Math.sin(x)
    twig(b,steel,[x,7.841,8.781],[x,y,8.781],.043,.043,4)
    twig(l,o.light,[x,y,8.781],[x,y-.481,8.781],.141,.539,6,.619)
  }
}

/** The two evening escalators share a lobby. Separate handrails,
 * stringers and comb plates frame the two moving flights. */
function escalators(b:Builder,l:Builder,o:Metro){
  const frame=new Strokes()
  for(const s of [-1,1]){
    const x=(u:number)=>s*(start+(end-start)*u)
    frame.band([x(0),.479,8.711],[x(1),5.497,8.711],[0,.317,0])
    frame.band([x(1),5.797,8.711],[s*13.731,5.797,8.711],[0,.38,0])
    for(let i=-1;i<steps;i++){
      surface(l,o.sky,1,2,(u,v)=>[x((i+u)/steps),riser*i+(v?1.137:.639),
        v===1?heel:v===.5?nose:nose-.008],.117)
    }
    for(let j=0;j<=6;j++){
      const u=j/6
      frame.band([x(u),.747+rise*u,8.711],[x(u),2.217+rise*u,8.923],[.071,0,0])
    }
    const rail=s<0?o.light:o.line
    surface(l,rail,1,1,(u,v)=>[x(u),2.131+rise*u+.119*v,8.923],.693)
    surface(l,rail,1,1,(u,v)=>[s*(end+.917*u),7.149+.119*v,8.923],.693)
    b.box(1.431,.531,.891,o.edge,[x(.049),.877,8.701])
    for(const k of [4.071,5.137])frame.band([s*k,.63,9.511],[s*k,1.691,9.511],[.117,0,0])
    frame.band([s*4.071,1.581,9.511],[s*5.137,1.581,9.511],[0,.061,0])
  }
  frame.merge(b,o.edge)
}

/** A long diner counter facing the flyover. The seats are empty. */
function counter(b:Builder,l:Builder,o:Metro){
  const chrome=new Strokes()
  for(const s of [-1,1]){
    b.box(9.531,.281,.61,o.edge,[s*8.37,2.659,8.517])
    for(const i of [4.297,12.373])chrome.band([s*i,.61,8.517],[s*i,2.721,8.517],[.17,0,0])
    for(let j=0;j<3;j++){
      const x=s*(5.19+3.17*j)
      chrome.band([x,.63,9.439],[x,1.821,9.439],[.137,0,0])
      chrome.band([x-.51,.751,9.439],[x+.51,.751,9.439],[0,.113,0])
      b.box(1.117,.381,.711,cord,[x,1.937,9.439])
      if(j!==1){
        chrome.band([x,5.59,8.661],[x,7.79,8.661],[.057,0,0])
        twig(l,o.line,[x,5.711,8.661],[x,5.073,8.661],.297,.713,5,.687)
      }
    }
  }
  chrome.merge(b,steel)
}

export function foyer(b:Builder,l:Builder,n:number,o:Metro){
  // A waist-high return under two-storey glazing. The glass sits behind
  // the furniture and its mullions, leaving the porch free for the lobby.
  b.box(28.31,1.331,2.193,o.edge,[0,-.007,8.667])
  b.box(28.31,.839,2.193,o.shell,[0,8.117,8.667])
  for(const s of [-1,1])b.box(.761,7.371,2.239,o.shell,[s*13.761,4.131,8.67])
  const mullions=new Strokes()
  const lintel=n===85?5.319:n===23?3.449:4.219
  for(let i=0;i<8;i++){
    const x=(i-3.5)*3.36
    surface(l,o.sky,1,1,(u,v)=>[x+3.217*(u-.5),.64+7.11*v,rearGlass],.33)
    mullions.band([x-1.68,i===4?lintel:.64,9.741],[x-1.68,7.781,9.741],[.099,0,0])
  }
  mullions.band([-13.51,6.241,9.741],[13.51,6.241,9.741],[0,.117,0])
  mullions.band([0,.647,9.337],[0,lintel,9.337],[.073,0,0])
  for(const s of [-1,1]){
    b.box(.261,lintel-.41,.319,o.edge,[s*1.619,(lintel+.587)*.5,9.197])
    surface(l,o.sky,1,1,(u,v)=>[s*(.031+1.513*u),.641+(lintel-.71)*v,9.263],.151)
    b.box(.121,.957,.221,steel,[.317*s,2.052,9.359])
  }
  mullions.merge(b,steel)
  b.box(4.231,.297,2.211,o.edge,[0,lintel,8.951])
  b.box(1.037,7.317,.313,o.shell,[2.671,4.163,9.221])
  for(let j=0;j<9;j++)surface(l,o.line,1,1,(u,v)=>[2.671+.647*(u-.5),1.19+.69*j+.217*(v-.5),display])
  if(n===15)cloakroom(b,l,o)
  else if(n===23)escalators(b,l,o)
  else counter(b,l,o)
}
