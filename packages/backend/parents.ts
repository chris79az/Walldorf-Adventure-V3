import {empty,replay,standing,units,type Entry,type Word} from '../vocab-core/index.ts'
import {hex,meta,put,type DB,type Env} from './db.ts'
import {flaw,guess,lock,page,random,safe,secret,TRIES} from './html.ts'

// Elternbereich hinter einer eigenen PIN: sehen, was geübt wurde, Namen verwalten, zurücksetzen, Passwortschutz schalten.
// Die PIN legt fest, wer das Passwort des Spiels kennt. Nach 15 Minuten ohne Eingabe ist wieder zu.
export const IDLE=900000,PIN_TRIES=5
const MOST=12,ZONE='Europe/Berlin'
type Gate={open():Promise<boolean>;protect(on:boolean):Promise<string>;password(text:string):Promise<string>}
type Child={id:string;name:string;unit:string|null}
type Chapter={id:string;title:string;words:{en:string;de:string}[]}

const PIN=/^\d{6}$/,pinField=(name:string,label:string,kind='new-password')=>secret(name,label,kind,'inputmode="numeric" pattern="[0-9]{6}" title="Sechs Ziffern"')
const form=(what:string,body:string,child='')=>`<form method="post" action="/eltern"><input type="hidden" name="tun" value="${what}">${child?`<input type="hidden" name="kind" value="${safe(child)}">`:''}${body}</form>`
const button=(text:string,look='')=>`<button${look?` class="${look}"`:''}>${text}</button>`
const notes:Record<string,string>={pin:'Die neue PIN gilt.',an:'Der Passwortschutz ist an.',aus:'Der Passwortschutz ist aus.',passwort:'Das neue Passwort gilt. Alle anderen Geräte müssen es neu eingeben.',name:'Der Name ist geändert.',
 neu:'Der Name ist angelegt.',spiel:'Das Abenteuer beginnt von vorn. Wörter und XP sind geblieben.',lernen:'Wörter und XP stehen wieder bei null.',weg:'Der Spieler ist entfernt.'}

