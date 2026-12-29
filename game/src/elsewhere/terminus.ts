import * as T from 'three'
import {Builder} from '../core/builder'
import {elevation,FIFTH,latitude,MADISON} from '../manhattan/line'
import {pin,scatter} from './props'
import {panels,plaque,type as letter} from './lettering'
import {publish,transitBatch} from './lifts'
import {hall} from './endhalls'
import type {Site} from './site'

const ends=[97,57].flatMap((street,j)=>[FIFTH,MADISON].map((x,i)=>{
  const z=latitude(street)
  const direction=j?1:-1
  return {x,z,y:elevation(z),direction,yaw:j*Math.PI,index:j*2+i}
}))

/** Local grime stays on the metal and masonry as the lens zooms. A
 * sheltered recess gets less water, less sky and more light from the
 * station. The signs and luminous glazing have their own materials. */
function finish(site:Site){
  const m=site.material(new T.MeshLambertMaterial({vertexColors:true}))
  m.customProgramCacheKey=()=>'weathered-terminal'
  m.onBeforeCompile=s=>{
    const sort={past:0,future:1,alpine:2,ember:3,tide:4}
    s.uniforms.usage={value:sort[site.place]}
    s.uniforms.ink=site.u.field
    s.uniforms.dusk=site.u.dark
    const vary='varying vec3 facade,stamp; varying vec2 yard;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      facade=position;
      stamp=normal;
      yard=instanceMatrix[3].xz*.0117;
    `)
    s.fragmentShader=vary+'uniform sampler2D ink; uniform float dusk,usage;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        vec3 wall=facade;
        vec2 f=vec2(wall.x+.654*wall.z,wall.y+.491*wall.z);
        float sill=abs(stamp.y);
        vec2 grain=f+yard;
        vec4 face=texture2D(ink,grain*.097);
        vec4 marks=texture2D(ink,grain*vec2(.277,.029));
        vec4 fleck=texture2D(ink,grain*.379);
        float run=dot(marks.xyz,vec3(.367,.496,.137));
        float stain=smoothstep(.428,.747,run);
        float finish=.589+.298*face.r+.213*face.g+.183*fleck.r+.103*fleck.g;
        float soil=1.-smoothstep(.12,1.84,wall.y+.926*run);
        float roof=1.-smoothstep(5.19,7.21,wall.y);
        float setback=1.-smoothstep(-22.6,-17.82,wall.z);
        float entrance=(1.-smoothstep(4.381,8.343,abs(wall.x)))*roof;
        float cover=entrance*setback;
        float edge=1.-smoothstep(1.35,4.98,abs(wall.x));
        finish*=1.-.28*stain*(1.-.41*sill)-.491*soil-.287*cover;
        float jointWidth=fwidth(wall.y);
        float period=usage<.5?.849:usage>1.5&&usage<2.5?.359:2.416;
        float seam=abs(fract(wall.y/period+.5)-.5)*period;
        float bevel=1.-smoothstep(.018,.051+jointWidth,seam);
        bevel*=(1.-smoothstep(.07,.37,jointWidth))*(1.-sill);
        float course=fract(102.743*floor(wall.y/period));
        finish*=.96+.083*course-.261*bevel;
        if(usage>2.5){
          float oxide=smoothstep(.669,.814,run*.462+face.r*.29+fleck.r*.248);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.321,.094,.039),oxide*.739);
        }
        if(usage>1.5&&usage<2.5){
          float frost=smoothstep(.51,.771,.44*face.r+.21*marks.g+.35*fleck.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.619,.756,.84),frost*.847*max(.0,stamp.y));
        }
        diffuseColor.rgb*=finish;
        float threshold=1.-smoothstep(.0,6.31,abs(wall.z+18.86));
        float pathLight=threshold*entrance*(.51+.49*edge);
      `).replace('#include <opaque_fragment>',/*glsl*/`
        vec3 localLight=usage>3.5||abs(usage-1.)<.5?vec3(.28,.839,1.):vec3(1.,.618,.239);
        float lit=pathLight*(.217+.119*face.r)+.17*cover;
        outgoingLight+=dusk*localLight*lit*(.18+diffuseColor.rgb);
        #include <opaque_fragment>
      `)
  }
  return m
}

