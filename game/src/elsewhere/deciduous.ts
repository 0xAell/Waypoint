import * as T from 'three'
import {Rng,noise2} from '../core/math'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'
import {twig,treePicture,summerCrown,sway,bark,type Layer} from '../park/hardwood'

function live(site:Site,mesh:T.InstancedMesh,layer:Layer){
  const m=mesh.material as T.MeshLambertMaterial
  m.customProgramCacheKey=()=>'hardwood-'+layer
  m.onBeforeCompile=s=>{
    sway(site.u,s,layer)
    if(layer==='trunk')bark(s)
    else{
      s.fragmentShader='uniform float dark; uniform vec3 solar;\n'+s.fragmentShader
        .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
        .replace('#include <opaque_fragment>',/*glsl*/`
          vec3 day=-normalize(inverseTransformDirection(vViewPosition,viewMatrix));
          float through=pow(max(0.,dot(day,solar)),3.);
          outgoingLight+=diffuseColor.rgb*(.14+.79*through)*(1.-.91*dark);
          #include <opaque_fragment>
        `)
    }
  }
  if(!mesh.castShadow)return
  const depth=site.material(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
  depth.customProgramCacheKey=()=>'hardwood-depth-'+layer
  depth.onBeforeCompile=s=>sway(site.u,s,layer)
  mesh.customDepthMaterial=depth
}

export function* trees(site:Site,street:Pin[],landscape:Pin[],terraces:Pin[]=[]){
  const foliage=site.texture(twig())
  yield
  const wood=site.texture(yield* treePicture(foliage.image))
  yield
  const tree=summerCrown()
  const autumn=[0xffb640,0xeab835,0xfd8d26,0xe07035,0xeda741,0xffcc61,0xaea745,0xbc4b1f]
  const color=site.place==='past'?autumn:[0x628749,0x8ab459,0x81ab4e,0x438157,0x7b9d42]
  const all=[...street,...landscape]
  const rng=new Rng(358371)
  const crowns=all.map(({matrix,box})=>{
    const e=matrix.elements
    const tint=color[Math.floor(noise2(e[12]*.063,e[14]*.091)*color.length*.72+rng.next()*color.length*.28)]
    const item=pin(0,0,0,0,1,new T.Color(tint),box)
    item.matrix.copy(matrix)
    return item
  })
  const leaf=new T.MeshLambertMaterial({
    map:foliage,vertexColors:true,alphaTest:.398,side:T.DoubleSide,shadowSide:T.DoubleSide,
  })
  const stand=new T.MeshLambertMaterial({map:wood,alphaTest:.36,side:T.DoubleSide})
  const bark=site.paint.clone()
  live(site,scatter(site,'Hardwood trunks',tree.trunk,bark,all,{far:65,cast:true}),'trunk')
  live(site,scatter(site,'Wind in the leaves',tree.leaves,leaf,crowns,{far:65,cast:true,mirror:true}),'leaves')
  const far=crowns.map(p=>({...p,tint:p.tint!.clone().multiplyScalar(.744)}))
  const card=new T.PlaneGeometry(7.49,9.79).translate(0,4.895,0)
  const n=card.attributes.normal
  for(let i=0;i<n.count;i++)n.setXYZ(i,i%2?.32:-.32,.94,.22)
  live(site,scatter(site,'Woodland crowns',card,stand,far,{near:65,far:363,mirror:true}),'crown')
  if(terraces.length)scatter(site,'Rooftop grove',card,stand,terraces,{far:261,mirror:true})
}
