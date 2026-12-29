// Recut the silent driving preview directly from the in-engine camera passes.
// Usage: node scripts/avenue-film.mjs captures/avenues-XXXXXX
import { readFileSync, writeFileSync } from 'node:fs'
import { join,resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.')
const reel=new Map(JSON.parse(readFileSync(join(dir,'itinerary.json'),'utf8')).map(([name,start,count])=>[name,{start,count}]))
const clips=[
 ['arrivals',0,113,'13M  ·  Boarding at Engineers’ Gate'],
 ['cab',0,120,'South on Fifth Avenue'],
 ['avenue',0,95,'Approaching Museum Mile'],
 ['rotunda',53,45,'The Guggenheim, East 89th Street'],
 ['passenger mirror',0,86,'Inside the coach'],
 ['steps',0,112,'The Metropolitan Museum of Art'],
 ['rain',0,107,'13P  ·  Rain at dusk'],
 ['late service',24,45,'13L  ·  Late service']
]
function clock(t){
 const ms=Math.round(t*1000/30)
 return '00:00:'+String(Math.floor(ms/1000)).padStart(2,'0')+','+String(ms%1000).padStart(3,'0')
}
let n=0,last=-1
const selection=[],subtitles=[]
for (const [name,skip,count,text] of clips) {
 const roll=reel.get(name)
 assert.ok(roll&&skip+count<=roll.count&&roll.start+skip>last)
 last=roll.start+skip+count-1
 selection.push('between(n,'+(roll.start+skip)+','+last+')')
 subtitles.push((subtitles.length+1)+'\n'+clock(n)+' --> '+clock(n+count-2)+'\n'+text+'\n\n')
 n+=count
}
const srt=join(dir,'manhattan.srt'),output=join(dir,'manhattan-duty.mp4')
writeFileSync(srt,subtitles.join(''))
const filters="select='"+selection.join('+')+"',setpts=N/(30*TB),fade=t=in:s=0:n=7,fade=t=out:s="+(n-13)+":n=12"
execFileSync('ffmpeg',['-n','-loglevel','error','-threads','2','-filter_threads','2','-framerate','30','-start_number','0','-i',join(dir,'%04d.jpg'),'-i',srt,
 '-map','0:v:0','-map','1:s:0','-vf',filters,'-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p',
 '-c:s','mov_text','-metadata:s:s:0','language=eng','-metadata','title=Waypoint · Manhattan Duty','-movflags','+faststart',output],{stdio:'inherit'})
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',output],{encoding:'utf8'}))
const [movie,words]=info.streams
assert.deepEqual([movie.width,movie.height,Number(movie.nb_frames),movie.codec_name,words.codec_name],[1280,720,n,'h264','mov_text'])
console.log(output,n,'frames',n/30,'seconds')
