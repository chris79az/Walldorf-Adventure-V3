import {api} from './api.ts'
import {meta,put,ready,type DB,type Env} from './db.ts'
import {flaw,guess,lock,page,random,safe,secret,TRIES} from './html.ts'
import {parents} from './parents.ts'

// Alles liegt hinter einem gemeinsamen Passwort. Es wird einmal über einen Einrichtungslink festgelegt.
// Nur Pfade innerhalb dieser Seite, sonst führt ein präparierter Link nach dem Anmelden woanders hin.
const inside=(to:string)=>{try{const u=new URL(to,'https://hier');return u.origin==='https://hier'&&!u.pathname.startsWith('//')&&!/^\/(zugang|einrichten)$/.test(u.pathname)?u.pathname+u.search:'/'}catch{return '/'}}
const login=(to:string,status=401,note='')=>page(status,'Walldorf Adventure',`<form method="post" action="/zugang"><input type="hidden" name="danach" value="${safe(to)}">${secret('passwort','Passwort','current-password')}<button>Öffnen</button></form>`,note)
const choose=(code:string,status=200,note='')=>page(status,'Passwort festlegen',`<p>Denk dir ein Passwort aus. Alle Mitspieler geben es einmal pro Gerät ein.</p><form method="post" action="/einrichten"><input type="hidden" name="code" value="${safe(code)}">${secret('passwort','Passwort','new-password')}${secret('nochmal','Noch einmal','new-password')}<button>Speichern</button></form>`,note)

// Der Schlüssel im Cookie ist zufällig und hat nichts mit dem Passwort zu tun. Eine Minute lang gemerkt, damit nicht jedes Bild die Datenbank fragt.
const keys=new WeakMap<object,{key:string|undefined;free:boolean;until:number}>()
async function access(db:DB,now:number){
 const known=keys.get(db)
 if(known&&(known.key||known.free)&&known.until>now)return known
 // Steht „ohne-passwort“ in der Datenbank, ist das Spiel offen. Das Passwort bleibt gespeichert und gilt wieder, sobald der Eintrag weg ist.
 const next={key:await meta(db,'sitzung'),free:await meta(db,'ohne-passwort')==='ja',until:now+60000}
 keys.set(db,next);return next
}
const cookie=(key:string,secure:boolean)=>`zugang=${key}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${secure?'; Secure':''}`
const enter=(key:string,to:string,secure:boolean)=>new Response(null,{status:303,headers:{location:to,'set-cookie':cookie(key,secure)}})
// Ein neues Passwort meldet alle Geräte ab.
async function renew(db:DB,password:string){
 const key=random(32)
 await db.batch([await lock(db,'passwort',password),put(db,'sitzung',key),db.prepare("DELETE FROM meta WHERE key IN('einrichten','passwort-versuche')")])
 keys.delete(db);return key
}

export async function handle(r:Request,env:Env,now=Date.now()):Promise<Response>{
 const url=new URL(r.url),secure=url.protocol==='https:',{DB}=env,text=(form:FormData,name:string)=>String(form.get(name)??'').trim()
 await ready(env)
 if(url.pathname==='/einrichten'){
  const form=r.method==='POST'?await r.formData():undefined,code=form?text(form,'code'):url.searchParams.get('code')??''
  if(!code||code!==await meta(DB,'einrichten'))return page(403,'Walldorf Adventure','<p><a href="/">Zum Spiel</a></p>','Dieser Link gilt nicht mehr.')
  if(!form)return choose(code)
  const wrong=flaw(text(form,'passwort'),text(form,'nochmal'))
  return wrong?choose(code,400,wrong):enter(await renew(DB,text(form,'passwort')),'/',secure)
 }
 const {key,free}=await access(DB,now)
 if(free)return url.pathname==='/zugang'?new Response(null,{status:303,headers:{location:'/'}}):serve(r,env,now)
 if(!key)return page(503,'Walldorf Adventure','','Das Spiel ist noch nicht eingerichtet.')
 if(url.pathname==='/zugang'&&r.method==='POST'){
  const form=await r.formData(),to=inside(text(form,'danach')||'/'),result=await guess(DB,'passwort',text(form,'passwort'),TRIES,now)
  return result==='richtig'?enter(key,to,secure):result==='falsch'?login(to,403,'Das Passwort stimmt nicht.'):login(to,429,'Zu viele Versuche. Bitte in zehn Minuten noch einmal.')
 }
 if(!(r.headers.get('cookie')??'').split(/;\s*/).includes('zugang='+key))
  return url.pathname.startsWith('/api/')?new Response('{"error":"zugang"}',{status:401,headers:{'content-type':'application/json'}}):login(inside(url.pathname+url.search))
 const response=await serve(r,env,now)
 // Wer regelmäßig spielt, muss das Passwort nie wieder eingeben. Ein eben geändertes Passwort bringt sein Cookie schon mit.
 if(response.headers.get('content-type')?.includes('text/html')&&!response.headers.get('set-cookie')?.includes('zugang='))response.headers.append('set-cookie',cookie(key,secure))
 return response
}
async function serve(r:Request,env:Env,now:number){
 const url=new URL(r.url),{DB}=env
 if(url.pathname.startsWith('/api/'))return api(r,env,now)
 if(url.pathname==='/eltern')return parents(r,env,now,{
  open:async()=>(await access(DB,now)).free,
  // Wer den Schutz einschaltet oder das Passwort ändert, bleibt auf seinem Gerät angemeldet.
  protect:async on=>{await (on?DB.prepare("DELETE FROM meta WHERE key='ohne-passwort'"):put(DB,'ohne-passwort','ja')).run();keys.delete(DB);const key=await meta(DB,'sitzung');return key?cookie(key,url.protocol==='https:'):''},
  password:async text=>cookie(await renew(DB,text),url.protocol==='https:')
 })
 // Diese Listen liest nur der Server selbst.
 if(/^\/(schulwoerter|kapitel)\.json$/.test(decodeURIComponent(url.pathname)))return new Response('',{status:404})
 const asset=await env.ASSETS.fetch(r),response=new Response(asset.body,asset)
 response.headers.set('x-robots-tag','noindex')
 return response
}
