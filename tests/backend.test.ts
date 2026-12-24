import {beforeEach,expect,test} from 'vitest'
import {handle} from '../packages/backend/gate.ts'
import {PAUSE,TRIES} from '../packages/backend/html.ts'
import {IDLE,PIN_TRIES} from '../packages/backend/parents.ts'
import {put,ready,type Env} from '../packages/backend/db.ts'
import type {Reply} from '../packages/backend/api.ts'
import {database} from '../tools/server.mts'
// Erfundene Spieler und Wörter, Datenbank im Speicher
const HOME='https://test.example',NOW=Date.UTC(2026,5,10,12)
let env:Env,list:unknown[]|undefined
beforeEach(async()=>{
 list=[{en:'lamp',de:'Lampe',means:['Licht'],unit:'Unit 1'},{en:'bus stop',de:'Haltestelle',means:[],unit:'Unit 2'}]
 env={DB:database(),ASSETS:{fetch:async r=>new URL(r.url).pathname==='/schulwoerter.json'
  ?list?new Response(JSON.stringify(list),{headers:{'content-type':'application/json'}}):new Response('',{status:404})
  :new Response('Spiel',{headers:{'content-type':'text/html'}})}}
})
const get=(path:string,cookie='',now=NOW)=>handle(new Request(HOME+path,{headers:{cookie}}),env,now)
const post=(path:string,form:Record<string,string>,now=NOW)=>handle(new Request(HOME+path,{method:'POST',body:new URLSearchParams(form)}),env,now)
async function setup(passwort='test-geheim'){
 await ready(env);await put(env.DB,'einrichten','abc').run()
 const r=await post('/einrichten',{code:'abc',passwort,nochmal:passwort})
 expect(r.status).toBe(303);return r.headers.get('set-cookie')!.split(';')[0]!
}
async function family(){
 const cookie=await setup()
 for(const [i,n] of ['Test Eins','Test Zwei'].entries())await env.DB.prepare('INSERT INTO players(id,name) VALUES(?,?)').bind('p'+(i+1),n).run()
 const call=async(body:object,now=NOW)=>{
  const r=await handle(new Request(HOME+'/api/stand',{method:'POST',headers:{cookie},body:JSON.stringify({player:'p1',device:'a',since:0,answers:[],saves:[],known:{},...body})}),env,now)
  return {status:r.status,body:await r.json() as Reply}
 }
 return {cookie,call}
}
const said=(id:string,ok=true,at=NOW)=>({id,word:'lamp',kind:'practice',ok,chapter:'test-hof',at,day:'2026-06-10'})

