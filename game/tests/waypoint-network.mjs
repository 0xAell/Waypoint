// Exercise the same byte checks and cancellation as the live player. Never
// connect to a public site or play audio. Payloads come from the local game.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {serveTests} from './album-server.mjs';
import {openingTrack} from '../src/waypoint/welcome.ts';

const programme=JSON.parse(readFileSync('src/waypoint/performances.json','utf8'));
const entry=programme.tracks.find(r=>r.number===openingTrack);
const file=String(entry.number).padStart(3,'0')+'.mp3';
const raw=readFileSync('public/pressings/'+file);
const good=()=>new Response(raw,{headers:{'content-type':'audio/mpeg'}});
const truncated=()=>new Response(raw.subarray(0,8192));
const unavailable=()=>new Response(null,{status:404});
const busy=()=>new Response(null,{status:503});
const wrong=()=>new Response('<!doctype html>',{headers:{'content-type':'text/html'}});
const native=globalThis.fetch;
await serveTests(async load=>{
  const {loadSide,takeFirstSong,recordURL}=await load('programme');
  const attempts=[];
  const given=(...answers)=>{
    attempts.length=0;
    globalThis.fetch=async(url,opts)=>{
      assert.equal(url,'./pressings/'+file+'?v='+entry.checksum.slice(0,12));
      assert.equal(opts.credentials,'same-origin');
      assert.equal(opts.redirect,'error');
      attempts.push(opts.cache);
      return answers.shift()(opts);
    };
  };
  try{
    globalThis.window=globalThis;
    globalThis.location={protocol:'https:'};
    const ticket = response => ({
      url:recordURL(entry.number,entry.checksum), request:new AbortController(), timer:0,
      response:Promise.resolve(response),
      body:response?.ok ? response.arrayBuffer().catch(()=>null) : Promise.resolve(null),
    });
    given();
    takeFirstSong(ticket(good()));
    assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
    assert.deepEqual(attempts,[]);
    given(good);
    takeFirstSong(ticket(truncated()));
    assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
    assert.deepEqual(attempts,['reload']);
    given(good);
    takeFirstSong({...ticket(good()),body:Promise.resolve(null)});
    assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
    assert.deepEqual(attempts,['reload']);
    given(good);
    takeFirstSong(ticket(null));
    assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
    assert.deepEqual(attempts,['reload']);
    given(good);
    assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
    assert.deepEqual(attempts,['default']);
    for (const failure of [busy,wrong,truncated,()=>{throw new Error('interrupted')}]) {
      given(failure,good);
      assert.ok(raw.equals(Buffer.from(await loadSide(entry))));
      assert.deepEqual(attempts,['default','reload']);
    }
    given(unavailable);
    await assert.rejects(()=>loadSide(entry),/could not load/);
    assert.deepEqual(attempts,['default']);
    given(truncated,truncated);
    await assert.rejects(()=>loadSide(entry),/could not be verified/);
    assert.deepEqual(attempts,['default','reload']);
    const change=new AbortController();
    given(({signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason))));
    const pending=loadSide(entry,change.signal);
    change.abort();
    await assert.rejects(pending,{name:'AbortError'});
    assert.deepEqual(attempts,['default']);
    given();
    await assert.rejects(()=>loadSide(entry,change.signal),{name:'AbortError'});
    assert.deepEqual(attempts,[]);
    console.log('Verified initial song, fresh retry, corrupt data, missing file and superseded selections.');
  } finally {
    globalThis.fetch=native;
    delete globalThis.location;
    delete globalThis.window;
  }
});
