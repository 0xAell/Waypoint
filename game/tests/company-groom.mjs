import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Bone,Ray, Vector3,Triangle} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {headwear}=await server.ssrLoadModule('/src/company/winter.ts')
  const {hair}=await server.ssrLoadModule('/src/company/hair.ts')
  const {face,Portrait}=await server.ssrLoadModule('/src/passengers/portrait.ts')
  const {style}=await server.ssrLoadModule('/src/company/styles.ts')
  const {Sculpt}=await server.ssrLoadModule('/src/passengers/sculpt.ts')
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const people=[...cast(Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))).values()]
  const hit=new Vector3(),tri=new Triangle()
  function clearance(b,s){
    const shell=new Sculpt()
    face(shell,new Bone(),new Portrait(),'local',s.skin)
    // Project rays from the skull through the crest and temples at every
    // painted sample. The cap must enclose them, including in hard rim light.
    const [start,n,rows]=shell.patches
    const rays=[]
    const origin=new Vector3(0,.017,.013)
    for(let i=start;i<start+n*(rows+1);i++){
      const p=new Vector3().fromArray(shell.vertices,i*3)
      if(p.y>.17||p.z>.091&&p.y>.001||p.y>.078&&p.z>-.045&&Math.abs(p.x)>.11){
        const depth=p.distanceTo(origin)
        rays.push({inner:depth,outer:0,ray:new Ray(origin,p.clone().sub(origin).normalize()),p})
      }
    }
    for(let i=0;i<b.index.length;i+=3){
      tri.a.fromArray(b.vertices,b.index[i]*3)
      tri.b.fromArray(b.vertices,b.index[i+1]*3)
      tri.c.fromArray(b.vertices,b.index[i+2]*3)
      if(Math.max(tri.a.y,tri.b.y,tri.c.y)<-.08)continue
      for(const r of rays)if(r.ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))r.outer=Math.max(r.outer,origin.distanceTo(hit))
    }
    assert.ok(rays.length>100)
    const {outer,inner,p}=rays.sort((a,b)=>a.outer-a.inner-b.outer+b.inner)[0]
    assert.ok(outer>=inner+.0005,s.cut+' exposed scalp at '+p.toArray().map(x=>x.toFixed(3))+' gap '+(outer-inner))
  }
  let cuts=0,cropped=0
  const checked=new Set()
  for(const part of people){
    const s=style(part)
    if(!['cropped','fade','workcap','knit'].includes(s.cut)){
      const profile=s.cut+!!s.skin.detail
      if(!checked.has(profile)){
        const back=new Sculpt()
        hair(back,{extra(){}},{...s,glasses:false,earring:false})
        clearance(back,s)
        checked.add(profile)
        if(s.cut==='bob'){
          // Looking forward over June's shoulder, the crown and hem used
          // to cross one another in diamonds as the bus swayed.
          const ray=new Ray(new Vector3(),new Vector3(0,0,-1))
          for(const x of [-.067,-.038,.003,.041,.075])for(let y=-.144;y<=.134;y+=.013){
            ray.origin.set(x,y,.36)
            let hits=0
            for(let i=0;i<back.index.length;i+=3){
              tri.a.fromArray(back.vertices,back.index[i]*3)
              tri.b.fromArray(back.vertices,back.index[i+1]*3)
              tri.c.fromArray(back.vertices,back.index[i+2]*3)
              if(ray.intersectTriangle(tri.a,tri.b,tri.c,true,hit)&&hit.z>.061)hits++
            }
            assert.equal(hits,1,'A single continuous bob from nape to crown')
          }
        }
      }
      continue
    }
    cuts++
    const b=new Sculpt()
    hair(b,{},{...s,glasses:false,earring:false})
    // Cast through the ear bowl in profile. Even a narrow spike coming
    // through the helix is visible from the neighbouring passenger seat.
    const rays=[]
    for(const d of [-1,1])for(let y=-.043;y<.023;y+=.004)
      for(let z=-.018;z<=.009;z+=.003)
        rays.push(new Ray(new Vector3(.24*d,y,z),new Vector3(-d,0,0)))
    let outer=0
    for(let i=0;i<b.index.length;i+=3){
      tri.a.fromArray(b.vertices,b.index[i]*3)
      tri.b.fromArray(b.vertices,b.index[i+1]*3)
      tri.c.fromArray(b.vertices,b.index[i+2]*3)
      if(Math.min(tri.a.y,tri.b.y,tri.c.y)>.023)continue
      for(const r of rays)if(r.intersectTriangle(tri.a,tri.b,tri.c,false,hit))outer=Math.max(outer,r.origin.x>0?hit.x:-hit.x)
    }
    assert.ok(outer<=.166,part.name+' has hair cutting through the ear at '+outer)
    if(s.cut==='workcap'&&!checked.has('peak')){
      // The lining and the cap must share a hem. Two overlapping shells
      // draw a jagged line across the flap on a turn of the head.
      const lining=new Sculpt()
      headwear(lining,s)
      const probe=new Ray()
      for(const d of [-1,1])for(let j=0;j<36;j++){
        const a=(j+.413)*Math.PI/18
        probe.origin.set(.27*d,.026+.092*Math.cos(a),.023+.071*Math.sin(a))
        probe.direction.set(-d,0,0)
        const surfaces=[]
        for(let i=0;i<lining.index.length;i+=3){
          tri.a.fromArray(lining.vertices,lining.index[i]*3)
          tri.b.fromArray(lining.vertices,lining.index[i+1]*3)
          tri.c.fromArray(lining.vertices,lining.index[i+2]*3)
          if(probe.intersectTriangle(tri.a,tri.b,tri.c,true,hit)&&Math.abs(hit.x)>.181)
            surfaces.push(hit.x)
        }
        assert.equal(surfaces.length,1,'One outward facing fabric layer at the piping')
      }
      const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
      for(const x of [-.07,-.03,0,.03,.07]){
        ray.origin.set(x,.17,-.247)
        let bottom=.17,top=0
        for(let i=0;i<b.index.length;i+=3){
          tri.a.fromArray(b.vertices,b.index[i]*3)
          tri.b.fromArray(b.vertices,b.index[i+1]*3)
          tri.c.fromArray(b.vertices,b.index[i+2]*3)
          if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)){
            top=Math.max(top,hit.y)
            bottom=Math.min(bottom,hit.y)
          }
        }
        assert.ok(top-bottom>.002&&top-bottom<.012,part.name+' peak thickness '+(top-bottom))
      }
      checked.add('peak')
    }
    if(s.cut==='knit'&&!checked.has('welt')){
      // Look up from a neighbouring seat. The lower edge should fold
      // in against the head without gaps or separate projecting pins.
      const ray=new Ray(new Vector3(),new Vector3(0,1,0))
      for(let j=0;j<80;j++){
        const a=(j+.135)*Math.PI/40
        ray.origin.set(.196*Math.sin(a),.065,-.196*Math.cos(a))
        let lined=false
        for(let i=0;i<b.index.length;i+=3){
          tri.a.fromArray(b.vertices,b.index[i]*3)
          tri.b.fromArray(b.vertices,b.index[i+1]*3)
          tri.c.fromArray(b.vertices,b.index[i+2]*3)
          if(ray.intersectTriangle(tri.a,tri.b,tri.c,true,hit)&&hit.y<.145){lined=true;break}
        }
        assert.ok(lined,part.name+' open under the folded cuff at '+a)
      }
      checked.add('welt')
    }
    const profile=s.cut+!!s.skin.detail
    if((s.cut==='cropped'||s.cut==='fade')&&!checked.has(profile)){
      clearance(b,s)
      checked.add(profile)
    }
    if(s.cut!=='cropped')continue
    cropped++
    // The two sides of the moustache should meet below the nose,
    // follow the lip and taper where they return into the cheek.
    const whiskers=[]
    for(let i=0;i<b.vertices.length;i+=3){
      const [x,y,z]=b.vertices.slice(i,i+3)
      if(y<-.047&&z<-.112&&Math.abs(x)<.103)whiskers.push([x,y,z])
    }
    assert.ok(whiskers.length>100)
    assert.ok(whiskers.some(([x,y,z])=>Math.abs(x)<.0018&&y>-.078&&z<-.178),part.name+' split into two floating whiskers')
    assert.ok(!whiskers.some(([x,y,z])=>Math.abs(x)<.021&&y<-.087&&z<-.181),part.name+' lost the speaking edge of the lip')
  }
  assert.ok(cuts>=5&&cropped>=3)
  console.log(cuts,'short haircuts clear the ear ·',cropped,'moustaches follow the lip')
}finally{await server.close()}
