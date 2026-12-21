import { expect,test } from 'vitest'
import { resolveCommand,start,type Command } from '../packages/adventure-core/index.ts'
import { solve } from '../packages/adventure-core/solver.ts'
import { validate, type Chapter } from '../packages/schema/index.ts'
import { reference } from './reference.ts'

function replay(c:Chapter,path:Command[]) {
  return path.reduce((s,cmd)=>{
    const step=resolveCommand(s,c,cmd)
    if (!step.ok) throw Error(step.reason)
    return step.state
  },start(c))
}

test('ZAP / Lösung über echte Befehle, alle erreichbaren Zustände führen zum Ziel',()=>{
  const c=reference()
  const report=solve(c)
  expect(report).toMatchObject({complete:true,deadEnds:0,example:null})
  expect(replay(c,report.solution!).finished).toBe(true)
  expect(report.solution).toHaveLength(8)
})

test('Umweg zuerst zum Parkplatz, dann zurück, mehrfach öffnen und schließen',()=>{
  const c=reference()
  const path:Command[]=[
    {verb:'gehen',target:'test-nach-parkplatz'}, {verb:'drücken',target:'test-taste'},
    {verb:'gehen',target:'test-nach-kantine'}, {verb:'reden',target:'test-chani'}, {answer:'test-wo'},
    {verb:'nehmen',target:'test-marke'}, {verb:'geben',target:'test-marke',with:'test-chani'},
    {verb:'öffnen',target:'test-fach'}, {verb:'schließen',target:'test-fach'}, {verb:'öffnen',target:'test-fach'},
    {verb:'nehmen',target:'test-zettel'}, {verb:'gehen',target:'test-nach-parkplatz'},
    {verb:'benutzen',target:'test-zettel',with:'test-leser'}, {verb:'drücken',target:'test-bestaetigen'}
  ]
  expect(replay(c,path).finished).toBe(true)
})

test('Verlust des Zettels erkannt trotz Lösungsweg und weiterhin möglicher Raumwechsel',()=>{
  const c=reference()
  c.rules.push({verb:'geben',target:'test-zettel',with:'test-chani',effects:[
    {type:'move',item:'test-zettel',location:'consumed'}
  ]})
  const result=solve(validate(c,()=>true))
  if (!result.complete) throw Error('Suchgrenze')
  expect(replay(c,result.solution!).finished).toBe(true)
  expect(result.deadEnds).toBeGreaterThan(0)
  expect(replay(c,result.example!).locations['test-zettel']).toBe('consumed')
})
test('Unerreichbarer Abschluss / bereits der Start ist eine Sackgasse',()=>{
  const c=reference()
  c.rules.find(r=>r.target==='test-taste')!.requires='test-geprueft'
  const result=solve(validate(c,()=>true))
  expect(result).toMatchObject({complete:true,solution:null,example:[],deadEnds:result.states})
})
test('Suchlimit liefert keine Aussage zur Sackgassenfreiheit',()=>{
  expect(solve(reference(),2)).toEqual({complete:false,reason:'limit',states:2,solution:null,deadEnds:null})
  expect(()=>solve(reference(),0)).toThrow()
})
test('Dialogantwort kann zum einzigen Lösungsweg gehören',()=>{
  const c=reference()
  c.rules.find(r=>r.verb==='öffnen')!.requires='test-gefragt'
  const report=solve(validate(c,()=>true))
  expect(report.solution).toContainEqual({answer:'test-wo'})
  expect(replay(c,report.solution!).finished).toBe(true)
})
