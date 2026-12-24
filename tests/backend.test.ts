import {beforeEach,expect,test} from 'vitest'
import {handle,PAUSE,TRIES} from '../packages/backend/gate.ts'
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