async function sign(secretText:string,until:string){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secretText),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(until)))
}
export async function parents(r:Request,env:Env,now:number,gate:Gate):Promise<Response>{
 const {DB}=env,url=new URL(r.url),secure=url.protocol==='https:'?'; Secure':''
 const session=async(until=String(now+IDLE))=>`eltern=${until}.${await sign(await meta(DB,'eltern')??'',until)}; Path=/eltern; Max-Age=${IDLE/1000}; HttpOnly; SameSite=Strict${secure}`
 const go=async(note='',child='',...cookies:string[])=>{
  const q=new URLSearchParams({...(child?{kind:child}:{}),...(note?{ok:note}:{})}),h=new Headers({location:'/eltern'+(q.size?'?'+q:'')})
  for(const c of [await session(),...cookies])if(c)h.append('set-cookie',c)
  return new Response(null,{status:303,headers:h})
 }
 const data=r.method==='POST'?await r.formData():undefined,read=(name:string)=>String(data?.get(name)??'').trim(),what=read('tun')
 const back='<p><a href="/">Zum Spiel</a></p>'

 if(!await meta(DB,'pin')){
  const ask=(status=200,note='')=>page(status,'Für Eltern',`<p>Leg eine PIN mit sechs Ziffern fest. Nur wer sie kennt, kommt in den Elternbereich.</p>${form('pin-neu',secret('passwort','Passwort des Spiels','current-password')+pinField('pin','Neue PIN')+pinField('nochmal','PIN noch einmal')+button('Speichern'))}${back}`,note)
  if(!await meta(DB,'passwort'))return page(503,'Für Eltern',back,'Das Spiel hat noch kein Passwort. Ohne das lässt sich keine PIN festlegen.')
  if(what!=='pin-neu')return ask()
  const wrong=pinFlaw(read('pin'),read('nochmal'));if(wrong)return ask(400,wrong)
  const result=await guess(DB,'passwort',read('passwort'),TRIES,now)
  if(result!=='richtig')return ask(result==='falsch'?403:429,result==='falsch'?'Das Passwort des Spiels stimmt nicht.':'Zu viele Versuche. Bitte in zehn Minuten noch einmal.')
  await setPin(DB,read('pin'));return go('pin')
 }
 const [,until,mark]=/(?:^|;\s*)eltern=(\d+)\.([0-9a-f]+)/.exec(r.headers.get('cookie')??'')??[]
 if(!until||Number(until)<=now||Number(until)>now+IDLE||mark!==await sign(await meta(DB,'eltern')??'',until)){
  const ask=(status=401,note='')=>page(status,'Für Eltern',form('pin',pinField('pin','PIN','current-password')+button('Öffnen'))+back,note)
  if(what!=='pin')return ask()
  const result=await guess(DB,'pin',read('pin'),PIN_TRIES,now)
  return result==='richtig'?go():result==='falsch'?ask(403,'Die PIN stimmt nicht.'):ask(429,'Zu viele Versuche. Bitte in zehn Minuten noch einmal.')
 }
 const show=async(response:Response)=>{response.headers.append('set-cookie',await session());return response}
 const children=(await DB.prepare('SELECT id,name,unit FROM players ORDER BY created,rowid').all<Child>()).results
 const child=children.find(c=>c.id===(data?read('kind'):url.searchParams.get('kind')))

 if(!data){
  const note=notes[url.searchParams.get('ok')??'']??''
  return show(child?await report(env,child,now,note):await overview(env,children,now,await gate.open(),note))
 }
 // Was sich nicht rückgängig machen lässt, wird erst nach einer zweiten Bestätigung getan.
 const sure=(title:string,text:string,yes:string)=>read('sicher')==='ja'?undefined:show(page(200,title,`<p>${text}</p>${form(what,'<input type="hidden" name="sicher" value="ja">'+button(yes,'rot'),child?.id)}<a class="knopf" href="/eltern${child?'?kind='+encodeURIComponent(child.id):''}">Abbrechen</a>`))
 const no=(text:string)=>show(page(400,'Das ging nicht',`<a class="knopf" href="/eltern${child?'?kind='+encodeURIComponent(child.id):''}">Zurück</a>`,text))
 const nameFlaw=(name:string)=>!name||name.length>20?'Ein Name hat 1 bis 20 Zeichen.':children.some(c=>c!==child&&c.name.toLowerCase()===name.toLowerCase())?'Diesen Namen gibt es schon.':''
 switch(what){
  case 'raus':return new Response(null,{status:303,headers:{location:'/','set-cookie':`eltern=; Path=/eltern; Max-Age=0; HttpOnly; SameSite=Strict${secure}`}})
  case 'an':return await meta(DB,'passwort')?go('an','',await gate.protect(true)):no('Leg zuerst ein Passwort fest.')
  case 'aus':return await sure('Passwortschutz ausschalten?','Dann kann jeder mit dem Link spielen, alle Namen sehen und Spielstände verändern. Das Passwort bleibt gespeichert, du kannst den Schutz jederzeit wieder einschalten.','Ja, ausschalten')??(await gate.protect(false),go('aus'))
  case 'passwort':{const wrong=flaw(read('passwort'),read('nochmal'));return wrong?no(wrong):go('passwort','',await gate.password(read('passwort')))}
  case 'pin-aendern':{const wrong=pinFlaw(read('pin'),read('nochmal'));if(wrong)return no(wrong);await setPin(DB,read('pin'));return go('pin')}
  case 'neu':{
   const name=read('name'),wrong=children.length>=MOST?'Mehr als '+MOST+' Namen passen nicht.':nameFlaw(name);if(wrong)return no(wrong)
   await DB.prepare('INSERT INTO players(id,name,created) VALUES(?,?,?)').bind('spieler-'+random(6),name,now).run();return go('neu')
  }
 }
 if(!child)return go()
 const reset=(column:'game'|'learn')=>DB.prepare(`INSERT INTO resets(player,${column}) VALUES(?,1) ON CONFLICT(player) DO UPDATE SET ${column}=${column}+1`).bind(child.id)
 const name=safe(child.name)
 switch(what){
  case 'name':{const wrong=nameFlaw(read('name'));if(wrong)return no(wrong);await DB.prepare('UPDATE players SET name=? WHERE id=?').bind(read('name'),child.id).run();return go('name',child.id)}
  case 'spiel':return await sure('Abenteuer von vorn?',`Alle Kapitel von ${name} beginnen neu, auf jedem Gerät. Wörter und XP bleiben.`,'Ja, von vorn')
   ??(await DB.batch([DB.prepare('DELETE FROM saves WHERE player=?').bind(child.id),reset('game')]),go('spiel',child.id))
  case 'lernen':return await sure('Wörter und XP löschen?',`Alles, was ${name} gelernt hat, wird gelöscht. Das lässt sich nicht rückgängig machen. Das Abenteuer bleibt.`,'Ja, löschen')
   ??(await DB.batch([DB.prepare('DELETE FROM answers WHERE player=?').bind(child.id),reset('learn')]),go('lernen',child.id))
  case 'weg':return await sure(name+' entfernen?','Der Name, das Abenteuer und alles Gelernte werden gelöscht. Das lässt sich nicht rückgängig machen.','Ja, entfernen')
   ??(await DB.batch(['players WHERE id','saves WHERE player','answers WHERE player','resets WHERE player'].map(t=>DB.prepare(`DELETE FROM ${t}=?`).bind(child.id))),go('weg'))
 }
 return go('',child.id)
}
const pinFlaw=(pin:string,again:string)=>!PIN.test(pin)?'Die PIN hat genau sechs Ziffern.':/^(\d)\1+$|^123456$|^654321$/.test(pin)?'Diese PIN ist zu leicht zu erraten.':pin!==again?'Die beiden PINs sind verschieden.':''
// Eine neue PIN meldet alle anderen aus dem Elternbereich ab.
const setPin=async(db:DB,pin:string)=>{await db.batch([await lock(db,'pin',pin),put(db,'eltern',random(32)),db.prepare("DELETE FROM meta WHERE key='pin-versuche'")])}

