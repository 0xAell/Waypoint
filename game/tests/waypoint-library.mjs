// Pick the printed spines through the actual first-person lens. The
// letters share the jukebox codes, but never start or skip a recording.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { runningOrder } from '../src/album/sequence.ts';
import { labelFor } from '../src/album/stereo/codes.ts';

await shift(async page=>{
  const tick=s=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},s);
  await tick(.04);
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await tick(.41);
  await page.keyboard.down('w');
  await page.evaluate(()=>waypoint.run(12,()=>waypoint.journey.arcade?.trail.metres>=-3.27));
  await page.keyboard.up('w');
  await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade;
    a.trail.stop();
    a.pan=g.input.lookX=Math.PI*.5;
    a.pitch=g.input.lookY=0;
    const slot=a.bays.slots.find(s=>s.bay===0);
    window.books=slot.stock.getObjectByName('Letters from the line');
  });
  await tick(.44);
  const titles=await page.evaluate(()=>{
    const g=waypoint, a=g.journey.arcade;
    return (window.books?.userData.spines??[]).map(b=>{
      const point=new g.THREE.Vector3(b.x,b.y,b.z);
      window.books.localToWorld(point).project(a.camera);
      const p=[innerWidth*(1+point.x)*.5,innerHeight*(1-point.y)*.5];
      const item=a.bays.tap(a.camera,...p);
      return {p,code:b.code,found:item?.volume?.book.n};
    });
  });
  assert.equal(titles.length,89,'Each original letter has a binding');
  for(const [i,{p:[x,y],code,found}] of titles.entries()){
    assert.equal(code,labelFor(runningOrder[i]));
    assert(x>0&&y>0&&x<1392&&y<815,`${code} outside the glass`);
    assert.equal(found,runningOrder[i],`${code} selects a different spine`);
  }
  const current=()=>page.evaluate(()=>{
    const g=waypoint,n=g.city.night, a=g.journey.arcade;
    return {track:n.frame?.number,number:a?.reading?.number??null,work:!!a,open:n.stereo.open,
      drawer:document.querySelectorAll('dialog[open]').length};
  });
  const idle=await current();
  assert(idle.work&&!idle.open);
  await page.mouse.click(...titles[1].p);
  await tick(1.6);
  assert.deepEqual(await current(),{...idle,number:117},'A2 lifts its own letter without calling the selector');
  const bound=await page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade;
    const {book,root}=a.reading.pages;
    const ray=new g.THREE.Raycaster();
    const spot=book.localToWorld(new g.THREE.Vector3());
    ray.set(a.camera.position,spot.sub(a.camera.position).normalize());
    const solid=[];
    root.traverseVisible(o=>{if(o.isMesh)solid.push(o)});
    return ray.intersectObjects(solid,false).filter(h=>Math.abs(book.worldToLocal(h.point.clone()).z)<.022).length;
  });
  assert(bound>0,'One binding between the facing pages');
  assert.match(await page.locator('.arc-reader-summary').innerText({timeout:1500}),/Calendar Road/);
  const frames=async()=>page.evaluate(()=>{
    const g=waypoint,a=g.journey.arcade;
    const surface=a.reading.right;
    const geo=surface.geometry.getAttribute('position');
    const points=[];
    for(let i=0;i<geo.count;i++){
      const p=new g.THREE.Vector3().fromBufferAttribute(geo,i);
      surface.localToWorld(p).project(a.camera);
      points.push([p.x,p.y,p.z]);
    }
    const ext=points.flatMap(([x,y])=>[Math.abs(x),Math.abs(y)]);
    return {size:Math.max(...ext),legible:Math.max(...points.map(v=>v[1]))-Math.min(...points.map(v=>v[1])),
      depth:points.every(v=>Math.abs(v[2])<1)};
  });
  const gesture=await page.evaluate(()=>{
    const {journey:{arcade:a},THREE:T}=waypoint;
    const mesh=a.reading.right;
    const gloves=a.scene.getObjectsByProperty('name','Left driving glove')
      .concat(a.scene.getObjectsByProperty('name','Right driving glove'));
    const ray=new T.Raycaster();
    let hidden=0;
    for(const x of [-.094,-.04,.04,.094])for(const y of [-.391,-.3,-.16,.06,.31,.39]){
      const v=mesh.localToWorld(new T.Vector3(x,y,0));
      ray.far=v.distanceTo(a.camera.position);
      ray.set(a.camera.position,v.sub(a.camera.position).normalize());
      if(ray.intersectObjects(gloves,false).length)hidden++;
    }
    return {hands:gloves.length,hidden};
  });
  assert.deepEqual(gesture,{hands:2,hidden:0},'Reading hands should touch the edges and leave the letter clear');
  for(const [width,height] of [[1392,815],[385,841],[868,381],[740,611]]){
    await page.setViewportSize({width,height});
    await tick(.81);
    const {size,legible,depth}=await frames();
    assert(size<.974&&legible>.87&&depth,`Readable letter at ${width}×${height} ${size} ${legible}`);
  }
  await page.setViewportSize({width:390,height:841});
  await tick(.91);
  const pageSide=()=>page.evaluate(()=>waypoint.journey.arcade?.reading.focus);
  assert.equal(await pageSide(),-1);
  await page.mouse.move(108,407);
  await page.mouse.down();
  await page.mouse.move(300,413,{steps:12});
  await page.mouse.up();
  await tick(.68);
  assert.equal(await pageSide(),1,'Swipe over to the photo on a narrow display');
  await page.mouse.click(359,401);
  await tick(.49);
  assert.equal(await pageSide(),-1,'The corner of the facing page comes back on tap');
  await page.keyboard.press('Escape');
  await tick(1.42);
  assert.deepEqual(await current(),idle,'Escape returns the book, not the passenger');
  await page.setViewportSize({width:1392,height:815});
  await tick(.63);
  const [x,y]=titles[46].p;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+3,y+89,{steps:14});await tick(.25);
  await page.mouse.up();await tick(1.58);
  assert.deepEqual(await current(),{...idle,number:runningOrder[46]},'Pull a spine without panning');
  await page.keyboard.down('s');await tick(1.08);await page.keyboard.up('s');
  assert.deepEqual(await current(),idle,'Walking puts the volume back');
  const fit=await page.evaluate(async()=>{
    const {write}=await import('/src/arcade/stationery.ts');
    const {default:letters}=await import('/src/album/letters.json');
    const {byNumber}=await import('/src/waypoint/radio.ts');
    const paper=document.createElement('canvas');
    paper.width=840;paper.height=1180;
    const ink=paper.getContext('2d');
    return Object.entries(letters).map(([n,lines])=>{
      ink.clearRect(0,0,840,1180);
      const t=write(ink,lines,byNumber.get(+n).place);
      const flat=a=>a.join(' ').replace(/\s+/g,' ').trim();
      return {n,size:t.size,fit:t.height<=844&&t.size>=32&&flat(lines)===flat(t.lines)};
    });
  });
  assert.equal(fit.length,89);
  assert.deepEqual(fit.filter(row=>!row.fit),[],'All the letters fit the type area');
  console.log('Smallest letter face',Math.min(...fit.map(r=>r.size)),'px at 840px sheet width');
  console.log('Verified all 89 addresses against their labels in the first library.');
},{},false,false);
