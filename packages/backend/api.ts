import {z} from 'zod'
import {meta,type Env,type Row} from './db.ts'

// Ein einziger Abgleich: Das Gerät schickt, was es Neues hat, und bekommt, was es noch nicht kennt.
const short=z.string().min(1).max(80),count=z.int().nonnegative(),chapter=z.string().regex(/^[a-z][a-z0-9-]{0,60}$/)
export const entry=z.strictObject({id:short,word:short,kind:z.enum(['word','practice']),ok:z.boolean(),chapter,at:count,day:z.string().regex(/^\d{4}-\d\d-\d\d$/)})
const request=z.strictObject({
 player:short,device:short,
 since:count, // Nummer der letzten bekannten Antwort
 answers:z.array(entry).max(200),
 saves:z.array(z.strictObject({chapter,base:count,data:z.string().max(60000)})).max(20), // base: Fassung, auf der dieser Stand aufbaut
 known:z.record(chapter,count),
 unit:z.string().max(80).nullable().optional(), // null heißt gemischt, ohne Angabe unverändert
 words:z.string().max(80).optional(),
 game:count.optional(),learn:count.optional() // zuletzt gesehene Zahl der Zurücksetzungen, ohne Angabe noch nie abgeglichen
})
export type Request_=z.infer<typeof request>
export type Save={chapter:string;version:number;data:string}
export type Reply={name:string;game:number;learn:number;since:number;unit:string|null;taken:Record<string,number>;saves:Save[]
 answers?:z.infer<typeof entry>[] // alle Antworten, sobald ein anderes Gerät etwas beigetragen hat
 words?:{mark:string;list:{en:string;de:string;means:string[];unit?:string}[]}}
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json','cache-control':'no-store'}})

export async function api(r:Request,env:Env,now=Date.now()):Promise<Response>{
 const {DB}=env,path=new URL(r.url).pathname
 if(path==='/api/spieler'&&r.method==='GET')return json({players:(await DB.prepare('SELECT id,name FROM players ORDER BY created,rowid').all()).results})
 if(path!=='/api/stand'||r.method!=='POST')return json({error:'unbekannt'},404)
 const text=await r.text()
 if(text.length>1500000)return json({error:'zu groß'},413)
 let body:Request_
 try{body=request.parse(JSON.parse(text))}catch{return json({error:'ungültig'},400)}
 const {player}=body,who=await DB.prepare('SELECT name,unit,COALESCE(game,0) game,COALESCE(learn,0) learn FROM players LEFT JOIN resets ON player=id WHERE id=?').bind(player).first<{name:string;unit:string|null;game:number;learn:number}>()
 if(!who)return json({error:'spieler'},404)
 // Haben Eltern inzwischen zurückgesetzt, gilt nicht mehr, was das Gerät noch von vorher hat.
 const again=body.learn!==undefined&&body.learn!==who.learn
 if(again)body.answers=[]
 if(body.game!==undefined&&body.game!==who.game){body.saves=[];body.known={}}
 // Eine falsch gehende Uhr darf keine Antworten in die Zukunft legen.
 const sent=JSON.stringify(body.answers.map(a=>({...a,ok:Number(a.ok),at:Math.min(a.at,now)})))
 await DB.batch([
  DB.prepare(`INSERT OR IGNORE INTO answers(id,player,word,kind,ok,chapter,at,day)
   SELECT value->>'id',?1,value->>'word',value->>'kind',value->>'ok',value->>'chapter',value->>'at',value->>'day' FROM json_each(?2)`).bind(player,sent),
  ...body.unit===undefined?[]:[DB.prepare('UPDATE players SET unit=? WHERE id=?').bind(body.unit,player)]
 ])
 // Ein Stand wird nur angenommen, wenn er auf dem letzten aufbaut oder der letzte vom selben Gerät kam. Sonst entscheidet der Spieler.
 const taken:Record<string,number>={}
 for(const s of body.saves){
  const ok=await DB.prepare(`INSERT INTO saves VALUES(?1,?2,1,?3,?4,?5) ON CONFLICT(player,chapter) DO UPDATE SET version=version+1,device=?3,data=?4,at=?5
   WHERE version=?6 OR device=?3 RETURNING version`).bind(player,s.chapter,body.device,s.data,now,s.base).first<{version:number}>()
  if(ok)taken[s.chapter]=ok.version
 }
 const [last,foreign,saves]=await DB.batch([
  DB.prepare('SELECT MAX(n) n FROM answers WHERE player=?').bind(player),
  DB.prepare("SELECT COUNT(*) c FROM answers WHERE player=?1 AND n>?2 AND id NOT IN(SELECT value->>'id' FROM json_each(?3))").bind(player,body.since,sent),
  DB.prepare('SELECT chapter,version,data FROM saves WHERE player=? ORDER BY at').bind(player)
 ]) as {results:Row[]}[]
 const reply:Reply={name:who.name,game:who.game,learn:who.learn,since:Number(last!.results[0]?.n??0),unit:body.unit===undefined?who.unit:body.unit,taken,
  saves:(saves!.results as unknown as Save[]).filter(s=>!(s.chapter in taken)&&s.version!==(body.known[s.chapter]??0))}
 if(again||Number(foreign!.results[0]!.c))reply.answers=(await DB.prepare('SELECT id,word,kind,ok,chapter,at,day FROM answers WHERE player=? ORDER BY at,n').bind(player).all())
  .results.map(a=>({...a,ok:!!a.ok})) as unknown as NonNullable<Reply['answers']>
 const mark=await meta(DB,'woerter')
 if(mark&&mark!==body.words)reply.words={mark,list:(await DB.prepare('SELECT en,de,means,unit FROM words WHERE removed IS NULL ORDER BY pos').all())
  .results.map(w=>({en:String(w.en),de:String(w.de),means:JSON.parse(String(w.means)) as string[],...(w.unit?{unit:String(w.unit)}:{})}))}
 return json(reply)
}
