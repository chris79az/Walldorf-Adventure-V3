import { expect,test } from 'vitest'
import { start,save,restore,select,choices,inventory,visibleTargets,resolveCommand,
  type Command,type State,type Action } from '../packages/adventure-core/index.ts'
import { reference } from './reference.ts'

const c = reference()
const initial = start(c)
function play(s:State,cmd:Command) {
  const before = save(s)
  const result = resolveCommand(s,c,cmd)
  expect(save(s)).toBe(before)
  if (!result.ok) throw Error(result.reason)
  expect(result.state.turn).toBe(s.turn+1)
  expect(restore(save(result.state),c)).toEqual(result.state)
  return result
}
function reject(s:State,cmd:Command,feedback:'none'|'reply'|'approach'='none') {
  const before = save(s)
  const r = resolveCommand(s,c,cmd)
  expect(r.ok).toBe(false)
  expect(save(r.state)).toBe(before)
  if (r.ok) throw Error('Ablehnung erwartet')
  expect(r.reason).toMatch(/\S/)
  const reply={type:'reply',text:r.reason}
  const walk={type:'walk',room:s.room,point:'stand'}
  expect(r.events).toEqual(feedback==='none' ? [] : feedback==='reply' ? [reply] : [walk,reply])
}

const take = {verb:'nehmen',target:'marke'} as const
const give = {verb:'geben',target:'marke',with:'chani'} as const
const open = {verb:'öffnen',target:'fach'} as const
const close = {verb:'schließen',target:'fach'} as const
const note = {verb:'nehmen',target:'zettel'} as const
const talk = {verb:'reden',target:'chani'} as const
const toCar = {verb:'gehen',target:'nach-parkplatz'} as const
const power = {verb:'drücken',target:'taste'} as const
const scan = {verb:'benutzen',target:'zettel',with:'leser'} as const
const finish = {verb:'drücken',target:'bestaetigen'} as const
function path(...commands:Command[]) {
  return commands.reduce<State>((s,cmd)=>play(s,cmd).state,initial)
}
const carrying = path(take)
const unlocked = path(take,give)
const opened = path(take,give,open)
const packed = path(take,give,open,note,close)
const car = play(packed,toCar).state
const powered = play(car,power).state
const negative:[string,State,Action,'none'|'reply'|'approach'][] = [
  ['gehen',initial,{verb:'gehen',target:'leser'},'none'],
  ['reden',initial,{verb:'reden',target:'fach'},'reply'],
  ['ansehen',initial,{verb:'ansehen',target:'zettel'},'none'],
  ['nehmen',carrying,take,'reply'],
  ['benutzen',car,scan,'approach'],
  ['geben',initial,give,'reply'],
  ['öffnen',initial,open,'reply'],
  ['schließen',unlocked,close,'reply'],
  ['drücken',powered,power,'reply']
]
test.each(negative)('%s / Ablehnung ohne Nebenwirkungen',(_,s,cmd,feedback)=>reject(s,cmd,feedback))

test('gehen / passender Einstieg, Rückweg und Standpunkt',()=>{
  const r = play(initial,toCar)
  expect(r.events).toContainEqual({type:'enter',room:'parkplatz',point:'eingang'})
  const back = play(r.state,{verb:'gehen',target:'nach-kantine'}).state
  expect(back.room).toBe('kantine')
  expect(play(back,{verb:'gehen',target:'stand'}).state.point).toBe('stand')
  expect(play(back,take).events[0]).toEqual({type:'walk',room:'kantine',point:'stand'})
})

test('reden / abbrechen, wiederholen, Antwort wählen, mitten im Dialog laden',()=>{
  const s = restore(save(play(initial,talk).state),c)
  expect(choices(s,c).map(o=>o.id)).toEqual(['wo','weg'])
  reject(s,take)
  reject(s,{answer:'x'})
  const again = play(play(s,{cancel:true}).state,talk).state
  const answer = play(again,{answer:'wo'})
  expect(answer.events[0]).toMatchObject({dialogue:'fach-hinweis'})
  expect(answer.state.flags).toContain('gefragt')
  expect(answer.state.dialogue).toBeNull()
  expect(play(s,{answer:'weg'}).events[0]).toMatchObject({dialogue:'hinweis'})
  reject(answer.state,{answer:'wo'})
})

test('ansehen / Inventartext ohne Orts- oder Besitzwechsel',()=>{
  const r = play(car,{verb:'ansehen',target:'zettel'})
  expect(r.events).toEqual([{type:'say',dialogue:'hinweis',text:expect.any(String)}])
  expect(r.state.point).toBe('eingang')
  expect(inventory(r.state)).toEqual(['zettel'])
})

test('nehmen / ein Aufenthaltsort auch nach Reload und Raumwechsel',()=>{
  expect(inventory(carrying)).toEqual(['marke'])
  expect(visibleTargets(carrying,c).some(t=>t.id==='marke')).toBe(false)
  const back = play(car,{verb:'gehen',target:'nach-kantine'}).state
  const reopened = play(back,open).state
  expect(visibleTargets(reopened,c).some(t=>t.id==='zettel')).toBe(false)
  reject(reopened,note,'reply')
})

