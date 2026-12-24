// Datenbank des Spiels. Tabellen entstehen beim ersten Aufruf von selbst, neue Fassungen hängen unten an.
export type Row=Record<string,string|number|null>
type Statement={bind(...values:unknown[]):Statement;all<T=Row>():Promise<{results:T[]}>;first<T=Row>():Promise<T|null>;run():Promise<unknown>}
export type DB={prepare(sql:string):Statement;batch(list:Statement[]):Promise<{results:unknown[]}[]>}
export type Env={DB:DB;ASSETS:{fetch(r:Request):Promise<Response>}}

const versions=[[
 'CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,name TEXT NOT NULL,unit TEXT,created INTEGER NOT NULL DEFAULT 0)',
 // Schulwörter gelten für alle. pos hält die Reihenfolge des Buchs, removed nimmt ein Wort aus dem Spiel, ohne Antworten zu verlieren.
 'CREATE TABLE IF NOT EXISTS words(en TEXT PRIMARY KEY COLLATE NOCASE,de TEXT NOT NULL,means TEXT NOT NULL,unit TEXT,source TEXT NOT NULL,pos INTEGER NOT NULL,removed INTEGER)',
 // id kommt vom Gerät. Dieselbe Antwort zählt deshalb auch nach einem Netzfehler nur einmal.
 'CREATE TABLE IF NOT EXISTS answers(n INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT NOT NULL UNIQUE,player TEXT NOT NULL,word TEXT NOT NULL,kind TEXT NOT NULL,ok INTEGER NOT NULL,chapter TEXT NOT NULL,at INTEGER NOT NULL,day TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS answers_player ON answers(player,n)',
 'CREATE TABLE IF NOT EXISTS saves(player TEXT NOT NULL,chapter TEXT NOT NULL,version INTEGER NOT NULL,device TEXT NOT NULL,data TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(player,chapter))'
],[
 // Wie oft Eltern das Abenteuer oder das Gelernte zurückgesetzt haben. Daran merkt ein Gerät, dass sein eigener Stand nicht mehr gilt.
 'CREATE TABLE IF NOT EXISTS resets(player TEXT PRIMARY KEY,game INTEGER NOT NULL DEFAULT 0,learn INTEGER NOT NULL DEFAULT 0)'
]]
const prepared=new WeakMap<object,Promise<void>>()
export function ready(env:Env):Promise<void>{
 let p=prepared.get(env.DB)
 if(!p){p=setup(env).catch(e=>{prepared.delete(env.DB);throw e});prepared.set(env.DB,p)}
 return p
}
async function setup(env:Env){
 const {DB}=env
 await DB.prepare('CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL)').run()
 const done=Number(await meta(DB,'fassung')??0)
 for(const [i,list] of versions.entries())if(i>=done)await DB.batch([...list.map(s=>DB.prepare(s)),put(DB,'fassung',String(i+1))])
 await words(env)
}
export const meta=async(db:DB,key:string)=>(await db.prepare('SELECT value FROM meta WHERE key=?').bind(key).first<{value:string}>())?.value
export const put=(db:DB,key:string,value:string)=>db.prepare('INSERT INTO meta VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2').bind(key,value)
export const hex=(b:ArrayBuffer|Uint8Array)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')

// Die Liste aus dem Buch kommt mit jedem Bau als Datei mit. Hat sie sich geändert, wird die Datenbank angeglichen.
// Wörter aus anderen Quellen bleiben dabei unberührt.
async function words({DB,ASSETS}:Env){
 const file=await ASSETS.fetch(new Request('https://spiel/schulwoerter.json'))
 if(!file.ok||!file.headers.get('content-type')?.includes('json'))return
 const text=await file.text(),mark=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 if(await meta(DB,'woerter')===mark)return
 await DB.batch([
  DB.prepare("UPDATE words SET removed=1 WHERE source='buch'"),
  DB.prepare(`INSERT INTO words(en,de,means,unit,source,pos) SELECT value->>'en',value->>'de',value->'means',value->>'unit','buch',key FROM json_each(?) WHERE true
   ON CONFLICT(en) DO UPDATE SET de=excluded.de,means=excluded.means,unit=excluded.unit,pos=excluded.pos,removed=NULL WHERE source='buch'`).bind(text),
  put(DB,'woerter',mark)
 ])
}
