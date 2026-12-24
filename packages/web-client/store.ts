import {restore,start,type State} from '../adventure-core/index.ts'
import {ids} from '../schema/index.ts'
import {applies,type Loaded} from '../schema/v2.ts'
type Previous=NonNullable<Loaded['logic']['previous']>[number]
// Wer auf diesem Gerät spielt. Jeder Name hat hier eigene Schlüssel. Ohne Server, etwa beim Entwickeln, gibt es keinen Namen.
export type Player={id:string;name:string}
const whoKey='walldorf.v3-wer'
export const who=((raw:string|null):Player|undefined=>{try{const p=JSON.parse(raw??'null');return typeof p?.id==='string'&&typeof p.name==='string'?p:undefined}catch{return undefined}})(read(whoKey))
export const own=(key:string)=>who?key+'@'+who.id:key
export function choose(p?:Player){
 try{if(p)localStorage.setItem(whoKey,JSON.stringify(p));else localStorage.removeItem(whoKey);sessionStorage.clear()}catch{return false}
 return true
}
// Eltern können den Namen ändern. Der Stand hängt an der Kennung und bleibt.
export function rename(name:string){if(who&&who.name!==name){who.name=name;localStorage.setItem(whoKey,JSON.stringify(who))}}
function read(key:string){try{return localStorage.getItem(key)}catch{return null}}
export const storeKey=(id:string)=>own('walldorf.v3.'+id)
export const learnKey=own('walldorf.v3-lernen') // gilt für alle Kapitel
export const lastKey=own('walldorf.v3-zuletzt') // zuletzt geöffnetes Kapitel des Spiels
export const wordsKey='walldorf.v3-woerter' // Schulwörter vom Server, für alle Spieler gleich

// Übernimmt Raum, Zustände und Gegenstände eines älteren Stands. Das Original wird nie verändert.
export function convert(raw:string,from:Previous,l:Loaded):State{
 const c=l.chapter,old=JSON.parse(raw) as Partial<State>,fresh=start(c)
 if(old.chapter!==from.chapter||old.revision!==from.revision)throw Error('Fremder Spielstand')
 let room=c.scenes.find(r=>r.id===old.room)
 if(!room||!old.flags||!old.locations)throw Error('Unvollständiger Spielstand')
 let flags=old.flags.filter(f=>c.flags.includes(f))
 const locations=Object.fromEntries(Object.entries(fresh.locations).map(([i,at])=>[i,old.locations![i]??at]))
 // Was sich für einen alten Stand geändert hat, nennt das Kapitel selbst.
 for(const a of from.adds??[])if(applies(a.when,{room:room.id,flags,locations},l.logic)){
  flags=[...new Set([...flags,...ids(a.flags)])].filter(f=>!ids(a.clears).includes(f))
  if(a.scene)room=c.scenes.find(r=>r.id===a.scene)!
  for(const i of ids(a.consumed))locations[i]='consumed'
 }
 return restore(JSON.stringify({...fresh,turn:old.turn??0,room:room.id,point:room.points[0]!.id,flags:flags.sort(),
  finished:flags.includes(c.finishFlag),locations}),c)
}

export type Opened={state:State;fresh:boolean;safe:boolean;note?:string}
export function open(read:(key:string)=>string|null,l:Loaded):Opened{
 const raw=read(storeKey(l.logic.id))
 if(raw)try{return {state:restore(raw,l.chapter),fresh:false,safe:true}}catch{/* vielleicht eine ältere Fassung, siehe unten */}
 for(const p of l.logic.previous??[]){
  const old=read(own(p.key))
  if(old)try{return {state:convert(old,p,l),fresh:false,safe:true,
   note:'Dieses Kapitel wurde überarbeitet. Dein Spielstand ist übernommen, es geht an derselben Stelle weiter.'}}
  catch{/* Original bleibt liegen, es beginnt ein neues Spiel */}
 }
 if(raw)return {state:start(l.chapter),fresh:true,safe:false,note:'Dein Spielstand passt nicht zu dieser Fassung. Er bleibt unverändert, dieses Spiel wird nicht gespeichert.'}
 return {state:start(l.chapter),fresh:true,safe:true}
}
