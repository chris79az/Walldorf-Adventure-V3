import {empty,parse,replay,type Entry,type Learning} from '../vocab-core/index.ts'
import type {Reply,Request_ as Request,Save} from '../backend/api.ts'
import {lastKey,learnKey,own,rename,storeKey,who,wordsKey,type Player} from './store.ts'

// Abgleich mit der Datenbank. Gespielt wird immer mit dem Stand auf dem Gerät, der Abgleich läuft nebenher.
// Ohne Netz sammelt sich an, was noch fehlt, und geht später hinaus.
type Answer=Entry&{id:string}
type Notes={since:number;answers:Answer[];saves:Record<string,{version:number;open:boolean}>;unit:boolean;game?:number;learn?:number}
const notesKey=own('walldorf.v3-abgleich'),deviceKey='walldorf.v3-geraet'
const get=(key:string)=>localStorage.getItem(key),set=(key:string,value:unknown)=>localStorage.setItem(key,JSON.stringify(value))
const id=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('')
const notes=():Notes=>({since:0,answers:[],saves:{},unit:false,...JSON.parse(get(notesKey)??'{}') as Partial<Notes>})
// Geräte von vor den Zurücksetzungen haben schon abgeglichen, kennen aber noch keine Zahl. Für sie gilt 0.
const seen=(n:Notes)=>n.game!==undefined?{game:n.game,learn:n.learn??0}:n.since||Object.values(n.saves).some(s=>s.version)?{game:0,learn:0}:{}
const learning=():Learning=>{const raw=get(learnKey);return raw?parse(raw):empty()}
const device=()=>{let d=get(deviceKey);if(!d)localStorage.setItem(deviceKey,d=id());return d}
// Zum Abenteuer gehören auch seine offenen Fragen. Sonst käme auf dem zweiten Gerät dieselbe Übung noch einmal.
function pack(chapter:string){
 const state=get(storeKey(chapter)),run=learning().runs[chapter]
 return state===null?undefined:JSON.stringify({state,...(run?{run}:{})})
}
function unpack(s:Save){
 const {state,run}=JSON.parse(s.data) as {state:string;run?:Learning['runs'][string]},l=learning(),{[s.chapter]:_,...runs}=l.runs
 const next={...l,runs:run?{...runs,[s.chapter]:run}:runs}
 parse(JSON.stringify(next));localStorage.setItem(storeKey(s.chapter),state);set(learnKey,next)
}

// Beide Stände haben sich getrennt weiterentwickelt. Welcher gilt, entscheidet der Spieler.
const clashes=new Map<string,Save>()
export const clash=(chapter:string)=>clashes.has(chapter)
export function settle(chapter:string,here:boolean){
 const s=clashes.get(chapter),n=notes()
 if(!s)return
 clashes.delete(chapter)
 if(!here)unpack(s)
 n.saves[chapter]={version:s.version,open:here};set(notesKey,n);later()
}

let trouble:'netz'|'zugang'|'spieler'|undefined
export const status=()=>trouble??(open(notes())?'unterwegs':'gesichert')
const open=(n:Notes)=>n.answers.length>0||n.unit||Object.values(n.saves).some(s=>s.open)
type News={chapters:string[];learned:boolean}
let tell=(_:News)=>{}
export const listen=(f:typeof tell)=>{tell=f}

export function record(e:Entry){if(who)try{const n=notes();n.answers.push({...e,id:id()});set(notesKey,n);later()}catch{/* nicht speicherbar, siehe Spielstand */}}
export function touch(chapter:string){if(who)try{if(get(storeKey(chapter))===null)return;const n=notes();n.saves[chapter]={version:n.saves[chapter]?.version??0,open:true};set(notesKey,n);later()}catch{/* ebenso */}}
export function touchUnit(){if(who)try{set(notesKey,{...notes(),unit:true});later()}catch{/* ebenso */}}

