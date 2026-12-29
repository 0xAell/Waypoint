import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {square as sq} from './endgame'

// Local +Z faces the pedestrian. The two dimensions are also the physical
// footprint of a piece, and the reference size when a flower bed is scaled.
export const sizes={
  bed:[12,5],bench:[2.123,.681],lamp:[.472,.472],
  stool:[.588,.588],table:[1.11,1.11],fold:[4.36,4.36],coil:[5.6,5.6]
}
export type Piece=keyof typeof sizes
const iron='#24423e',edge='#152f33',stone='#b5aa99',cap='#dccdb3',sides=[-1,1]
const wood=['#9b5c37','#b46c42','#975634','#a0603a','#884522']
const τ=Math.PI*2

function lawn(b:Builder){
  b.box(11.91,.362,4.91,'#867964',[0,.14,0])
  b.box(11.96,.055,4.96,'#6b5a4e',[0,.29,0])
  for(const s of sides){
    b.box(12,.152,.198,cap,[0,.383,s*2.401])
    b.box(.189,.152,4.606,cap,[s*5.905,.383,0])
  }
  b.box(11.624,.107,4.633,'#687443',[0,.349,0])
  // Slightly richer humus below the clipped privet.
  for(const s of sides)b.box(11.32,.022,.97,'#5c5d3c',[0,.41,s*1.678])
}

function rail(b:Builder){
  for(const s of sides){
    for(let i=0;i<11;i++){
      const x=-5.716+i*1.143
      b.box(.042,.365,.039,edge,[x,.614,s*2.373])
      b.cyl(.048,.051,.063,iron,[x,.799,s*2.373],undefined,6)
      if(i>0&&i%2===0)b.box(.015,.156,.198,'#746b59',[x-.626,.387,s*2.402])
    }
    for(let i=0;i<2;i++){
      const h=.56+.149*i
      b.box(11.44,.023,.026,iron,[0,h,s*2.373])
      b.box(.024,.024,4.753,iron,[s*5.71,h,0])
    }
  }
}

function bench(b:Builder){
  for(const s of sides){
    b.box(.078,.506,.077,iron,[s*.823,.218,.176],[.062,0,0])
    b.box(.078,1.017,.074,iron,[s*.823,.469,-.235],[-.123,0,0])
    b.box(.083,.08,.486,edge,[s*.823,.393,-.013])
    b.box(.086,.223,.061,iron,[s*.823,.564,.131])
    b.box(.085,.054,.467,iron,[s*.823,.677,-.049])
  }
  b.box(1.694,.099,.082,edge,[0,.274,.037])
  for(let i=0;i<5;i++){
    b.box(2.123,.054,.091,wood[i],[0,.472,-.169+.105*i])
    b.box(2.117,.079,.048,wood[(i+3)%5],[0,.593+i*.091,-.194-i*.014],[-.147,0,0])
  }
}

function lamp(b:Builder,lit=false){
  if(lit){
    b.cyl(.231,.161,.474,'#fff4c9',[0,3.904,0],undefined,6,1.439)
    return
  }
  b.cyl(.183,.233,.326,edge,[0,.14,0],undefined,8)
  b.cyl(.087,.147,.596,iron,[0,.59,0],undefined,8)
  b.cyl(.053,.059,2.724,iron,[0,2.133,0],undefined,7)
  b.cyl(.169,.062,.234,iron,[0,3.558,0],undefined,7)
  b.cyl(.211,.208,.052,edge,[0,3.673,0],undefined,7)
  b.cyl(.094,.286,.132,iron,[0,4.198,0],undefined,6)
  b.cone(.13,.218,edge,[0,4.366,0],undefined,6)
}

function stool(b:Builder){
  b.cyl(.112,.217,.436,edge,[0,.204,0],undefined,9)
  b.cyl(.277,.241,.107,stone,[0,.433,0],undefined,13)
  b.cyl(.293,.276,.021,cap,[0,.492,0],undefined,13)
}

function chess(b:Builder){
  b.box(.631,.142,.631,'#635e57',[0,.047,0])
  b.cyl(.224,.241,.62,'#79756e',[0,.4,0],undefined,8)
  b.box(.931,.103,.931,'#55504e',[0,.687,0])
  b.box(1.103,.126,1.103,'#aba496',[0,.766,0])
}

