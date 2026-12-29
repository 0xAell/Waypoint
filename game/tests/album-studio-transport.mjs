// Vite 8 has independent settings for module updates and its client socket.
// A live socket can reload the page mid-take if a machine goes to sleep.
// Exercise a second real navigation, as the movie unit does on mount.
import assert from 'node:assert/strict';
import {shift} from './through-harness.mjs';
await shift(async(page,url)=>{
 const sockets=[];
 page.on('websocket',ws=>sockets.push(new URL(ws.url()).origin));
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.waypoint);
 assert.deepEqual(sockets,[], 'The private stage must not open a live-reload connection');
 assert.equal(await page.evaluate(()=>window.waypoint.renderer.domElement.tagName),'CANVAS');
},{},true);
console.log('A second fully rendered duty opens with no live-reload channel.');
