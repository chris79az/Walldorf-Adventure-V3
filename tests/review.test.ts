import { expect,test } from 'vitest'
import { validate, type Chapter } from '../packages/schema/index.ts'
import { resolveCommand,start,select,type State } from '../packages/adventure-core/index.ts'
import { solve } from '../packages/adventure-core/solver.ts'
import { reference } from './reference.ts'

// The four Chani stages are fixture data only.
function stages() {
  const c=reference()
  c.flags.push('test-laufband','test-rueckgabe')
  const rows = [
    {requires:['test-laufband','test-abgegeben','test-rueckgabe'],line:'test-danke'},
    {requires:['test-laufband','test-abgegeben'],unless:['test-rueckgabe','test-fertig'],inInventory:['test-zettel'],line:'test-bereit'},
    {requires:['test-laufband'],unless:['test-rueckgabe'],line:'test-licht'},
    {line:'test-frage'}
  ]
  c.rules = c.rules.filter(r=>r.verb!=='reden')
  for (const {line,...guard} of rows) c.rules.push({
    verb:'reden',target:'test-chani',...guard,effects:[{type:'say',dialogue:line}]
  })
  return c
}

test('Chani / erste passende Regel für vier Phasen, alle Bedingungen gelten zusammen',()=>{
  const c=validate(stages(),()=>true)
  function response(flags:string[],inBag=false) {
    const s=start(c)
    s.flags=flags
    if (inBag) s.locations['test-zettel']='inventory'
    return resolveCommand(s,c,{verb:'reden',target:'test-chani'}).events
  }
  expect(response([])).toMatchObject([{dialogue:'test-frage'}])
  expect(response(['test-laufband'])).toMatchObject([{dialogue:'test-licht'}])
  expect(response(['test-laufband','test-abgegeben'])).toMatchObject([{dialogue:'test-licht'}])
  expect(response(['test-laufband'],true)).toMatchObject([{dialogue:'test-licht'}])
  expect(response(['test-laufband','test-abgegeben'],true)).toMatchObject([{dialogue:'test-bereit'}])
  expect(response(['test-laufband','test-abgegeben','test-rueckgabe'],true)).toMatchObject([{dialogue:'test-danke'}])
})

test('Unbekannte oder widersprüchliche Listen ablehnen',()=>{
  const c=stages()
  const rule=c.rules.at(-1)!
  rule.requires=['test-strom','test-offen']
  rule.unless=['test-abgegeben','test-offen']
  expect(()=>validate(c,()=>true)).toThrow(/Widersprüchliche/)
  rule.unless=['gibt-es-nicht']
  expect(()=>validate(c,()=>true)).toThrow(/Flag fehlt/)
  rule.unless=[]
  rule.inInventory=['test-marke','fremd']
  expect(()=>validate(c,()=>true)).toThrow(/Gegenstand fehlt/)
})

test('Solver verwendet Inventarlisten und betrachtet nicht nur die erste Regel',()=>{
  const c=reference()
  const r=c.rules.find(r=>r.verb==='öffnen')!
  c.rules.unshift({...r,inInventory:['test-zettel','test-marke'],effects:[{type:'say',dialogue:'test-zu'}]})
  expect(solve(validate(c,()=>true))).toMatchObject({complete:true,deadEnds:0})
  r.inInventory=['test-zettel','test-marke']
  c.rules.shift()
  expect(solve(validate(c,()=>true)).solution).toBeNull()
})

test('Zielantwort ohne Regel / erst laufen, dann antworten, Stand unverändert',()=>{
  const data=reference()
  const fach=data.scenes[0]!.targets.find(t=>t.id==='test-fach')!
  fach.answers={drücken:'Der Sandsack gewinnt.'}
  const c=validate(data,()=>true)
  const s={...start(c),point:'test-eingang'}
  const result=resolveCommand(s,c,{verb:'drücken',target:'test-fach'})
  expect(result).toEqual({ok:false,state:s,reason:'Der Sandsack gewinnt.',events:[
    {type:'walk',room:'test-kantine',point:'test-stand'},
    {type:'reply',text:'Der Sandsack gewinnt.'}
  ]})
  expect(s.point).toBe('test-eingang')
})

