import * as T from 'three'
import {Builder} from '../core/builder'
import {enamel} from './enamel'
import {marine} from './marine'
import {rod,wire,type V} from './props'
import type {Place} from './atlas'
import type {Site} from './site'

const iron=0x263643,zinc=0xaebeba,brass=0xd6a663,cream=0xe9e7da
const red=0xcb422a,orange=0xea612b,green=0x265644,blue=0x23717a
const black=0x151d28,snow=0xeef7ff,ice=0xbfd7ed
const forward:V=[0,0,-Math.PI*.5],cross:V=[Math.PI*.5,0,0]
const arc=Math.PI*2

/** Oxidation at the foot, small scratches in the finish and a
 * different amount of water on horizontal and vertical surfaces. */
export function metalwork(site:Site){
  if(site.place==='ember')return enamel(site,.91,false)
  if(site.place==='tide')return marine(site)
  const paint=site.material(new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.15}))
  paint.customProgramCacheKey=()=>'curb-enamel'
  paint.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    s.uniforms.storm=site.u.storm
    const vary='varying vec3 fitting;varying float seal,top;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      fitting=(instanceMatrix*vec4(position,1.)).xyz;
      seal=position.y;
      top=normal.y;
    `)
    s.fragmentShader=vary+'uniform sampler2D field; uniform float storm;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        vec2 mark=vec2(fitting.x+.87*fitting.z,fitting.y-.33*fitting.x);
        vec4 weather=texture2D(field,mark*vec2(1.148,.391));
        vec4 pits=texture2D(field,mark*2.941);
        float wear=.46*weather.g+.31*pits.r+.23*pits.b;
        float nail=smoothstep(.719,.84,wear);
        float dirt=1.-smoothstep(.056,.31,seal-.079*weather.r);
        float wet=storm*(.39+.271*weather.x+.23*max(0.,top));
        diffuseColor.rgb*=.753+.19*weather.x+.226*pits.y+.111*pits.z;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.246,.119,.047),nail*.76);
        diffuseColor.rgb*=1.-.44*dirt-.21*wet;
      `).replace('#include <roughnessmap_fragment>',/*glsl*/`
        float roughnessFactor=.485+.21*weather.x+.07*wear-.356*wet;
      `)
  }
  return paint
}

function ring(b:Builder,r:number,tube:number,c:number,p:V,rot:V=cross){
  b.add(new T.TorusGeometry(r,tube,5,14),c,p,rot)
}

/** The two capped hose outlets lie along the kerb. +X always faces
 * the road, putting the delivery flange or gauge toward the driver. */
export function hydrant(place:Place){
  const b=new Builder('indexed')
  const old=place==='past',cold=place==='alpine',smart=place==='future'
  const coat=old?green:cold?red:smart?cream:place==='ember'?orange:0xffbb3a
  b.cyl(.168,.187,.087,iron,[0,.043,0],undefined,10)
  b.cyl(.129,.142,.546,coat,[0,.342,0])
  b.cyl(.17,.173,.053,zinc,[0,.103,0])
  b.cyl(.158,.156,.046,iron,[0,.579,0])
  b.cyl(.166,.166,.023,old?brass:cream,[0,.614,0])
  for(let j=0;j<6;j++){
    const a=arc*j/6
    b.cyl(.019,.019,.047,zinc,[.143*Math.cos(a),.616,.143*Math.sin(a)],undefined,6)
  }
  for(const s of [-1,1]){
    b.cyl(.086,.086,.124,coat,[0,.356,.122*s],cross,8)
    b.cyl(.084,.084,.046,iron,[0,.356,.179*s],cross,12)
    b.cyl(.039,.039,.033,old?brass:zinc,[0,.356,.209*s],cross,6)
    if(old||cold)wire(b,[.051,.341,.166*s],[.099,.511,.074*s],.009,zinc,.208,8)
  }
  b.cyl(.091,.092,.104,coat,[.125,.408,0],forward,10)
  b.cyl(.086,.091,.036,iron,[.183,.408,0],forward,10)
  if(old||cold){
    b.cyl(.033,.043,.032,brass,[.213,.408,0],forward,6)
    b.ball(.139,old?iron:red,[0,.612,0],[1,.781,1],10)
    b.cyl(.036,.058,.078,zinc,[0,.733,0],undefined,6)
    if(old)ring(b,.133,.014,brass,[0,.197,0])
    else{
      b.ball(.166,snow,[0,.679,0],[1,.488,1],9)
      b.cyl(.024,.026,.991,red,[-.138,.91,.074],undefined,6)
      for(const y of [1.161,1.321])b.cyl(.031,.031,.08,cream,[-.138,y,.074],undefined,6)
      b.ball(.048,orange,[-.138,1.412,.074],1,7)
    }
  }else{
    b.cyl(.069,.073,.011,cream,[.203,.408,0],forward,10)
    rod(b,[.211,.398,.01],[.211,.44,-.031],.008,red,5)
    if(smart){
      b.cyl(.131,.16,.141,blue,[0,.699,0])
      b.cyl(.112,.14,.042,cream,[0,.787,0])
      b.cyl(.14,.148,.027,0x69ffdb,[0,.733,0])
    }else{
      const salt=place==='tide'
      b.cyl(.032,.074,.138,zinc,[0,.681,0])
      ring(b,.12,.022,salt?red:iron,[0,.743,0])
      for(let j=0;j<3;j++)b.box(.238,.026,.022,salt?red:zinc,[0,.741,0],[0,j*Math.PI/3,0])
      if(!salt)for(const s of [-1,1]){
        b.cyl(.037,.038,.38,zinc,[-.119,.336,.091*s],undefined,7)
        b.cyl(.041,.042,.062,iron,[-.119,.487,.091*s],undefined,6)
      }
    }
  }
  return b
}

