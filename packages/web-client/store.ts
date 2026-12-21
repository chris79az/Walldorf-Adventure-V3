import {restore,start,type State} from '../adventure-core/index.ts'
import type {Loaded} from '../schema/v2.ts'
type Previous=NonNullable<Loaded['logic']['previous']>[number]
export const storeKey=(id:string)=>'walldorf.v3.'+id
export const learnKey='walldorf.v3-lernen' // gilt für alle Kapitel

// Übernimmt Raum, Zustände und Gegenstände eines älteren Stands. Das Original wird nie verändert.
export function convert(raw:string,from:Previous,c:Loaded['chapter']):State{
 const old=JSON.parse(raw) as Partial<State>,fresh=start(c)
 if(old.chapter!==from.chapter||old.revision!==from.revision)throw Error('Fremder Spielstand')
 const room=c.scenes.find(r=>r.id===old.room)
 if(!room||!old.flags||!old.locations)throw Error('Unvollständiger Spielstand')
 const flags=old.flags.filter(f=>c.flags.includes(f))
 return restore(JSON.stringify({...fresh,turn:old.turn??0,room:room.id,point:room.points[0]!.id,flags,
  finished:flags.includes(c.finishFlag),
  locations:Object.fromEntries(Object.entries(fresh.locations).map(([i,at])=>[i,old.locations![i]??at]))}),c)
}

export type Opened={state:State;fresh:boolean;safe:boolean;note?:string}
export function open(read:(key:string)=>string|null,l:Loaded):Opened{
 const raw=read(storeKey(l.logic.id))
 if(raw)try{return {state:restore(raw,l.chapter),fresh:false,safe:true}}
  catch{return {state:start(l.chapter),fresh:true,safe:false,note:'Dein Spielstand passt nicht zu dieser Fassung. Er bleibt unverändert, dieses Spiel wird nicht gespeichert.'}}
 for(const p of l.logic.previous??[]){
  const old=read(p.key)
  if(old)try{return {state:convert(old,p,l.chapter),fresh:false,safe:true}}catch{/* Original bleibt liegen, es beginnt ein neues Spiel */}
 }
 return {state:start(l.chapter),fresh:true,safe:true}
}