test('Sperrgrund vor Zielantwort, kein Laufen zu verborgenen Zielen',()=>{
  const c=reference()
  c.scenes[0]!.targets.find(t=>t.id==='test-fach')!.answers={öffnen:'Nein.'}
  const s={...start(c),point:'test-eingang'}
  const r=resolveCommand(s,c,{verb:'öffnen',target:'test-fach'})
  expect(r.events).toMatchObject([{type:'walk'},{type:'reply',text:expect.stringContaining('Marke')}])
  expect(resolveCommand(s,c,{verb:'nehmen',target:'test-zettel'}).events).toEqual([])
})

test('Standardantworten variieren reproduzierbar, ohne Spielzüge zu erzeugen',()=>{
  const c=reference(), s=start(c)
  const action={verb:'reden',target:'test-fach'} as const
  const attempt=(n:number)=>resolveCommand(s,c,action,n)
  expect(attempt(0)).toEqual(attempt(0))
  expect(attempt(0).events).not.toEqual(attempt(1).events)
  expect(attempt(1).state).toBe(s)
})

function combine(c:Chapter,s:State,a:string,b:string) {
  const first=select(s,c,{verb:'benutzen'},{pick:a})
  expect(first.selection.first).toBe(a)
  const cmd=select(s,c,first.selection,{pick:b}).command!
  return resolveCommand(s,c,cmd)
}
test('Benutzen / zweites Ziel zuerst, gleiche Sperre, gleiche Wirkung, Geben bleibt gerichtet',()=>{
  const c=reference()
  const s={...start(c),room:'test-parkplatz',point:'test-eingang'}
  s.locations['test-zettel']='inventory'
  const run=()=>combine(c,s,'test-leser','test-zettel')
  expect(run().ok).toBe(false)
  expect(run()).toEqual(combine(c,s,'test-zettel','test-leser'))
  s.flags.push('test-strom')
  expect(run().ok).toBe(true)
  expect(run()).toEqual(combine(c,s,'test-zettel','test-leser'))
  const a=start(c)
  a.locations['test-marke']='inventory'
  expect(resolveCommand(a,c,{verb:'geben',target:'test-chani',with:'test-marke'}).ok).toBe(false)
})

test('Gehen im Inventar wird Ansehen, explizite Verben bleiben aktiv',()=>{
  const c=reference(),s=start(c)
  s.locations['test-zettel']='inventory'
  const cmd={verb:'gehen',target:'test-zettel'} as const
  expect(select(s,c,{verb:'gehen'},{pick:'test-zettel'}).command).toEqual({...cmd,verb:'ansehen'})
  expect(resolveCommand(s,c,cmd)).toEqual(resolveCommand(s,c,{...cmd,verb:'ansehen'}))
  expect(select(s,c,{verb:'öffnen'},{pick:'test-zettel'}).command?.verb).toBe('öffnen')
})

test('Zwei sichtbare Ziele / beide Reihenfolgen laufen zum gleichen Standpunkt',()=>{
  const data=reference()
  data.scenes[0]!.targets.find(t=>t.id==='test-fach')!.waypoint='test-eingang'
  data.rules.push({verb:'benutzen',target:'test-marke',with:'test-fach',effects:[{type:'say',dialogue:'test-frage'}]})
  const c=validate(data,()=>true),s=start(c)
  const forward=combine(c,s,'test-marke','test-fach')
  expect(forward.events).toMatchObject([{type:'walk',point:'test-eingang'},{type:'say'}])
  expect(combine(c,s,'test-fach','test-marke')).toEqual(forward)
})

