import {readFileSync,statSync} from 'node:fs'
import {expect,test} from 'vitest'
import {applies,assemble} from '../../../../packages/schema/v2.ts'
import {resolveCommand,save,start,visibleTargets,type Command,type State} from '../../../../packages/adventure-core/index.ts'
import {explore,solve} from '../../../../packages/adventure-core/solver.ts'
import {open as load,storeKey} from '../../../../packages/web-client/store.ts'
const base='content/chapters/zap-koffer/',read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const loaded=assemble(read(base+'chapter_logic.json'),read(base+'scene_geometry.json'),
 ['alex','carlos'].map(n=>read('content/characters/'+n+'/character.json')),p=>p.startsWith('assets/privat/')||statSync(base+p).size>0,()=>true),c=loaded.chapter
const talk:Command={verb:'reden',target:'alex'},paper:Command={verb:'nehmen',target:'zettel'},
 bag:Command={verb:'nehmen',target:'koffer'},match:Command={verb:'benutzen',target:'zettel',with:'koffer'},
 give:Command={verb:'benutzen',target:'zettel',with:'alex'}
const go=(s:State,cmd:Command)=>resolveCommand(s,c,cmd)
const said=(s:State,cmd:Command)=>{const r=go(s,cmd);return r.ok?r.events.flatMap(e=>e.type==='say'?[e.dialogue]:[]):r.reason}
const after=(...list:Command[])=>list.reduce((s,cmd)=>go(s,cmd).state,start(c))
const open=(s:State)=>visibleTargets(s,c).some(t=>t.id==='zum-auto')

test('Kapitel ist lösbar, kein erreichbarer Stand ist eine Sackgasse',()=>
 expect(solve(c)).toMatchObject({complete:true,deadEnds:0}))
test('Reden wirkt in allen fünf Lagen passend',()=>{
 expect(said(after(),talk)).toEqual(['frage'])
 expect(said(after(paper,match),talk)).toEqual(['weiter'])
 expect(said(after(talk,bag),talk)).toEqual(['wem'])
 const ready=after(talk,paper,bag,match)
 expect(said(ready,talk)).toEqual(['ende']);expect(open(go(ready,talk).state)).toBe(true)
 expect(said(go(ready,talk).state,talk)).toEqual(['losgehen'])
})
test('frühere Sackgasse: erst vergleichen, dann reden',()=>
 expect(open(after(paper,match,talk,bag,talk))).toBe(true))
