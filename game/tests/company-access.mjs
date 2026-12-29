import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {manifest}=await server.ssrLoadModule('/src/manhattan/schedule.ts')
  const {services}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  assert.equal(new Company([],[]).access,undefined)
  const stats={}
  let early=0
  for(let seed=1;seed<=1200;seed++){
    const line=services[seed%services.length],list=manifest(line,seed,Number(seed%3===1))
    const company=new Company(list,[])
    const {access}=company
    assert.ok(access,'No access booking on '+line.code+' seed '+seed)
    const guest=company.person(access)
    assert.ok(guest.cane)
    assert.ok(!guest.voice&&!access.guest,'Regular or unusual visitor was recast')
    assert.equal(list.filter(t=>company.person(t).cane).length,1,'More than one simultaneous access booking')
    assert.ok(access.from>0&&access.to<line.calls.length,'A driver would not see both calls')
    if(access.from<=4)early++
    stats[guest.activity]=(stats[guest.activity]??0)+1
    const saved=structuredClone(list)
    const reload=new Company(saved,[])
    assert.equal(saved.indexOf(reload.access),list.indexOf(access))
    assert.deepEqual(reload.person(reload.access),guest)
  }
  console.log('Cane users in',early,'of 1200 early calls',stats)
  assert.ok(early>=1140)
} finally {await server.close()}
