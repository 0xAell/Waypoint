import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {quietPage} from './quiet.mjs'

// A QA contact sheet is a local page of the unmodified game captures.
// Each cell links back to a camera, playback instant and service.
const directories=process.argv.slice(2)
assert(directories.length,'Pass one or more capture directories')
const browser=await chromium.launch({headless:true,args:['--mute-audio']})
try{
  const tile=Number(process.env.TILE)||304
  const rows=Number(process.env.ROWS)||6
  const columns=(process.env.PANELS||'left:0,left:1,left:-1,follow:1,wheel:-1').split(',').map(p=>p.split(':'))
  const page=await browser.newPage({viewport:{width:(tile+4)*columns.length+16,height:(Math.ceil(tile*9/16)+32)*rows+16}})
  await page.addInitScript(quietPage)
  await page.goto('about:blank')
  for(const path of directories){
    const folder=resolve(path)
    const manifest=new Map()
    const groups={}
    for(const file of await readdir(folder)){
      if(!file.endsWith('-views.json'))continue
      const samples=JSON.parse(await readFile(resolve(folder,file),'utf8'))
      for(const s of samples){
        const p=String(s.number).padStart(3,'0')
        const name=[p,s.angle,Math.round(s.t*1000)].join('-')+'.jpg'
        const key=[s.number,s.angle].join('/')
        const group=manifest.get(key)||[]
        group.push({...s,file:resolve(folder,name)})
        manifest.set(key,group)
        groups[s.number]=s.name
      }
    }
    const numbers=Object.keys(groups).map(Number).sort((a,b)=>a-b)
    assert(numbers.length,'No camera measurements at '+path)
    for(let i=0;i<numbers.length;i+=rows){
      const slice=numbers.slice(i,i+rows)
      const grid=[]
      for(const n of slice){
        for(const [name,k] of columns){
          const camera=manifest.get([n,name].join('/'))
          if(!camera)throw Error([n,name,'missing'].join(' '))
          const sample=camera.at(Number(k))
          assert(sample,n+' '+name+' at index '+k)
          grid.push({label:[String(n).padStart(3,'0'),sample.name,name+' '+Math.round(sample.t*1000)/10+'%'].join(' · '),
            data:(await readFile(sample.file)).toString('base64')})
        }
      }
      await page.setContent(`<!doctype html><meta charset=utf-8><style>
        body{margin:8px;background:#15161c;color:#f6eacc;font:500 12px system-ui;display:grid;gap:4px;grid-template-columns:repeat(${columns.length},${tile}px)}
        section{background:#222630;display:grid;gap:2px}
        img{display:block;width:${tile}px;height:auto}span{padding:3px 7px 5px}
      </style>`)
      await page.evaluate(async grid=>{
        const work=[]
        for(const cell of grid){
          const item=document.createElement('section')
          const image=document.createElement('img')
          const label=document.createElement('span')
          label.textContent=cell.label
          image.src='data:image/jpeg;base64,'+cell.data
          work.push(image.decode())
          item.append(image,label)
          document.body.append(item)
        }
        await Promise.all(work)
      },grid)
      const output='views-'+slice[0]+'-'+slice.at(-1)+'.jpg'
      await page.locator('body').screenshot({path:resolve(folder,output),type:'jpeg',quality:93})
      console.log(folder+'/'+output,grid.length+' frames')
    }
  }
}finally{await browser.close()}
