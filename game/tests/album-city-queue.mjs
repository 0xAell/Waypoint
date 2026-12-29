import {serveTests} from './album-server.mjs';
import assert from 'node:assert/strict';

// City-only is a state. It must never occupy a groove or go into history.
await serveTests(async load=>{
 const [{Conductor},{Sleeve,NightQueue}]=await Promise.all([load('director'),load('sequence')]);
 const items=[117,119,109].map(number=>({number,id:'ride-'+number,title:'One',titleEn:'One',artist:'Test'}));
 const scenarios=[];
 for(const gap of [0,.5,1.649,1.67,3]){
  let saved=null;
  const storage={getItem:()=>saved,setItem:(key,contents)=>{saved=contents}};
  function open(){
   const log=new Sleeve(storage);
   const lib={
    log,list:items,available:items.map(item=>item.number),
    has:n=>!!items.find(item=>item.number===n),
    track:n=>items.find(item=>item.number===n),
    revision:()=>1, length:()=>120,
    cut:async n=>{assert(lib.has(n),'Nonexistent record '+n);return {length:120,buffer:{duration:120}}}
   };
   return new Conductor(lib,{focus(){},context:{state:'running'}},()=>({name:'Platform'}),true);
  }
  const c=open();
  c.select(117,'radio');await c.ready;
  c.update(.1,true);c.update(25,true);
  assert.equal(c.frame.number,117);assert.ok(c.frame.blend>.96);
  c.home();c.update(gap,true);
  c.putNext(109);c.putNext(119);
  assert.equal(c.nextRecord,119);
  const mark=JSON.parse(saved);
  const delay=c.eta;
  for(let k=0;k<82;k++)c.update(.1,true);
  await c.ready;c.update(.01,true);
  scenarios.push({gap,delay,now:c.current,waiting:c.waiting,playing:c.performing,history:c.queue.snapshot().history});
  if(c.current===119) {
    assert.deepEqual(c.queue.snapshot().history,[]);
    c.previous();await c.ready;c.update(1.8,true);await c.ready;c.update(.02,true);
    assert.equal(c.current,119,'Previous from first real record never seeks record zero');
    assert.equal(c.nextRecord,109);
    assert.equal(mark.bookmark.number,119);
    assert.deepEqual(mark.order.history,[]);
    const restored=new NightQueue();restored.plan(119,'once',[117,119,109]);
    assert(restored.restore(mark.order,[117,119,109]),'The manual request must survive a close');
    assert.equal(restored.next,109);
    c.next();await c.ready;c.update(2,true);c.update(0,true);
    assert.equal(c.current,109);
    assert.deepEqual(c.queue.snapshot().history,[119]);
  }
  c.dispose();
 }
 assert.ok(scenarios.every(t=>t.delay===6&&t.now===119&&t.playing&&!t.waiting),JSON.stringify(scenarios));
});
console.log('City only · five fade edges, first-request Previous, next-in-line and saved queue passed');