test('vor dem Einrichten ist alles zu, der Einrichtungslink gilt genau einmal',async()=>{
 expect((await get('/')).status).toBe(503);expect((await get('/einrichten')).status).toBe(403);expect((await get('/einrichten?code=')).status).toBe(403)
 await put(env.DB,'einrichten','abc').run()
 expect((await get('/einrichten?code=falsch')).status).toBe(403);expect((await get('/einrichten?code=abc')).status).toBe(200)
 expect((await post('/einrichten',{code:'abc',passwort:'kurz',nochmal:'kurz'})).status).toBe(400)
 expect((await post('/einrichten',{code:'abc',passwort:'test-geheim',nochmal:'test-anders'})).status).toBe(400)
 const cookie=await setup();expect(await (await get('/',cookie)).text()).toBe('Spiel')
 expect((await get('/einrichten?code=abc')).status).toBe(403);expect((await post('/einrichten',{code:'abc',passwort:'boese1',nochmal:'boese1'})).status).toBe(403)
})
test('ohne Passwort kommt nur die Anmeldung, mit Passwort geht es zum gewünschten Kapitel',async()=>{
 await setup()
 const r=await get('/?kapitel=test-hof'),html=await r.text();expect(r.status).toBe(401)
 expect(html).toContain('value="/?kapitel=test-hof"');expect(html).not.toContain('Spiel<')
 const wrong=await post('/zugang',{passwort:'falsch',danach:'/editor'});expect(wrong.status).toBe(403)
 expect(wrong.headers.get('set-cookie')).toBeNull();expect(await wrong.text()).toContain('value="/editor"')
 const ok=await post('/zugang',{passwort:' test-geheim ',danach:'/?kapitel=test-hof'})
 expect(ok.status).toBe(303);expect(ok.headers.get('location')).toBe('/?kapitel=test-hof')
 const cookie=ok.headers.get('set-cookie')!;expect(cookie).toMatch(/HttpOnly.*SameSite=Lax.*Secure/);expect(cookie).not.toContain('test-geheim')
 const game=await get('/',cookie.split(';')[0]!);expect(await game.text()).toBe('Spiel');expect(game.headers.get('x-robots-tag')).toBe('noindex')
 for(const path of ['/schulwoerter.json','/kapitel.json','/schulwoerter%2Ejson'])expect((await get(path,cookie.split(';')[0]!)).status,path).toBe(404)
 for(const path of ['/api/spieler','/api/stand','/schulwoerter.json'])expect((await get(path)).status,path).toBe(401)
})
test('fremde Ziele und Schadcode werden nie übernommen',async()=>{
 const cookie=await setup()
 for(const bad of ['https://boese.example/','//boese.example/x','/\\boese.example','javascript:alert(1)','/zugang','/einrichten','/.//boese.example'])
  expect((await post('/zugang',{passwort:'test-geheim',danach:bad})).headers.get('location'),bad).toMatch(/^\/(?![/\\])(?!zugang|einrichten)/)
 expect(await (await get('/?a="><script>')).text()).not.toContain('"><script>')
 expect(cookie).toMatch(/^zugang=[0-9a-f]{64}$/)
})
test('Raten wird gebremst, angemeldete Geräte spielen weiter, ein neues Passwort meldet alle ab',async()=>{
 const cookie=await setup()
 for(let i=0;i<TRIES;i++)expect((await post('/zugang',{passwort:'x'+i})).status).toBe(403)
 expect((await post('/zugang',{passwort:'test-geheim'})).status).toBe(429);expect((await get('/',cookie)).status).toBe(200)
 expect((await post('/zugang',{passwort:'test-geheim'},NOW+PAUSE)).status).toBe(303)
 const fresh=await setup('test-neu-1');expect((await get('/',cookie)).status).toBe(401);expect((await get('/',fresh)).status).toBe(200)
})
test('das Passwort lässt sich abschalten und gilt danach unverändert wieder',async()=>{
 const cookie=await setup(),MINUTE=60001
 await put(env.DB,'ohne-passwort','ja').run()
 const open=await get('/','',NOW+MINUTE);expect(await open.text()).toBe('Spiel');expect(open.headers.get('x-robots-tag')).toBe('noindex');expect(open.headers.get('set-cookie')).toBeNull()
 expect((await get('/api/spieler','',NOW+MINUTE)).status).toBe(200);expect((await post('/zugang',{passwort:'x'},NOW+MINUTE)).headers.get('location')).toBe('/')
 await env.DB.prepare("DELETE FROM meta WHERE key='ohne-passwort'").run()
 expect((await get('/','',NOW+3*MINUTE)).status).toBe(401);expect((await get('/api/spieler','',NOW+3*MINUTE)).status).toBe(401)
 expect((await get('/',cookie,NOW+3*MINUTE)).status).toBe(200);expect((await post('/zugang',{passwort:'test-geheim'},NOW+3*MINUTE)).status).toBe(303)
})
test('Antworten zählen je Spieler und nur einmal, auch nach einem Netzfehler',async()=>{
 const {call,cookie}=await family()
 expect(await (await get('/api/spieler',cookie)).json()).toEqual({players:[{id:'p1',name:'Test Eins'},{id:'p2',name:'Test Zwei'}]})
 const one=await call({answers:[said('1'),said('2',false,NOW+9e9)]});expect(one.body.answers).toBeUndefined();expect(one.body.since).toBe(2)
 // Die Bestätigung ging verloren, das Gerät schickt noch einmal.
 expect((await call({answers:[said('1'),said('2')]})).body).toMatchObject({since:2})
 // Ein zweites Gerät bekommt alles, das erste erfährt danach nur, wenn etwas dazukam.
 const two=await call({device:'b',answers:[said('3')]});expect(two.body.answers!.map(a=>a.id)).toEqual(['1','2','3'])
 expect(two.body.answers![1]).toEqual({...said('2',false),at:NOW}) // Uhr aus der Zukunft
 expect((await call({since:2})).body.answers).toHaveLength(3);expect((await call({since:two.body.since})).body.answers).toBeUndefined()
 expect((await call({player:'p2'})).body).toMatchObject({since:0,saves:[]})
})
test('ein Spielstand überschreibt nie einen neueren von einem anderen Gerät',async()=>{
 const {call}=await family(),push=(device:string,base:number,data:string,known={})=>call({device,known,saves:[{chapter:'test-hof',base,data}]})
 expect((await push('a',0,'A1')).body).toMatchObject({taken:{'test-hof':1},saves:[]})
 // Dasselbe Gerät darf nach verlorener Bestätigung weitermachen.
 expect((await push('a',0,'A2')).body.taken).toEqual({'test-hof':2})
 const clash=await push('b',1,'B1',{'test-hof':1});expect(clash.body).toMatchObject({taken:{},saves:[{chapter:'test-hof',version:2,data:'A2'}]})
 expect((await push('b',2,'B1')).body.taken).toEqual({'test-hof':3})
 expect((await call({known:{'test-hof':2}})).body.saves).toEqual([{chapter:'test-hof',version:3,data:'B1'}]);expect((await call({known:{'test-hof':3}})).body.saves).toEqual([])
})
test('Unit und Schulwörter gelten auf jedem Gerät, neue Wörter kommen mit dem nächsten Bau',async()=>{
 const {call}=await family()
 expect((await call({unit:'Unit 2'})).body.unit).toBe('Unit 2');expect((await call({device:'b'})).body.unit).toBe('Unit 2');expect((await call({unit:null})).body.unit).toBeNull()
 const {words}=(await call({})).body;expect(words!.list).toEqual(list);expect((await call({words:words!.mark})).body.words).toBeUndefined()
 // Der nächste Bau bringt eine geänderte Liste. Ein Wort aus anderer Quelle bleibt.
 await env.DB.prepare("INSERT INTO words VALUES('kite','Drachen','[]','Unit 3','foto',900,NULL)").run()
 list=[{en:'lamp',de:'Leuchte',means:[],unit:'Unit 1'},{en:'kite',de:'Milan',means:[]}];env={...env,DB:{...env.DB}};await ready(env)
 const cookie=(await post('/zugang',{passwort:'test-geheim'})).headers.get('set-cookie')!.split(';')[0]!
 const r=await handle(new Request(HOME+'/api/stand',{method:'POST',headers:{cookie},body:JSON.stringify({player:'p1',device:'a',since:0,answers:[],saves:[],known:{},words:words!.mark})}),env,NOW)
 expect(((await r.json()) as Reply).words!.list.map(w=>[w.en,w.de])).toEqual([['lamp','Leuchte'],['kite','Drachen']])
})
test('kaputte oder fremde Eingaben ändern nichts',async()=>{
 const {call,cookie}=await family()
 for(const bad of [{player:'unbekannt'},{answers:[{...said('1'),ok:'ja'}]},{answers:[{...said('1'),extra:1}]},{saves:[{chapter:'../x',base:0,data:''}]},{saves:[{chapter:'test-hof',base:-1,data:''}]},{since:'1'},{unit:5}])
  expect((await call(bad)).status).toBeGreaterThanOrEqual(400)
 expect((await handle(new Request(HOME+'/api/stand',{method:'POST',headers:{cookie},body:'{'}),env,NOW)).status).toBe(400)
 // Zeichen, die in SQL etwas bedeuten, bleiben einfacher Text.
 expect((await call({player:"p1' OR '1'='1"})).status).toBe(404)
 await call({answers:[{...said("1');DROP TABLE answers;--"),word:"'"}]});expect((await call({device:'b'})).body.answers![0]!.word).toBe("'")
 expect((await get('/api/anderes',cookie)).status).toBe(404)
})

