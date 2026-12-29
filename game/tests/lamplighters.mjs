import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Exercise complete walking loops and actual road, reflection and mirror
// renders. No desktop audio or speech output, including during free drive.
const server = await createServer({
  logLevel:'error', server:{ host:'127.0.0.1', port:0, strictPort:true, open:false, hmr:false, watch:null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless:true, args:[
    '--mute-audio', ...(process.platform==='darwin' ? ['--enable-gpu','--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
  ] });
  const page = await browser.newPage({viewport:{width:922,height:553}});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  await page.addInitScript(quietPage);
  await page.addInitScript(()=>localStorage.setItem('waypoint-profile-v1',JSON.stringify({
    settings:{muted:true,announce:false,radio:false,voices:false},
  })));
  await page.goto(server.resolvedUrls.local[0]+'?manual',{timeout:90000});
  await page.waitForFunction(()=>!!window.waypoint,undefined,{timeout:90000});
  const results = await page.evaluate(async()=>{
    if(window.speechSynthesis) throw Error('Speech enabled');
    const { discContact } = await import('/src/world/colliders.ts');
    const { pavedRanges } = await import('/src/world/road.ts');
    const { pourAt,spout } = await import('/src/world/teaTrolley.ts');
    const { upperArm,forearm,thigh,shin,sole } = await import('/src/world/footfall.ts');
    const T=waypoint.THREE, game=waypoint.game, { route,street,bus }=game;
    waypoint.manual(true);
    game.audio.setMuted(true);
    const people=street.groups.flatMap(g=>g.people);
    const ranges=pavedRanges(route);
    const check=(ok,reason)=>{if(!ok)throw Error(reason);};
    const stall=game.landmarks.group.getObjectByName('Old Market produce');
    const market=stall.levels.map(level=>level.object.geometry.attributes.position.count/3);
    check(market[0]<32000 && market[1]<market[0]*.1,'Market detail did not fall away');
    let bytes=0, packed=0, vertices=0, nearest=Infinity, plotted=0, joint=0, slip=0, floorError=0;
    const counts=[0,0,0], pos=new T.Vector3(), delta=new T.Vector3();
    for(const group of street.groups) for(const [i,mesh] of group.layers.entries()) {
      const geo=mesh.geometry;
      const v=geo.attributes.position;
      vertices+=v.count;
      if(v.array instanceof Int16Array) {
        check(v.normalized,'Joint coordinates need normalisation');
        packed+=v.count;
      } else check(v.array.every(Number.isFinite),'Invalid skin coordinates');
      // The eyes follow the two halves of the cheek across its front seam.
      // A reversed row can bury just one pupil inside an otherwise valid face.
      if(i===0) for(const actor of group.people) {
        const eye=mesh.skeleton.bones.indexOf(actor.pupils);
        const depth=[0,0],n=[0,0];
        for(let j=0;j<v.count;j++) if(geo.attributes.skinIndex.getX(j)===eye) {
          const k=Number(v.getX(j)>0);
          depth[k]-=v.getZ(j);
          n[k]++;
        }
        const l=depth[0]/n[0], r=depth[1]/n[1];
        check(l>.105 && r>.105 && Math.abs(l-r)<.001,'Asymmetric eyes on '+actor.task);
      }
      counts[i]+=geo.index.count/3;
      bytes+=geo.index.array.byteLength+Object.values(geo.attributes).reduce((n,a)=>n+a.array.byteLength,0);
      check(!mesh.castShadow && mesh.skeleton.bones.length<256, 'Oversize or shadow-casting skin');
    }
    function clear(x,y,z,radius,who) {
      const pr=route.project(x,z), road=route.at(pr.s);
      const edge=Math.abs(pr.lat)-road.hw-(pr.lat>0?road.bay:0);
      check(ranges.some(([a,b])=>[pr.s,pr.s-route.length].some(s=>s>a&&s<b)),who+' off paved route');
      check(route.signals.every(s=>Math.abs(route.delta(s,pr.s))>6),who+' in junction');
      nearest=Math.min(nearest,edge);
      floorError=Math.max(floorError,Math.abs(road.y+.17-y));
      check(!game.col.circle(x,z,radius),who+' hits street furniture at '+pr.s);
    }
    function planted(boot,old,i,down) {
      if(down) {
        pos.setFromMatrixPosition(boot.matrixWorld);
        if(old[i])slip=Math.max(slip,pos.distanceTo(old[i]));
        (old[i]??=new T.Vector3()).copy(pos);
      } else old[i]=null;
    }
    function seam(a,b) {
      joint=Math.max(joint,pos.setFromMatrixPosition(a.matrixWorld)
        .distanceTo(delta.setFromMatrixPosition(b.matrixWorld)));
    }
    // Bound the passing clearance even when a bus lingers for several
    // walking cycles. Consider every combination of positions on two
    // nearby paths and allow half a sample of travel at each end.
    let passing=Infinity;
    const routes=people.map(({beat})=>{
      const n=Math.ceil(beat.length*14);
      return {
        beat, step:n?beat.length/n:0,
        samples:Array.from({length:n+1},(_,i)=>beat.read(n?beat.length*i/n:0,{})),
      };
    });
    for(const [i,a] of routes.entries())for(let j=0;j<i;j++){
      const b=routes[j];
      if(a.beat.centre.distanceTo(b.beat.centre)>a.beat.radius+b.beat.radius+2)continue;
      let d=Infinity;
      for(const p of a.samples)for(const q of b.samples)d=Math.min(d,(p.x-q.x)**2+(p.z-q.z)**2);
      passing=Math.min(passing,Math.sqrt(d)-.5*(a.step+b.step));
    }
    // Shop awnings overhang the footpath above the ground collision boxes.
    // Test both the trolley and the moving canopies in each awning's frame.
    let overhead=0;
    function clearance(actor) {
      const rain=actor.task==='rain';
      if(!rain && actor.task!=='brew')return;
      const bone=rain?actor.prop:actor.root;
      const skin=street.groups.find(group=>group.people.includes(actor)).layers[0];
      const {position,skinIndex}=skin.geometry.attributes;
      const head=[],cover=[];
      for(let i=0;i<position.count;i++){
        const joint=skin.skeleton.bones[skinIndex.getX(i)];
        if(joint===bone && position.getY(i)>(rain?.54:1.67))cover.push(new T.Vector3().fromBufferAttribute(position,i));
        if(rain && joint===actor.head)head.push(new T.Vector3().fromBufferAttribute(position,i));
      }
      check(cover.length>0,'Missing canopy geometry');
      const frame=new T.Matrix4(), box=new T.Box3(), awnings=[];
      const {centre,radius}=actor.beat;
      const path=new T.Box3().setFromCenterAndSize(centre,new T.Vector3(2*radius+4,3,2*radius+4));
      path.min.y=centre.y+.58;
      game.town.update(1,centre.x,centre.z);
      game.town.group.traverseVisible(mesh=>{
        if(!mesh.isInstancedMesh || mesh.geometry.type!=='BoxGeometry')return;
        const geo=mesh.geometry;
        if(!geo.boundingBox)geo.computeBoundingBox();
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,frame);
          frame.premultiply(mesh.matrixWorld);
          box.copy(geo.boundingBox).applyMatrix4(frame);
          if(path.intersectsBox(box))awnings.push({local:geo.boundingBox,inv:frame.clone().invert(),bounds:box.clone()});
        }
      });
      return ()=>{
        if(rain) {
          frame.copy(bone.matrixWorld).invert().multiply(actor.head.matrixWorld);
          for(const vertex of head){
            delta.copy(vertex).applyMatrix4(frame);
            if(delta.x**2+delta.z**2<.02**2)throw Error('Umbrella shaft touches '+actor.look.hat);
          }
        }
        pos.copy(actor.root.position);
        pos.y+=2.07;
        for(const {local,inv,bounds} of awnings){
          if(bounds.distanceToPoint(pos)>(rain?1.02:1.86))continue;
          overhead++;
          frame.multiplyMatrices(inv,bone.matrixWorld);
          for(const vertex of cover)if(local.containsPoint(delta.copy(vertex).applyMatrix4(frame))) {
            throw Error(actor.task+' canopy hits shop at '+actor.place.x+', '+actor.place.z);
          }
        }
      };
    }
    game.roadside.reset(true);
    for(const [index,p] of people.entries()){
      const old=[], paws=[];
      const checkClearance=clearance(p);
      const period=p.beat.length?p.period:14, n=Math.ceil(period*24);
      for(let frame=0;frame<=n;frame++) {
        const t=frame*period/n;
        p.pose(t,frame%2===0,false);
        const {x,y,z}=p.place;
        if(p.beat.edge)clear(x,y,z,p.task==='rain'?.761:.55,index+' '+p.task);
        if(p.task==='rain' && p.prop.scale.y){
          // The umbrella extends to one side, with brass tips beyond the fabric.
          pos.set(0,.585,0).applyMatrix4(p.prop.matrixWorld);
          check(!game.col.circle(pos.x,pos.z,.604*Math.min(1,p.look.scale),true),'Umbrella touches post '+index);
        }
        if(!frame || p.task==='rain' && p.prop.scale.y)checkClearance?.();
        for(const [i,leg] of p.legs.entries()) {
          seam(leg.knee,leg.shin);
          planted(leg.boot,old,i,leg.planted);
          joint=Math.max(joint,Math.abs(leg.thigh.position.distanceTo(leg.shin.position)-thigh),
            Math.abs(leg.shin.position.distanceTo(leg.boot.position)-shin));
          if(leg.planted)check(Math.abs(leg.boot.position.y-sole)<.012,'Floating boot '+index);
        }
        for(const arm of p.arms) {
          seam(arm.elbow,arm.lower);
          joint=Math.max(joint,Math.abs(arm.upper.position.distanceTo(arm.lower.position)-upperArm),
            Math.abs(arm.lower.position.distanceTo(arm.hand.position)-forearm));
        }
        if(p.dog){
          const dog=p.dog;
          clear(dog.body.position.x,dog.floor,dog.body.position.z,.49,'Spaniel');
          for(const [i,leg] of dog.legs.entries()){
            seam(leg.bend,leg.lower);
            planted(leg.foot,paws,i,leg.planted);
            const back=leg.row>0;
            delta.set(0,back?.091:0,back?.036:0).applyQuaternion(leg.foot.quaternion).add(leg.foot.position);
            joint=Math.max(joint,Math.abs(leg.lower.position.distanceTo(delta)-(back?.163:.179)));
          }
        }
        if(p.task==='sweep')check(p.aux.position.y===0,'Raised brush');
        if(p.task==='brew' && p.aux.scale.y>.1){
          delta.set(...spout).applyQuaternion(p.prop.quaternion).add(p.prop.position);
          check(delta.distanceTo(pos.set(...pourAt))<.001,'Tea missed cup');
        }
        plotted++;
      }
      if(!p.beat.length){
        p.pose(2,true,true);
        const still=p.head.matrixWorld.clone();
        p.pose(7,true,true);
        check(p.head.matrixWorld.equals(still),'Reduced motion moved a resting head');
      }
    }
    const apple=people.find(p=>p.task==='apples');
    const height=t=>{apple.pose(t,true,false);return apple.prop.matrixWorld.elements[13];};
    const acceleration=(height(.68)+height(.78)-2*height(.73))/.05**2;
    check(Math.abs(acceleration+9.81)<.001,'Apple arc');
    const student=people.find(p=>p.task==='pack'&&p.neighbour);
    let waved=false;
    for(let t=0;t<100;t+=.08) {
      student.pose(t,true,false);
      const a=student.place,b=student.neighbour.place;
      check(Math.hypot(a.x-b.x,a.z-b.z)>1.11,'Passing pedestrians overlap');
      waved ||= student.arms.some(arm=>arm.hand.position.y>1.4);
    }
    check(waved,'Missed greeting');
    for(const speaker of people.filter(p=>p.task==='talk')){
      const friend=speaker.partner;
      let answered=false;
      for(let i=0;i<144;i++) {
        speaker.pose(i/12,true,false);
        friend.pose(i/12,true,false);
        const towards=pos.setFromMatrixPosition(friend.head.matrixWorld)
          .sub(delta.setFromMatrixPosition(speaker.head.matrixWorld)).normalize();
        const gaze=delta.set(0,0,-1).transformDirection(speaker.head.matrixWorld);
        check(towards.dot(gaze)>.937,'Lost eye contact');
        if(friend.lips.scale.y>1.31) {
          check(speaker.lips.scale.y===1,'Speakers out of sync');
          answered=true;
        }
      }
      check(answered,'Silent partner');
    }
    // Umbrellas have a compact carry pose when the rain stops.
    for(const actor of people.filter(p=>p.task==='rain')){
      actor.pose(2,true,false);
      check(actor.prop.scale.y===1 && !actor.aux.scale.y,'Wet umbrella');
      actor.pose(2,false,false);
      check(actor.aux.scale.y===1 && !actor.prop.scale.y,'Dry umbrella');
    }
    // A bus or displaced car on the pavement must clear everyone it covers.
    const person=people[0], obstacle={...person.beat.start,hx:bus.hx,hz:bus.hz};
    street.update(18,obstacle,[],true,false,false);
    check(person.hidden,'Occupied pavement');
    street.update(.01,bus,[],true,false,false);
    check(!person.hidden && person.root.scale.x>0,'Stale occupancy after restarting');
    street.update(2,bus,[{drift:obstacle}],true,false,false);
    check(person.hidden,'Car on pavement');
    street.update(.01,bus,[],true,false,false);
    const dog=people.find(p=>p.dog);
    dog.pose(1,true,false);
    const q=dog.dog.body.position;
    const hit={x:q.x+.47*Math.cos(dog.place.yaw),z:q.z-.47*Math.sin(dog.place.yaw),hx:.032,hz:.032,yaw:0};
    check(!discContact(dog.place.x,dog.place.z,.96,hit),'Test missed the space beyond the owner');
    street.update(1,hit,[],true,false,false);
    check(dog.hidden && discContact(q.x,q.z,.608,hit),'Animal clearance');
    street.update(1.1,{...hit,x:hit.x+18},[],true,false,false);
    check(!dog.hidden && dog.dog.leash[0].position.distanceTo(
      pos.setFromMatrixPosition(dog.arms[1].hand.matrixWorld))<.0001,'Detached lead on returning');
    const talk=people.find(p=>p.task==='talk');
    street.update(3,{...talk.beat.start,hx:.011,hz:.011},[],true,false,false);
    check(talk.hidden && !talk.root.scale.x && !talk.partner.hidden && talk.partner.root.scale.x,
      'Shared crowd geometry did not keep its other occupant');
    street.update(.01,bus,[],true,false,false);
    const level=street.groups[0].model, cam=new T.PerspectiveCamera(78,1.6);
    level.updateMatrixWorld();
    cam.position.copy(level.position);
    cam.position.z+=15;
    cam.updateMatrixWorld();
    level.update(cam);
    check(level.getCurrentLevel()===1,'Wide-angle detail');
    cam.fov=30;
    cam.updateProjectionMatrix();
    level.update(cam);
    check(level.getCurrentLevel()===0,'Close-up detail');
    return {count:people.length,plotted,nearest,passing,overhead,floorError,joint,slip,bytes,counts,market,packed,vertices};
  });
  console.log('Street survey',results);
  assert.ok(results.count>=48 && results.plotted>45000 && results.overhead>100);
  assert.ok(results.nearest>1 && results.passing>1.1 && results.floorError<.009);
  assert.ok(results.joint<.001 && results.slip<.0004);
  assert.ok(results.bytes < 12*1024*1024 && results.packed>results.vertices*.83);
  assert.ok(results.counts[1]<results.counts[0]*.42 && results.counts[2]<results.counts[0]*.1);

  const measured=await page.evaluate(()=>{
    const game=waypoint.game, {street,route}=game, metrics=[];
    const [central,clock,market,port,bridge]=route.stops;
    let rear=0, front=0, reflections=0, invalid=0;
    for(const group of street.groups)for(const o of group.layers){
      o.onBeforeRender=(_r,_s,camera)=>{
        if(camera===game.camera)front++;
        else if(camera===game.mirrorCam)rear++;
        else reflections++;
        for(const bone of o.skeleton.bones)if(!bone.matrixWorld.elements.every(Number.isFinite))invalid++;
      };
    }
    const measure=(name,s,t,view='chase',eco=false)=>{
      if(s!==null){
        if(game.mode==='title'){game.start(1,true);game.roadside.reset(false);}
        game.s=s;
        game.lat=2.2;
        game.bus.place(s,game.lat);
        game.traffic.clear(game.s,24);
        game.snapCamera();
        game.view=view;
      }
      game.profile.settings.eco=eco;
      game.time=t;
      waypoint.run(.1);
      const {geometry}=street.shade.mesh, {position}=geometry.attributes;
      const n=geometry.drawRange.count;
      if(n>geometry.index.count || n%6 || !position.array.subarray(0,2*n).every(Number.isFinite)) invalid++;
      if(name==='bridge' && (n || street.groups.some(g=>g.model.parent))) invalid++;
      if(street.steam.group.visible !== (name==='tea'))invalid++;
      const draw=visible=>{
        street.group.visible=visible;
        waypoint.draw();
        const {calls,triangles}=waypoint.renderer.info.render;
        return {calls,triangles};
      };
      draw(true);
      const base=draw(false), now=draw(true);
      const calls=now.calls-base.calls, triangles=now.triangles-base.triangles;
      metrics.push({name,calls,triangles,percentage:+(100*triangles/base.triangles).toFixed(3)});
    };
    measure('title',null,0);
    measure('central',central+5,3.55);
    measure('cab',central+38,14,'cab');
    measure('clock',clock-21,35);
    measure('market',market-13,77);
    measure('tea',698,90);
    measure('port',port-8,160);
    measure('bridge',bridge+151,242);
    measure('maple',route.stops[10]+17,353);
    game.profile.settings.rain=false;
    measure('dry',central+36,8.86);
    measure('eco',central+36,8.86,'chase',true);
    return {metrics,rear,front,reflections,invalid};
  });
  console.log('Scene cost by camera',measured);
  assert.equal(measured.invalid,0);
  assert.ok(measured.rear>0 && measured.front>0);
  assert.equal(measured.metrics.find(v=>v.name==='bridge').triangles,0);
  assert.ok(measured.metrics.find(v=>v.name==='eco').triangles<measured.metrics.find(v=>v.name==='dry').triangles);
  for(const row of measured.metrics)assert.ok(row.calls<38 && row.triangles<70000,JSON.stringify(row));

  // A real service checks the moving world against the independently
  // scheduled queues, boarding and alighting paths at the kerb.
  const service=await page.evaluate(()=>{
    const game=waypoint.game, {street}=game;
    game.profile.settings.eco=false;
    game.profile.settings.rain=true;
    game.start(1);
    game.autopilot=waypoint.makeAutopilot({accept:true});
    const update=street.update.bind(street);
    let ticks=0, hidden=0, checks=0, nearest=Infinity;
    const clear=(p,q)=>{
      checks++;
      nearest=Math.min(nearest,(p.x-q.x)**2+(p.z-q.z)**2);
    };
    street.update=(...args)=>{
      update(...args);
      ticks++;
      for(const group of street.groups)if(group.model.parent)for(const actor of group.people) {
        if(actor.hidden)hidden++;
        if(ticks%3)continue;
        for(const rider of game.riders) {
          const root=rider.fig.root;
          if(root.parent!==game.scene)continue;
          clear(actor.place,root.position);
          if(actor.dog)clear(actor.dog.body.position,root.position);
        }
      }
    };
    waypoint.run(900,()=>game.mode==='report');
    street.update=update;
    game.autopilot=null;
    return {ticks,hidden,checks,nearest:Math.sqrt(nearest),served:game.served,mode:game.mode};
  });
  console.log('Live curbside clearance',service);
  assert.equal(service.mode,'report');
  assert.equal(service.served,11);
  assert.equal(service.hidden,0);
  assert.ok(service.checks>5000 && service.nearest>1.25);
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
