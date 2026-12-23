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
const look=(target:string):Command=>({verb:'ansehen',target}),mama:Command={verb:'reden',target:'mama-am-auto'}
test('mit dem Zettel dabei zeigt schon das Ansehen des Koffers, dass beides zusammengehört',()=>{
 for(const s of [after(paper),after(talk,paper),after(talk,paper,bag)])expect(said(s,look('koffer'))).toEqual(['paar'])
 expect(open(after(talk,paper,bag,look('koffer'),talk))).toBe(true)
 expect(said(after(talk),look('koffer'))).toEqual(['nicht-mamas'])
 expect(said(after(talk,paper,match),match)).toEqual(['paar-klar'])
})
test('am Auto: einladen und Anhänger lesen gehen in jeder Reihenfolge, Mama kommt nach dem Einladen',()=>{
 for(const load of [use('heck'),use('koffer','heck')])for(const tag of [look('tasche'),use('tasche')]){
  const first=onwards(atCar(),load);expect(said(atCar(),load)).toEqual(['verstaut'])
  expect(visibleTargets(first,c).map(t=>t.id)).toContain('mama-am-auto')
  // Mama steht jetzt am Auto, also nicht mehr in der Kantine.
  expect(visibleTargets(first,c).some(t=>t.id==='zurueck')).toBe(false)
  expect(said(first,mama)).toEqual(['mama-fragt']);expect(go(first,mama).state.finished).toBe(false)
  for(const s of [onwards(first,tag),onwards(atCar(),tag,load)]){
   expect(said(s,tag)).toEqual(['durchsucht']);expect(go(s,mama).state.finished).toBe(true)
  }
 }
})
test('Koffer auf die blaue Tasche lädt nichts ein, sondern sagt, wo Platz ist',()=>{
 const r=go(atCar(),use('koffer','tasche'))
 expect(said(atCar(),use('koffer','tasche'))).toEqual(['neben-die-tasche']);expect(r.state.locations).toEqual(atCar().locations);expect(r.state.flags).toEqual(atCar().flags)
})
test('die Klappe geht nie zu, solange der Koffer eingeladen werden soll oder drin ist',()=>{
 expect(onwards(atCar(),use('heck'),{verb:'schließen',target:'heck'}).flags).toContain('offen')
 expect(go(atCar(),{verb:'schließen',target:'heck'}).state.flags).toContain('offen')
})
test('gelesen genügt: Der Zettel muss nicht eingesteckt sein, und Mama schickt Carlos gleich beim ersten Mal los',()=>{
 const s=after(look('zettel'),look('koffer'));expect(said(after(look('zettel')),look('koffer'))).toEqual(['paar'])
 expect(said(s,talk)).toEqual(['weiter'])
 const told=onwards(s,talk);expect(open(told)).toBe(false);expect(said(told,talk)).toEqual(['nimm-mit'])
 expect(open(onwards(told,bag))).toBe(true)
 // Ist der Koffer schon dabei, geht es sofort los.
 expect(open(after(talk,look('zettel'),bag,look('koffer'),talk))).toBe(true)
})
test('Mamas Auto reagiert beim Benutzen wie seine Klappe',()=>{
 const there=after(talk,paper,bag,match,talk,{verb:'gehen',target:'zum-auto'})
 expect(said(there,{verb:'öffnen',target:'eqb'})).toContain('keinen Strom')
 const powered=onwards(there,{verb:'nehmen',target:'adapter'},use('saeule'))
 expect(said(powered,{verb:'öffnen',target:'eqb'})).toEqual(['auf'])
 expect(said(onwards(powered,{verb:'öffnen',target:'eqb'}),use('eqb'))).toEqual(['verstaut'])
})
test('kein früher Satz verrät, wem der Koffer gehört',()=>
 expect(loaded.logic.dialogues.filter(d=>d.text.includes('Chani')).map(d=>d.id).sort()).toEqual(['durchsucht','einsteigen','gleich-los','mama-kommt','ziel']))
test('mit dem Adapter dabei genügt Benutzen auf die Ladesäule',()=>
 expect(said(after(talk,paper,bag,match,talk,{verb:'gehen',target:'zum-auto'},{verb:'nehmen',target:'adapter'}),use('saeule'))).toEqual(['laden']))
test.each([[3,'gefunden'],[4,'fertig'],[5,'fertig']] as const)('jeder Spielstand der Fassung %i geht richtig weiter',(revision,end)=>{
 const olds=read(base+'tests/staende-'+revision+'.json') as Pick<State,'room'|'flags'|'locations'>[]
 const steps=(s:Parameters<typeof applies>[1])=>loaded.logic.progress.steps.filter(w=>applies(w,s,loaded.logic)).length
 const known=new Set(explore(c).states.map(s=>JSON.stringify([s.room,[...s.flags].sort(),Object.entries(s.locations).sort()])))
 expect(olds.length).toBeGreaterThan(20)
 for(const old of olds){
  const done=old.flags.includes(end),where=JSON.stringify(old)
  const raw=JSON.stringify({version:1,chapter:c.id,revision,turn:9,point:'weg',dialogue:null,finished:done,...old})
  const {state,fresh,safe}=load(k=>k===storeKey(c.id)?raw:null,loaded)
  // Ist der Koffer eingeladen, steht Mama am Auto. Dann geht es auch dort weiter.
  expect({fresh,safe,room:state.room,finished:state.finished},where).toEqual({fresh:false,safe:true,room:state.flags.includes('eingeladen')?'parkplatz':old.room,finished:done})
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
