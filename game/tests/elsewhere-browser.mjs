import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {quietPage} from './quiet.mjs'

// Exercise the running driver's game and real WebGL programs in isolation.
// Install the audio guard before page code or the manual driver can run.
export async function inspect(width,height,check){
  const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
  let browser
  try{
    await server.listen()
    browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
    const page=await browser.newPage({viewport:{width,height}})
    await page.addInitScript(quietPage)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.waypoint).catch(e=>{throw Error(errors.join('\n')||e.message)})
    try{await check(page)}finally{assert.deepEqual(errors,[])}
  }finally{
    await browser?.close()
    await server.close()
  }
}
