import {api} from './api.ts'
import {hex,meta,put,ready,type DB,type Env} from './db.ts'

// Alles liegt hinter einem gemeinsamen Passwort. Es wird einmal über einen Einrichtungslink festgelegt und steht nur als Prüfwert in der Datenbank.
export const MIN=6,TRIES=20,PAUSE=600000
// Nur Pfade innerhalb dieser Seite, sonst führt ein präparierter Link nach dem Anmelden woanders hin.
const inside=(to:string)=>{try{const u=new URL(to,'https://hier');return u.origin==='https://hier'&&!u.pathname.startsWith('//')&&!/^\/(zugang|einrichten)$/.test(u.pathname)?u.pathname+u.search:'/'}catch{return '/'}}
const safe=(s:string)=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const page=(status:number,title:string,body:string,note='')=>new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Walldorf Adventure</title>
<style>body{font:18px/1.4 system-ui;background:#020c16;color:#fff4d8;max-width:340px;margin:14vh auto;padding:0 20px}h1{color:#ffd545}label{display:block;margin-top:14px}input,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin-top:8px;border-radius:10px;border:1px solid #8799ac}button{background:#e59818;color:#07121b;font-weight:600;margin-top:18px}</style>
<h1>${title}</h1>${note?`<p role="alert">${note}</p>`:''}${body}</html>`,{status,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex','referrer-policy':'no-referrer'}})
const field=(name:string,label:string,kind:string)=>`<label>${label}<input type="password" name="${name}" autocomplete="${kind}" autocapitalize="none" maxlength="100" required></label>`
const login=(to:string,status=401,note='')=>page(status,'Walldorf Adventure',`<form method="post" action="/zugang"><input type="hidden" name="danach" value="${safe(to)}">${field('passwort','Passwort','current-password')}<button>Öffnen</button></form>`,note)
const choose=(code:string,status=200,note='')=>page(status,'Passwort festlegen',`<p>Denk dir ein Passwort aus. Alle Mitspieler geben es einmal pro Gerät ein.</p><form method="post" action="/einrichten"><input type="hidden" name="code" value="${safe(code)}">${field('passwort','Passwort','new-password')}${field('nochmal','Noch einmal','new-password')}<button>Speichern</button></form>`,note)

const random=(n:number)=>hex(crypto.getRandomValues(new Uint8Array(n)))
async function stretch(password:string,salt:string){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password.normalize('NFC')),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:10000},key,256))
}
// Der Schlüssel im Cookie ist zufällig und hat nichts mit dem Passwort zu tun. Eine Minute lang gemerkt, damit nicht jedes Bild die Datenbank fragt.
const keys=new WeakMap<object,{key:string|undefined;free:boolean;until:number}>()
async function access(db:DB,now:number){
 const known=keys.get(db)
 if(known&&(known.key||known.free)&&known.until>now)return known
 // Steht „ohne-passwort“ in der Datenbank, ist das Spiel offen. Das Passwort bleibt gespeichert und gilt wieder, sobald der Eintrag weg ist.
 const next={key:await meta(db,'sitzung'),free:await meta(db,'ohne-passwort')==='ja',until:now+60000}
 keys.set(db,next);return next
}
const enter=(key:string,to:string,secure:boolean)=>new Response(null,{status:303,headers:{location:to,'set-cookie':cookie(key,secure)}})
const cookie=(key:string,secure:boolean)=>`zugang=${key}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${secure?'; Secure':''}`

export async function handle(r:Request,env:Env,now=Date.now()):Promise<Response>{
 const url=new URL(r.url),secure=url.protocol==='https:',{DB}=env
 await ready(env)
 if(url.pathname==='/einrichten'){
  const form=r.method==='POST'?await r.formData():undefined,code=String(form?form.get('code')??'':url.searchParams.get('code')??'')
  if(!code||code!==await meta(DB,'einrichten'))return page(403,'Walldorf Adventure','<p><a style="color:#ffd545" href="/">Zum Spiel</a></p>','Dieser Link gilt nicht mehr.')
  if(!form)return choose(code)
  const password=String(form.get('passwort')??'').trim()
  if(password.length<MIN)return choose(code,400,'Das Passwort braucht mindestens '+MIN+' Zeichen.')
  if(password!==String(form.get('nochmal')??'').trim())return choose(code,400,'Die beiden Passwörter sind verschieden.')
  // Ein neues Passwort meldet alle Geräte ab.
  const salt=random(16),key=random(32)
  await DB.batch([put(DB,'passwort',salt+':'+await stretch(password,salt)),put(DB,'sitzung',key),DB.prepare("DELETE FROM meta WHERE key IN('einrichten','versuche')")])
  keys.delete(DB);return enter(key,'/',secure)
 }
 const {key,free}=await access(DB,now)
 if(free)return url.pathname==='/zugang'?new Response(null,{status:303,headers:{location:'/'}}):serve(r,env,now)
 if(!key)return page(503,'Walldorf Adventure','','Das Spiel ist noch nicht eingerichtet.')
 if(url.pathname==='/zugang'&&r.method==='POST'){
  const form=await r.formData(),to=inside(String(form.get('danach')??'/')),[from,n]=(await meta(DB,'versuche')??'0:0').split(':').map(Number) as [number,number]
  const count=now-from<PAUSE?n:0
  if(count>=TRIES)return login(to,429,'Zu viele Versuche. Bitte in zehn Minuten noch einmal.')
  const [salt,want]=(await meta(DB,'passwort')??':').split(':') as [string,string]
  if(!want||await stretch(String(form.get('passwort')??'').trim(),salt)!==want){
   await put(DB,'versuche',(count?from:now)+':'+(count+1)).run();return login(to,403,'Das Passwort stimmt nicht.')
  }
  return enter(key,to,secure)
 }
 if(!(r.headers.get('cookie')??'').split(/;\s*/).includes('zugang='+key))
  return url.pathname.startsWith('/api/')?new Response('{"error":"zugang"}',{status:401,headers:{'content-type':'application/json'}}):login(inside(url.pathname+url.search))
 const response=await serve(r,env,now)
 // Wer regelmäßig spielt, muss das Passwort nie wieder eingeben.
 if(response.headers.get('content-type')?.includes('text/html'))response.headers.append('set-cookie',cookie(key,secure))
 return response
}
async function serve(r:Request,env:Env,now:number){
 if(new URL(r.url).pathname.startsWith('/api/'))return api(r,env,now)
 const asset=await env.ASSETS.fetch(r),response=new Response(asset.body,asset)
 response.headers.set('x-robots-tag','noindex')
 return response
}