test('Inventarpaar / beide Objekte nötig, gleiche Wirkung, direkte Aktion bleibt verfügbar',()=>{
  const data=reference()
  data.items.forEach(i=>i.location='inventory')
  data.rules.push(
    {verb:'benutzen',target:'test-marke',effects:[{type:'say',dialogue:'test-hinweis'}]},
    {verb:'benutzen',target:'test-zettel',with:'test-marke',inInventory:['test-marke','test-zettel'],effects:[{type:'flag',flag:'test-gefragt'}]}
  )
  const c=validate(data,()=>true),s=start(c)
  const direct=select(s,c,{verb:'benutzen'},{pick:'test-marke'})
  expect(direct.command).toEqual({verb:'benutzen',target:'test-marke'})
  const first=select(s,c,{verb:'benutzen'},{pick:'test-marke',combine:true})
  const second=select(s,c,first.selection,{pick:'test-zettel'})
  const result=resolveCommand(s,c,second.command!)
  expect(result.state.flags).toEqual(['test-gefragt'])
  expect(result).toEqual(combine(c,s,'test-zettel','test-marke'))
})

test('Benutzen / umgedrehte Regeln mit verschiedenen Bedingungen nach Kapitelreihenfolge',()=>{
  const data=reference()
  data.rules.unshift({verb:'benutzen',target:'test-leser',with:'test-zettel',requires:['test-strom','test-gefragt'],
    effects:[{type:'say',dialogue:'test-danke'}]})
  const c=validate(data,()=>true)
  const s={...start(c),room:'test-parkplatz',flags:['test-strom','test-gefragt']}
  s.locations['test-zettel']='inventory'
  const first=combine(c,s,'test-zettel','test-leser')
  expect(first.events).toMatchObject([{dialogue:'test-danke'}])
  expect(combine(c,s,'test-leser','test-zettel')).toEqual(first)
  s.flags=['test-strom']
  expect(combine(c,s,'test-leser','test-zettel').state.flags).toContain('test-geprueft')
})

test('Gleiche Bedingungen bleiben auch bei umgekehrten Listen und Zielen ein Duplikat',()=>{
  const data=reference()
  data.rules[2]!.requires=['test-strom','test-gefragt']
  data.rules.push({...data.rules[2]!,target:'test-leser',with:'test-zettel',requires:['test-gefragt','test-strom']})
  expect(()=>validate(data,()=>true)).toThrow(/Befehl doppelt/)
})

test('Inventarantwort ohne Szenenziel und ohne Laufweg',()=>{
  const data=reference()
  data.items.push({id:'test-ticket',location:'inventory',image:'assets/zettel.svg',answers:{ansehen:'Reihe vier.'}})
  const c=validate(data,()=>true)
  expect(resolveCommand(start(c),c,{verb:'gehen',target:'test-ticket'}).events)
    .toEqual([{type:'reply',text:'Reihe vier.'}])
})

test('Antworten akzeptieren nur gültige Verben und echte Texte',()=>{
  const data=reference()
  const t=data.scenes[0]!.targets[0]!
  t.answers={drücken:'  '}
  expect(()=>validate(data,()=>true)).toThrow()
  Object.assign(t,{answers:{springen:'Nein'}})
  expect(()=>validate(data,()=>true)).toThrow()
})

test('Alle Inventarbedingungen müssen gleichzeitig erfüllt sein',()=>{
  const data=reference()
  data.rules.unshift({verb:'reden',target:'test-chani',inInventory:['test-zettel','test-marke'],
    effects:[{type:'say',dialogue:'test-bereit'}]})
  const c=validate(data,()=>true),s=start(c)
  const talk=()=>resolveCommand(s,c,{verb:'reden',target:'test-chani'}).events
  s.locations['test-marke']='inventory'
  expect(talk()).toMatchObject([{dialogue:'test-frage'}])
  s.locations['test-zettel']='inventory'
  expect(talk()).toMatchObject([{dialogue:'test-bereit'}])
  s.locations['test-marke']='consumed'
  expect(talk()).toMatchObject([{dialogue:'test-frage'}])
})
