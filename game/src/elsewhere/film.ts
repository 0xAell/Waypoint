import * as T from 'three'
import type {Site} from './site'

// Reflect only objects above the water or road. The service cameras
// still use their regular layers, including the saloon's private view.
const layer=27
export function reflect<TObj extends T.Object3D>(object:TObj){
  object.traverse(o=>o.layers.enable(layer))
  return object
}

export const silver=/*glsl*/`
  uniform sampler2D image;
  uniform mat4 lens;
  uniform vec3 eye;
  uniform float hasImage;
  vec3 reflection(vec3 p,vec2 ripple,vec3 fallback){
    if(hasImage<.5||distance(eye,cameraPosition)>.075)return fallback;
    vec4 projected=lens*vec4(p,1.);
    if(projected.w<.05)return fallback;
    vec2 uv=.5+.5*projected.xy/projected.w+ripple;
    vec2 edge=smoothstep(vec2(0.),vec2(.09),min(uv,1.-uv));
    return mix(fallback,texture2D(image,uv).rgb,edge.x*edge.y);
  }
`

/** A second view through the opposite side of the plane. The crop
 * is wider than the main lens so ripples still have an image to bend.
 * No scene is loaded or cloned to make the reflection. */
export function film(site:Pick<Site,'cleanup'|'prepare'|'root'|'small'|'time'>,plane:(normal:T.Vector3,point:T.Vector3,camera:T.PerspectiveCamera)=>boolean){
  const view=new T.PerspectiveCamera()
  view.layers.set(layer)
  const rt=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType})
  const size=new T.Vector2()
  const lens=new T.Matrix4()
  const clip=new T.Matrix4()
  const previous=new T.Quaternion()
  const eye=new T.Vector3()
  const ray=new T.Vector3()
  const n=new T.Vector3()
  const center=new T.Vector3()
  const hasImage={value:0}
  let at=-Infinity
  let canvas:HTMLCanvasElement|undefined
  // Reduced motion can keep the camera and clock unchanged indefinitely.
  // A lost framebuffer is no longer a valid cached reflection in that case.
  const invalidate=()=>{at=-Infinity}
  site.cleanup.push(()=>{
    canvas?.removeEventListener('webglcontextlost',invalidate)
    rt.dispose()
  })
  site.prepare.push((renderer,camera,eco)=>{
    const scene=site.root.parent
    hasImage.value=0
    if(!scene||eco||site.small||!plane(n,center,camera)){
      at=-Infinity
      return
    }
    if(canvas!==renderer.domElement){
      invalidate()
      canvas?.removeEventListener('webglcontextlost',invalidate)
      canvas=renderer.domElement
      canvas.addEventListener('webglcontextlost',invalidate)
    }
    const height=ray.subVectors(camera.position,center).dot(n)
    if(height<.09)return
    if(site.time>=at&&site.time-at<1/20&&camera.position.distanceToSquared(eye)<.003 &&
       Math.abs(previous.dot(camera.quaternion))>.999998&&clip.equals(camera.projectionMatrix)){
      hasImage.value=1
      return
    }
    renderer.getDrawingBufferSize(size)
    const k=Math.min(.57,760/Math.max(size.x,size.y))
    rt.setSize(Math.max(1,Math.round(size.x*k)),Math.max(1,Math.round(size.y*k)))
    eye.copy(camera.position)
    previous.copy(camera.quaternion)
    clip.copy(camera.projectionMatrix)
    view.position.copy(eye).addScaledVector(n,-2*height)
    view.up.setFromMatrixColumn(camera.matrixWorld,1).reflect(n)
    view.lookAt(camera.getWorldDirection(ray).reflect(n).add(view.position))
    view.updateMatrixWorld()
    view.projectionMatrix.copy(clip)
    const p=view.projectionMatrix.elements
    p[0]*=.91
    p[5]*=.91
    p[8]*=-1
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
    lens.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
    const saved=renderer.getRenderTarget()
    const before=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    try{
      renderer.setRenderTarget(rt)
      renderer.render(scene,view)
      hasImage.value=1
      at=site.time
    }finally{
      renderer.setRenderTarget(saved)
      renderer.shadowMap.needsUpdate=before
    }
  })
  return {lens:{value:lens},image:{value:rt.texture},hasImage,eye:{value:eye}}
}
