import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const script=existsSync('src/company/script.ts')?await server.ssrLoadModule('/src/company/script.ts'):{speech:[]}
  const voices=['vera','leon','june','kit','inez','frank']
  const lines=script.speech
  assert.deepEqual([...new Set(lines.map(l=>l.voice))].sort(),voices.sort(),'All six regulars have dialogue')
  assert.equal(new Set(lines.map(l=>l.key)).size,lines.length,'A recording key cannot refer to two lines')
  assert.equal(new Set(lines.map(l=>l.text)).size,lines.length,'No two characters recite the same line')
  for(const l of lines){
    assert.match(l.key,/^[a-z][a-z0-9]*$/)
    assert.ok(l.text.length>1&&l.text.length<100,l.key+' caption length')
    assert.ok(l.topic&&l.direction,l.key+' recording direction')
  }
  for(const voice of voices){
    const parts=lines.filter(l=>l.voice===voice)
    assert.ok(parts.length>=20&&parts.length<=32,voice+' recording budget')
    for(const topic of ['handover','return','greet','whales','flood','repair']){
      assert.ok(parts.some(l=>l.topic===topic),voice+' cannot respond to '+topic)
    }
  }
  for(const scene of script.scenes){
    assert.equal(new Set(scene.lines.map(l=>l.voice)).size,2,scene.id+' has no partner')
    assert.ok(scene.lines.every(l=>lines.includes(l)),scene.id+' contains unrecordable dialogue')
  }
  console.log('Recording book',lines.length,'lines,',script.scenes.length,'two-person scenes')
} finally {await server.close()}