const dayOf=(at:number)=>new Intl.DateTimeFormat('sv-SE',{timeZone:ZONE}).format(at)
const nice=(day:string,now:number)=>day===dayOf(now)?'heute':day===dayOf(now-864e5)?'gestern':new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',weekday:'short',day:'numeric',month:'numeric'}).format(new Date(day+'T12:00:00Z'))
const many=(n:number,one:string,more:string)=>n+' '+(n===1?one:more)
async function learned(db:DB,id:string){
 const entries=(await db.prepare('SELECT word,kind,ok,chapter,at,day FROM answers WHERE player=? ORDER BY at,n').bind(id).all()).results.map(a=>({...a,ok:!!a.ok})) as unknown as Entry[]
 return {entries,l:replay(empty(),entries)}
}
async function overview(env:Env,children:Child[],now:number,free:boolean,note:string){
 const cards=await Promise.all(children.map(async c=>{
  const {entries,l}=await learned(env.DB,c.id),last=entries.at(-1),today=entries.filter(e=>e.day===last?.day),words=Object.values(l.words)
  return `<a class="karte" href="/eltern?kind=${encodeURIComponent(c.id)}"><b>${safe(c.name)}</b> · ${l.xp} XP<small>${last?`Zuletzt geübt ${nice(last.day,now)}: ${many(today.length,'Antwort','Antworten')}, ${today.filter(e=>e.ok).length} richtig<br>${many(words.filter(w=>w.box>1).length,'Wort','Wörter')} richtig, ${words.filter(w=>w.box<2).length} noch falsch`:'Noch keine Wörter geübt'}</small></a>`
 }))
 return page(200,'Für Eltern',`${cards.join('')||'<p>Noch kein Name angelegt.</p>'}
<details><summary>Namen hinzufügen</summary>${form('neu','<label>Name<input name="name" maxlength="20" autocomplete="off" required></label>'+button('Hinzufügen'))}</details>
<h2>Passwortschutz: ${free?'aus':'an'}</h2><p>${free?'Jeder mit dem Link kann spielen, alle Namen sehen und Spielstände verändern.':'Neue Geräte brauchen das Passwort des Spiels.'}</p>
${free?form('an',button('Einschalten')):form('aus',button('Ausschalten','ruhig'))}
<details><summary>Passwort des Spiels ändern</summary>${form('passwort',secret('passwort','Neues Passwort','new-password')+secret('nochmal','Noch einmal','new-password')+button('Speichern'))}</details>
<details><summary>PIN ändern</summary>${form('pin-aendern',pinField('pin','Neue PIN')+pinField('nochmal','PIN noch einmal')+button('Speichern'))}</details>
${form('raus',button('Fertig, zum Spiel','ruhig'))}`,note,true)
}
async function report(env:Env,c:Child,now:number,note:string){
 const {DB,ASSETS}=env,{entries,l}=await learned(DB,c.id)
 const school=(await DB.prepare('SELECT en,de,unit FROM words WHERE removed IS NULL ORDER BY pos').all()).results.map(w=>({en:String(w.en),de:String(w.de),unit:w.unit?String(w.unit):undefined})) as Word[]
 // Titel und Wörter der Kapitel kommen vom Bauen mit. Ohne die Datei steht dort die Kennung.
 const file=await ASSETS.fetch(new Request('https://spiel/kapitel.json')),chapters=file.ok&&file.headers.get('content-type')?.includes('json')?await file.json() as Chapter[]:[]
 const names=new Map([...chapters.flatMap(k=>k.words),...school].map(w=>[w.en.toLowerCase(),w]))
 const recent=entries.filter(e=>e.at>now-7*864e5),days=[...new Set(recent.map(e=>e.day))].sort().reverse().map(d=>[d,recent.filter(e=>e.day===d)] as const)
 const line=([en,s]:[string,{ok:number;bad:number}])=>`<li><b lang="en">${safe(names.get(en)?.en??en)}</b>${names.has(en)?' · '+safe(names.get(en)!.de):''}<small>${s.bad}-mal falsch, ${s.ok}-mal richtig</small></li>`
 const weak=Object.entries(l.words).filter(([,s])=>s.box<2).sort((a,b)=>b[1].bad-a[1].bad||b[1].last-a[1].last)
 const due=Object.values(l.words).filter(s=>s.box>1&&s.due<=now).length
 const saves=(await DB.prepare('SELECT chapter,data,at FROM saves WHERE player=? ORDER BY at DESC').bind(c.id).all()).results
 const done=(data:string)=>{try{return !!(JSON.parse((JSON.parse(data) as {state:string}).state) as {finished?:boolean}).finished}catch{return false}}
 const time=(at:number)=>nice(dayOf(at),now)+' um '+new Intl.DateTimeFormat('de-DE',{timeZone:ZONE,hour:'2-digit',minute:'2-digit'}).format(at)
 return page(200,safe(c.name),`<p><a href="/eltern">Zurück zur Übersicht</a></p><p>${l.xp} XP · ${many(entries.length,'Antwort','Antworten')}, ${entries.filter(e=>e.ok).length} richtig</p>
<h2>Letzte 7 Tage</h2>${days.length?`<ul>${days.map(([d,list])=>`<li>${nice(d,now)}: ${many(list.length,'Antwort','Antworten')}, ${list.filter(e=>e.ok).length} richtig</li>`).join('')}</ul>`:'<p>Nichts geübt.</p>'}
<h2>Noch mal üben</h2>${weak.length?`<p>${many(weak.length,'Wort war','Wörter waren')} zuletzt falsch.</p><ul>${weak.slice(0,8).map(line).join('')}</ul>${weak.length>8?`<details><summary>${weak.length-8} weitere</summary><ul>${weak.slice(8).map(line).join('')}</ul></details>`:''}`:'<p>Kein Wort war zuletzt falsch.</p>'}${due?`<p>${many(due,'richtiges Wort ist','richtige Wörter sind')} wieder mit Wiederholen dran.</p>`:''}
<h2>Schulwörter</h2><p>Gewählt: ${safe(c.unit??'gemischt')}</p><ul>${units(school).map(u=>{const s=u.words.map(w=>standing(l,w)),good=s.filter(x=>x==='richtig'||x==='sicher').length;return `<li>${safe(u.name)}: ${good} von ${s.length} richtig<small>davon ${s.filter(x=>x==='sicher').length} sicher, ${s.filter(x=>x==='falsch').length} zuletzt falsch</small><progress value="${good}" max="${s.length}"></progress></li>`}).join('')}</ul><small>Sicher heißt: an mindestens zwei verschiedenen Tagen richtig.</small>
<h2>Abenteuer</h2>${saves.length?`<ul>${saves.map(s=>`<li>${safe(chapters.find(k=>k.id===s.chapter)?.title??String(s.chapter))}: ${done(String(s.data))?'geschafft':'angefangen'}<small>zuletzt ${time(Number(s.at))}</small></li>`).join('')}</ul>`:'<p>Noch nicht angefangen.</p>'}
<details><summary>Name ändern</summary>${form('name',`<label>Name<input name="name" maxlength="20" autocomplete="off" value="${safe(c.name)}" required></label>`+button('Speichern'),c.id)}</details>
<details><summary>Zurücksetzen oder entfernen</summary>${form('spiel',button('Abenteuer von vorn beginnen','ruhig'),c.id)}${form('lernen',button('Wörter und XP löschen','ruhig'),c.id)}${form('weg',button('Spieler entfernen','ruhig'),c.id)}</details>`,note,true)
}
