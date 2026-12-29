import * as T from 'three'
import type {Snowpack} from './snowpack'
import {accessPlates,busResin} from './wear'
import {tunnel} from '../park/chart'
import {addBuildings} from '../borough/streets'
import {Builder, canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {asphaltTexture,footpathMaterial} from '../world/surfacing'
import type {Colliders} from '../world/colliders'
import type {WetRoad} from '../world/wetRoad'
import {elevation,FIFTH,half,latitude,MADISON,width} from './line'

// All quads sample the same grade as the tyres. Break each strip at
// the surveyed elevations so long lens views never show a floating kerb.
class Surface{
  private verts:number[]=[]
  private uv:number[]=[]
  private lane:number[]=[]
  private resin:number[]=[]
  private index:number[]=[]
  constructor(private period:number){}
  tile(l:number,r:number,top:number,bottom:number,lift:number,center=0,curb=0,cross=0){
   if(r<=l||bottom<=top)return
   const p=this.verts.length/3
   for(const x of [l,r])for(const z of [top,bottom]){
     this.verts.push(x,elevation(z)+lift,z)
     this.uv.push(x/this.period,z/this.period)
     this.lane.push(x-center,x-l,r-x)
     if(curb)this.resin.push((x-center)*curb+half(center)-1.96,z-top,bottom-z)
     // Outside the red lanes, reuse their two spare coordinates for
     // the offset from the side street axis and its surveyed half-width.
     else if(cross)this.resin.push(-9,z-latitude(cross),width(cross))
     else this.resin.push(-9,0,0)
   }
   this.index.push(p,p+1,p+2,p+2,p+1,p+3)
  }
  geo(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.verts,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setAttribute('lane',new T.Float32BufferAttribute(this.lane,3))
   g.setAttribute('lanePaint',new T.Float32BufferAttribute(this.resin,3))
   g.setIndex(this.index)
   g.computeVertexNormals()
   return g
  }
}
export const avenues=[FIFTH,MADISON]
export const cutThrough=(i:number)=>i<=59||i===65||i===79||i===86||i===97
export const curbAngle=(a:number,b:number)=>Math.atan2(elevation(a)-elevation(b),b-a)
export function strip(b:Builder,x:number,a:number,c:number,w:number,h:number,base:number,color:string){
 if(c-a<.01)return
 const y=elevation(a),z=elevation(c)
 b.box(w,h,Math.hypot(c-a,z-y),color,[x,(y+z)*.5+base+h*.5,(a+c)*.5],[curbAngle(a,c),0,0])
}
// Lay the enamel on the tarmac, after the bus-lane resin and under
// winter deposits. It follows every break in the grade and picks up
// the same reflections as the road. A single depth surface keeps the
// edge of a crossing flush even from a wheel-height camera.
function markings(mat:T.MeshStandardMaterial){
 const previous=mat.onBeforeCompile
 const key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-enamel-1'
 mat.onBeforeCompile=(s,r)=>{
   previous.call(mat,s,r)
   s.fragmentShader=/*glsl*/`
     // Pixel coverage falls with line width instead of drawing a full
     // bright sample for a hairline at a low viewing angle.
     float stripeCover(float distanceToLine,float radius,float aa){
       return clamp(.5+.5*(radius-distanceToLine)/aa,0.,min(1.,radius/aa));
     }
   `+s.fragmentShader.replace('#include <normal_fragment_begin>',/*glsl*/`
     {
       vec2 aa=max(vec2(.001),.59*fwidth(vRoad.xz));
       float enamel=0.,ochre=0.;
       if(resin.x>-2.){
         // Fifth and Madison face in opposite directions. The short
         // length north of 97th has no entry crossing or stop bar.
         bool northStub=vRoad.z-resin.y < -3150.;
         float endDist=northStub?resin.z:min(resin.y,resin.z);
         float span=stripeCover(abs(endDist-2.05),1.39,aa.y);
         float keyX=mod(vLane.y-.59+.565,1.13)-.565;
         float zebra=span*stripeCover(abs(keyX),.265,aa.x)*step(.0,vLane.z+keyX);
         float stopDist=vRoad.x<70.?resin.z:resin.y;
         float bar=northStub?0.:stripeCover(abs(stopDist-4.55),.215,aa.y);
         float solid=stripeCover(abs(resin.x-1.715),.0625,aa.x)
                     *smoothstep(.17-aa.y,.17+aa.y,endDist);
         float along=northStub?resin.z-.715:resin.y-.565;
         float stroke=mod(along,9.72)-4.86;
         float dash=stripeCover(abs(stroke),1.425,aa.y);
         if(northStub?resin.y+stroke<1.425:resin.z+stroke<=3.575)dash=0.;
         dash*=stripeCover(abs(abs(resin.x-6.925)-1.725),.07,aa.x);
         enamel=max(max(bar,zebra),max(solid,dash));
       }else if(resin.z>0.){
         // The two halves meet at the centreline, so the keys keep
         // the same phase as the street turns downhill.
         bool centre=vRoad.x>${FIFTH}&&vRoad.x<${MADISON};
         float gap=centre?min(vLane.y,vLane.z):(vRoad.x<${FIFTH}?vLane.z:vLane.y);
         float keyZ=mod(resin.y+resin.z-.62+.535,1.07)-.535;
         float zebra=stripeCover(abs(keyZ),.265,aa.y)*stripeCover(abs(gap-2.03),1.315,aa.x)
                    *step(.0001,resin.z-resin.y+keyZ);
         float bar=stripeCover(abs(gap-4.44),.135,aa.x);
         if(centre&&resin.z>6.01&&gap>6.)
           ochre=stripeCover(abs(abs(resin.y)-.125),.0415,aa.y);
         enamel=max(zebra,max(bar,ochre));
       }
       float grainWear=clamp(.88+.26*drift+.27*(roadGrain-.46),.61,.987);
       enamel*=grainWear*(1.-smoothstep(93.,173.,length(vViewPosition)));
       vec3 stripe=mix(vec3(.831,.807,.73),vec3(.799,.48,.056),step(.001,ochre));
       diffuseColor.rgb=mix(diffuseColor.rgb,stripe*(1.-.139*uWet),enamel);
       roughnessFactor=mix(roughnessFactor,.628-.33*uWet,enamel*.78);
     }
     #include <normal_fragment_begin>
   `)
 }
}

export function pavement(scene:T.Scene,wet:WetRoad,col:Colliders,snow:Snowpack){
 const asphalt=new Surface(6.87),sidewalk=new Surface(18),ground=new Surface(25)
 const [l,r]=avenues
 const a=l-half(l),b=l+half(l),c=r-half(r),d=r+half(r)
 const rng=new Rng(9132)
 const decor:T.Group[]=[]
 const decals=canvasTexture(512,512,(g,w,h)=>{
  g.fillStyle='#dfdcd1'
  g.font='800 239px "Barlow Condensed"';g.textAlign='center'
  g.fillText('BUS',w/2,207,459);g.fillText('ONLY',w/2,473,464)
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<2408;i++)g.fillRect(rng.range(0,w),rng.range(0,h),rng.range(.7,6),rng.range(.7,3))
 })
 const stencils=new T.MeshBasicMaterial({map:decals,transparent:true,opacity:.72,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const lettering=new T.PlaneGeometry(2.43,5.31)
 // Dark tarmac, limestone pavements and a narrow gutter at each face.
 for(let i=57;i<=96;i++){
   const group=new T.Group()
   group.name='E '+i+' street paint'
   decor.push(group);scene.add(group)
   const z=latitude(i),north=latitude(i+1)
   group.userData.z=(z+north)/2
   const top=north+width(i+1),bottom=z-width(i)
   const block=new Builder('indexed')
   const cuts=[north,top,bottom,z]
   for(let j=0;j<3;j++){
    for(const x of avenues)asphalt.tile(x-half(x),x+half(x),cuts[j],cuts[j+1],.02,x,j===1?(x===l?1:-1):0)
    const end=j===2?i:i+1
    const cross=end<97?end:0
    if(j!==1){
      asphalt.tile(b,c,cuts[j],cuts[j+1],.02,0,0,cross)
      asphalt.tile(d,392,cuts[j],cuts[j+1],.02,0,0,cross)
    }
    if(j!==1&&cutThrough(end))asphalt.tile(end===86?tunnel:-218,a,cuts[j],cuts[j+1],.02,0,0,cross)
    else sidewalk.tile(-16.7,a,cuts[j],cuts[j+1],.17)
   }
   ground.tile(i>=59?-16.7:-490,445,north,z,-.15)
   sidewalk.tile(b,c,top,bottom,.17)
   sidewalk.tile(d,294,top,bottom,.17)
   sidewalk.tile(310,392,top,bottom,.17)
   asphalt.tile(294,310,top,bottom,.02,302)
   if(i<59)sidewalk.tile(-218,a,top,bottom,.17)
   if(i>=80&&i<84)sidewalk.tile(-42,-16.7,north,z,.17)
   if(i===59)for(const v of [-1,1])strip(block,a-2.8,v<0?north:top,v<0?top:bottom,5.9,.04,.161,'#b8b1a2')
   for(const side of [a,b,c,d]){
    const west=side===a||side===c
    const sign=west?-1:1
    const t=side===a&&!cutThrough(i+1)?north:top
    const h=side===a&&!cutThrough(i)?z:bottom
    strip(block,side+sign*.107,t,h,.24,.26,-.076,'#a8a294')
    strip(block,side-sign*.23,t,h,.39,.012,.021,'#535457')
    strip(block,side+sign*.196,t,h,.061,.007,.18,'#746c61')
    for(let zz=t+1;zz<h;zz+=7.48)block.box(.233,.005,.061,'#625e55',[side+sign*.108,elevation(zz)+.185,zz])
    for(const zz of [t+1,h-1]){
      block.box(.33,.035,.78,'#20232a',[side-sign*.22,elevation(zz)+.034,zz],[curbAngle(t,h),0,0])
      for(let m=-3;m<=3;m++)block.box(.33,.047,.03,'#545250',[side-sign*.22,elevation(zz+m*.104)+.031,zz+m*.104])
    }
   }
   for(const end of [i,i+1]){
    const p=latitude(end),m=(end===i?-1:1)*width(end),e=p+m
    for(const [x1,x2] of [[b,c],[d,294],[310,392],...(cutThrough(end)?[[end===86?tunnel:-218,a]]:[])]){
      block.box(x2-x1,.218,.213,'#aaa799',[(x1+x2)/2,elevation(e)+.062,e+Math.sign(m)*.105])
    }
   }
   for(const x of [294,310])strip(block,x+(x>302?1:-1)*.106,top,bottom,.213,.218,-.047,'#aaa799')
   if(i===96){
    // The last playable block continues past the eastbound turn at 97th.
    const end=north-width(97)
    for(const x of avenues){
      const hw=half(x)
      for(const s of [-1,1])strip(block,x+s*(hw+.105),-3151,end,.213,.218,-.047,'#aaa799')
    }
    for(const [x1,x2] of [[-218,a],[b,c],[d,392]]){
      block.box(x2-x1,.218,.213,'#aaa799',[(x1+x2)/2,elevation(end)+.062,end-.105])
    }
   }
   for(const x of avenues){
    const dir=x===l?1:-1,hw=half(x)
    const q=x-dir*(hw-1.96)
    const word=new T.Mesh(lettering,stencils)
    const zz=(top+bottom)*.5+dir*4.8
    word.position.set(q,elevation(zz)+.024,zz)
    word.rotation.set(-Math.PI*.5+curbAngle(top,bottom),0,dir>0?Math.PI:0)
    group.add(word)
   }
   group.add(block.mesh(snow.paint,false))
 }
 // The survey includes one row of entrances on the north side of 97th.
 const north=latitude(97),end=north-width(97)
 ground.tile(-490,445,-3151,north,-.15)
 for(const x of avenues){
   asphalt.tile(x-half(x),x+half(x),-3151,end,.02,x,x===l?1:-1)
   asphalt.tile(x-half(x),x+half(x),end,north,.02,x)
 }
 for(const [x1,x2] of [[-218,a],[b,c],[d,392]]){
   asphalt.tile(x1,x2,end,north,.02)
   sidewalk.tile(x1,x2,-3151,end,.17)
 }
 addBuildings(col)
 const asphaltMap=asphaltTexture()
 const texture=canvasTexture(256,256,(g,w,h)=>{
    g.fillStyle='#908e8c';g.fillRect(0,0,w,h)
    for(let k=0;k<3000;k++){
      g.fillStyle=rng.pick(['#33313815','#eee8dc16','#25303f27'])
      g.beginPath();g.ellipse(rng.next()*w,rng.next()*h,2+rng.next()*10,3+rng.next()*22,0,0,6.29);g.fill()
    }
 },false)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 const tarmac=new T.Mesh(asphalt.geo(),new T.MeshStandardMaterial({map:asphaltMap,roughnessMap:texture,bumpMap:asphaltMap,bumpScale:.041,metalness:.047}))
 tarmac.receiveShadow=true
 wet.attach(tarmac)
 busResin(tarmac.material)
 markings(tarmac.material)
 scene.add(accessPlates(snow))
 const slabs=new T.Mesh(sidewalk.geo(),footpathMaterial())
 slabs.receiveShadow=true;slabs.material.color.setScalar(1.62)
 const turf=new T.Mesh(ground.geo(),new T.MeshLambertMaterial({color:'#627548'}))
 turf.receiveShadow=true
 snow.glaze(tarmac.material,'tarmac')
 snow.glaze(slabs.material,'footpath')
 snow.glaze(turf.material,'lawn')
 scene.add(slabs,tarmac,turf)
 return (z:number)=>{for(const group of decor)group.visible=Math.abs(group.userData.z-z)<320}
}
