// Compile the public journey index from the same Waypoint catalogue as the listening guide.
// New films stay on the shelf until a matching, complete route is commissioned.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const base = fileURLToPath(new URL('../..', import.meta.url));
const read = name => readFileSync(resolve(base,name),'utf8');
const json = name => JSON.parse(read(name));
const list=json('src/album/list.json');
const sets=json('src/album/sets.json');
const lines=json('src/album/letters.json');
const pieces=json('src/waypoint/score.json');
const cast=read('src/album/travelers/cast.ts');
const stages = new Map();
for(const f of readdirSync(resolve(base,'src/album/worlds/songs'))){
 if(!f.endsWith('.ts')) continue;
 const s=read('src/album/worlds/songs/'+f);
 const m=s.match(/number:\s*(\d+),\s*id:\s*['"]([^'"]+)['"],\s*name:\s*['"](.+)['"],\s*accent:\s*['"](#[a-f\d]{6})['"],\s*duration:\s*([\d.]+)/i);
 if(!m)continue;
 const [,n,id,place,accent,duration]=m;
 assert(!stages.has(id));
 stages.set(id,{number:+n,place,accent,seconds:+duration});
}
// The opening colour of each route. The rest of the movement resolves to the
// length of the painted world, so the camera and every passenger hit their marks.
const openings={
 119:'home',117:'arrival',109:'thread',52:'north',102:'pines',118:'daybreak',75:'tide',100:'atlas',
 68:'thread',92:'ink',85:'sparks',64:'roofs',87:'north',84:'home',111:'thread',
 1:'soundings',2:'roofs',5:'pines',6:'sparks',11:'ink',10:'atlas',3:'daybreak',
 41:'north',47:'home',62:'tide',49:'pines',103:'soundings',48:'thread',105:'atlas',
 78:'pines',81:'north',38:'arrival',37:'roofs',14:'thread',51:'home',114:'ink',104:'pines',
 101:'tide',94:'atlas',25:'thread',13:'sparks',71:'soundings',76:'north',31:'arrival',
 79:'roofs',42:'atlas',65:'soundings',40:'sparks',70:'home',12:'tide',93:'ink',
 23:'atlas',15:'sparks',74:'ink',9:'arrival',113:'north',107:'soundings',108:'thread',
 63:'tide',35:'pines',50:'ink',115:'arrival',99:'thread',98:'soundings',21:'atlas',
 116:'sparks',112:'daybreak',90:'tide',89:'north',88:'daybreak',91:'pines',86:'home',
 4:'roofs',77:'ink',45:'arrival',43:'north',36:'daybreak',120:'pines',80:'roofs',44:'soundings',16:'sparks',
 7:'thread',39:'home',82:'roofs',83:'sparks',106:'north',34:'ink',110:'daybreak',46:'home',
};
// A few pieces have a natural break before a reprise. Short rides can
// end on those cadences. Each other movement plays through the final decay.
const phrases={thread:57.9,sparks:61.5,atlas:68.5,daybreak:60,roofs:59,ink:80,pines:59.5};
const voices=pieces.flatMap(({name,seconds})=>[{name,t:seconds},...(phrases[name]?[{name,t:phrases[name],short:true}]:[])]);
const ordered=sets.flatMap(s=>s.tracks);
const equalNumbers = x=>assert.deepEqual([...x].map(Number).sort((a,b)=>a-b),list.map(t=>t.number));
equalNumbers(ordered);equalNumbers(Object.keys(openings));equalNumbers(Object.keys(lines));
const heard=[],programmes=new Set();
const count = new Map();
function arrange(n,span){
 let chosen,lowest=Infinity;
 const next=ordered[(ordered.indexOf(n)+1)%ordered.length];
 const consider=(pass,seconds)=>{
   const gap=span-seconds;
   const distinct=pass.map(t=>t.name).join('.');
   if(gap>=-14&&gap<35&&!programmes.has(distinct)){
    let cost=Math.abs(gap-3.5)*.62+(gap<0?(-gap*1.4):0)+(pass.length-1)*1.85;
    for(const [idx,item] of pass.entries()){
     if(item.short)cost+=.8;
     if(idx>0){
       cost+=Math.min(8,count.get(item.name)||0)*.7;
       if(item.name===openings[next])cost+=20;
       if(heard.slice(-5).includes(item.name))cost+=7;
       if(heard.slice(-2).includes(item.name))cost+=15;
     }
    }
    if(cost<lowest){lowest=cost;chosen=pass}
   }
   if(gap<43||pass.length===4)return;
   for(const v of voices){
     if(!pass.length&&v.name!==openings[n]||pass.some(p=>p.name===v.name))continue;
     consider([...pass,v],seconds+v.t);
   }
 };
 consider([],0);
 assert(chosen?.length,'Missing music for '+n);
 const keys=chosen.map(t=>t.name);
 heard.push(...keys);
 programmes.add(keys.join('.'));
 for(const k of keys)count.set(k,1+(count.get(k)||0));
 const space=(span-chosen.reduce((a,v)=>a+v.t,0))/(chosen.length+1);
 const trim=space<0? -space*(chosen.length+1)/chosen.length:0;
 let start=Math.max(0,space);
 return chosen.map(v=>{
    const mark={piece:v.name,at:+start.toFixed(3),length:+(v.t-trim).toFixed(3)};
    start+=mark.length+Math.max(0,space);
    return mark;
 });
}
const routes=ordered.map(n=>{
 const {id,artist,title,titleEn}=list.find(t=>t.number===n);
 const c=json('../catalog/'+id+'.json');
 const stage=stages.get(id);
 assert(stage&&stage.number===n,'Missing route '+n);
 assert.equal(c.number,n);assert.equal(c.title,title);assert.equal(c.artist,artist);
 const link = c.youtube || c.recording || undefined;
 if(link)assert.match(link,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
 return {...stage,id,artist,title,titleEn,film:c.youtube||undefined,recording:c.recording||undefined,
    languages:c.languages,visitor:cast.includes('['+n+', '),music:arrange(n,stage.seconds)};
});
const file='src/waypoint/routes.json';
const result='[\n'+routes.map(s=>'  '+JSON.stringify(s)).join(',\n')+'\n]\n';
if(process.argv.includes('--check'))assert(read(file)===result,'Rebuild routes with npm run routes');
else writeFileSync(resolve(base,file),result);
console.log(ordered.length,'destinations,',routes.filter(s=>s.visitor).length,'guests,',programmes.size,'distinct sequences from',count.size,'original movements.');