function position(b:Builder){
  b.box(.828,.008,.828,'#212e2a',[0,.831,0])
  for(let i=0;i<8;i++)for(let j=i%2;j<8;j+=2)b.box(.098,.005,.098,'#e5dbc4',[sq(i),.836,sq(j)])
  for(const s of sides){
    b.box(1.037,.01,.021,'#78694f',[0,.831,s*.478])
    b.box(.021,.01,1.037,'#78694f',[s*.478,.831,0])
  }
  // A king and rook ending. Broad turned bases keep the small pieces
  // readable from the opposite seat.
  for(const [i,j,type] of [[6,2,3],[0,4,1],[5,4,1],[7,0,-3],[0,3,-1],[5,3,-1]]){
    const c=type<0?'#773e2b':'#f0c685',h=Math.abs(type)===3?.094:.065
    const x=sq(i),z=sq(j),y=.839
    b.cyl(.025,.038,.021,c,[x,y+.011,z],undefined,8)
    b.cyl(.012,.023,h,c,[x,y+.018+h/2,z],undefined,7)
    if(Math.abs(type)===1)b.ball(.019,c,[x,y+h+.024,z],1,7)
    else{
      b.cyl(.014,.026,.029,c,[x,y+h+.018,z],undefined,8)
      b.box(.01,.056,.01,c,[x,y+h+.055,z])
      b.box(.038,.009,.01,c,[x,y+h+.058,z])
    }
  }
}

function rook(b:Builder){
  const c='#f4d59c'
  b.cyl(.027,.038,.019,c,[0,.01,0],undefined,12)
  b.cyl(.024,.029,.011,'#b68757',[0,.024,0],undefined,12)
  b.cyl(.017,.024,.055,c,[0,.054,0],undefined,12)
  b.cyl(.031,.021,.025,c,[0,.091,0],undefined,12)
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    b.box(.012,.012,.016,c,[Math.cos(angle)*.024,.108,-Math.sin(angle)*.024],[0,angle,0])
  }
}

function pedestal(b:Builder,r:number){
  b.cyl(r,r,.16,'#4b4940',[0,.049,0],undefined,24)
  b.cyl(r*.943,r*.958,.454,'#978675',[0,.346,0],undefined,24)
  b.cyl(r*.986,r*.986,.113,'#c5b9a6',[0,.631,0],undefined,24)
  b.cyl(r*.702,r*.737,.142,'#48473d',[0,.724,0],undefined,16)
  b.box(.687,.242,.047,'#976931',[0,.353,r*.951])
  for(let i=0;i<4;i++)b.box(.496-i*.062,.012,.017,'#45312b',[0,.431-i*.04,r*.965])
}

function coil(b:Builder){
  pedestal(b,2.782)
  const wall=new T.Shape()
  wall.absarc(0,0,2.015,0,τ,false)
  const hole=new T.Path()
  hole.absarc(.179,-.16,1.622,0,τ,true)
  wall.holes.push(hole)
  for(const s of sides){
    const band=new T.ExtrudeGeometry(wall,{depth:.296,bevelEnabled:true,bevelSegments:2,bevelSize:.063,bevelThickness:.061,curveSegments:19})
    band.translate(0,0,-.148)
    b.add(band,s===1?'#8f5838':'#51675f',[s*.526,2.838,0],[0,s*.932,s*.37])
    b.cyl(.173,.269,.391,'#4d3f37',[s*.531,.878,0],undefined,8)
  }
}

