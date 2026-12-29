import * as T from 'three'
import {Rng} from '../core/math'
import {FIFTH,MADISON,elevation,half,latitude,width} from '../manhattan/line'
import {exposed} from './winter'
import {measureFaces} from './sash'

// These streets begin beyond the playable grid. The far facades use the
// existing sash atlas, light cycle and atmospheric fog. They have no doors,
// colliders, occupants or local save data.
const east=392,west=-218,north=-3151,south=latitude(57)
const back=[[463,591],[609,743],[761,894],[912,990]]
const eastBlocks=[[east,447],...back]
const first=FIFTH-half(FIFTH),last=MADISON+half(MADISON)
const blocks=[[FIFTH+half(FIFTH),MADISON-half(MADISON)],[last,294],[310,447],...back]
const lanes=[[west,-174],[-158,first],...blocks]
const shade=new Map<string,T.Color>()
function ink(tone:string){
  let color=shade.get(tone)
  if(!color)shade.set(tone,color=new T.Color(tone))
  return color
}

class City {
  private readonly xyz:number[]=[]
  private readonly uv:number[]=[]
  private readonly rgb:number[]=[]
  private readonly tile:number[]=[]
  private readonly tri:number[]=[]
  private readonly rng
  constructor(j:number){
    this.rng=new Rng(4191+j*9876)
  }
  private point(x:number,y:number,z:number,tone:string,k:number,tile=16,u=0,v=0){
    this.xyz.push(x,y,z)
    this.tile.push(tile)
    this.uv.push(u,v)
    const c=ink(tone)
    this.rgb.push(k*c.r,k*c.g,k*c.b)
  }
  private corners(){
    const v=this.tile.length
    this.tri.push(v,v+1,v+2,v,v+2,v+3)
  }
  private top(x0:number,x1:number,z0:number,z1:number,y:number,c:string,graded=false){
    this.corners()
    const a=y+(graded?elevation(z0):0),b=y+(graded?elevation(z1):0)
    this.point(x0,a,z0,c,1)
    this.point(x0,b,z1,c,1)
    this.point(x1,b,z1,c,1)
    this.point(x1,a,z0,c,1)
  }
  private side(x:number,z:number,a:number,b:number,y:number,h:number,c:string,k:number,tile:number){
    this.corners()
    const late=tile>=12
    const u=Math.max(1,Math.round((Math.abs(x-a)+Math.abs(z-b))/(late?2.46:2.98)))/(late?4:3)
    const v=Math.max(1,Math.round((h-y)/(late?3:3.35)))/3
    this.point(x,y,z,c,k*.659,tile,0,0)
    this.point(a,y,b,c,k*.659,tile,u,0)
    this.point(a,h,b,c,k,tile,u,v)
    this.point(x,h,z,c,k,tile,0,v)
  }
  private volume(x0:number,x1:number,z0:number,z1:number,y:number,h:number,c:string,tile=16,k=1){
    this.side(x0,z1,x1,z1,y,h,c,k,tile)
    this.side(x1,z1,x1,z0,y,h,c,k,tile)
    this.side(x1,z0,x0,z0,y,h,c,k,tile)
    this.side(x0,z0,x0,z1,y,h,c,k,tile)
    this.top(x0,x1,z0,z1,h,tile<16?'#554f4b':c)
  }
  private tree(x:number,z:number){
    const r=this.rng,y=elevation(z)
    const radius=r.range(2.16,4.18),h=y+r.range(5.31,7.61)
    this.volume(x-.159,x+.159,z-.154,z+.154,y,h,'#473a32')
    const hue=r.pick(['#9a9138','#496438','#7e8846','#435942','#a56e32','#97492e'])
    const n=this.tile.length
    this.point(x,h-radius*.724,z,hue,.412)
    this.point(x-.34,h+radius*1.13,z+.14,hue,1)
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25,p=radius*r.range(.806,1.172)
      const j=n+2+i*2,k=n+2+(i+1)%8*2
      this.point(x+p*Math.cos(a),h-radius*r.range(.147,.413),z+p*Math.sin(a),hue,r.range(.41,.834))
      this.point(x+p*.84*Math.cos(a+.314),h+radius*r.range(.28,.91),z+p*.84*Math.sin(a+.314),hue,r.range(.872,1.24))
      this.tri.push(n,j,k,j,j+1,k,k,j+1,k+1,n+1,k+1,j+1)
    }
  }
  private parked(x:number,z:number){
    const y=elevation(z),r=this.rng
    const c=r.pick(['#313b41','#8d979d','#b96c16','#893834','#355367','#36383b'])
    this.volume(x-.83,x+.83,z-2.14,z+2.14,y+.127,y+.76,c)
    this.volume(x-.748,x+.748,z-1.37,z+1.19,y+.762,y+1.312,'#27374a')
    this.top(x-.754,x+.754,z-1.38,z+1.2,y+1.33,c)
    for(const side of [-1,1]){
      this.volume(x-.872,x+.872,z+side*1.323-.268,z+side*1.323+.268,y+.02,y+.369,'#1d1f22')
      this.volume(x+side*.538-.159,x+side*.538+.159,z+2.124,z+2.154,y+.495,y+.614,'#b7371d')
    }
  }
  private light(x:number,z:number,d:number){
    const y=elevation(z)
    this.volume(x-.066,x+.066,z-.066,z+.066,y,y+6.73,'#354249')
    if(d)this.volume(x+Math.min(0,d),x+Math.max(0,d),z-.102,z+.101,y+6.613,y+6.734,'#354249')
    this.volume(x+d-.349,x+d+.349,z-.17,z+.176,y+6.414,y+6.63,'#e4ddac',17)
  }
  // A second material here would split every batch. Tiles 17 and 18
  // represent street lamps and tinted spandrel panels respectively.
  private plinth(l:number,r:number,z:number,side:number){
    const y=elevation(z),n=Math.max(1,Math.round((r-l)/20.8))
    const lo=Math.min(z,z+side*3.21),hi=Math.max(z,z+side*3.21)
    for(let j=0;j<n;j++){
      const left=l+(r-l)*j/n,right=l+(r-l)*(j+1)/n
      const h=this.rng.pick([6.84,8.79,9.86,13.04])
      const tone=this.rng.pick(['#c9bbaa','#8d8375','#b49376','#84919a','#c4bca1'])
      this.volume(left,right,lo,hi,y-.43,y+h,'#ffffff',this.rng.int(0,15))
      this.volume(left,right,lo-.05,hi+.05,y+.079,y+3.48,'#688494',18)
      this.volume(left-.06,right+.06,lo-.259,hi+.257,y+3.455,y+3.91,tone)
      this.volume(left-.14,right+.14,lo-.361,hi+.373,y+.081,y+.423,tone)
      const face=z-side*.075
      for(let i=0;i<5;i++){
        const x=left+(right-left)*(.017+.193*i)
        this.side(x-.267,face,x+.269,face,y+.121,y+3.5,tone,.934,16)
        this.side(x+.281,face,x+(right-left)*.171,face,y+2.682,y+2.813,'#a9804d',.827,17)
      }
    }
  }
  private curb(x0:number,x1:number,z:number){
    const y=elevation(z)
    this.side(x0,z,x1,z,y-.084,y+.168,'#948e85',1,16)
    this.top(x0,x1,z-.084,z+.084,.174,'#bcb5ac',true)
  }
  // The western park roads dip below a short span before the woods. 86th
  // has its own transverse further east beside the reservoir.
  private bridge(n:number){
    const w=width(n),z=latitude(n),y=elevation(z)
    this.top(-231,west,z-w,z,.02,'#3e4044',true)
    this.top(-231,west,z,z+w,.02,'#3e4044',true)
    this.volume(-232,-230.7,z-w-.75,z+w+.75,y-.16,y+4.828,'#131a1b')
    this.volume(-232,-223.5,z-w-3.94,z+w+3.94,y+4.41,y+5.31,'#726756')
    this.volume(-232,-223.33,z-w-3.95,z+w+3.95,y+5.296,y+5.62,'#9c9080')
    for(const s of [-1,1]){
      const edge=z+s*(w+.73)
      this.volume(-232,-223.43,edge-.98,edge+.98,y-.57,y+4.8,'#756e60')
      this.volume(-231.97,-222.96,edge-1.22,edge+1.22,y+3.79,y+4.13,'#978a77')
      this.volume(-230,-223.62,edge-1.42,edge+1.42,y+4.13,y+4.738,'#6d6151')
      this.volume(-226.67,-226.27,z+s*3-.28,z+s*3+.28,y+4.22,y+4.42,'#edb055',17)
    }
  }
  westEnd(n:number){
    const z=latitude(n),end=z+width(n),start=z-width(n)
    if(n===65||n===79||n===97){this.bridge(n);return}
    if(n>59)return
    const left=-863
    this.top(left,west,start,z,.02,'#434449',true)
    this.top(left,west,z,end,.02,'#434449',true)
    this.curb(left,west,start)
    this.curb(left,west,end)
    for(const [a,b] of [[left,-599],[-582,-322],[-306,west]]){
      this.top(a,b,z-.062,z+.062,.031,'#d1bc76',true)
      const top=n===59?z-9:start-15
      if(n===59)this.top(a,b,top,start,.141,'#9a998f',true)
      if(n>57){
        const bottom=latitude(n-1)-width(n-1)
        this.top(a,b,end,bottom,.17,'#acaa9d',true)
      }
      if(n===57)this.top(a,b,end,end+83,.17,'#a8a399',true)
    }
    this.plinth(-302,-223,end+3.37,1)
    if(n>57){
      const y=elevation(z),t=end+3.56,b=latitude(n-1)-width(n-1)-3.62
      this.volume(-227,-221.7,t,b,y-1.73,y+9.86,'#ffffff',7)
      this.volume(-227,-221.5,t-.11,b+.11,y-1.48,y+3.24,'#7893a9',18)
      this.volume(-227,-221.02,t-.184,b+.18,y+3.23,y+3.73,'#c3ae98')
      for(let u=t+.28;u<b;u+=3.89){
        this.volume(-221.6,-221.28,u-.186,u+.186,y-.97,y+3.37,'#cec3ad')
      }
    }
    for(const x of [-229.86,-252.1,-273.19,-294.51,-326.57,-356.83,-392.68,-449.34,-521.17]){
      this.tree(x,end+1.84)
      if(x>-331)this.light(x+4,end+1.038,0)
    }
  }
  strip(a:number,b:number,top:number,bottom:number,bays:number[][],direction:number,range:number){
    const eastward=direction===0
    const near=range<2
    const left=eastward?east:west
    this.top(left,997,a,b,.02,'#45454a',true)
    const avenues=eastward?[455,600,752,903]:[FIFTH,MADISON,302,455,600,752,903]
    for(const x of avenues){
      this.top(x-.053,x+.053,top,bottom,.035,'#c39b46',true)
      if(near&&x<603){
        if(x===FIFTH||x===MADISON){
          const dir=x===FIFTH?1:-1
          const lane=x-dir*(half(x)-1.96)
          this.top(lane-1.725,lane+1.725,top,bottom,.026,'#88433e',true)
          const edge=lane+dir*1.715
          this.top(edge-.064,edge+.064,top,bottom,.039,'#d4d1c6',true)
        }
        for(const s of [-1,1]){
          this.top(x+s*.11-.027,x+s*.11+.027,top,bottom,.036,'#c89945',true)
          for(const h of [top+.412,bottom-.73]){
            this.top(x+s*3.48-3.21,x+s*3.48+3.21,h,h+.304,.039,'#d3cfc5',true)
          }
        }
      }
    }
    if(direction<0){
      this.top(-486,first,a,b,.17,'#657147',true)
      for(let i=0;i<(near?43:7);i++)this.tree(this.rng.range(-218,-11),this.rng.range(top+3,bottom-3))
      for(let x=-213;x<first;x+=11.671)if(near)this.tree(x,bottom-4.12)
      if(!range){
        this.volume(-331,first-4,b-3.78,b-3.194,elevation(b),elevation(b)+.86,'#605751')
        this.volume(-331,first-4,b-3.815,b-3.156,elevation(b)+.858,elevation(b)+1.028,'#989083')
      }
    }
    for(const [l,r] of bays){
      this.top(l,r,top,bottom,.17,'#aca69c',true)
      if(near&&l<470){
        this.curb(l,r,top);this.curb(l,r,bottom)
      }
      for(const x of [l,r]){
        if(x===east)continue
        this.top(x-.039,x+.039,top,bottom,.175,'#b4b3a9',true)
      }
      const close=near&&(eastward?l===east:l<470)
      if(close){
        for(const x of [l+1.17,r-1.36]){
          const outer=x<l+2?-1:1
          if(x<east+3&&eastward)continue
          this.light(x,top+4.1,outer*1.57)
          this.tree(x,top+12.8)
          this.tree(x,bottom-12.52)
          this.parked(x+outer*2.57,top+17.22)
        }
      }
      if(eastward&&l===east&&a>0)continue
      // The park skyline supplies the towers south of 57th. Give them a
      // street plinth and leave room for their real setbacks and spires.
      if(direction>0&&l<455){
        if(range===0)this.plinth(l+3.77,r-3.89,top+3.64,1)
        continue
      }
      this.block(l,r,top,bottom,close,eastward||range<4)
    }
  }
  private block(left:number,right:number,a:number,b:number,near:boolean,detail:boolean){
    const rng=this.rng
    const x0=left+3.7,x1=right-4.11
    const count=Math.max(1,Math.round((x1-x0)/(near?19.7:detail?28:47)))
    const depth=b-a,mid=(a+b)*.5
    for(let i=0;i<count;i++){
      const x=x0+(x1-x0)*i/count,w=(x1-x0)/count
      const z0=a+rng.range(3.8,5.4),z1=b-rng.range(3.7,5.48)
      const split=near||detail&&rng.chance(.378)
      for(let j=0;j<=(split?1:0);j++){
        const l=x+.052,r=x+w-.049
        const t=j?mid+depth*.023:z0,u=j||!split?z1:mid-depth*.023
        const base=elevation((t+u)*.5)
        const high=rng.chance(near?.17:.276),tile=high?rng.int(10,15):rng.int(0,12)
        const floors=high?rng.int(17,37):rng.int(4,14)
        const h=base+floors*(tile>11?3:3.35)
        const tint=rng.range(.74,1.08)
        this.volume(l,r,t,u,base-1.73,h,'#ffffff',tile,tint)
        if(high&&detail){
          const y=h+rng.int(2,8)*3.24
          this.volume(l+1.67,r-1.67,t+1.89,u-1.89,h,y,'#ffffff',tile,tint)
          if(rng.chance(.5))this.volume(l+3.92,r-3.92,t+4.27,u-4.27,y,y+6.816,'#ffffff',tile,tint)
        }else if(near){
          this.volume(l-.194,r+.194,t-.192,u+.198,h-.581,h+.038,'#b2a391')
          if(rng.chance(.57))this.volume(l+w*.337,r-w*.264,t+6.51,t+12.57,h,h+3.04,'#6a5852')
        }
      }
    }
  }
  finish(group:T.Group,material:T.MeshLambertMaterial){
    if(!this.tri.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('tile',new T.Uint8BufferAttribute(this.tile,1))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    measureFaces(g)
    g.setIndex(this.tri)
    g.computeVertexNormals()
    const distant=new T.Mesh(g,material)
    distant.name='Beyond the route'
    group.add(exposed(distant))
  }
}

export function beyond(index:number,group:T.Group,material:T.MeshLambertMaterial){
  const rim=new City(index)
  const near=(a:number,b:number)=>Math.floor(-(a+b)/192)===index
  for(const n of [57,58,59,65,79,97])if(near(latitude(n),latitude(n)))rim.westEnd(n)
  for(let i=57;i<=96;i++){
    const a=latitude(i+1),b=latitude(i)
    if(near(a,b))rim.strip(a,b,a+width(i+1),b-width(i),eastBlocks,0,0)
  }
  if(index===32){
    const end=latitude(97)
    rim.strip(north,end,north,end-width(97),eastBlocks,0,0)
    for(let k=0;k<10;k++){
      const b=north-80*k,a=b-80
      rim.strip(a,b,a+5,b-(k?5:13),blocks,-1,k)
    }
  }
  if(index===-2){
    for(let k=0;k<10;k++){
      const a=south+80*k,b=a+80
      rim.strip(a,b,a+(k?5:width(57)),b-5,lanes,1,k)
    }
  }
  rim.finish(group,material)
}