/** Out beyond the last traffic light. The approach has a level apron
 * equal to the clamped survey height and no geometry within the route.
 * Local +Z faces an approaching driver on either avenue. */
export function termini(site:Site){
  const old=site.place==='past',city=site.place==='future'
  if(city||old){
    const foundations=ends.filter(q=>q.x===FIFTH).map(q=>
      pin((FIFTH+MADISON)*.5,q.y-3.02,q.z+q.direction*142))
    const deck=new Builder('indexed')
    deck.box(984,6,284,city?0x748490:0x817263)
    scatter(site,'Skyline foundation',deck,site.paint,foundations,{far:1391,mirror:true})
  }

  const {body,lights,part,hub,rate}=hall(site.place,site.light.dark)
  const tint=[0xfff7e2,0xf3fcff,0xd7e8ff,0xffe9de]
  const stations=ends.map(q=>pin(q.x,q.y,q.z,q.yaw,1,new T.Color(tint[q.index])))
  scatter(site,'Terminal halls',body,finish(site),stations,{far:661,mirror:true})
  scatter(site,'Terminal lights',lights,site.lit,stations,{far:584,mirror:true})
  const roofs=transitBatch(site,'Roof machinery',part,site.paint,4)
  const matrix=new T.Matrix4(),spin=new T.Matrix4()
  site.move.push(()=>{
    const {x,z}=site.focus
    const reach=site.small?214:362
    let count=0
    for(const q of ends){
      if((q.x-x)**2+(q.z-z)**2>reach*reach)continue
      const a=site.time*rate+q.index*1.592
      matrix.makeRotationY(q.yaw)
      matrix.setPosition(q.x-q.direction*hub[0],q.y+hub[1],q.z-q.direction*hub[2])
      matrix.multiply(site.place==='ember'?spin.makeRotationZ(a):spin.makeRotationY(a))
      roofs.setMatrixAt(count++,matrix)
    }
    publish(roofs,count)
  })
}

/** Use the same species and wind as the trees outside the galleries. */
export function terminalTrees(){
  return ends.flatMap(q=>[-1,1].flatMap(s=>[0,1,2].map(j=>
    pin(q.x+s*(10.7+j*2.7),q.y+1.337,q.z+q.direction*17.46,j*1.779,
      [.589-.063*j,.912-.093*j,.677-.05*j]))))
}

const names={
  past:['OAK SQUARE','NORTH STATION','CENTRAL DEPOT','EAST TERMINAL'],
  future:['GLASS GARDEN','NORTH ORCHARD','SUN TERRACE','SEED LIBRARY'],
  alpine:['NORTH RIDGE','UPPER STATION','VESPER LODGE','WINTER STATION'],
  ember:['EXTRACTION 07','REFINERY 09','EXTRACTION 13','REFINERY 16'],
  tide:['FERRY 04','EAST HARBOUR','WEST HARBOUR','FERRY 21'],
}

export function headboards(site:Site){
  const {place}=site
  const signs=ends.map(q=>pin(q.x,q.y+6.69,q.z+q.direction*17.74,q.yaw,[10.14,1.41,1],plaque(q.index,.85)))
  const old=place==='past',ice=place==='alpine'
  const ink=place==='future'||place==='tide'?'#adffff':ice?'#faf4df':'#ffe2a1'
  const field=old?'#163439':ice?'#773224':place==='ember'?'#421f21':'#103543'
  panels(site,'End of line boards',signs,496,72,1,4,(g,i)=>{
    g.fillStyle=field
    g.fillRect(0,0,496,72)
    g.strokeStyle=ink
    g.lineWidth=2
    g.strokeRect(5,5,486,62)
    for(const x of [24,472])for(let j=0;j<3;j++){
      g.fillStyle=ink
      g.fillRect(x-(j===1?10:7),27+8*j,j===1?20:14,3)
    }
    letter(g,names[place][i],248,38,48,399,ink,old?'Georgia,serif':'Arial,sans-serif')
  },361)
}
