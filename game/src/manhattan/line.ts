import {Route,type Sample} from '../world/route'
import {clamp,lerp} from '../core/math'
import {streets} from './survey.json'

export const FIFTH=.9, MADISON=155.7
export const MPH=2.2369362920544
export const FT=3.280839895
export const latitude=(n:number)=>streets[n-57][0]
export const width=(n:number)=>streets[n-57][1]/2
export const direction=(n:number)=>streets[n-57][2]
// One profile across both kerbs. A windowed mean avoids a discontinuity
// in the contact patch as either wheel crosses a street boundary.
const alt=streets.map((p,i)=>((streets[i-1]??p)[3]+2*p[3]+(streets[i+1]??p)[3])/4)
export function elevation(z:number){
 let i=clamp(2+Math.floor(-z/80),0,streets.length-2)
 while(i>0&&streets[i][0]<z)i--
 while(i<streets.length-2&&streets[i+1][0]>z)i++
 return lerp(alt[i],alt[i+1],clamp((z-streets[i][0])/(streets[i+1][0]-streets[i][0]),0,1))
}
export function curb(p:Sample){return p.hw}
export const side=(p:Sample)=>Math.abs(p.tx)>.707?(p.tx>0?'East':'West'):(p.tz>0?'Fifth':'Madison')
export const half=(x:number)=>x===FIFTH?7:8
export const lane=(r:Route,s:number)=>r.at(s).hw-1.96
export const dock=(r:Route,s:number)=>r.at(s).hw-1.55

export interface Stop { name:string; cross:number; uptown:boolean; point:[number,number]; sign:string }
export interface Service {
 pattern?:import('./patterns').Pattern
 code:string; name:string; north:number; south:number; calls:Stop[]; description:string
}
type Name=[number,string]
const down:Name[]=[
 [95,'Reservoir walk'],[92,'Jewish Museum'],[89,'Guggenheim'],[86,'Neue Galerie'],[82,'The Met'],[80,'South steps'],
 [76,'The park wall'],[73,'Boat Pond walk'],[70,'Frick Collection'],[67,'East 67th Street'],[64,'Central Park Zoo'],[60,'Grand Army Plaza']
]
const up:Name[]=[
 [61,'East 61st Street'],[65,'East 65th Street'],[69,'Armory walk'],[72,'East 72nd Street'],[75,'Breuer Building'],[78,'The Carlyle'],
 [81,'Museum Walk'],[84,'East 84th Street'],[88,'East 88th Street'],[91,'Carnegie Hill'],[95,'East 95th Street']
]
function service(code:string,name:string,north:number,south:number,description:string):Service {
 const calls:Stop[]=[]
 for(const uptown of [false,true]){
   for(const [cross,label] of uptown?up:down){
     if(cross<=south||cross>=north)continue
     calls.push({cross,name:label,uptown,point:[uptown?MADISON:FIFTH,latitude(cross)+(uptown?27:-27)],sign:(uptown?'Madison Ave':'5 Ave')+' / E '+cross+' St'})
   }
 }
 return {code,name,north,south,calls,description}
}
export const services=[
 service('13M','Museum Mile',96,79,'The Guggenheim, the steps of the Met and Carnegie Hill.'),
 service('13P','Park & Plaza',79,59,'The Frick, Central Park Zoo and the turn at the Plaza.'),
 service('13L','The long run',96,59,'Both districts, one continuous timetable from 96th to 59th.')
]
export function alignment(line:Service){
 const {north,south,calls}=line
 const left=FIFTH,right=MADISON, top=latitude(north), bottom=latitude(south)
 const turns:[number,number,number][]=[[left,top,16],[left,bottom,16],[right,bottom,16],[right,top,16]]
 const signals:[number,number][]=[]
 for(let i=north-1;i>south;i--)signals.push([left,latitude(i)])
 signals.push([left,bottom-16],[right-16,bottom])
 for(let i=south+1;i<north;i++)signals.push([right,latitude(i)])
 signals.push([right,top+16],[left+16,top])
 return new Route({turns,altitude:elevation,stops:calls.map(p=>p.point),signals,width:p=>{
    const avenue=half(p.x<75?FIFTH:MADISON)
    return lerp(avenue,width(p.tx>0?south:north),p.tx*p.tx)
 }})
}
