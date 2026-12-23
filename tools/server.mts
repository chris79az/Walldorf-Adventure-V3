// Das ganze Spiel mit Server und Datenbank auf dem eigenen Rechner, ohne Cloudflare. Braucht einen fertigen Bau.
// npm run server              Datenbank in dist/spiel.sqlite, der Einrichtungslink steht im Fenster
// npm run server -- --probe   leere Datenbank im Speicher, erfundene Spieler, Passwort „test-geheim“
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname,join,normalize} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import worker from '../packages/backend/index.ts'
import {put,ready,type DB,type Env} from '../packages/backend/db.ts'

// Dieselbe Schnittstelle wie Cloudflare D1, gebaut auf SQLite aus Node.
export function database(file=':memory:'):DB{
 const db=new DatabaseSync(file)
 const prepare=(sql:string,values:unknown[]=[])=>{
  // ?1 wird bei D1 über die Stelle gefüllt, bei Node über den Namen.
  const run=()=>{const s=db.prepare(sql),args=values as (string|number|null)[];return /\?\d/.test(sql)?s.all(Object.fromEntries(args.map((v,i)=>['?'+(i+1),v]))):s.all(...args)}
  const statement={bind:(...v:unknown[])=>prepare(sql,v),all:async()=>({results:run()}),first:async()=>run()[0]??null,run:async()=>{run()},now:run}
  return statement
 }
 return {prepare,batch:async(list:ReturnType<typeof prepare>[])=>{
  db.exec('BEGIN')
  try{const out=list.map(s=>({results:s.now()}));db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}
 }} as unknown as DB
}
const types:Record<string,string>={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}
export const files=(root:string)=>({fetch:async(r:Request)=>{
 const path=normalize(decodeURIComponent(new URL(r.url).pathname)),file=[path==='/'?'/index.html':path,path+'.html'].map(p=>join(root,p)).find(p=>p.startsWith(root)&&existsSync(p)&&statSync(p).isFile())
 return file?new Response(new Uint8Array(readFileSync(file)),{headers:{'content-type':types[extname(file)]??'application/octet-stream'}}):new Response('Nicht gefunden',{status:404})
}})

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
 const probe=process.argv.includes('--probe'),at=process.argv.indexOf('--port'),port=at>0?Number(process.argv[at+1]):4370
 mkdirSync('dist',{recursive:true})
 const env:Env={DB:database(probe?undefined:'dist/spiel.sqlite'),ASSETS:files(join(import.meta.dirname,'../packages/web-client/dist'))},home='http://127.0.0.1:'+port
 await ready(env)
 const code=randomBytes(16).toString('hex')
 if(probe){
  for(let i=1;i<=9;i++)await env.DB.prepare('INSERT INTO players(id,name) VALUES(?,?)').bind('test-'+i,'Test '+i).run()
  await put(env.DB,'einrichten',code).run()
  await worker.fetch(new Request(home+'/einrichten',{method:'POST',body:new URLSearchParams({code,passwort:'test-geheim',nochmal:'test-geheim'})}),env)
 }else if(!await env.DB.prepare("SELECT 1 FROM meta WHERE key='sitzung'").first()){await put(env.DB,'einrichten',code).run();console.log('Einrichten: '+home+'/einrichten?code='+code)}
 createServer(async(q,a)=>{
  const parts:Buffer[]=[];for await(const p of q)parts.push(p as Buffer)
  const r=await worker.fetch(new Request(home+q.url,{method:q.method??'GET',headers:q.headers as Record<string,string>,...(parts.length?{body:Buffer.concat(parts)}:{})}),env)
  a.writeHead(r.status,Object.fromEntries(r.headers));a.end(Buffer.from(await r.arrayBuffer()))
 }).listen(port,'127.0.0.1',()=>console.log('Spiel: '+home))
}