// Elternbereich
const PIN='481502'
async function adult(){
 const all=await family(),jar=new Map([['zugang',all.cookie.split('=')[1]!]])
 const send=async(form?:Record<string,string>,query='',now=NOW)=>{
  const r=await handle(new Request(HOME+'/eltern'+query,{headers:{cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},...(form?{method:'POST',body:new URLSearchParams(form)}:{})}),env,now)
  for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0]!.split('=') as [string,string];if(v)jar.set(k,v);else jar.delete(k)}
  return {status:r.status,to:r.headers.get('location'),text:await r.text(),cookies:r.headers.getSetCookie()}
 }
 return {...all,jar,send}
}
test('die PIN legt nur fest, wer das Passwort des Spiels kennt',async()=>{
 const {send,jar}=await adult()
 expect((await send()).text).toContain('Leg eine PIN')
 const pin=(passwort:string,pin:string,nochmal=pin)=>send({tun:'pin-neu',passwort,pin,nochmal})
 expect((await pin('falsch',PIN)).status).toBe(403)
 for(const bad of ['1234','abcdef','111111','123456'])expect((await pin('test-geheim',bad)).status,bad).toBe(400)
 expect((await pin('test-geheim',PIN,'481503')).status).toBe(400);expect((await send({tun:'neu',name:'X'})).text).toContain('Leg eine PIN')
 const ok=await pin('test-geheim',PIN);expect(ok.to).toBe('/eltern?ok=pin');expect(ok.cookies[0]).toMatch(/^eltern=.*Path=\/eltern; Max-Age=900; HttpOnly; SameSite=Strict; Secure$/)
 expect((await send()).text).toContain('Test Eins')
 // Ein zweites Mal lässt sie sich so nicht setzen, auch nicht mit dem Passwort.
 jar.delete('eltern');expect((await pin('test-geheim','777123')).status).toBe(401);expect((await send({tun:'pin',pin:'777123'})).status).toBe(403)
})
test('ohne gültige PIN sieht und ändert niemand etwas, Raten wird gebremst, nach einer Pause ist zu',async()=>{
 const {send,jar}=await adult();await send({tun:'pin-neu',passwort:'test-geheim',pin:PIN,nochmal:PIN});const good=jar.get('eltern')!
 for(const bad of [undefined,'x',good.slice(0,-1)+(good.endsWith('0')?'1':'0'),(NOW+IDLE*9)+good.slice(good.indexOf('.')),(NOW+1)+good.slice(good.indexOf('.'))]){
  if(bad)jar.set('eltern',bad);else jar.delete('eltern')
  for(const form of <(Record<string,string>|undefined)[]>[undefined,{tun:'aus',sicher:'ja'},{tun:'weg',kind:'p1',sicher:'ja'},{tun:'passwort',passwort:'boese-1',nochmal:'boese-1'}]){const r=await send(form);expect(r.status).toBe(401);expect(r.text).not.toContain('Test Eins')}
 }
 expect((await env.DB.prepare('SELECT COUNT(*) c FROM players').first())!.c).toBe(2)
 jar.set('eltern',good);expect((await send(undefined,'',NOW+IDLE-1)).status).toBe(200) // jede Eingabe verlängert
 expect((await send(undefined,'',NOW+2*IDLE-2)).status).toBe(200);expect((await send(undefined,'',NOW+3*IDLE)).status).toBe(401)
 for(let i=0;i<PIN_TRIES;i++)expect((await send({tun:'pin',pin:'00000'+i})).status).toBe(403)
 expect((await send({tun:'pin',pin:PIN})).status).toBe(429);expect((await send({tun:'pin',pin:PIN},'',NOW+PAUSE)).status).toBe(303)
 const out=await send({tun:'raus'},'',NOW+PAUSE);expect(out.to).toBe('/');expect((await send()).status).toBe(401)
})
test('die Übersicht zeigt je Kind, was sitzt und was noch mal dran ist',async()=>{
 const {send,call}=await adult();await send({tun:'pin-neu',passwort:'test-geheim',pin:PIN,nochmal:PIN})
 await call({unit:'Unit 2',answers:[{...said('1',false),word:'bus stop'},{...said('2'),kind:'word'},said('3')],saves:[{chapter:'test-hof',base:0,data:JSON.stringify({state:JSON.stringify({finished:true})})}]})
 const all=(await send()).text;expect(all).toContain('Test Eins</b> · 40 XP');expect(all).toContain('Zuletzt geübt heute: 3 Antworten, 2 richtig');expect(all).toContain('1 Wort richtig, 1 noch falsch');expect(all).toContain('Noch keine Wörter geübt')
 const one=(await send(undefined,'?kind=p1')).text
 for(const t of ['heute: 3 Antworten, 2 richtig','bus stop</b> · Haltestelle','1-mal falsch, 0-mal richtig','Gewählt: Unit 2','Unit 1: 1 von 1 richtig','Unit 2: 0 von 1 richtig','test-hof: geschafft'])expect(one).toContain(t)
 expect((await send(undefined,'?kind=unbekannt')).text).toContain('Test Zwei')
})
test('Namen anlegen, ändern und entfernen, Schadcode bleibt Text',async()=>{
 const {send,call,cookie}=await adult();await send({tun:'pin-neu',passwort:'test-geheim',pin:PIN,nochmal:PIN})
 for(const name of ['','x'.repeat(21),'test eins'])expect((await send({tun:'neu',name})).status).toBe(400)
 expect((await send({tun:'neu',name:'<b>"Drei'})).to).toBe('/eltern?ok=neu');expect((await send()).text).toContain('&#60;b&#62;&#34;Drei');expect((await send()).text).not.toContain('<b>"Drei')
 expect((await send({tun:'name',kind:'p1',name:'Test Neu'})).status).toBe(303);expect((await call({})).body.name).toBe('Test Neu')
 await call({answers:[said('1')]})
 // Löschen erst nach der zweiten Bestätigung
 expect((await send({tun:'weg',kind:'p1'})).text).toContain('Ja, entfernen');expect((await call({})).status).toBe(200)
 await send({tun:'weg',kind:'p1',sicher:'ja'});expect((await call({})).status).toBe(404);expect((await env.DB.prepare('SELECT COUNT(*) c FROM answers').first())!.c).toBe(0)
 expect(((await (await get('/api/spieler',cookie)).json()) as {players:unknown[]}).players).toHaveLength(2)
})
test('Zurücksetzen gilt auf jedem Gerät, Reste von vorher kommen nicht zurück',async()=>{
 const {send,call}=await adult();await send({tun:'pin-neu',passwort:'test-geheim',pin:PIN,nochmal:PIN})
 const first=(await call({answers:[said('1')],saves:[{chapter:'test-hof',base:0,data:'A1'}]})).body;expect(first).toMatchObject({game:0,learn:0})
 expect((await send({tun:'spiel',kind:'p1'})).text).toContain('Wörter und XP bleiben');await send({tun:'spiel',kind:'p1',sicher:'ja'})
 const old=await call({game:0,learn:0,since:1,known:{'test-hof':1},answers:[said('2')],saves:[{chapter:'test-hof',base:1,data:'A2'}]})
 expect(old.body).toMatchObject({game:1,learn:0,taken:{},saves:[]});expect(old.body.answers).toBeUndefined()
 await send({tun:'lernen',kind:'p1',sicher:'ja'})
 const late=await call({game:1,learn:0,since:2,answers:[said('3')],saves:[{chapter:'test-hof',base:0,data:'A3'}]})
 expect(late.body).toMatchObject({learn:1,answers:[],taken:{'test-hof':1}});expect((await call({device:'neu'})).body.saves).toHaveLength(1)
 expect((await call({player:'p2'})).body).toMatchObject({game:0,learn:0})
})
test('Eltern schalten den Passwortschutz aus und wieder ein und ändern Passwort und PIN',async()=>{
 const {send,jar}=await adult();await send({tun:'pin-neu',passwort:'test-geheim',pin:PIN,nochmal:PIN})
 expect((await send({tun:'aus'})).text).toContain('jeder mit dem Link');expect((await get('/')).status).toBe(401)
 await send({tun:'aus',sicher:'ja'});expect((await get('/')).status).toBe(200);expect((await send()).text).toContain('Passwortschutz: aus')
 jar.delete('zugang');await send({tun:'an'});expect(jar.has('zugang')).toBe(true);expect((await get('/')).status).toBe(401);expect((await send()).text).toContain('Passwortschutz: an')
 const before=jar.get('zugang')!;await send({tun:'passwort',passwort:'test-neu-2',nochmal:'test-neu-2'})
 expect((await get('/','zugang='+before)).status).toBe(401);expect((await get('/','zugang='+jar.get('zugang'))).status).toBe(200);expect((await post('/zugang',{passwort:'test-neu-2'})).status).toBe(303)
 const session=jar.get('eltern')!;await send({tun:'pin-aendern',pin:'902817',nochmal:'902817'});expect((await send()).status).toBe(200)
 jar.set('eltern',session);expect((await send()).status).toBe(401);expect((await send({tun:'pin',pin:'902817'})).status).toBe(303)
})