test('geben / falscher Empfänger, Übergabe genau einmal',()=>{
  reject(carrying,{...give,with:'fach'},'reply')
  const r = play(carrying,give)
  expect(r.events[0]).toMatchObject({type:'move',recipient:'chani',item:'marke'})
  expect(inventory(r.state)).toEqual([])
  reject(r.state,give)
})

test('öffnen / Sperrgrund und sichtbarer Inhalt',()=>{
  expect(resolveCommand(initial,c,open)).toMatchObject({reason:expect.stringContaining('Marke')})
  expect(visibleTargets(opened,c).some(t=>t.id==='zettel')).toBe(true)
  reject(opened,open,'reply')
})
test('schließen / Inhalt verborgen bis erneut geöffnet',()=>{
  const s = play(opened,close).state
  expect(visibleTargets(s,c).some(t=>t.id==='zettel')).toBe(false)
  reject(s,note)
  expect(play(s,open).state.flags).toEqual(opened.flags)
})

test('benutzen / passende Kombination, kein Zugriff aus anderem Raum',()=>{
  reject(packed,scan)
  reject(powered,{...scan,with:'taste'},'reply')
  expect(play(powered,scan).state.flags).toContain('geprueft')
  expect(resolveCommand(powered,c,scan)).toEqual(resolveCommand(powered,c,scan))
})
test('drücken / Abschluss mit genau einem Lernanlass',()=>{
  reject(powered,finish,'reply')
  const r = play(play(powered,scan).state,finish)
  expect(r.state.finished).toBe(true)
  expect(r.events).toEqual([{type:'practice',unit:'unit-1'},{type:'finished'}])
  reject(restore(save(r.state),c),finish)
})

test('Auswahl / Inventar respektiert Verb, Abbruch und Verbwechsel löschen erstes Ziel',()=>{
  const partial = select(car,c,{verb:'benutzen'},{pick:'zettel'})
  expect(partial.command).toBeUndefined()
  expect(partial.selection).toEqual({verb:'benutzen',first:'zettel'})
  expect(select(car,c,partial.selection,{cancel:true})).toEqual({selection:{verb:'gehen'}})
  expect(select(car,c,partial.selection,{pick:'leser'})).toEqual({selection:{verb:'gehen'},command:scan})
  for (const verb of ['ansehen','öffnen'] as const) {
    const changed = select(car,c,partial.selection,{verb})
    expect(select(car,c,changed.selection,{pick:'zettel'}).command).toEqual({verb,target:'zettel'})
  }
  expect(select(carrying,c,{verb:'geben'},{pick:'marke'}).selection.first).toBe('marke')
})
test('Datengetrieben / direkte Aktion und Inventar mit Inventar',()=>{
  const alt = reference()
  alt.items.forEach(i=>i.location='inventory')
  alt.rules.push({verb:'benutzen',target:'marke',effects:[{type:'say',dialogue:'hinweis'}]})
  alt.rules.push({verb:'benutzen',target:'zettel',with:'marke',effects:[{type:'move',item:'marke',location:'consumed'}]})
  const s=start(alt)
  const direct = select(s,alt,{verb:'benutzen'},{pick:'marke'}).command!
  expect(resolveCommand(s,alt,direct).ok).toBe(true)
  const combo=resolveCommand(s,alt,{...scan,with:'marke'})
  expect(inventory(combo.state)).toEqual(['zettel'])
})

test.each([
  {version:2},{chapter:'fremd'},{revision:1},{room:'x'},{point:'x'},
  {flags:['x']},{flags:['strom','strom']},{finished:true},{dialogue:'hinweis'},
  {locations:{}},{locations:{marke:'parkplatz',zettel:'kantine'}},{turn:-1}
])('Snapshot / widersprüchliche Daten zurückweisen %j',patch=>{
  expect(()=>restore(JSON.stringify({...initial,...patch}),c)).toThrow()
})

test('Nach der Übergabe verlangt Chani keine zweite Marke',()=>{
  const question = play(unlocked,talk).state
  expect(play(question,{answer:'wo'}).events[0]).toMatchObject({dialogue:'entriegelt'})
})

test('Inventargegenstand öffnen über die gewählte Aktion, ohne erneute Bewegung',()=>{
  const alt=reference()
  alt.rules.push({verb:'öffnen',target:'zettel',effects:[{type:'say',dialogue:'hinweis'}]})
  const picked=select(car,alt,{verb:'öffnen'},{pick:'zettel'})
  const result=resolveCommand(car,alt,picked.command!)
  expect(result.events).toEqual([{type:'say',dialogue:'hinweis',text:expect.any(String)}])
  expect(result.state.point).toBe(car.point)
})
