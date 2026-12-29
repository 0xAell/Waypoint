import {Builder} from '../core/builder'
import {scatter,type Pin} from './props'
import type {Site} from './site'
import {guardrail} from './guard'
import {marine} from './marine'

const slate=0x27384b,copper=0xcc8149,zinc=0x739597,cream=0xe2e5d9

export function* quays(site:Site,timber:Pin[],shade:(pins:Pin[],w:number,h:number)=>void,paint=marine(site)){
  const post=new Builder('indexed'),lens=new Builder('indexed')
  post.cyl(.29,.308,.15,slate,[0,.08,0],undefined,8)
  post.cyl(.166,.233,.76,zinc,[0,.493,0],undefined,8)
  post.cyl(.263,.265,.173,copper,[0,.861,0],undefined,8)
  post.cyl(.234,.253,.091,cream,[0,.952,0],undefined,8)
  post.box(.692,.12,.15,slate,[0,.831,0])
  post.cyl(.141,.179,.274,slate,[0,1.054,0],undefined,8)
  lens.ball(.142,0xffaf44,[0,1.196,0],[1,1.39,1],9,1.97)
  for(let i=0;i<4;i++)post.cyl(.222,.226,.057,i%2?0x8b6647:0xba9761,[0,.52+.057*i,0],undefined,9)
  scatter(site,'Mooring bollards',post,paint,timber,{far:131,cast:true})
  scatter(site,'Bollard glass',lens,site.lit,timber,{far:193,mirror:true})
  shade(timber,1.82,1.89)
  yield* guardrail(site,paint)
}