let timer:ReturnType<typeof setTimeout>|undefined,busy:Promise<void>|undefined
function later(ms=700){clearTimeout(timer);timer=setTimeout(()=>void sync(),ms)}
export function sync(leaving=false):Promise<void>{
 if(!who)return Promise.resolve()
 if(busy)return busy.then(()=>{if(open(notes())&&!trouble)later()})
 clearTimeout(timer)
 return busy=exchange(leaving).catch(()=>{trouble='netz'}).finally(()=>{
  busy=undefined
  // Was noch fehlt, geht bald noch einmal hinaus. Ein ungeklärter Stand wartet auf die Antwort des Spielers.
  const n=notes(),left=n.answers.length>0||n.unit||Object.entries(n.saves).some(([c,s])=>s.open&&!clashes.has(c)&&pack(c)!==undefined)
  if(left&&trouble!=='zugang'&&trouble!=='spieler')later(trouble?15000:700)
 })
}
async function exchange(leaving:boolean){
 const n=notes(),l=learning(),answers=n.answers.slice(0,200),known=Object.fromEntries(Object.entries(n.saves).map(([c,s])=>[c,s.version]))
 const saves=Object.entries(n.saves).flatMap(([chapter,s])=>{const data=s.open&&!clashes.has(chapter)?pack(chapter):undefined;return data===undefined?[]:[{chapter,base:s.version,data}]}).slice(0,20)
 const words=(JSON.parse(get(wordsKey)??'null') as {mark?:string}|null)?.mark
 const body:Request={player:who!.id,device:device(),...seen(n),since:n.since,answers,saves,known,...(n.unit?{unit:l.unit??null}:{}),...(words?{words}:{})}
 const text=JSON.stringify(body),r=await fetch('/api/stand',{method:'POST',headers:{'content-type':'application/json'},body:text,keepalive:leaving&&text.length<60000,signal:AbortSignal.timeout(12000)})
 if(r.status===401||r.status===404&&r.headers.get('content-type')?.includes('json')){trouble=r.status===401?'zugang':'spieler';return}
 if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Abgleich '+r.status)
 merge(await r.json() as Reply,new Set(answers.map(a=>a.id)),new Map(saves.map(s=>[s.chapter,s.data])),n.unit,seen(n));trouble=undefined
}
// Seit dem Absenden kann weitergespielt worden sein, deshalb alles frisch lesen.
function merge(reply:Reply,sent:Set<string>,given:Map<string,string>,unit:boolean,old:{game?:number;learn?:number}){
 const n=notes(),news:News={chapters:[],learned:false}
 rename(reply.name)
 // Eltern haben zurückgesetzt: Was hier noch liegt, gilt nicht mehr.
 if(old.learn!==undefined&&old.learn!==reply.learn)n.answers=[]
 if(old.game!==undefined&&old.game!==reply.game){
  const {runs:_,...rest}=learning();set(learnKey,{...rest,runs:{}})
  for(const chapter of Object.keys(n.saves)){localStorage.removeItem(storeKey(chapter));news.chapters.push(chapter)}
  n.saves={};clashes.clear();localStorage.removeItem(lastKey)
 }
 n.game=reply.game;n.learn=reply.learn
 const gone=news.chapters.length,before=learning()
 n.answers=n.answers.filter(a=>!sent.has(a.id));n.since=reply.since
 let l=before
 if(reply.answers){l=replay(l,[...reply.answers,...n.answers]);news.learned=true}
 if(unit&&reply.unit===(l.unit??null))n.unit=false
 if(!n.unit&&reply.unit!==(l.unit??null)){const {unit:_,...rest}=l;l=reply.unit?{...rest,unit:reply.unit}:rest;news.learned=true}
 if(news.learned)set(learnKey,l)
 for(const [chapter,version] of Object.entries(reply.taken))n.saves[chapter]={version,open:pack(chapter)!==given.get(chapter)}
 for(const s of reply.saves){
  if(n.saves[s.chapter]?.open&&pack(s.chapter)!==undefined&&pack(s.chapter)!==s.data){clashes.set(s.chapter,s);continue}
  unpack(s);n.saves[s.chapter]={version:s.version,open:false};news.chapters.push(s.chapter)
 }
 // Zuletzt woanders gespielt: Dort geht es beim nächsten Öffnen weiter.
 if(news.chapters.length>gone)localStorage.setItem(lastKey,news.chapters.at(-1)!)
 set(notesKey,n)
 if(reply.words)set(wordsKey,reply.words)
 if(news.learned||news.chapters.length||clashes.size)tell(news)
}

// Namen zur Auswahl. Ohne Server antwortet niemand oder nur eine Webseite, dann spielt man ohne Namen.
export async function players():Promise<Player[]|'ohne'|'netz'>{
 try{
  const r=await fetch('/api/spieler',{signal:AbortSignal.timeout(12000)})
  if(r.status===401)return 'netz'
  if(!r.headers.get('content-type')?.includes('json'))return r.status<500?'ohne':'netz'
  return r.ok?(await r.json() as {players:Player[]}).players:'netz'
 }catch{return 'netz'}
}
if(who&&typeof addEventListener==='function'){
 addEventListener('online',()=>void sync())
 // Beim Weglegen sichern, beim Zurückkommen nachsehen, ob woanders weitergespielt wurde.
 document.addEventListener('visibilitychange',()=>void sync(document.visibilityState==='hidden'))
}
