import * as T from 'three'

/** One living silhouette per slice. Flushing a page before the next
 * keeps deferred canvas work out of the GPU upload. Row zero in a
 * data texture is the bottom of the picture used on the tree card. */
export function* crownPages(width:number,height:number,draw:(g:CanvasRenderingContext2D,j:number,w:number,h:number)=>void){
  const page=document.createElement('canvas')
  page.width=width
  page.height=height
  const g=page.getContext('2d',{willReadFrequently:true})!
  const span=4*width,rgba=new Uint8Array(3*span*height)
  for(let j=0;j<3;j++){
    g.clearRect(0,0,width,height)
    g.save()
    g.translate(width*.5,0)
    draw(g,j,width,height)
    g.restore()
    const pixels=g.getImageData(0,0,width,height).data
    for(let i=0;i<height;i++){
      rgba.set(pixels.subarray(i*span,(i+1)*span),span*((height-i-1)*3+j))
    }
    if(j<2)yield
  }
  const map=new T.DataTexture(rgba,width*3,height)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=8
  map.needsUpdate=true
  return map
}
