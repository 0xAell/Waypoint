import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Meter,csv,details,reason,validMeasure}=await server.ssrLoadModule('/src/manhattan/meter.ts')
  const m=new Meter()
  for(let i=0;i<60;i++)m.sample(1/60,0,0,0,true,true,false)
  for(let i=0;i<120;i++)m.sample(1/60,9.8,-2.02,1.37,false,false,true)
  const v=m.arrive()
  assert.equal(v.mph,21.9)
  assert.equal(v.wait,1)
  assert.equal(v.assists,3)
  assert.equal(v.brake,2.02)
  assert.equal(v.side,1.37)
  assert.equal(m.arrive().mph,0)
  const a={seconds:46.8,early:-10.8,dwell:12.7,gap:.218,miss:false,exact:true,meter:v}
  v.board=2;v.exit=1;v.load=9;v.tap=1
  assert.ok(validMeasure(v))
  for(const wrong of [{load:-1},{side:Infinity},{board:'=23'},{tap:3},{assists:8}, {wait:-1}])assert.ok(!validMeasure({...v,...wrong}))
  assert.match(details(a),/21.9 mph/)
  assert.match(details(a),/9 aboard/)
  const q={code:'13M',start:54900,sky:0,detail:[a],points:98,rough:0,missed:0,red:0,crashes:0,speeding:0,calls:1,exact:1,onTime:1}
  assert.match(reason(q),/smooth/i)
  assert.match(reason({...q,red:1}),/signal/i)
  const data=csv(q)
  assert.match(data,/Reservoir walk/)
  assert.match(data,/15:15:36/)
  assert.match(data,/15:15:47/)
  assert.match(data,/21.9/)
  assert.equal(data.trim().split('\n').length,2)
  assert.equal(csv({...q,detail:[{...a,meter:{...v,load:'=42'}}]}),'')
  assert.equal(csv({...q,code:'=13'}),'')
  assert.equal(csv({...q,detail:undefined}),'')
  console.log('Driver sheet · stop precision, signal wait, air brake demand, aids, passengers, timetable and strict CSV cells')
}finally{await server.close()}
