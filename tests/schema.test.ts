import { readFileSync, existsSync } from 'node:fs'
import { test, expect } from 'vitest'
import { validate, type Chapter } from '../packages/schema/index.ts'

const base = 'tests/fixtures/test-kern/'
const load = ():Chapter => JSON.parse(readFileSync(base+'chapter.json','utf8'))
const exists = (p:string)=>existsSync(base+p)
test('ZAP / zwei Räume mit Rückweg',()=>{
  const c = validate(load(),exists)
  expect(c.scenes.map(s=>s.id)).toEqual(['test-kantine','test-parkplatz'])
  expect(c.scenes.map(s=>s.exits[0]?.to)).toEqual(['test-parkplatz','test-kantine'])
})
const errors:[string,(c:Chapter)=>void,RegExp][] = [
  ['Antwort doppelt',c=>{const a=c.dialogues.find(d=>d.choices)!.choices!; a.push(a[0]!)},/Antwort in/],
  ['Sperre',c=>c.rules[0]!.unless='x',/Flag fehlt/],
  ['Fehlender Empfänger',c=>delete c.rules.find(r=>r.verb==='geben')!.with,/Empfänger fehlt/],
  ['Besitzwechsel',c=>c.rules[0]!.effects=[{type:'flag',flag:'test-offen'}],/Besitzwechsel/],
  ['Widerspruch',c=>c.rules[2]!.unless='test-strom',/Widersprüchliche/],
  ['Start',c=>c.startScene='x',/Start fehlt/],
  ['Raum',c=>c.scenes.push(c.scenes[0]!),/Raum doppelt/],
  ['Ziel',c=>c.scenes[1]!.targets[0]!.id='test-zettel',/Ziel doppelt/],
  ['Bild',c=>c.scenes[0]!.background='assets/weg.svg',/Bild fehlt/],
  ['Ausgang',c=>c.scenes[1]!.exits[0]!.to='x',/Ausgang ungültig/],
  ['Eingang',c=>c.scenes[0]!.exits[0]!.entry='x',/Ausgang ungültig/],
  ['Wegpunkt',c=>c.scenes[0]!.targets[0]!.waypoint='x',/Wegpunkt fehlt/],
  ['Koordinaten',c=>c.scenes[0]!.targets[0]!.polygon[0]![0]=1001,/polygon/],
  ['Fläche',c=>c.scenes[0]!.targets[0]!.polygon=[[0,0],[1,1],[2,2]],/Leere Fläche/],
  ['Befehl',c=>c.rules.push(c.rules[0]!),/Befehl doppelt/],
  ['Objekt',c=>c.items=[],/Gegenstand fehlt/],
  ['Kombinationsziel',c=>c.rules[2]!.with='x',/Ziel fehlt/],
  ['Bedingung',c=>c.rules[1]!.requires='x',/Flag fehlt/],
  ['Dialog',c=>c.dialogues=[],/Dialog fehlt/],
  ['Unit',c=>c.units=[],/Unit fehlt/],
  ['Abschluss',c=>c.rules.pop(),/Abschlussflag/],
  ['Effekt',c=>Object.assign(c.rules[0]!.effects[0]!,{type:'eval'}),/effects/],
  ['Zusatzcode',c=>Object.assign(c,{script:'foo'}),/script/],
  ['Medienpfad',c=>c.items[0]!.image='assets/../x.svg',/image/],
  ['Version',c=>Object.assign(c,{schemaVersion:2}),/schemaVersion/]
]
test.each(errors)('Ablehnung / %s',(_,edit,pattern)=>{
  const data = load()
  edit(data)
  expect(()=>validate(data,exists)).toThrow(pattern)
})

test('Ein Gegenstand darf nicht in einem Schritt an zwei Orte verschoben werden',()=>{
  const data=load()
  data.rules[0]!.effects.push({type:'move',item:'test-zettel',location:'consumed'})
  expect(()=>validate(data,exists)).toThrow(/Ortswechsel doppelt/)
})
test('Auch bedingte Dialogziele müssen existieren',()=>{
  const data=load()
  data.rules[1]!.effects=[{type:'say',dialogue:'test-hinweis',after:{flag:'test-strom',dialogue:'fehlt'}}]
  expect(()=>validate(data,exists)).toThrow(/Dialog fehlt/)
})