function chute(b:Builder,trim:number){
  b.box(.064,.154,.364,trim,[.294,.726,0])
  b.box(.017,.104,.297,black,[.331,.713,0])
  b.box(.059,.037,.342,trim,[.341,.794,0],[0,0,-.176])
}

export function basket(place:Place){
  const b=new Builder('indexed')
  const old=place==='past',cold=place==='alpine',smart=place==='future',salt=place==='tide'
  const casing=old?green:cold?0x643a29:smart?cream:salt?blue:0xa94c2a
  const trim=old?brass:cold?iron:smart?blue:salt?orange:0xd38e40
  const n=smart?16:salt?12:old?18:cold?14:8
  b.cyl(.277,.303,.081,iron,[0,.043,0],undefined,n)
  b.cyl(.314,.271,.741,smart||salt?casing:black,[0,.45,0],undefined,n)
  b.cyl(.333,.341,.063,trim,[0,.838,0],undefined,n)
  if(!smart){
    for(let j=0;j<n;j++){
      const a=arc*(j+.5)/n
      const x=.296*Math.cos(a),z=-.296*Math.sin(a)
      const tint=cold&&j%3===0?0x976342:casing
      b.box(.041,.708,(salt?.271:old?.803:.919)*1.849/n,tint,[x,.451,z],[0,a,-.04])
    }
    b.cyl(.31,.307,.044,trim,[0,.138,0],undefined,n)
  }
  if(old){
    b.cyl(.311,.347,.079,green,[0,.899,0],undefined,n)
    ring(b,.27,.037,brass,[0,.936,0])
    b.cyl(.25,.249,.023,black,[0,.944,0],undefined,14)
    b.box(.034,.148,.234,green,[.309,.541,0])
    for(const s of [-1,1])ring(b,.041,.014,brass,[.331,.549,.052*s],[0,Math.PI*.5,0])
    b.cone(.019,.049,cream,[.342,.513,0],[0,0,Math.PI],5)
  }else{
    chute(b,trim)
    if(cold){
      b.cyl(.16,.369,.116,iron,[0,.929,0],undefined,n)
      b.cyl(.17,.348,.096,ice,[0,.978,0],undefined,n)
      b.ball(.318,snow,[0,1.012,0],[1,.272,1],10)
      for(let j=0;j<5;j++){
        const a=j*.178+.711
        b.cone(.022,.105+.014*j,ice,[.328*Math.cos(a),.867,.328*Math.sin(a)],[0,0,Math.PI],6)
      }
    }else if(smart){
      b.cyl(.24,.335,.127,cream,[0,.929,0],undefined,n)
      b.cyl(.224,.257,.036,blue,[0,1,0],undefined,n)
      b.cyl(.304,.304,.037,0x65f9be,[0,.447,0],undefined,n)
      b.box(.039,.265,.154,blue,[.304,.418,0])
      for(let i=0;i<4;i++)b.box(.031,.026,.107,i<3?0x73ffc1:zinc,[.316,.343+i*.049,0])
    }else{
      b.cyl(.268,.329,.061,zinc,[0,.893,0],undefined,n)
      b.box(.04,.041,.258,iron,[0,.978,0])
      for(const s of [-1,1])b.box(.043,.067,.04,iron,[0,.947,.111*s])
      if(salt){
        for(const y of [.289,.566])ring(b,.318,.019,orange,[0,y,0])
        b.box(.063,.258,.076,zinc,[.319,.431,0])
        b.box(.063,.161,.221,cream,[.322,.426,0])
        b.box(.064,.086,.144,red,[.329,.427,0])
      }else{
        for(const s of [-1,1])b.box(.072,.254,.041,trim,[.285,.414,.134*s])
        for(let j=0;j<6;j++)b.box(.049,.026,.25,iron,[.313,.307+.044*j,0],[0,0,-.277])
        for(const s of [-1,1])b.box(.087,.121,.117,zinc,[0,.851,.311*s])
      }
    }
  }
  return b
}
