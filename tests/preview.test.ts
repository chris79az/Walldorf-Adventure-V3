import {expect,test} from 'vitest'
// @ts-expect-error reines JavaScript ohne Typen
import worker from '../tools/preview/worker.mjs'
const env={PASSWORT:'test-geheim',ASSETS:{fetch:async()=>new Response('Spiel')}}
const get=(path:string,cookie='')=>worker.fetch(new Request('https://test.example'+path,{headers:{cookie}}),env) as Promise<Response>
const enter=(passwort:string,ziel:string)=>worker.fetch(new Request('https://test.example/zugang',{method:'POST',body:new URLSearchParams({passwort,danach:ziel})}),env) as Promise<Response>

test('ohne Passwort kommt nur die Anmeldung, das Ziel bleibt erhalten',async()=>{
 const r=await get('/?kapitel=test-hof');expect(r.status).toBe(401)
 const html=await r.text();expect(html).toContain('value="/?kapitel=test-hof"');expect(html).not.toContain('Spiel<')
})
test('richtiges Passwort führt zum gewünschten Kapitel, danach ist das Spiel offen',async()=>{
 const r=await enter('test-geheim','/?kapitel=test-hof')
 expect(r.status).toBe(303);expect(r.headers.get('location')).toBe('/?kapitel=test-hof')
 expect(await (await get('/',r.headers.get('set-cookie')!.split(';')[0]!)).text()).toBe('Spiel')
})
test('falsches Passwort behält das Ziel und öffnet nichts',async()=>{
 const r=await enter('falsch','/editor');expect(r.status).toBe(403)
 expect(r.headers.get('set-cookie')).toBeNull();expect(await r.text()).toContain('value="/editor"')
})
test('fremde Ziele und Schadcode werden nie übernommen',async()=>{
 for(const bad of ['https://boese.example/','//boese.example/x','/\\boese.example','javascript:alert(1)','/zugang','/.//boese.example'])
  expect((await enter('test-geheim',bad)).headers.get('location'),bad).toMatch(/^\/(?![/\\])(?!zugang)/)
 expect(await (await get('/?a="><script>')).text()).not.toContain('"><script>')
})
test('offen geschaltet: Spiel ohne Passwort, weiterhin ohne Suchmaschinen',async()=>{
 const open=(offen:string,path='/')=>worker.fetch(new Request('https://test.example'+path),{...env,OFFEN:offen}) as Promise<Response>
 const r=await open('ja','/?kapitel=test-hof')
 expect(r.status).toBe(200);expect(await r.text()).toBe('Spiel');expect(r.headers.get('x-robots-tag')).toBe('noindex')
 expect((await open('ja','/zugang')).headers.get('location')).toBe('/')
 for(const wert of ['nein',''])expect((await open(wert)).status).toBe(401)
})