function fold(b:Builder){
  pedestal(b,2.162)
  // Three bent sheets twist around a shared bronze spine. Give each
  // triangle its own normal so the changing facets catch the sun.
  for(let i=0;i<3;i++){
    const geometry=new T.BufferGeometry(),xyz:number[]=[]
    const q=(k:number,t:number)=>{
      const a=i*τ/3+k*.114+t*.517
      const r=.36+t*(.838+.759*Math.sin(.405*k+i*.29))
      return [r*Math.cos(a),.753+k*.329+t*.246*Math.sin(.39*k),r*Math.sin(a)]
    }
    for(let j=0;j<15;j++){
      for(const t of [0,.5]){
        const a=q(j,t),c=q(j+1,t),d=q(j+1,t+.5),e=q(j,t+.5)
        xyz.push(...a,...c,...d,...a,...d,...e,...a,...d,...c,...a,...e,...d)
      }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.computeVertexNormals()
    b.add(geometry,['#366966','#bd783f','#9e502e'][i])
  }
  b.cyl(.113,.218,4.86,'#56443a',[0,3.191,0],undefined,9)
}

// Alternating granite and brass set flush into the paving. Sector joins
// leave a slim band of joint mortar visible from a standing height.
function dial(b:Builder){
  const band=(a:number,d:number,h:number,tone:string,start=0,end=τ,segments=64)=>{
    const geometry=new T.RingGeometry(a,d,segments,1,start,end-start)
    b.add(geometry,tone,[0,h,0],[-Math.PI*.5,0,0])
  }
  band(1.95,6.376,.006,'#6a6c65')
  for(let i=0;i<24;i++){
    const a=(i+.009)*τ/24,z=(i+.991)*τ/24
    band(2.863,4.496,.01,i%2?'#b3ac99':'#9e9b8c',a,z,4)
    band(4.742,5.948,.011,i%2?'#716458':'#817164',a,z,4)
    band(6.091,6.302,.01,i%3?'#7b8179':'#a29a83',a,z,4)
  }
  band(4.475,4.565,.015,'#c99f5b')
  band(4.598,4.677,.015,'#caa25d')
  band(5.927,6.043,.015,'#c99f5b')
  for(let i=0;i<8;i++){
    const a=i*τ/8
    const geometry=new T.BufferGeometry()
    const corners=[[-.272,4.786],[0,5.824],[.272,4.786],[0,5.052]]
    const xyz=corners.flatMap(([x,z])=>[x,0,z])
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setIndex([0,1,3,1,2,3])
    b.add(geometry,'#d8b776',[0,.021,0],[0,a,0])
  }
}

function inset(b:Builder){
  b.box(2.532,.035,3.817,'#5f6260',[0,-.013,0])
  b.box(2.439,.035,3.734,'#8f9586',[0,-.01,0])
  for(const s of sides){
    b.box(2.428,.008,.121,'#4f6256',[0,.008,s*1.759])
    b.box(.122,.008,3.402,'#4f6256',[s*1.149,.008,0])
    for(const k of sides)b.box(.119,.009,.119,'#ad8d61',[s*1.149,.013,k*1.759])
  }
}

export function metalwork(night:{value:number}){
  const metal=new T.MeshLambertMaterial({vertexColors:true})
  metal.name='Garden · patina'
  metal.onBeforeCompile=s=>{
    s.uniforms.dusk=night
    s.vertexShader='varying vec3 sheet;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n sheet=position;')
    s.fragmentShader='varying vec3 sheet;uniform float dusk;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 color=diffuseColor.rgb;
      float oxide=.891+.062*sin(sheet.y*4.193+sheet.x*3.417)+.047*cos(sheet.z*8.621-sheet.y*5.872);
      diffuseColor.rgb*=oxide;
      float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float sparkle=rim*rim*rim;
      float r=length(sheet.xz);
      float a=atan(sheet.x,sheet.z+.00001);
      float fan=.5+.5*cos(a*4.+.51*sheet.y);
      float lamp=.327+.936*fan*fan;
      float base=1.-smoothstep(.26,6.315,sheet.y);
      float flood=lamp*(.286+.799*base)*dusk;
      vec3 reflected=mix(vec3(.193,.241,.282),vec3(.02,.063,.119),dusk);
      totalEmissiveRadiance+=color*oxide*(.099+flood*vec3(1.,.749,.433))+reflected*sparkle;
      totalEmissiveRadiance+=vec3(.66,.311,.088)*smoothstep(.821,.988,fan)*base*base*dusk*step(1.,r)*.291;
    `)
  }
  return metal
}

export function courtModels(){
  const mesh=(make:(b:Builder)=>void)=>{
    const b=new Builder('indexed')
    make(b)
    return b.geometry()
  }
  return {
    bed:mesh(lawn),bench:mesh(bench),lamp:mesh(lamp),stool:mesh(stool),
    table:mesh(chess),fold:mesh(fold),coil:mesh(coil),rail:mesh(rail),
    board:mesh(position),rook:mesh(rook),lens:mesh(b=>lamp(b,true)),street:mesh(lines),
    dial:mesh(dial),inset:mesh(inset)
  }
}

function lines(b:Builder){
  const yellow='#d6aa53',white='#dcd9c9'
  for(const side of sides){
    b.box(.086,.007,56.6,yellow,[side*.138,.034,0])
    for(let j=-25;j<26;j+=8.72)b.box(.122,.007,2.58,white,[side*3.831,.034,j])
    b.box(7.487,.009,.391,white,[side*3.979,.036,side*25.571])
    for(let i=0;i<14;i++)b.box(.502,.008,2.387,white,[-7.351+i*1.127,.035,side*28.481])
  }
}

export function accent(kind:Piece,seed:number){
  const rng=new Rng(seed)
  if(kind==='fold'||kind==='coil')return new T.Color(1,.98,.957)
  return new T.Color().setRGB(rng.range(.884,1.079),rng.range(.927,1.031),rng.range(.854,1.147))
}
