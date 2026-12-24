import {hex,meta,put,type DB} from './db.ts'
// Seiten, die der Server selbst schreibt: Anmeldung und Elternbereich. Ohne Skripte, nur Formulare.
export const safe=(s:string)=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const css=`body{font:18px/1.4 system-ui;background:#020c16;color:#fff4d8;max-width:340px;margin:14vh auto;padding:0 20px}body.breit{max-width:560px;margin:20px auto 60px}
h1{color:#ffd545;line-height:1.15}h2{color:#ffd545;font-size:20px;margin:28px 0 6px}a{color:#ffd545}label{display:block;margin-top:14px}
input,button,.knopf{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin-top:8px;border-radius:10px;border:1px solid #8799ac}button{background:#e59818;color:#07121b;font-weight:600;margin-top:18px;cursor:pointer}
button.ruhig,.knopf{background:#0b2034;color:#fff4d8;font-weight:400;display:block;text-align:center;text-decoration:none}button.rot{background:#8f2a24;color:#fff}
[role=alert]{border-left:4px solid #ffd545;padding-left:12px}
.karte{display:block;background:#0b2034;border:1px solid #38526c;border-radius:12px;padding:12px 14px;margin-top:12px;color:inherit;text-decoration:none}.karte b{font-size:20px;color:#ffd545}
small{color:#b9c6d3;display:block}ul{list-style:none;padding:0;margin:0}li{padding:7px 0;border-bottom:1px solid #1c3247;overflow-wrap:anywhere}li b{font-weight:600}
progress{width:100%;height:10px;accent-color:#e59818}details{margin-top:12px}summary{cursor:pointer;padding:8px 0;color:#ffd545}form{margin:0}`
export const page=(status:number,title:string,body:string,note='',wide=false)=>new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Walldorf Adventure</title>
<style>${css}</style><body${wide?' class="breit"':''}><h1>${title}</h1>${note?`<p role="alert">${note}</p>`:''}${body}</body></html>`,{status,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex','referrer-policy':'no-referrer',
 'content-security-policy':"default-src 'none';style-src 'unsafe-inline';form-action 'self';base-uri 'none';frame-ancestors 'none'"}})
export const secret=(name:string,label:string,kind:string,more='')=>`<label>${label}<input type="password" name="${name}" autocomplete="${kind}" autocapitalize="none" maxlength="100" required ${more}></label>`

export const random=(n:number)=>hex(crypto.getRandomValues(new Uint8Array(n)))
async function stretch(text:string,salt:string){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(text.normalize('NFC')),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:10000},key,256))
}
// Passwort und PIN stehen nur als gesalzener Prüfwert in der Datenbank.
export async function lock(db:DB,name:string,text:string){const salt=random(16);return put(db,name,salt+':'+await stretch(text,salt))}
export const PAUSE=600000,MIN=6,TRIES=20
export const flaw=(password:string,again:string)=>password.length<MIN?'Das Passwort braucht mindestens '+MIN+' Zeichen.':password!==again?'Die beiden Passwörter sind verschieden.':''
// Nach zu vielen falschen Versuchen ist die Eingabe zehn Minuten gesperrt. Wer schon angemeldet ist, merkt davon nichts.
export async function guess(db:DB,name:string,text:string,tries:number,now:number):Promise<'richtig'|'falsch'|'gesperrt'>{
 const count=name+'-versuche',[from,n]=(await meta(db,count)??'0:0').split(':').map(Number) as [number,number],used=now-from<PAUSE?n:0
 if(used>=tries)return 'gesperrt'
 const [salt,want]=(await meta(db,name)??':').split(':') as [string,string]
 if(want&&await stretch(text,salt)===want){if(used)await db.prepare('DELETE FROM meta WHERE key=?').bind(count).run();return 'richtig'}
 await put(db,count,(used?from:now)+':'+(used+1)).run();return 'falsch'
}
