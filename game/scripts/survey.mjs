// No credentials or tile server. Read the public New York City Open Data
// releases only when rebuilding the compact, pinned geometry, never at play time.
// Data notes, modelling limits and attribution in docs/manhattan.md.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const area="intersects(the_geom, 'POLYGON ((-73.9774 40.76446, -73.9581 40.7903, -73.95015 40.7866, -73.96999 40.76072, -73.9774 40.76446))')"
await mkdir('captures/survey',{recursive:true})
await mkdir('src/manhattan',{recursive:true})
async function query(name,id,fields){
 const path='captures/survey/'+name+'.geojson'
 if(process.argv.includes('--download')){
   const u=new URL('https://data.cityofnewyork.us/resource/'+id+'.geojson')
   u.searchParams.set('$limit','25000')
   u.searchParams.set('$where',area)
   if(fields)u.searchParams.set('$select',fields)
   const res=await fetch(u)
   if(!res.ok)throw Error(name+' '+res.status)
   const raw=await res.text()
   if(!JSON.parse(raw).features?.length)throw Error('No features')
   await writeFile(path,raw)
 }
 const buffer=await readFile(path)
 const rows=JSON.parse(buffer).features
 console.log(name,rows.length,createHash('sha256').update(buffer).digest('hex'))
 assert.ok(rows.length<25000)
 return rows
}
const roads=await query('roads','inkn-q76z')
const buildings=await query('buildings','5zhs-2jue','the_geom,height_roof,ground_elevation,construction_year,bin')
// Tangent plane at 59th and Fifth. In Three the avenue runs along -Z.
const a=[-73.973016,40.764287], b=[-73.955779,40.787922]
const angle=Math.atan2((b[0]-a[0])*84420,(b[1]-a[1])*111050)
const c=Math.cos(angle),s=Math.sin(angle)
const rnd=t=>Math.round(t*10)/10
const local=([lng,lat])=>{
 const e=(lng-a[0])*84420,n=(lat-a[1])*111050
 return [rnd(e*c-n*s),rnd(-n*c-e*s)]
}
const streets=Array.from({length:41},(_,i)=>{
 const k=i+57
 const road=roads.filter(f=>f.properties.stname_label==='E '+k+' ST').find(f=>{
  const line=f.geometry.coordinates[0].map(local)
  return Math.min(line[0][0],line.at(-1)[0])<60&&Math.max(line[0][0],line.at(-1)[0])>60
 })
 const {streetwidth,trafdir}=road.properties
 const line=road.geometry.coordinates[0].map(local)
 const [x,z]=line[0],[x2,z2]=line.at(-1)
 return [rnd((z+z2)/2),rnd(Number(streetwidth)*.3048),trafdir==='TW'?0:Math.sign(x2-x)*(trafdir==='FT'?1:-1)]
})
const blocks=[],levels=[]
for(const {geometry,properties:p} of buildings){
 for(const polygon of geometry.coordinates){
  const f=polygon[0].slice(0,-1).map(local)
  const xs=f.map(q=>q[0]),zs=f.map(q=>q[1])
  const xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs)
  const x=rnd((xmin+xmax)*.5),z=rnd((zmin+zmax)*.5)
  const h=rnd(+p.height_roof*.3048), y=rnd(+p.ground_elevation*.3048)
  if (x>5&&x<202&&y>0&&y<46)levels.push([z,y])
  if(xmax< -160||xmin>331||zmin>173||zmax< -3140||h<2.2||!Number.isFinite(h))continue
  const corners=f.filter(([u,v],i)=>{
    const [r,t]=f[(i+f.length-1)%f.length],[q,w]=f[(i+1)%f.length]
    return Math.abs((q-r)*(v-t)-(w-t)*(u-r))>Math.hypot(q-r,w-t)*.115
  })
  if(corners.length<3)continue
  const points=corners.flatMap(([u,v])=>[Math.round(10*(u-x)),Math.round(10*(v-z))])
  blocks.push([x,z,h,Number(p.construction_year)||0,points])
 }
}
blocks.sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2])
// Median curb datum, interpolated again by the route. Guard against an
// isolated bad record creating a steep step across any one intersection.
for(const street of streets){
 const ys=levels.filter(([z])=>Math.abs(z-street[0])<103).map(([,y])=>y).sort((a,b)=>a-b)
 assert.ok(ys.length)
 street.push(ys[ys.length>>1])
}
const result=JSON.stringify({streets,blocks})+'\n'
console.log(blocks.length,'masses',streets.map(p=>p[3]).join(' '),result.length,'bytes')
await writeFile('src/manhattan/survey.json',result)