test('Vergleichen klappt mit Koffer im Raum und im Inventar, in beiden Richtungen',()=>{
 const other:Command={verb:'benutzen',target:'koffer',with:'zettel'}
 for(const s of [after(paper),after(talk,paper,bag)])for(const cmd of [match,other])expect(said(s,cmd)).toEqual(['paar'])
})
test('Zettel oder Koffer zeigen wirkt wie Reden, vorher behält Carlos beides',()=>{
 const show:Command={verb:'benutzen',target:'koffer',with:'alex'}
 for(const it of [give,show])expect(open(after(talk,paper,bag,match,it))).toBe(true)
 expect(said(after(talk,paper),give)).toEqual(['zettel-zeigen']);expect(after(talk,paper,give).locations.zettel).toBe('inventory')
 expect(said(after(paper,match),give)).toEqual(['weiter']);expect(said(after(talk,bag),show)).toEqual(['wem'])
 expect(open(after(paper,match,give,bag,show))).toBe(true)
})
test('jede Reihenfolge der vier Schritte führt zum Parkplatz',()=>{
 const orders=(list:Command[]):Command[][]=>list.length<2?[list]:list.flatMap((x,i)=>orders(list.filter((_,j)=>j!==i)).map(o=>[x,...o]))
 for(const order of orders([talk,paper,bag,match])){
  // Zu frühe Schritte werden abgelehnt. Danach holt ein Kind das Fehlende einfach nach.
  const s=after(...order,...order,...order,talk)
  expect(open(s),order.map(o=>'verb' in o?o.verb+' '+o.target:'').join(', ')).toBe(true)
 }
})
const use=(target:string,other?:string):Command=>({verb:'benutzen',target,...(other?{with:other}:{})})
const atCar=()=>after(talk,paper,bag,match,talk,{verb:'gehen',target:'zum-auto'},{verb:'nehmen',target:'adapter'},use('adapter','saeule'),{verb:'öffnen',target:'heck'})
const onwards=(s:State,...list:Command[])=>list.reduce((s,cmd)=>go(s,cmd).state,s)
test('am Auto: Koffer einladen, Anhänger lesen, mit Mama reden',()=>{
 const s=atCar()
 expect(said(s,use('tasche'))).toContain('Erst lade ich den Koffer ein')
 // Auf die Tasche getippt gilt genauso, sie steht direkt daneben.
 for(const place of ['heck','tasche'])expect(said(s,use('koffer',place))).toEqual(['verstaut'])
 const read=onwards(s,use('koffer','heck'),use('tasche'))
 expect(read.finished).toBe(false);expect(visibleTargets(read,c).map(t=>t.id)).toContain('mama-am-auto')
 // Mama steht jetzt am Auto, also nicht mehr in der Kantine.
 expect(visibleTargets(read,c).some(t=>t.id==='zurueck')).toBe(false)
 expect(go(read,{verb:'reden',target:'mama-am-auto'}).state.finished).toBe(true)
})
test('nach dem Lesen des Anhängers stimmt jede weitere Antwort',()=>{
 const read=onwards(atCar(),use('koffer','heck'),use('tasche'))
 expect(said(read,use('tasche'))).toEqual(['durchsucht'])
 expect(said(after(talk,paper,match),match)).toEqual(['paar-klar'])
})
test('Mama schickt niemanden mehr zum Einladen, wenn der Koffer schon im Auto ist',()=>{
 const back:Command={verb:'gehen',target:'zurueck'}
 expect(said(onwards(atCar(),back),talk)).toEqual(['losgehen'])
 expect(said(onwards(atCar(),use('koffer','heck'),back),talk)).toEqual(['schon-drin'])
})
test('eine Klappe mit eingeladenem Koffer bleibt offen',()=>
 expect(onwards(atCar(),use('koffer','heck'),{verb:'schließen',target:'heck'}).flags).toContain('offen'))
test('jeder Spielstand der vorigen Fassung geht richtig weiter',()=>{
 const olds=read(base+'tests/staende-3.json') as Pick<State,'room'|'flags'|'locations'>[]
 const steps=(s:Parameters<typeof applies>[1])=>loaded.logic.progress.steps.filter(w=>applies(w,s,loaded.logic)).length
 const known=new Set(explore(c).states.map(s=>JSON.stringify([s.room,[...s.flags].sort(),Object.entries(s.locations).sort()])))
 expect(olds.length).toBeGreaterThan(20)
 for(const old of olds){
  const done=old.flags.includes('gefunden'),where=JSON.stringify(old)
  const raw=JSON.stringify({version:1,chapter:c.id,revision:3,turn:9,point:'weg',dialogue:null,finished:done,...old})
  const {state,fresh,safe}=load(k=>k===storeKey(c.id)?raw:null,loaded)
  expect({fresh,safe,room:state.room,finished:state.finished},where).toEqual({fresh:false,safe:true,room:old.room,finished:done})
  if(done)expect(steps(state),where).toBe(loaded.logic.progress.total)
  else{
   expect(steps(state),where).toBeGreaterThanOrEqual(steps(old))
   // Nur Lagen, die auch beim Spielen der neuen Fassung vorkommen. Damit ist jede lösbar.
   expect(known.has(JSON.stringify([state.room,[...state.flags].sort(),Object.entries(state.locations).sort()])),where).toBe(true)
  }
  expect(load(()=>save(state),loaded).state).toEqual(state)
 }
})
test('Koffer vor dem ersten Gespräch bleibt stehen',()=>expect(said(after(),bag)).toContain('erst Mama'))
